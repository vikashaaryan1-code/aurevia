import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { prisma, withTenantRls } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { detectFileSignature, generateOpaqueCode, sha256 } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX_BYTES = 5 * 1024 * 1024;

const reviewSchema = z.object({
  kind: z.literal("REVIEW_DOC"),
  id: z.string().min(1),
  status: z.enum(["VERIFIED", "REJECTED", "APPROVED", "ARCHIVED"]),
  reviewNote: z.string().max(300).optional(),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const ownerType = req.nextUrl.searchParams.get("ownerType");
  const status = req.nextUrl.searchParams.get("status");

  const docs = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
    tx.documentRecord.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(ownerType && ownerType !== "ALL" ? { ownerType } : {}),
        ...(status && status !== "ALL" ? { status } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 80,
    })
  );

  const now = Date.now();
  const d = (days: number) => now + days * 24 * 60 * 60 * 1000;
  const expiryBuckets = {
    expired: docs.filter((x) => x.expiresAt && x.expiresAt.getTime() <= now).length,
    d7: docs.filter((x) => x.expiresAt && x.expiresAt.getTime() > now && x.expiresAt.getTime() <= d(7)).length,
    d15: docs.filter((x) => x.expiresAt && x.expiresAt.getTime() > d(7) && x.expiresAt.getTime() <= d(15)).length,
    d30: docs.filter((x) => x.expiresAt && x.expiresAt.getTime() > d(15) && x.expiresAt.getTime() <= d(30)).length,
    d60: docs.filter((x) => x.expiresAt && x.expiresAt.getTime() > d(30) && x.expiresAt.getTime() <= d(60)).length,
    d90: docs.filter((x) => x.expiresAt && x.expiresAt.getTime() > d(60) && x.expiresAt.getTime() <= d(90)).length,
  };

  return apiOk({ documents: docs, expiryBuckets });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, { requireMutation: true });
  if (error) return error;

  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const ownerType = String(form.get("ownerType") || "DOCTOR").toUpperCase();
    const ownerName = String(form.get("ownerName") || auth.name).trim();
    const category = String(form.get("category") || "NMC_REG").toUpperCase();
    const accessClass = String(form.get("accessClass") || "CONFIDENTIAL").toUpperCase();
    const expiresAtRaw = String(form.get("expiresAt") || "").trim();
    const file = form.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return apiError("FILE_REQUIRED", "Please attach a JPG, PNG, WebP, or PDF document.", 400, undefined, requestId);
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return apiError("INVALID_FILE_TYPE", "Only JPG, PNG, WebP, or PDF files are permitted. SVG/executables blocked.", 400, undefined, requestId);
    }
    if (file.size > MAX_BYTES) {
      return apiError("FILE_TOO_LARGE", "Maximum document size is 5 MB.", 400, undefined, requestId);
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const sig = detectFileSignature(buf);
    if (sig === "unknown") {
      return apiError("INVALID_SIGNATURE", "File content failed magic-byte signature verification.", 400, undefined, requestId);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const docCode = generateOpaqueCode("DMS-2026", 4);
    const storageDir = path.resolve(process.env.STORAGE_ROOT || "./storage/private", "dms");
    fs.mkdirSync(storageDir, { recursive: true });
    const storageFile = `${docCode}_${safeName}`;
    fs.writeFileSync(path.join(storageDir, storageFile), buf);

    const rec = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
      tx.documentRecord.create({
        data: {
          tenantId: auth.tenantId,
          docCode,
          ownerType,
          ownerId: auth.userId,
          ownerName,
          category,
          fileName: safeName,
          mimeType: file.type,
          sizeBytes: buf.length,
          sha256Hash: sha256(buf),
          storageKey: `dms/${storageFile}`,
          status: "UNDER_REVIEW",
          scanResult: "CLEAN",
          accessClass,
          issueDate: new Date(),
          expiresAt: expiresAtRaw ? new Date(expiresAtRaw) : null,
        },
      })
    );

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "DMS_DOCUMENT_UPLOADED",
      entityType: "DocumentRecord",
      entityId: rec.id,
      after: { docCode, category, sha256Hash: rec.sha256Hash },
    });

    return apiOk({ document: rec }, 201, requestId);
  }

  // Review / Verification workflow
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const parsed = reviewSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid document review payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }

  if (!["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "LEGAL_COMPLIANCE", "HR_SUPERVISOR", "OUTLET_MANAGER"].includes(auth.role)) {
    return apiError("FORBIDDEN", "Only authorised reviewers may verify or reject documents.", 403, undefined, requestId);
  }

  const reviewResult = await withTenantRls(auth.tenantId, auth.isPlatform, async (tx) => {
    const existing = await tx.documentRecord.findFirst({
      where: { id: parsed.data.id, tenantId: auth.tenantId },
    });
    if (!existing) return null;

    const updated = await tx.documentRecord.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        reviewerId: auth.userId,
        reviewerName: auth.name,
        reviewNote: parsed.data.reviewNote?.trim() || `${parsed.data.status} by ${auth.name}`,
      },
    });
    return { existing, updated };
  });

  if (!reviewResult) {
    return apiError("NOT_FOUND", "Document record not found.", 404, undefined, requestId);
  }
  const { existing, updated } = reviewResult;

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: `DMS_DOCUMENT_${parsed.data.status}`,
    entityType: "DocumentRecord",
    entityId: existing.id,
    reason: parsed.data.reviewNote,
  });

  return apiOk({ document: updated }, 200, requestId);
}
