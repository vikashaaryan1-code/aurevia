import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiAuth, requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { generateOpaqueCode } from "@/lib/crypto";
import { SUITCASE_SPECIALTIES } from "@/lib/aurevia-data";

async function resolveTenantId(req: NextRequest): Promise<string | null> {
  const auth = await getApiAuth(req);
  if (auth) return auth.tenantId;
  const demo = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" }, select: { id: true } });
  return demo?.id ?? null;
}

export async function GET(req: NextRequest) {
  try {
    const tenantId = await resolveTenantId(req);
    const visits = tenantId
      ? await prisma.suitcaseVisit.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, take: 30 })
      : [];
    return apiOk({ specialties: SUITCASE_SPECIALTIES, visits });
  } catch (err) {
    return apiError("SUITCASE_READ_ERROR", err instanceof Error ? err.message : "Failed to load suitcase visits.", 500);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const kind = String(body.kind || "BOOK_VISIT");

  if (kind === "BOOK_VISIT") {
    const tenantId = await resolveTenantId(req);
    if (!tenantId) return apiError("TENANT_NOT_FOUND", "No demo tenant configured.", 404, undefined, requestId);
    const spec = SUITCASE_SPECIALTIES.find((s) => s.key === String(body.specialty)) ?? SUITCASE_SPECIALTIES.find((s) => s.key === "DIABETES_CARE")!;
    const visit = await prisma.suitcaseVisit.create({
      data: {
        tenantId,
        visitCode: generateOpaqueCode("SC-2026", 3),
        specialty: spec.key,
        patientName: String(body.patientName || "Homecare Patient").slice(0, 80),
        city: String(body.city || "Patna"),
        addressSummary: String(body.addressSummary || "Verified doorstep address"),
        visitWindow: String(body.visitWindow || "Tomorrow 10:00–11:00"),
        assignedTeam: "Certified Mobile Team (Pending Verification)",
        feeInr: spec.feeInr,
        status: "SCHEDULED",
      },
    });
    return apiOk({ visit }, 201, requestId);
  }

  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "FRANCHISE_OWNER", "HR_SUPERVISOR"],
    requireMutation: true,
  });
  if (error) return error;

  if (kind === "UPDATE_STATUS") {
    const updated = await prisma.suitcaseVisit.updateMany({
      where: { id: String(body.id), tenantId: auth.tenantId },
      data: { status: String(body.status || "KIT_CHECKED") },
    });
    return apiOk({ updated: updated.count }, 200, requestId);
  }

  return apiError("INVALID_ACTION", `Unsupported suitcase action: ${kind}`, 400, undefined, requestId);
}
