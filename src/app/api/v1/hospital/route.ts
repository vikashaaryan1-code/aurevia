import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiAuth, requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { generateOpaqueCode } from "@/lib/crypto";

const isProd = () => process.env.APP_MODE === "PRODUCTION";

async function resolveTenantId(req: NextRequest): Promise<string | null> {
  const auth = await getApiAuth(req);
  if (auth) return auth.tenantId;
  if (isProd()) return null;
  const demo = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" }, select: { id: true } });
  return demo?.id ?? null;
}

export async function GET(req: NextRequest) {
  try {
    const auth = await getApiAuth(req);
    if (!auth && isProd()) {
      return apiError("UNAUTHORIZED", "Sign in required to access hospital operations.", 401);
    }
    const tenantId = await resolveTenantId(req);
    if (!tenantId) return apiOk({ beds: [], labOrders: [], summary: {} });

    const [beds, labOrders] = await Promise.all([
      prisma.hospitalWardBed.findMany({ where: { tenantId }, orderBy: [{ wardName: "asc" }, { bedCode: "asc" }] }),
      prisma.labOrder.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, take: 40 }),
    ]);

    return apiOk({
      beds,
      labOrders,
      summary: {
        totalBeds: beds.length,
        occupied: beds.filter((b) => b.status === "OCCUPIED").length,
        available: beds.filter((b) => b.status === "AVAILABLE").length,
        cleaningUvc: beds.filter((b) => b.status === "CLEANING_UVC").length,
        pendingLabs: labOrders.filter((l) => l.status !== "RELEASED").length,
        releasedLabs: labOrders.filter((l) => l.status === "RELEASED").length,
      },
    });
  } catch (err) {
    return apiError("HOSPITAL_READ_ERROR", err instanceof Error ? err.message : "Failed to load hospital data.", 500);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "REGISTERED_PHARMACIST", "LEGAL_COMPLIANCE", "CUSTOMER"],
    requireMutation: true,
  });
  if (error) return error;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const kind = String(body.kind || "");

  if (kind !== "CREATE_LAB_ORDER" && auth.role === "CUSTOMER") {
    return apiError("FORBIDDEN", "Only clinical staff may modify ward beds or lab release status.", 403, undefined, requestId);
  }

  if (kind === "UPDATE_BED") {
    const bed = await prisma.hospitalWardBed.findFirst({ where: { id: String(body.id), tenantId: auth.tenantId } });
    if (!bed) return apiError("NOT_FOUND", "Bed not found.", 404, undefined, requestId);

    const nextStatus = body.markSterilized ? "AVAILABLE" : String(body.status || bed.status);
    const updated = await prisma.hospitalWardBed.update({
      where: { id: bed.id },
      data: {
        status: nextStatus,
        patientDisplayName: nextStatus === "AVAILABLE" ? null : body.patientDisplayName ? String(body.patientDisplayName) : bed.patientDisplayName,
        assignedNurse: body.assignedNurse ? String(body.assignedNurse) : bed.assignedNurse,
        ...(body.markSterilized ? { lastUvcSterilizedAt: new Date() } : {}),
      },
    });
    return apiOk(updated, 200, requestId);
  }

  if (kind === "CREATE_LAB_ORDER") {
    const order = await prisma.labOrder.create({
      data: {
        tenantId: auth.tenantId,
        orderCode: generateOpaqueCode("LAB-2026", 3),
        barcode: generateOpaqueCode("BC", 4),
        patientName: String(body.patientName || "Patient"),
        testName: String(body.testName || "CBC Panel"),
        category: String(body.category || "PATHOLOGY"),
        collectionMode: String(body.collectionMode || "HOME_PICKUP"),
        feeInr: Math.max(0, Number(body.feeInr || 650)),
        status: "BOOKED",
      },
    });
    return apiOk(order, 201, requestId);
  }

  if (kind === "UPDATE_LAB_STATUS") {
    const order = await prisma.labOrder.findFirst({ where: { id: String(body.id), tenantId: auth.tenantId } });
    if (!order) return apiError("NOT_FOUND", "Lab order not found.", 404, undefined, requestId);

    const nextStatus = String(body.status || order.status);
    if (nextStatus === "RELEASED" && !["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "LEGAL_COMPLIANCE", "OUTLET_MANAGER"].includes(auth.role)) {
      return apiError("SIGNATORY_GATE", "Only an authorised lab signatory/supervisor may release final diagnostic reports.", 403, undefined, requestId);
    }

    const updated = await prisma.labOrder.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        ...(nextStatus === "RELEASED"
          ? { authorizedBy: `${auth.name} (Authorised Reviewer)`, whatsappDelivered: true }
          : {}),
      },
    });
    return apiOk(updated, 200, requestId);
  }

  return apiError("INVALID_ACTION", `Unsupported hospital action: ${kind}`, 400, undefined, requestId);
}
