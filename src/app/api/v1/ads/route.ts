import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { evaluateCampaignPolicy } from "@/lib/ai-engine";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const createAdSchema = z.object({
  kind: z.literal("CREATE_PLACEMENT"),
  advertiserName: z.string().min(2).max(100),
  campaignName: z.string().min(3).max(120),
  destinationUrl: z.string().url(),
  creativeImageUrl: z.string().max(300).optional(),
  placementSlot: z.enum(["HOMEPAGE", "SERVICE_PAGE", "DOCTOR_DISCOVERY", "PHARMACY_CATALOGUE", "LAB_PAGE", "PARTNER_PAGE"]),
  budgetInr: z.number().min(0).default(0),
});

const reviewAdSchema = z.object({
  kind: z.literal("REVIEW_PLACEMENT"),
  id: z.string().min(1),
  status: z.enum(["APPROVED", "ACTIVE", "PAUSED", "REJECTED"]),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "MARKETING_MANAGER", "LEGAL_COMPLIANCE", "PLATFORM_FINANCE"],
  });
  if (error) return error;

  const placements = await prisma.sponsoredPlacement.findMany({
    where: auth.role === "PLATFORM_SUPER_ADMIN" ? {} : { tenantId: auth.tenantId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return apiOk({ placements });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "MARKETING_MANAGER", "LEGAL_COMPLIANCE"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: Record<string, unknown>;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  if (rawBody.kind === "CREATE_PLACEMENT") {
    const parsed = createAdSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid sponsored placement payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }

    const policy = evaluateCampaignPolicy(`${parsed.data.advertiserName} ${parsed.data.campaignName} T&C apply`);
    if (!policy.passed) {
      return apiError("AD_POLICY_BLOCKED", policy.warnings.join(" "), 400, undefined, requestId);
    }

    const rec = await prisma.sponsoredPlacement.create({
      data: {
        tenantId: auth.tenantId,
        advertiserName: parsed.data.advertiserName.trim(),
        campaignName: parsed.data.campaignName.trim(),
        destinationUrl: parsed.data.destinationUrl.trim(),
        creativeImageUrl: parsed.data.creativeImageUrl?.trim() || "/images/banner-franchise-cobrand.jpg",
        placementSlot: parsed.data.placementSlot,
        budgetInr: parsed.data.budgetInr,
        sponsoredLabel: "Sponsored",
        status: "PENDING_REVIEW",
      },
    });

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "SPONSORED_AD_SUBMITTED",
      entityType: "SponsoredPlacement",
      entityId: rec.id,
    });

    return apiOk({ placement: rec }, 201, requestId);
  }

  if (rawBody.kind === "REVIEW_PLACEMENT") {
    if (!["PLATFORM_SUPER_ADMIN", "LEGAL_COMPLIANCE", "BRAND_HQ_ADMIN"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Only Legal/Compliance or Admin may approve or activate sponsored placements.", 403, undefined, requestId);
    }
    const parsed = reviewAdSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid review payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }

    const existing = await prisma.sponsoredPlacement.findFirst({
      where: { id: parsed.data.id, ...(auth.role === "PLATFORM_SUPER_ADMIN" ? {} : { tenantId: auth.tenantId }) },
    });
    if (!existing) return apiError("NOT_FOUND", "Sponsored placement not found.", 404, undefined, requestId);

    const updated = await prisma.sponsoredPlacement.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        legalReviewedBy: auth.email,
      },
    });

    await logAudit({
      requestId,
      tenantId: existing.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `SPONSORED_AD_${parsed.data.status}`,
      entityType: "SponsoredPlacement",
      entityId: existing.id,
    });

    return apiOk({ placement: updated }, 200, requestId);
  }

  return apiError("INVALID_ACTION", "Unsupported sponsored placement action.", 400, undefined, requestId);
}
