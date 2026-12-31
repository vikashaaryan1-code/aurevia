import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { evaluateCampaignPolicy } from "@/lib/ai-engine";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const campaignSchema = z.object({
  name: z.string().min(3),
  channel: z.enum(["WHATSAPP", "SMS", "EMAIL", "SOCIAL_BANNER"]).default("WHATSAPP"),
  objective: z.string().min(3),
  audienceSegment: z.string().min(2),
  draftCopyEn: z.string().min(10),
  draftCopyHi: z.string().optional(),
  budgetCapInr: z.number().min(0).max(500000).default(5000),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["MARKETING_MANAGER", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "PLATFORM_SUPER_ADMIN", "AUDITOR_READONLY", "LEGAL_COMPLIANCE"],
  });
  if (error) return error;

  const [campaigns, totalCustomers, optedInWa, suppressed] = await Promise.all([
    prisma.campaign.findMany({ where: { tenantId: auth.tenantId }, orderBy: { createdAt: "desc" } }),
    prisma.customer.count({ where: { tenantId: auth.tenantId } }),
    prisma.customer.count({ where: { tenantId: auth.tenantId, marketingWaOptIn: true, suppressed: false } }),
    prisma.customer.count({ where: { tenantId: auth.tenantId, suppressed: true } }),
  ]);

  return apiOk({ campaigns, audienceStats: { totalCustomers, optedInWa, suppressed } });
}

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["MARKETING_MANAGER", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "PLATFORM_SUPER_ADMIN"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = campaignSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid campaign payload.", 400, undefined, requestId);

  const policy = evaluateCampaignPolicy(
    `${parsed.data.name} ${parsed.data.objective} ${parsed.data.draftCopyEn} ${parsed.data.draftCopyHi ?? ""}`
  );
  const eligibleCount = await prisma.customer.count({
    where: {
      tenantId: auth.tenantId,
      suppressed: false,
      ...(parsed.data.channel === "WHATSAPP"
        ? { marketingWaOptIn: true }
        : parsed.data.channel === "SMS"
        ? { marketingSmsOptIn: true }
        : parsed.data.channel === "EMAIL"
        ? { marketingEmailOptIn: true }
        : {}),
    },
  });
  const suppressedCount = await prisma.customer.count({ where: { tenantId: auth.tenantId, suppressed: true } });

  const campaign = await prisma.campaign.create({
    data: {
      tenantId: auth.tenantId,
      name: parsed.data.name,
      channel: parsed.data.channel,
      objective: parsed.data.objective,
      audienceSegment: parsed.data.audienceSegment,
      eligibleCount,
      suppressedCount,
      draftCopyEn: parsed.data.draftCopyEn,
      draftCopyHi: parsed.data.draftCopyHi ?? null,
      budgetCapInr: parsed.data.budgetCapInr,
      policyCheckPassed: policy.passed,
      policyWarningsJson: JSON.stringify(policy.warnings),
      status: policy.passed ? "PENDING_APPROVAL" : "BLOCKED",
    },
  });

  if (policy.passed) {
    await prisma.approvalRequest.create({
      data: {
        tenantId: auth.tenantId,
        requestType: "CAMPAIGN_PUBLISH",
        entityType: "Campaign",
        entityId: campaign.id,
        title: `Approve Campaign: ${campaign.name} (Cap ₹${campaign.budgetCapInr})`,
        beforeDiffJson: JSON.stringify({ status: "DRAFT" }),
        afterDiffJson: JSON.stringify({ channel: campaign.channel, eligibleCount, suppressedCount }),
        requestedById: auth.userId,
        status: "PENDING",
      },
    });
  }

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: policy.passed ? "CAMPAIGN_SUBMITTED" : "CAMPAIGN_POLICY_BLOCKED",
    entityType: "Campaign",
    entityId: campaign.id,
    after: { policyPassed: policy.passed, warnings: policy.warnings },
  });

  return apiOk({ campaign, policy }, 201, requestId);
}

export async function PATCH(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN", "OUTLET_MANAGER"],
    requireMutation: true,
  });
  if (error) return error;

  let body: { id?: string; action?: string };
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const { id, action } = body;
  if (!id || !["APPROVE", "PUBLISH", "BLOCK"].includes(String(action))) {
    return apiError("VALIDATION_ERROR", "Valid campaign id and action (APPROVE, PUBLISH, BLOCK) required.", 400, undefined, requestId);
  }
  const c = await prisma.campaign.findFirst({ where: { id, tenantId: auth.tenantId } });
  if (!c) return apiError("NOT_FOUND", "Campaign not found.", 404, undefined, requestId);

  if ((action === "PUBLISH" || action === "APPROVE") && !c.policyCheckPassed) {
    return apiError("POLICY_BLOCKED", "Campaign failed policy checks (unsupported medical/Rx claim) and cannot be approved or published.", 409, undefined, requestId);
  }

  const nextStatus = action === "PUBLISH" ? "PUBLISHED" : action === "APPROVE" ? "APPROVED" : "BLOCKED";
  const updated = await prisma.campaign.update({
    where: { id: c.id },
    data: {
      status: nextStatus,
      approvedById: auth.userId,
      ...(action === "PUBLISH" ? { publishedAt: new Date() } : {}),
    },
  });

  await prisma.approvalRequest.updateMany({
    where: { tenantId: auth.tenantId, entityType: "Campaign", entityId: c.id, status: "PENDING" },
    data: {
      status: action === "BLOCK" ? "REJECTED" : "APPROVED",
      decidedById: auth.userId,
      decidedAt: new Date(),
      decisionReason: `Campaign ${nextStatus} by ${auth.role}`,
    },
  });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: `CAMPAIGN_${action}`,
    entityType: "Campaign",
    entityId: c.id,
  });

  return apiOk(updated, 200, requestId);
}
