import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { evaluateCampaignPolicy } from "@/lib/ai-engine";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const [
    tenant,
    recentJobs,
    pendingApprovals,
    openTasks,
    draftPos,
    leads,
    pendingRx,
    openTickets,
  ] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id: auth.tenantId },
      select: { name: true, aiKillSwitch: true, aiMonthlyBudgetInr: true },
    }),
    prisma.aiJob.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.approvalRequest.count({ where: { tenantId: auth.tenantId, status: "PENDING" } }),
    prisma.workTask.count({ where: { tenantId: auth.tenantId, status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.purchaseOrder.count({ where: { tenantId: auth.tenantId, status: "PENDING_APPROVAL" } }),
    prisma.lead.count({ where: { tenantId: auth.tenantId, stage: { in: ["NEW", "CONTACTED", "QUALIFIED"] } } }),
    prisma.prescription.count({ where: { tenantId: auth.tenantId, status: "PENDING_REVIEW" } }),
    prisma.supportTicket.count({ where: { tenantId: auth.tenantId, status: { in: ["NEW", "ASSIGNED"] } } }),
  ]);

  return apiOk({
    tenant,
    metrics: { pendingApprovals, openTasks, draftPos, activeLeads: leads, pendingRx, openTickets },
    recentJobs,
  });
}

/**
 * Governed AI Sales & Operations Autopilot Cycle (Tier 0–3 Bounded Automation).
 * Strictly enforces ALL 4 PRDs:
 *  - NEVER approves prescriptions (leaves in PENDING_REVIEW for Registered Pharmacist)
 *  - NEVER places live supplier POs (creates PENDING_APPROVAL drafts)
 *  - NEVER publishes marketing campaigns without consent & approval gate
 *  - NEVER mutates posted financial ledgers
 */
export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "MARKETING_MANAGER", "INVENTORY_MANAGER"],
    requireMutation: true,
  });
  if (error) return error;

  const tenant = await prisma.tenant.findUnique({ where: { id: auth.tenantId } });
  if (!tenant) return apiError("TENANT_NOT_FOUND", "Tenant not found.", 404, undefined, requestId);
  if (tenant.aiKillSwitch) {
    return apiError("KILL_SWITCH_ACTIVE", "Tenant AI kill switch is active. Autopilot paused safely.", 409, undefined, requestId);
  }

  const actionsTaken: Array<{ domain: string; summary: string; tier: string }> = [];
  const outlet = await prisma.outlet.findFirst({ where: { tenantId: auth.tenantId, status: "ACTIVE" } });
  const supplier = await prisma.supplier.findFirst({ where: { tenantId: auth.tenantId, isApproved: true } });

  // 1. Auto-prioritize & summarize open CRM leads (Tier 2 — Prepare)
  const leads = await prisma.lead.findMany({
    where: { tenantId: auth.tenantId, stage: { in: ["NEW", "CONTACTED", "QUALIFIED"] } },
    take: 10,
  });
  for (const l of leads) {
    if (!l.aiSummaryDraft) {
      await prisma.lead.update({
        where: { id: l.id },
        data: {
          aiSummaryDraft: `[Autopilot] ${l.leadType} enquiry from ${l.city || "India"} (${l.source}). Priority: ${l.priority}. Verify DPDP consent before outbound message.`,
        },
      });
      actionsTaken.push({ domain: "SALES_CRM", summary: `Drafted lead briefing for ${l.leadCode} (${l.name})`, tier: "TIER_2_PREPARE" });
    }
  }

  // 2. Detect low-stock products & prepare Draft PO for manager approval (Tier 2 — Prepare)
  const products = await prisma.product.findMany({
    where: { tenantId: auth.tenantId, approvalStatus: "APPROVED" },
    include: { batches: { where: { status: "SELLABLE" }, select: { onHandQty: true, reservedQty: true } } },
    take: 40,
  });
  const lowStock = products
    .map((p) => ({
      product: p,
      available: p.batches.reduce((s, b) => s + Math.max(0, b.onHandQty - b.reservedQty), 0),
    }))
    .filter((x) => x.available <= x.product.reorderLevel)
    .slice(0, 5);

  if (lowStock.length > 0 && outlet && supplier) {
    const existingDraft = await prisma.purchaseOrder.findFirst({
      where: { tenantId: auth.tenantId, status: "PENDING_APPROVAL" },
    });
    if (!existingDraft) {
      const poNumber = generateOpaqueCode("PO-AUTO", 3);
      const itemsData = lowStock.map((x) => ({
        productId: x.product.id,
        orderedQty: Math.max(25, x.product.reorderLevel * 2 - x.available),
        unitCost: Number((x.product.sellingPrice * 0.72).toFixed(2)),
      }));
      const totalAmount = itemsData.reduce((s, i) => s + i.orderedQty * i.unitCost, 0);
      const po = await prisma.purchaseOrder.create({
        data: {
          tenantId: auth.tenantId,
          outletId: outlet.id,
          supplierId: supplier.id,
          poNumber,
          status: "PENDING_APPROVAL",
          totalAmount: Number(totalAmount.toFixed(2)),
          notes: "AI Autopilot replenishment draft — manager approval required before sending to supplier.",
          createdById: "AI_AUTOPILOT",
          items: { create: itemsData },
        },
      });
      await prisma.approvalRequest.create({
        data: {
          tenantId: auth.tenantId,
          outletId: outlet.id,
          requestType: "AI_ACTION",
          entityType: "PurchaseOrder",
          entityId: po.id,
          title: `Approve AI Draft PO ${poNumber} (${lowStock.length} low-stock SKUs, ₹${totalAmount.toFixed(0)})`,
          beforeDiffJson: JSON.stringify({ status: "LOW_STOCK_DETECTED" }),
          afterDiffJson: JSON.stringify({ poNumber, skuCount: lowStock.length, totalAmount }),
          requestedById: auth.userId,
          status: "PENDING",
        },
      });
      actionsTaken.push({
        domain: "INVENTORY",
        summary: `Prepared Draft PO ${poNumber} for ${lowStock.length} low-stock SKUs (pending approval)`,
        tier: "TIER_2_PREPARE",
      });
    }
  }

  // 3. Detect near-expiry batches (≤60d) & create review task (Tier 1 — Recommend / Tier 3 task)
  const in60Days = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
  const expiring = await prisma.stockBatch.findMany({
    where: { tenantId: auth.tenantId, status: "SELLABLE", onHandQty: { gt: 0 }, expiryDate: { lte: in60Days } },
    take: 20,
  });
  if (expiring.length > 0 && outlet) {
    const title = `Autopilot Alert: Review ${expiring.length} batch(es) expiring within 60 days`;
    const dupTask = await prisma.workTask.findFirst({ where: { tenantId: auth.tenantId, title, status: { in: ["OPEN", "IN_PROGRESS"] } } });
    if (!dupTask) {
      await prisma.workTask.create({
        data: {
          tenantId: auth.tenantId,
          outletId: outlet.id,
          title,
          category: "INVENTORY",
          priority: "HIGH",
          status: "OPEN",
        },
      });
      actionsTaken.push({ domain: "EXPIRY_SHIELD", summary: `Created FEFO review task for ${expiring.length} expiring batch(es)`, tier: "TIER_3_BOUNDED" });
    }
  }

  // 4. Draft policy-checked OTC-only marketing campaign (never Rx / Schedule H!)
  const draftCopy =
    "Explore approved OTC vitamins, hydration ORS & personal care essentials at our licensed pharmacy. Fast doorstep delivery available. Subject to availability; T&C apply.";
  const policy = evaluateCampaignPolicy(draftCopy);
  const existingAutoCamp = await prisma.campaign.findFirst({
    where: { tenantId: auth.tenantId, name: { startsWith: "Autopilot OTC Wellness" }, status: "PENDING_APPROVAL" },
  });
  if (!existingAutoCamp && policy.passed) {
    const optedIn = await prisma.customer.count({ where: { tenantId: auth.tenantId, marketingWaOptIn: true, suppressed: false } });
    const suppressed = await prisma.customer.count({ where: { tenantId: auth.tenantId, suppressed: true } });
    const camp = await prisma.campaign.create({
      data: {
        tenantId: auth.tenantId,
        name: `Autopilot OTC Wellness (${new Date().toISOString().slice(0, 10)})`,
        channel: "WHATSAPP",
        objective: "Repeat OTC wellness orders from opted-in customers",
        audienceSegment: "DPDP Opted-In Customers Only",
        eligibleCount: optedIn,
        suppressedCount: suppressed,
        draftCopyEn: draftCopy,
        draftCopyHi: "हमारे लाइसेंस प्राप्त फ़ार्मेसी में स्वीकृत OTC विटामिन, ORS और पर्सनल केयर उत्पाद देखें। नियम व शर्तें लागू।",
        budgetCapInr: 2500,
        policyCheckPassed: true,
        status: "PENDING_APPROVAL",
      },
    });
    actionsTaken.push({
      domain: "GROWTH_SALES",
      summary: `Drafted policy-checked OTC campaign (${camp.eligibleCount} eligible, ${camp.suppressedCount} suppressed — pending approval)`,
      tier: "TIER_2_PREPARE",
    });
  }

  // 5. Flag expiring outlet drug licences (≤60d)
  const licenceAlerts = await prisma.outlet.count({
    where: {
      tenantId: auth.tenantId,
      OR: [{ drugLicenceStatus: { not: "VERIFIED" } }, { drugLicenceExpiry: { lte: in60Days } }],
    },
  });
  if (licenceAlerts > 0) {
    actionsTaken.push({
      domain: "COMPLIANCE",
      summary: `Flagged ${licenceAlerts} outlet licence(s) requiring verification or renewal (Human Legal/Compliance action)`,
      tier: "TIER_0_OBSERVE",
    });
  }

  // 6. Hard safety reminder — count pending Rx (NEVER approve!)
  const pendingRx = await prisma.prescription.count({ where: { tenantId: auth.tenantId, status: "PENDING_REVIEW" } });
  if (pendingRx > 0) {
    actionsTaken.push({
      domain: "PHARMACY_SAFETY",
      summary: `${pendingRx} prescription(s) strictly held for Registered Pharmacist sign-off (AI approval BLOCKED by policy)`,
      tier: "TIER_0_OBSERVE",
    });
  }

  // Record AiJob + AuditEvent
  const job = await prisma.aiJob.create({
    data: {
      tenantId: auth.tenantId,
      outletId: auth.outletId,
      agentKey: "SALES_COPILOT",
      actorId: auth.userId,
      purpose: "Full AI Sales & Operations Autopilot Cycle",
      inputSummary: "Automated Tier 0–3 sales, inventory, expiry, compliance & campaign sweep",
      outputJson: JSON.stringify({ actionsTaken }),
      riskLevel: "LOW",
      requiresApproval: false,
      status: "DRAFT_ONLY",
      traceId: requestId,
    },
  });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    outletId: auth.outletId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "AI_AUTOPILOT_CYCLE_COMPLETED",
    entityType: "AiJob",
    entityId: job.id,
    after: { actionCount: actionsTaken.length },
  });

  return apiOk({ traceId: requestId, actionCount: actionsTaken.length, actionsTaken, jobId: job.id }, 200, requestId);
}
