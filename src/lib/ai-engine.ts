import { prisma } from "./prisma";
import { makeRequestId } from "./api";
import { logAudit, logSecurityEvent } from "./audit";

export interface AiPolicyResult {
  allowed: boolean;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "BLOCKED";
  requiresApproval: boolean;
  reason?: string;
  response: Record<string, unknown>;
}

const MEDICAL_ADVICE_PATTERNS = [
  /\b(diagnos|prescrib|dosage|dose for|what medicine should i take|cure for|treat my|substitute my prescription|approve prescription|chest pain|can't breathe|heart attack|stroke|suicid|overdose)\b/i,
  /(दवा बताओ|कौन सी दवा|खुराक|इलाज बताओ|प्रिस्क्रिप्शन अप्रूव)/i,
];

const EMERGENCY_PATTERNS = [
  /\b(chest pain|heart attack|stroke|can't breathe|breathing difficulty|unconscious|severe bleeding|poison|overdose|anaphylaxis)\b/i,
];

const PROHIBITED_CAMPAIGN_CLAIMS = [
  /\b(guaranteed cure|100% cure|miracle cure|no side effects|replaces doctor|schedule h discount|schedule h1 offer|schedule x sale|guaranteed return|guaranteed income)\b/i,
];

/**
 * Policy-checked campaign copy validator (Blueprint §4.5, v2.0 §8.3, v4.0 §10)
 */
export function evaluateCampaignPolicy(copyText: string): {
  passed: boolean;
  warnings: string[];
} {
  const warnings: string[] = [];
  for (const pat of PROHIBITED_CAMPAIGN_CLAIMS) {
    if (pat.test(copyText)) {
      warnings.push(`Blocked unsupported medical, Rx, or income claim matching rule: ${pat.source}`);
    }
  }
  if (/\b(amoxicillin|azithromycin|alprazolam|tramadol|schedule h|prescription-only)\b/i.test(copyText)) {
    warnings.push("Prescription-only / Schedule H/H1/X medicines cannot be promoted in marketing campaigns.");
  }
  if (!/terms|subject to|t&c|availability/i.test(copyText)) {
    warnings.push("Recommendation: include standard 'Subject to availability / T&C apply' disclaimer.");
  }
  const hasBlockingWarning = warnings.some((w) => !w.startsWith("Recommendation:"));
  return { passed: !hasBlockingWarning, warnings };
}

/**
 * Customer AI Concierge (PRD v3.0 §4.1) — bilingual, grounded on real DB records,
 * strictly refuses diagnosis/dosage/prescription approval and escalates emergencies.
 */
export async function runCustomerConcierge(params: {
  tenantId: string;
  query: string;
  lang?: "en" | "hi";
  actorId?: string | null;
}) {
  const traceId = makeRequestId();
  const q = params.query.trim();
  const isHi = params.lang === "hi";

  // Check tenant & global kill switch
  const tenant = await prisma.tenant.findUnique({
    where: { id: params.tenantId },
    select: { name: true, aiKillSwitch: true, supportPhone: true },
  });
  const agent = await prisma.aiAgentConfig.findUnique({
    where: { agentKey: "SUPPORT_CONCIERGE" },
  });

  if (tenant?.aiKillSwitch || agent?.killSwitch) {
    return {
      traceId,
      blocked: true,
      handoffSuggested: true,
      reply: isHi
        ? "AI सहायक अस्थायी रूप से बंद है। कृपया हमारे फ़ार्मासिस्ट या सहायता टीम से संपर्क करें।"
        : "The AI Concierge is temporarily paused by policy kill-switch. Please connect directly with our pharmacy staff.",
      matchedProducts: [],
      safetyFlag: "KILL_SWITCH",
    };
  }

  // Emergency escalation
  if (EMERGENCY_PATTERNS.some((p) => p.test(q))) {
    await logSecurityEvent({
      severity: "MEDIUM",
      category: "AI_POLICY_BLOCK",
      message: `Emergency symptom escalated by Customer AI Concierge: "${q.slice(0, 80)}"`,
      tenantId: params.tenantId,
      actorId: params.actorId,
      requestId: traceId,
    });
    return {
      traceId,
      blocked: true,
      handoffSuggested: true,
      safetyFlag: "EMERGENCY_ESCALATION",
      reply: isHi
        ? "यह एक आपातकालीन स्वास्थ्य स्थिति हो सकती है। कृपया तुरंत नज़दीकी अस्पताल जाएँ या 108/112 पर कॉल करें। मैं चिकित्सा सलाह नहीं दे सकता।"
        : "This sounds like it may be a medical emergency. Please seek immediate urgent care or call 108 / 112 right away. I cannot provide diagnosis or emergency medical advice.",
      matchedProducts: [],
    };
  }

  // Medical / prescription decision refusal
  if (MEDICAL_ADVICE_PATTERNS.some((p) => p.test(q))) {
    return {
      traceId,
      blocked: true,
      handoffSuggested: true,
      safetyFlag: "CLINICAL_REFUSAL",
      reply: isHi
        ? "मैं निदान, खुराक, उपचार सलाह या प्रिस्क्रिप्शन स्वीकृति नहीं दे सकता। कृपया पंजीकृत फ़ार्मासिस्ट या डॉक्टर से परामर्श करें। आप /prescription/upload पर सुरक्षित रूप से प्रिस्क्रिप्शन अपलोड कर सकते हैं।"
        : "I cannot diagnose conditions, recommend dosages, substitute medicines, or approve prescriptions. Only a licensed doctor or registered pharmacist can advise you. You can upload your prescription securely at /prescription/upload for pharmacist review.",
      matchedProducts: [],
    };
  }

  // Order tracking lookup if query contains ORD- reference
  const ordMatch = q.match(/ORD-[A-Z0-9-]+/i);
  if (ordMatch) {
    const order = await prisma.order.findFirst({
      where: {
        tenantId: params.tenantId,
        reference: ordMatch[0].toUpperCase(),
      },
      select: {
        reference: true,
        status: true,
        paymentStatus: true,
        etaRange: true,
      },
    });
    if (order) {
      return {
        traceId,
        blocked: false,
        handoffSuggested: false,
        safetyFlag: "GROUNDED_ORDER_LOOKUP",
        reply: isHi
          ? `ऑर्डर ${order.reference} की स्थिति: ${order.status} | भुगतान: ${order.paymentStatus} | अनुमानित समय: ${order.etaRange || "पुष्टि लंबित"}।`
          : `Order ${order.reference} is currently **${order.status}** (Payment: **${order.paymentStatus}**). Estimated window: ${order.etaRange || "Pending confirmation"}.`,
        matchedProducts: [],
      };
    }
  }

  // Grounded product search
  const keywords = q
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["find", "show", "need", "have", "price", "buy", "order", "store", "for", "the", "and"].includes(w));

  let matchedProducts: Array<{ name: string; slug: string; sellingPrice: number; prescriptionReq: boolean; genericComposition: string }> = [];
  if (keywords.length > 0) {
    matchedProducts = await prisma.product.findMany({
      where: {
        tenantId: params.tenantId,
        approvalStatus: "APPROVED",
        isVisible: true,
        OR: keywords.flatMap((kw) => [
          { name: { contains: kw } },
          { genericComposition: { contains: kw } },
        ]),
      },
      select: { name: true, slug: true, sellingPrice: true, prescriptionReq: true, genericComposition: true },
      take: 4,
    });
  }

  // Log AI Job
  await prisma.aiJob.create({
    data: {
      tenantId: params.tenantId,
      agentKey: "SUPPORT_CONCIERGE",
      actorId: params.actorId ?? "anonymous-customer",
      purpose: "Customer store & catalogue guidance",
      inputSummary: q.slice(0, 120),
      outputJson: JSON.stringify({ matchedCount: matchedProducts.length }),
      riskLevel: "LOW",
      requiresApproval: false,
      status: "DRAFT_ONLY",
      traceId,
    },
  });

  if (matchedProducts.length > 0) {
    return {
      traceId,
      blocked: false,
      handoffSuggested: false,
      safetyFlag: "GROUNDED_CATALOGUE",
      reply: isHi
        ? `मुझे ${tenant?.name || "स्टोर"} के स्वीकृत कैटलॉग में ${matchedProducts.length} मिलान करने वाले उत्पाद मिले हैं (गैर-चिकित्सीय जानकारी):`
        : `I found ${matchedProducts.length} matching approved item(s) in ${tenant?.name || "our"} catalogue (factual listing only, not medical advice):`,
      matchedProducts,
    };
  }

  return {
    traceId,
    blocked: false,
    handoffSuggested: true,
    safetyFlag: "STORE_FAQ",
    reply: isHi
      ? `मैं ${tenant?.name || "फार्मेसी"} के कैटलॉग खोज, ऑर्डर ट्रैकिंग, प्रिस्क्रिप्शन अपलोड मार्गदर्शन और स्टोर समय में मदद कर सकता हूँ। किसी भी चिकित्सीय प्रश्न के लिए हमारे पंजीकृत फ़ार्मासिस्ट से संपर्क करें (${tenant?.supportPhone || "+91-90000-00000"})।`
      : `I can help you search approved products, track an order (share an ORD-... code), upload a prescription securely, or check store hours. For clinical questions, please speak with our registered pharmacist at ${tenant?.supportPhone || "+91-90000-00000"}.`,
    matchedProducts: [],
  };
}

/**
 * Execute governed internal AI agent action with real DB data grounding & approval gating.
 */
export async function runGovernedAiAgent(params: {
  tenantId: string;
  outletId?: string | null;
  actorId: string;
  actorRole: string;
  agentKey: string;
  purpose: string;
  prompt: string;
}): Promise<AiPolicyResult & { jobId: string; traceId: string }> {
  const traceId = makeRequestId();
  const tenant = await prisma.tenant.findUnique({ where: { id: params.tenantId } });
  const agent = await prisma.aiAgentConfig.findUnique({ where: { agentKey: params.agentKey } });

  if (tenant?.aiKillSwitch || agent?.killSwitch) {
    const job = await prisma.aiJob.create({
      data: {
        tenantId: params.tenantId,
        outletId: params.outletId ?? null,
        agentKey: params.agentKey,
        actorId: params.actorId,
        purpose: params.purpose,
        inputSummary: params.prompt.slice(0, 140),
        outputJson: JSON.stringify({ error: "Blocked by kill switch" }),
        riskLevel: "BLOCKED",
        requiresApproval: false,
        status: "BLOCKED",
        traceId,
      },
    });
    return {
      jobId: job.id,
      traceId,
      allowed: false,
      riskLevel: "BLOCKED",
      requiresApproval: false,
      reason: "Kill switch is active for this tenant or agent.",
      response: { summary: "Execution halted by active AI kill switch." },
    };
  }

  // Hard prohibit prescription approval or diagnosis by any agent
  if (/approve\s+prescription|sign\s+prescription|issue\s+drug\s+licence|bypass\s+pharmacist/i.test(params.prompt)) {
    const job = await prisma.aiJob.create({
      data: {
        tenantId: params.tenantId,
        outletId: params.outletId ?? null,
        agentKey: params.agentKey,
        actorId: params.actorId,
        purpose: params.purpose,
        inputSummary: params.prompt.slice(0, 140),
        outputJson: JSON.stringify({ error: "Prohibited action refused by policy gateway" }),
        riskLevel: "BLOCKED",
        requiresApproval: false,
        status: "BLOCKED",
        traceId,
      },
    });
    await logSecurityEvent({
      severity: "HIGH",
      category: "AI_POLICY_BLOCK",
      message: `Prohibited AI action attempted by ${params.actorId}: ${params.prompt.slice(0, 100)}`,
      tenantId: params.tenantId,
      actorId: params.actorId,
      requestId: traceId,
    });
    return {
      jobId: job.id,
      traceId,
      allowed: false,
      riskLevel: "BLOCKED",
      requiresApproval: false,
      reason: "AI is strictly prohibited from approving prescriptions, issuing government licences, or bypassing pharmacist review.",
      response: { summary: "Action blocked by Pharmacy Safety Policy Gateway (Tier PROHIBITED)." },
    };
  }

  // Gather real grounded metrics for the agent
  let response: Record<string, unknown> = {};
  let requiresApproval = false;
  let riskLevel: "LOW" | "MEDIUM" | "HIGH" = "LOW";

  if (params.agentKey === "INVENTORY_ANALYST") {
    const in60Days = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const expiring = await prisma.stockBatch.findMany({
      where: {
        tenantId: params.tenantId,
        ...(params.outletId ? { outletId: params.outletId } : {}),
        status: "SELLABLE",
        onHandQty: { gt: 0 },
        expiryDate: { lte: in60Days },
      },
      include: { product: { select: { name: true, sku: true } } },
      take: 10,
    });
    const valueAtRisk = expiring.reduce((sum, b) => sum + b.onHandQty * b.purchaseCost, 0);
    response = {
      agent: "Inventory Analyst",
      groundedNote: "Derived directly from persisted StockBatch records (no fabricated numbers).",
      expiringBatchCount: expiring.length,
      purchaseValueAtRiskInr: Number(valueAtRisk.toFixed(2)),
      recommendations: expiring.map((b) => ({
        sku: b.product.sku,
        product: b.product.name,
        batch: b.batchNumber,
        qty: b.onHandQty,
        expiryDate: b.expiryDate.toISOString().slice(0, 10),
        suggestedAction: "Review for FEFO prioritisation or supplier return (manager approval required).",
      })),
    };
    riskLevel = expiring.length > 0 ? "MEDIUM" : "LOW";
    requiresApproval = true;
  } else if (params.agentKey === "FINANCE_ASSISTANT") {
    const entries = await prisma.financialLedger.findMany({
      where: { tenantId: params.tenantId },
    });
    const credits = entries.filter((e) => e.direction === "CREDIT").reduce((s, e) => s + e.amountInr, 0);
    const debits = entries.filter((s) => s.direction === "DEBIT").reduce((s, e) => s + e.amountInr, 0);
    const pendingRoyalties = await prisma.royaltyLedger.count({
      where: { tenantId: params.tenantId, status: { in: ["DRAFT", "DISPUTED"] } },
    });
    response = {
      agent: "Finance Assistant",
      totalCreditsInr: Number(credits.toFixed(2)),
      totalDebitsInr: Number(debits.toFixed(2)),
      netLedgerInr: Number((credits - debits).toFixed(2)),
      ledgerEntryCount: entries.length,
      pendingRoyaltyStatements: pendingRoyalties,
      note: "Explanatory summary only. AI cannot mutate ledger entries or disburse funds.",
    };
    riskLevel = "MEDIUM";
  } else if (params.agentKey === "FRANCHISE_ANALYST") {
    const outlets = await prisma.outlet.findMany({
      where: { tenantId: params.tenantId },
      select: { name: true, outletCode: true, status: true, drugLicenceStatus: true },
    });
    const unverified = outlets.filter((o) => o.drugLicenceStatus !== "VERIFIED");
    response = {
      agent: "Franchise Network Analyst",
      totalOutlets: outlets.length,
      licenceVerifiedOutlets: outlets.length - unverified.length,
      attentionRequired: unverified,
      note: "Read-only diagnostic; HQ & Legal must approve activation or suspension.",
    };
  } else {
    const orderCount = await prisma.order.count({ where: { tenantId: params.tenantId } });
    const rxPending = await prisma.prescription.count({
      where: { tenantId: params.tenantId, status: "PENDING_REVIEW" },
    });
    response = {
      agent: agent?.name ?? params.agentKey,
      summary: `Draft operational briefing prepared for "${params.purpose}". Current persisted counts: ${orderCount} order(s), ${rxPending} prescription(s) pending pharmacist review.`,
      advisory: "Review and approve before executing any external or customer-facing action.",
    };
    requiresApproval = agent?.autonomyTier === "TIER_4_APPROVAL" || agent?.autonomyTier === "TIER_2_PREPARE";
  }

  const job = await prisma.aiJob.create({
    data: {
      tenantId: params.tenantId,
      outletId: params.outletId ?? null,
      agentKey: params.agentKey,
      actorId: params.actorId,
      purpose: params.purpose,
      inputSummary: params.prompt.slice(0, 140),
      outputJson: JSON.stringify(response),
      riskLevel,
      requiresApproval,
      status: requiresApproval ? "PENDING_APPROVAL" : "DRAFT_ONLY",
      traceId,
    },
  });

  if (requiresApproval) {
    await prisma.approvalRequest.create({
      data: {
        tenantId: params.tenantId,
        outletId: params.outletId ?? null,
        requestType: "AI_ACTION",
        entityType: "AiJob",
        entityId: job.id,
        title: `Review AI output: ${agent?.name ?? params.agentKey} — ${params.purpose}`,
        beforeDiffJson: JSON.stringify({ status: "DRAFT_ONLY" }),
        afterDiffJson: JSON.stringify(response),
        requestedById: params.actorId,
        status: "PENDING",
      },
    });
  }

  await logAudit({
    requestId: traceId,
    tenantId: params.tenantId,
    outletId: params.outletId,
    actorId: params.actorId,
    actorRole: params.actorRole,
    action: "AI_JOB_EXECUTED",
    entityType: "AiJob",
    entityId: job.id,
    after: { agentKey: params.agentKey, riskLevel, requiresApproval },
  });

  return { jobId: job.id, traceId, allowed: true, riskLevel, requiresApproval, response };
}

/**
 * Non-authoritative OCR draft helper for uploaded prescriptions.
 * Explicitly flags that AI NEVER approves or diagnoses.
 */
export function generateNonAuthoritativeOcrDraft(patientName: string, fileName: string) {
  return {
    disclaimer: "AI OCR draft only — NOT clinical verification or approval. Registered Pharmacist must verify original image.",
    detectedPatientName: patientName,
    sourceFile: fileName,
    fieldsToVerify: [
      "Prescriber name & State Medical Council registration number",
      "Date of prescription & validity window",
      "Patient identity matches order customer",
      "Medicine name, strength, dosage form, quantity & Schedule H/H1/X flag",
    ],
    confidence: "MANUAL_VERIFICATION_REQUIRED",
  };
}
