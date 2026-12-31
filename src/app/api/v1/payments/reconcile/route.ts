import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const actionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("RUN_RECONCILIATION") }),
  z.object({
    kind: z.literal("INITIATE_REFUND"),
    transactionId: z.string().min(1),
    refundAmountInr: z.number().positive(),
    reason: z.string().min(4).max(200),
  }),
  z.object({
    kind: z.literal("TEST_GATEWAY_SANDBOX"),
    gatewayId: z.string().min(1),
  }),
]);

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "BRAND_HQ_ADMIN", "AUDITOR_READONLY"],
  });
  if (error) return error;

  const isGlobal = ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "AUDITOR_READONLY"].includes(auth.role);
  const whereScope = isGlobal ? {} : { tenantId: auth.tenantId };

  const transactions = await prisma.paymentTransaction.findMany({
    where: whereScope,
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const summary = {
    total: transactions.length,
    paid: transactions.filter((t) => t.status === "PAID").length,
    pending: transactions.filter((t) => ["PENDING", "QR_GENERATED", "INITIATED"].includes(t.status)).length,
    matched: transactions.filter((t) => t.reconciliationStatus === "MATCHED").length,
    needsAttention: transactions.filter((t) => ["MISMATCH", "RECONCILIATION_REQUIRED"].includes(t.reconciliationStatus)).length,
    totalRefundedInr: Number(transactions.reduce((s, t) => s + t.refundedAmountInr, 0).toFixed(2)),
  };

  return apiOk({ transactions, summary });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "BRAND_HQ_ADMIN"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const parsed = actionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid reconciliation/refund payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }

  if (parsed.data.kind === "RUN_RECONCILIATION") {
    const txs = await prisma.paymentTransaction.findMany({
      where: auth.role === "PLATFORM_SUPER_ADMIN" || auth.role === "PLATFORM_FINANCE" ? {} : { tenantId: auth.tenantId },
      take: 100,
    });
    let matchedCount = 0;
    let flaggedCount = 0;

    for (const tx of txs) {
      if (tx.status === "PAID") {
        const ledger = await prisma.financialLedger.findFirst({
          where: { tenantId: tx.tenantId, sourceType: tx.gatewayProvider, amountInr: tx.totalInr },
        });
        const nextRec = ledger ? "MATCHED" : "RECONCILIATION_REQUIRED";
        if (nextRec === "MATCHED") matchedCount++;
        else flaggedCount++;
        await prisma.paymentTransaction.update({
          where: { id: tx.id },
          data: { reconciliationStatus: nextRec },
        });
      }
    }

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "PAYMENT_RECONCILIATION_RUN",
      entityType: "PaymentTransaction",
      entityId: "BATCH",
      after: { matchedCount, flaggedCount },
    });

    return apiOk({ matchedCount, flaggedCount }, 200, requestId);
  }

  if (parsed.data.kind === "INITIATE_REFUND") {
    const refundReq = parsed.data;
    const tx = await prisma.paymentTransaction.findUnique({ where: { id: refundReq.transactionId } });
    if (!tx) return apiError("NOT_FOUND", "Transaction not found.", 404, undefined, requestId);
    if (tx.status !== "PAID" && tx.status !== "PARTIALLY_REFUNDED") {
      return apiError("INVALID_STATE", "Only PAID transactions can be refunded.", 400, undefined, requestId);
    }
    const maxRemaining = Number((tx.totalInr - tx.refundedAmountInr).toFixed(2));
    if (refundReq.refundAmountInr > maxRemaining) {
      return apiError("REFUND_EXCEEDS_PAID", `Maximum refundable amount is ₹${maxRemaining}.`, 400, undefined, requestId);
    }

    const newRefunded = Number((tx.refundedAmountInr + refundReq.refundAmountInr).toFixed(2));
    const nextStatus = newRefunded >= tx.totalInr ? "REFUNDED" : "PARTIALLY_REFUNDED";
    const refundRef = generateOpaqueCode("RFD", 4);

    const updated = await prisma.$transaction(async (db) => {
      const rec = await db.paymentTransaction.update({
        where: { id: tx.id },
        data: {
          refundedAmountInr: newRefunded,
          status: nextStatus,
          settlementRef: refundRef,
        },
      });
      await db.financialLedger.create({
        data: {
          tenantId: tx.tenantId,
          entryType: "REFUND",
          direction: "DEBIT",
          amountInr: refundReq.refundAmountInr,
          taxInr: 0,
          sourceType: tx.gatewayProvider,
          sourceRef: refundRef,
          description: `Controlled refund (${nextStatus}) for ${tx.gatewayOrderRef}: ${refundReq.reason}`,
          actorId: auth.userId,
          status: "POSTED",
        },
      });
      return rec;
    });

    await logAudit({
      requestId,
      tenantId: tx.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `PAYMENT_${nextStatus}`,
      entityType: "PaymentTransaction",
      entityId: tx.id,
      reason: refundReq.reason,
      after: { refundRef, refundAmountInr: refundReq.refundAmountInr },
    });

    return apiOk({ transaction: updated, refundRef }, 200, requestId);
  }

  // TEST_GATEWAY_SANDBOX
  const gw = await prisma.paymentGatewayConfig.findFirst({
    where: { id: parsed.data.gatewayId, OR: [{ tenantId: null }, { tenantId: auth.tenantId }] },
  });
  if (!gw) return apiError("NOT_FOUND", "Gateway config not found.", 404, undefined, requestId);

  const hasKey = Boolean(gw.apiKeyId || gw.upiVpa);
  const testStatus = hasKey ? "SANDBOX_CONFIG_OK" : "MISSING_API_KEY";
  const updatedGw = await prisma.paymentGatewayConfig.update({
    where: { id: gw.id },
    data: { lastTestedAt: new Date(), lastTestStatus: testStatus },
  });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "GATEWAY_SANDBOX_TEST",
    entityType: "PaymentGatewayConfig",
    entityId: gw.id,
    after: { provider: gw.provider, testStatus },
  });

  return apiOk({ gateway: updatedGw, testStatus }, 200, requestId);
}
