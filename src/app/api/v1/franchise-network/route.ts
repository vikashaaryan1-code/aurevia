import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiAuth, requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { generateOpaqueCode, maskPhone } from "@/lib/crypto";
import {
  AGREEMENT_DRAFT_SPECS,
  AUREVIA_FRANCHISE_PLANS,
  checkCommissionCompliance,
  OFFICIAL_GOVT_RULES_LIBRARY,
} from "@/lib/aurevia-data";

async function resolveTenantId(req: NextRequest): Promise<string | null> {
  const auth = await getApiAuth(req);
  if (auth) return auth.tenantId;
  const demo = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" }, select: { id: true } });
  return demo?.id ?? null;
}

export async function GET(req: NextRequest) {
  try {
    const auth = await getApiAuth(req);
    const canViewApps =
      auth &&
      ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "LEGAL_COMPLIANCE", "AUDITOR_READONLY"].includes(auth.role);
    const applications = canViewApps
      ? await prisma.franchiseLeadApp.findMany({ where: { tenantId: auth.tenantId }, orderBy: { createdAt: "desc" }, take: 30 })
      : [];
    return apiOk({
      plans: AUREVIA_FRANCHISE_PLANS,
      agreements: AGREEMENT_DRAFT_SPECS,
      rulesLibrary: OFFICIAL_GOVT_RULES_LIBRARY,
      applications,
    });
  } catch (err) {
    return apiError("FRANCHISE_NETWORK_ERROR", err instanceof Error ? err.message : "Failed to load franchise plans.", 500);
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
  const kind = String(body.kind || "");

  // Live NMC Clause 6.4 Anti-Kickback Compliance Check (open interactive validator)
  if (kind === "CHECK_COMMISSION_MODEL") {
    const result = checkCommissionCompliance(String(body.modelName || ""), String(body.description || ""));
    return apiOk(result, 200, requestId);
  }

  // Public franchise lead submission (PRD v3.0 onboarding Stage 1)
  if (kind === "APPLY_FRANCHISE") {
    const tenantId = await resolveTenantId(req);
    if (!tenantId) return apiError("TENANT_NOT_FOUND", "No demo tenant configured.", 404, undefined, requestId);

    const check = checkCommissionCompliance(String(body.planCode || ""), String(body.notes || ""));
    if (!check.allowed) {
      return apiError("NMC_6_4_BLOCKED", check.reason, 422, undefined, requestId);
    }

    const app = await prisma.franchiseLeadApp.create({
      data: {
        tenantId,
        appCode: generateOpaqueCode("FRAPP-2026", 3),
        applicantName: String(body.applicantName || "Applicant").slice(0, 80),
        phone: maskPhone(String(body.phone || "9999900000")),
        email: String(body.email || "applicant@demo.example"),
        city: String(body.city || "Patna"),
        stateCode: String(body.stateCode || "IN-BR"),
        planCode: String(body.planCode || "CLINIC_PARTNER"),
        stage: "LEAD",
        commissionCheckOk: true,
        notes: body.notes ? String(body.notes).slice(0, 400) : "Illustrative application — no guaranteed returns implied.",
      },
    });
    return apiOk({ application: app, compliance: check }, 201, requestId);
  }

  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "LEGAL_COMPLIANCE"],
    requireMutation: true,
  });
  if (error) return error;

  if (kind === "ADVANCE_STAGE") {
    const updated = await prisma.franchiseLeadApp.updateMany({
      where: { id: String(body.id), tenantId: auth.tenantId },
      data: { stage: String(body.stage || "QUALIFIED") },
    });
    return apiOk({ updated: updated.count }, 200, requestId);
  }

  return apiError("INVALID_ACTION", `Unsupported franchise-network action: ${kind}`, 400, undefined, requestId);
}
