import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { ROLES } from "@/lib/constants";

const applySchema = z.object({
  kind: z.literal("APPLY_SUBSIDY"),
  patientName: z.string().min(2).max(100),
  patientPhone: z.string().min(8).max(20),
  city: z.string().min(2).max(80),
  areaOrPincode: z.string().min(2).max(80),
  serviceType: z.enum(["OPD_CONSULT", "DIAGNOSTICS_LAB", "ESSENTIAL_MEDICINES", "SUITCASE_HOMECARE", "HOSPITAL_CARE"]).default("OPD_CONSULT"),
  estimatedBillInr: z.coerce.number().min(50).max(500000),
  requestedSubsidyPct: z.coerce.number().int().min(50).max(100).default(50),
  hardshipReason: z.string().min(10).max(500),
});

const reviewSchema = z.object({
  kind: z.literal("REVIEW_SUBSIDY"),
  id: z.string().min(1),
  status: z.enum(["UNDER_REVIEW", "APPROVED_50_PLUS", "APPLIED_TO_BILL", "DECLINED"]),
  approvedPct: z.coerce.number().int().min(50).max(100).optional(),
  reviewNote: z.string().min(3).max(300),
});

const postSchema = z.discriminatedUnion("kind", [applySchema, reviewSchema]);

const REVIEWER_ROLES = new Set<string>([
  ROLES.PLATFORM_SUPER_ADMIN,
  ROLES.PLATFORM_FINANCE,
  ROLES.BRAND_HQ_ADMIN,
  ROLES.OUTLET_MANAGER,
  ROLES.FRANCHISE_OWNER,
]);

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const auth = await getApiAuth(req);

  const policy = {
    programName: "AUREVIA CareShield 50%+ Financial Aid",
    minSubsidyPct: 50,
    maxSubsidyPct: 100,
    coverage: "Pan-India (Any City / Rural / Urban Area) across OPD, Diagnostics Lab, Essential Medicines, Suitcase Homecare & Hospital Care",
    complianceNote:
      "Company-funded patient welfare & CSR subsidy. Strictly independent of doctor prescriptions (zero NMC Clause 6.4 kickbacks). Verified by Outlet Manager / Platform Admin.",
  };

  if (!auth) {
    return apiOk({ policy, requests: [], canReview: false }, 200, requestId);
  }

  const canReview = REVIEWER_ROLES.has(auth.role);
  const requests = await prisma.careSubsidyRequest.findMany({
    where: canReview
      ? auth.isPlatform
        ? {}
        : { tenantId: auth.tenantId }
      : { userId: auth.userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return apiOk({ policy, requests, canReview }, 200, requestId);
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const rl = checkRateLimit(`care-shield:${getClientIp(req.headers)}`, 15, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many requests. Please wait a minute.", 429, undefined, requestId);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Invalid JSON body.", 400, undefined, requestId);
  }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid request.", 400, undefined, requestId);
  }

  const auth = await getApiAuth(req);
  const ip = getClientIp(req.headers);
  const data = parsed.data;

  if (data.kind === "APPLY_SUBSIDY") {
    let tenantId = auth?.tenantId;
    if (!tenantId) {
      const defaultTenant = await prisma.tenant.findFirst({ where: { status: "ACTIVE" }, select: { id: true } });
      if (!defaultTenant) return apiError("UNAVAILABLE", "Service temporarily unavailable.", 503, undefined, requestId);
      tenantId = defaultTenant.id;
    }

    const pct = Math.max(50, Math.min(100, data.requestedSubsidyPct));
    const companySubsidyInr = Math.round((data.estimatedBillInr * pct) / 100);
    const patientPayableInr = Math.max(0, Math.round(data.estimatedBillInr - companySubsidyInr));
    const requestCode = `CS-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const created = await prisma.careSubsidyRequest.create({
      data: {
        requestCode,
        tenantId,
        userId: auth?.userId ?? null,
        patientName: data.patientName,
        patientPhone: data.patientPhone,
        city: data.city,
        areaOrPincode: data.areaOrPincode,
        serviceType: data.serviceType,
        estimatedBillInr: data.estimatedBillInr,
        companySubsidyPct: pct,
        companySubsidyInr,
        patientPayableInr,
        hardshipReason: data.hardshipReason,
        status: "SUBMITTED",
      },
    });

    await logAudit({
      requestId,
      tenantId,
      actorId: auth?.userId ?? null,
      actorRole: auth?.role ?? "PUBLIC_APPLICANT",
      action: "CARESHIELD_SUBSIDY_APPLIED",
      entityType: "CareSubsidyRequest",
      entityId: created.id,
      after: { requestCode, pct, companySubsidyInr, city: data.city },
      ipAddress: ip,
    });

    return apiOk({ request: created }, 201, requestId);
  }

  if (data.kind === "REVIEW_SUBSIDY") {
    if (!auth || !REVIEWER_ROLES.has(auth.role)) {
      return apiError("FORBIDDEN", "Only authorized Outlet Managers or Platform Admins may review CareShield subsidies.", 403, undefined, requestId);
    }

    const existing = await prisma.careSubsidyRequest.findUnique({ where: { id: data.id } });
    if (!existing) return apiError("NOT_FOUND", "Subsidy request not found.", 404, undefined, requestId);
    if (!auth.isPlatform && existing.tenantId !== auth.tenantId) {
      return apiError("FORBIDDEN", "Cross-tenant subsidy review blocked.", 403, undefined, requestId);
    }

    const pct = data.approvedPct ?? existing.companySubsidyPct;
    const companySubsidyInr = Math.round((existing.estimatedBillInr * pct) / 100);
    const patientPayableInr = Math.max(0, Math.round(existing.estimatedBillInr - companySubsidyInr));

    const updated = await prisma.careSubsidyRequest.update({
      where: { id: existing.id },
      data: {
        status: data.status,
        companySubsidyPct: pct,
        companySubsidyInr,
        patientPayableInr,
        reviewedById: auth.userId,
        reviewNote: data.reviewNote,
      },
    });

    await logAudit({
      requestId,
      tenantId: existing.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "CARESHIELD_SUBSIDY_REVIEWED",
      entityType: "CareSubsidyRequest",
      entityId: updated.id,
      after: { status: data.status, pct, companySubsidyInr, reviewNote: data.reviewNote },
      ipAddress: ip,
    });

    return apiOk({ request: updated }, 200, requestId);
  }

  return apiError("UNSUPPORTED", "Unsupported action.", 400, undefined, requestId);
}
