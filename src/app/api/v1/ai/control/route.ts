import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { runGovernedAiAgent } from "@/lib/ai-engine";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const [agents, jobs, approvals, automationRules, tenant] = await Promise.all([
    prisma.aiAgentConfig.findMany({ orderBy: { name: "asc" } }),
    prisma.aiJob.findMany({ where: { tenantId: auth.tenantId }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.approvalRequest.findMany({ where: { tenantId: auth.tenantId }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.automationRule.findMany({ where: { tenantId: auth.tenantId }, orderBy: { createdAt: "desc" } }),
    prisma.tenant.findUnique({ where: { id: auth.tenantId }, select: { id: true, name: true, aiKillSwitch: true, aiMonthlyBudgetInr: true } }),
  ]);

  const spentInr = jobs.reduce((s, j) => s + j.estimatedCostInr, 0);

  return apiOk({
    tenant,
    spentInr: Number(spentInr.toFixed(2)),
    agents,
    jobs,
    approvals,
    automationRules,
  });
}

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, { requireMutation: true });
  if (error) return error;

  const body = await req.json();

  if (body.kind === "RUN_AGENT") {
    const res = await runGovernedAiAgent({
      tenantId: auth.tenantId,
      outletId: auth.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      agentKey: body.agentKey,
      purpose: body.purpose || "Operational analysis",
      prompt: body.prompt || body.purpose || "Run diagnostic",
    });
    return apiOk(res, res.allowed ? 200 : 403, res.traceId);
  }

  if (body.kind === "TOGGLE_AGENT_KILL") {
    if (auth.role === "PLATFORM_SUPER_ADMIN") {
      const updated = await prisma.aiAgentConfig.update({
        where: { agentKey: body.agentKey },
        data: { killSwitch: Boolean(body.killSwitch) },
      });
      await logAudit({
        requestId,
        tenantId: auth.tenantId,
        actorId: auth.userId,
        actorRole: auth.role,
        action: "AI_GLOBAL_KILL_SWITCH_TOGGLED",
        entityType: "AiAgentConfig",
        entityId: body.agentKey,
        after: { killSwitch: updated.killSwitch },
      });
      return apiOk(updated, 200, requestId);
    }
    if (["BRAND_HQ_ADMIN", "LEGAL_COMPLIANCE"].includes(auth.role)) {
      // Single-tenant roles may ONLY toggle their OWN tenant AI kill switch — never the global config!
      const updatedTenant = await prisma.tenant.update({
        where: { id: auth.tenantId },
        data: { aiKillSwitch: Boolean(body.killSwitch) },
        select: { id: true, name: true, aiKillSwitch: true },
      });
      await logAudit({
        requestId,
        tenantId: auth.tenantId,
        actorId: auth.userId,
        actorRole: auth.role,
        action: "AI_TENANT_KILL_SWITCH_TOGGLED",
        entityType: "Tenant",
        entityId: auth.tenantId,
        after: { aiKillSwitch: updatedTenant.aiKillSwitch },
      });
      return apiOk(updatedTenant, 200, requestId);
    }
    return apiError("FORBIDDEN", "Only Platform Super Admin (global) or HQ/Compliance (tenant) may toggle AI kill switches.", 403, undefined, requestId);
  }

  if (body.kind === "APPROVAL_DECISION") {
    if (!["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "LEGAL_COMPLIANCE"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Not authorised to decide approvals.", 403, undefined, requestId);
    }
    const reqRec = await prisma.approvalRequest.findFirst({ where: { id: body.approvalId, tenantId: auth.tenantId } });
    if (!reqRec) return apiError("NOT_FOUND", "Approval request not found.", 404, undefined, requestId);

    // Block activating an outlet whose drug licence isn't verified! (PRD v4.0 §4)
    if (body.decision === "APPROVED" && reqRec.entityType === "Outlet") {
      const outlet = await prisma.outlet.findUnique({ where: { id: reqRec.entityId } });
      if (outlet && outlet.drugLicenceStatus !== "VERIFIED") {
        return apiError(
          "LICENCE_GATE_BLOCKED",
          "Cannot activate outlet while drug licence status is unverified. Verify Form 20/21 in Compliance Control Tower first.",
          409,
          undefined,
          requestId
        );
      }
    }

    const updated = await prisma.approvalRequest.update({
      where: { id: reqRec.id },
      data: {
        status: body.decision,
        decidedById: auth.userId,
        decisionReason: body.reason || "Reviewed by authorised approver",
        decidedAt: new Date(),
      },
    });

    if (reqRec.entityType === "AiJob") {
      await prisma.aiJob.update({ where: { id: reqRec.entityId }, data: { status: body.decision } });
    }
    if (reqRec.entityType === "Campaign" && body.decision === "APPROVED") {
      await prisma.campaign.update({ where: { id: reqRec.entityId }, data: { status: "APPROVED", approvedById: auth.userId } });
    }

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `APPROVAL_${body.decision}`,
      entityType: "ApprovalRequest",
      entityId: reqRec.id,
      reason: body.reason,
    });
    return apiOk(updated, 200, requestId);
  }

  return apiError("INVALID_ACTION", "Unknown AI control action.", 400, undefined, requestId);
}
