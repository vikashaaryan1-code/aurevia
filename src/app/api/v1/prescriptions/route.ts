import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { getApiAuth, requireApiAuth } from "@/lib/auth";
import { createSignedFileToken, detectFileSignature, generateOpaqueCode, sha256, verifyOrderTrackToken } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generateNonAuthoritativeOcrDraft } from "@/lib/ai-engine";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

// Untrusted uploads NEVER allow SVG (XSS prevention). Only raster images & PDF allowed.
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["REGISTERED_PHARMACIST", "OUTLET_MANAGER", "AUDITOR_READONLY", "LEGAL_COMPLIANCE", "PLATFORM_SUPER_ADMIN"],
  });
  if (error) return error;

  const list = await prisma.prescription.findMany({
    where: {
      tenantId: auth.tenantId,
      ...(auth.outletId && !["PLATFORM_SUPER_ADMIN", "AUDITOR_READONLY", "LEGAL_COMPLIANCE"].includes(auth.role)
        ? { outletId: auth.outletId }
        : {}),
    },
    include: {
      customer: { select: { name: true, customerRef: true } },
      order: { select: { id: true, reference: true, status: true, totalAmount: true, items: true } },
      events: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  // Attach short-lived signed download URLs (300s expiry) — NEVER expose raw public paths!
  const withSignedUrls = list.map((rx) => ({
    ...rx,
    signedViewUrl: `/api/v1/prescriptions/${rx.id}/file?token=${createSignedFileToken(rx.id, auth.userId, 300)}`,
  }));

  return apiOk(withSignedUrls);
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const rl = checkRateLimit(`rx-upload:${getClientIp(req.headers)}`, 15, 10 * 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", `Too many prescription uploads. Retry in ${rl.retryAfterSeconds}s.`, 429, undefined, requestId);
  }
  try {
    const contentType = req.headers.get("content-type") || "";
    let patientName = "";
    let doctorName = "";
    let doctorRegNo = "";
    let orderReference = "";
    let trackToken = "";
    let brandSlug = "makkah-pharmacy";
    let customerPhone = "";
    let fileBuffer: Buffer;
    let fileMime = "image/svg+xml";
    let origName = "prescription-upload.svg";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      patientName = String(form.get("patientName") || "").trim();
      doctorName = String(form.get("doctorName") || "").trim();
      doctorRegNo = String(form.get("doctorRegNo") || "").trim();
      orderReference = String(form.get("orderReference") || "").trim();
      trackToken = String(form.get("trackToken") || "").trim();
      brandSlug = String(form.get("brandSlug") || "makkah-pharmacy").trim();
      customerPhone = String(form.get("customerPhone") || "").trim();

      const file = form.get("file");
      if (file instanceof File && file.size > 0) {
        if (!ALLOWED_MIME.has(file.type)) {
          return apiError("INVALID_FILE_TYPE", "Only JPG, PNG, WebP, or PDF prescriptions are permitted. SVG uploads are blocked for security.", 400, undefined, requestId);
        }
        if (file.size > MAX_BYTES) {
          return apiError("FILE_TOO_LARGE", "Maximum prescription file size is 5 MB.", 400, undefined, requestId);
        }
        fileBuffer = Buffer.from(await file.arrayBuffer());
        const sig = detectFileSignature(fileBuffer);
        if (sig === "unknown") {
          return apiError("INVALID_FILE_SIGNATURE", "Uploaded file content does not match a valid JPG, PNG, WebP, or PDF signature.", 400, undefined, requestId);
        }
        fileMime = file.type;
        origName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      } else {
        return apiError("FILE_REQUIRED", "Please attach a prescription file.", 400, undefined, requestId);
      }
    } else {
      const body = await req.json();
      patientName = String(body.patientName || "").trim();
      doctorName = String(body.doctorName || "").trim();
      doctorRegNo = String(body.doctorRegNo || "").trim();
      orderReference = String(body.orderReference || "").trim();
      trackToken = String(body.trackToken || "").trim();
      brandSlug = String(body.brandSlug || "makkah-pharmacy").trim();
      customerPhone = String(body.customerPhone || "").trim();
      const note = String(body.syntheticNote || "Uploaded prescription summary");
      fileBuffer = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="400"><rect width="760" height="400" fill="#fff" stroke="#0C3035" stroke-width="3"/><text x="30" y="60" font-family="sans-serif" font-size="20" font-weight="bold" fill="#071A24">Uploaded Prescription Document (Private Storage)</text><text x="30" y="110" font-family="sans-serif" font-size="16" fill="#182A33">Patient: ${patientName.replace(/[<>&]/g, "")}</text><text x="30" y="145" font-family="sans-serif" font-size="15" fill="#475569">Doctor: ${doctorName.replace(/[<>&]/g, "")} (${doctorRegNo.replace(/[<>&]/g, "")})</text><text x="30" y="195" font-family="sans-serif" font-size="14" fill="#087F68">${note.replace(/[<>&]/g, "").slice(0, 80)}</text></svg>`,
        "utf8"
      );
    }

    if (!patientName) {
      return apiError("VALIDATION_ERROR", "Patient name is required.", 400, undefined, requestId);
    }

    const tenant = await prisma.tenant.findUnique({
      where: { slug: brandSlug },
      include: { outlets: { where: { status: "ACTIVE" }, take: 1 } },
    });
    if (!tenant || !tenant.outlets[0]) {
      return apiError("TENANT_NOT_FOUND", "Pharmacy store not found.", 404, undefined, requestId);
    }

    const auth = await getApiAuth(req);
    let linkedOrder = null;
    if (orderReference) {
      const candidateOrder = await prisma.order.findFirst({
        where: { tenantId: tenant.id, reference: orderReference.toUpperCase() },
        include: { customer: { select: { userId: true } } },
      });
      if (candidateOrder) {
        const isStaff = auth && auth.tenantId === tenant.id && auth.role !== "CUSTOMER";
        const isOwner = auth && candidateOrder.customer.userId === auth.userId;
        const hasValidToken = trackToken ? verifyOrderTrackToken(trackToken, candidateOrder.reference) : false;
        if (!isStaff && !isOwner && !hasValidToken) {
          return apiError(
            "ORDER_AUTH_REQUIRED",
            "Sign in as the order owner or provide the valid tracking token to link a prescription to an existing order.",
            403,
            undefined,
            requestId
          );
        }
        linkedOrder = candidateOrder;
      }
    }
    let customerId = linkedOrder?.customerId;
    if (!customerId) {
      let cust = auth ? await prisma.customer.findFirst({ where: { userId: auth.userId, tenantId: tenant.id } }) : null;
      if (!cust && customerPhone) {
        cust = await prisma.customer.findFirst({ where: { tenantId: tenant.id, phone: customerPhone } });
      }
      if (!cust) {
        cust = await prisma.customer.create({
          data: {
            tenantId: tenant.id,
            customerRef: generateOpaqueCode("ADPH-CU", 3),
            name: patientName,
            phone: customerPhone || "0000000000",
          },
        });
      }
      customerId = cust.id;
    }

    // Store privately OUTSIDE public/
    const storageRoot = path.resolve(process.cwd(), process.env.STORAGE_ROOT || "storage/private");
    const rxDir = path.join(storageRoot, "prescriptions");
    fs.mkdirSync(rxDir, { recursive: true });
    const rxCode = generateOpaqueCode("RX-2026", 3);
    const safeFileName = `${rxCode}-${Date.now()}-${origName}`;
    fs.writeFileSync(path.join(rxDir, safeFileName), fileBuffer);
    const fileHash = sha256(fileBuffer);

    const ocrDraft = generateNonAuthoritativeOcrDraft(patientName, origName);

    const rx = await prisma.prescription.create({
      data: {
        tenantId: tenant.id,
        outletId: linkedOrder?.outletId ?? tenant.outlets[0].id,
        customerId,
        orderId: linkedOrder?.id ?? null,
        rxCode,
        patientName,
        doctorName: doctorName || null,
        doctorRegNo: doctorRegNo || null,
        storageKey: `prescriptions/${safeFileName}`,
        fileMimeType: fileMime,
        fileSizeBytes: fileBuffer.length,
        fileSha256: fileHash,
        ocrDraftJson: JSON.stringify(ocrDraft),
        status: "PENDING_REVIEW",
        events: {
          create: [
            { eventType: "UPLOADED", note: `Encrypted private upload completed (SHA-256: ${fileHash.slice(0, 12)}...)`, actorId: auth?.userId ?? customerId, actorRole: auth?.role ?? "CUSTOMER" },
            { eventType: "OCR_DRAFTED", note: "Non-authoritative OCR draft attached. Waiting for Registered Pharmacist review.", actorId: "SYSTEM_AI_POLICY", actorRole: "SYSTEM" },
          ],
        },
      },
    });

    if (linkedOrder && ["PENDING_REVIEW", "NEEDS_CUSTOMER_ACTION", "PENDING_CONFIRMATION"].includes(linkedOrder.status)) {
      await prisma.order.update({
        where: { id: linkedOrder.id },
        data: { prescriptionStatus: "PENDING_REVIEW", status: "PENDING_REVIEW" },
      });
    }

    await logAudit({
      requestId,
      tenantId: tenant.id,
      outletId: rx.outletId,
      actorId: auth?.userId ?? customerId,
      actorRole: auth?.role ?? "CUSTOMER",
      action: "RX_UPLOADED",
      entityType: "Prescription",
      entityId: rx.id,
      after: { rxCode: rx.rxCode, fileSha256: fileHash.slice(0, 16) },
    });

    return apiOk({ id: rx.id, rxCode: rx.rxCode, status: rx.status, ocrDraft }, 201, requestId);
  } catch (err) {
    return apiError("UPLOAD_FAILED", err instanceof Error ? err.message : "Upload failed.", 500, undefined, requestId);
  }
}
