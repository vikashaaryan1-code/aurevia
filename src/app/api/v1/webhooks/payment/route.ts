import { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { postFinancialLedger } from "@/lib/ledger";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit, logSecurityEvent } from "@/lib/audit";

const webhookSchema = z.object({
  event: z.enum(["payment.captured", "payment.failed"]),
  orderReference: z.string().min(3),
  paymentRef: z.string().min(3),
  amountInr: z.number().positive(),
});

function getWebhookSecret(): string | null {
  const env = process.env.PAYMENT_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET;
  if (env) return env;
  if (process.env.APP_MODE === "PRODUCTION") return null;
  return "demo-webhook-secret-change-in-production";
}

function verifySignature(rawBody: string, signatureHex: string, secret: string): boolean {
  if (!signatureHex) return false;
  try {
    const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
    const sigBuf = Buffer.from(signatureHex, "hex");
    const expBuf = Buffer.from(expected, "hex");
    return sigBuf.length === expBuf.length && timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}

/**
 * Signed, idempotent Payment Gateway Webhook handler (Blueprint §6, §9).
 * Verifies HMAC-SHA256 `x-webhook-signature` header over the exact raw request body.
 */
export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const secret = getWebhookSecret();
  if (!secret) {
    return apiError("WEBHOOK_NOT_CONFIGURED", "Payment webhook secret is not configured in PRODUCTION.", 503, undefined, requestId);
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-webhook-signature") || "";
  if (!verifySignature(rawBody, signature, secret)) {
    await logSecurityEvent({
      severity: "HIGH",
      category: "AUTH_FAILURE",
      message: "Invalid HMAC signature on payment gateway webhook.",
      requestId,
    });
    return apiError("INVALID_SIGNATURE", "Webhook signature verification failed.", 401, undefined, requestId);
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawBody);
  } catch {
    return apiError("INVALID_JSON", "Malformed webhook JSON body.", 400, undefined, requestId);
  }

  const parsed = webhookSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid payment webhook payload.", 400, undefined, requestId);
  }

  const { event, orderReference, paymentRef, amountInr } = parsed.data;
  const order = await prisma.order.findUnique({ where: { reference: orderReference.toUpperCase() } });
  if (!order) return apiError("ORDER_NOT_FOUND", `Order ${orderReference} not found.`, 404, undefined, requestId);

  // Idempotent guard: ignore duplicate captured webhook for an already PAID order
  if (event === "payment.captured" && order.paymentStatus === "PAID") {
    return apiOk({ deduplicated: true, orderReference: order.reference, paymentStatus: order.paymentStatus }, 200, requestId);
  }

  if (event === "payment.captured") {
    // Verify captured amount matches server-computed order total within ₹0.50 rounding tolerance
    if (Math.abs(amountInr - order.totalAmount) > 0.5) {
      await logSecurityEvent({
        severity: "HIGH",
        category: "AUTH_FAILURE",
        message: `Payment amount mismatch for ${order.reference}: expected ${order.totalAmount}, got ${amountInr}`,
        tenantId: order.tenantId,
        requestId,
      });
      return apiError("AMOUNT_MISMATCH", "Captured amount does not match server order total.", 409, undefined, requestId);
    }

    const result = await prisma.$transaction(async (tx) => {
      // Atomic idempotency guard inside transaction prevents concurrent double-credit
      const claim = await tx.order.updateMany({
        where: { id: order.id, paymentStatus: { not: "PAID" } },
        data: { paymentStatus: "PAID", paymentRef },
      });
      if (claim.count === 0) {
        return { deduplicated: true };
      }
      await postFinancialLedger(tx, {
        tenantId: order.tenantId,
        outletId: order.outletId,
        entryType: "SALE",
        direction: "CREDIT",
        amountInr: order.totalAmount,
        taxInr: order.taxAmount,
        sourceType: "ORDER",
        sourceRef: order.reference,
        description: `Payment gateway webhook captured (${paymentRef})`,
        actorId: "PAYMENT_WEBHOOK",
      });
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          eventType: "PAYMENT_WEBHOOK_CAPTURED",
          fromState: order.paymentStatus,
          toState: "PAID",
          note: `Verified webhook capture ref: ${paymentRef}`,
          actorId: "PAYMENT_WEBHOOK",
          actorRole: "SYSTEM",
        },
      });
      return { deduplicated: false };
    });

    if (result.deduplicated) {
      return apiOk({ deduplicated: true, orderReference: order.reference, paymentStatus: "PAID" }, 200, requestId);
    }

    await logAudit({
      requestId,
      tenantId: order.tenantId,
      outletId: order.outletId,
      action: "PAYMENT_WEBHOOK_CAPTURED",
      entityType: "Order",
      entityId: order.id,
      after: { paymentRef, amountInr },
    });

    return apiOk({ processed: true, orderReference: order.reference, paymentStatus: "PAID" }, 200, requestId);
  }

  // payment.failed
  await prisma.order.update({
    where: { id: order.id },
    data: { paymentStatus: "FAILED", paymentRef },
  });
  await prisma.orderEvent.create({
    data: {
      orderId: order.id,
      eventType: "PAYMENT_WEBHOOK_FAILED",
      fromState: order.paymentStatus,
      toState: "FAILED",
      note: `Payment failed (${paymentRef})`,
      actorId: "PAYMENT_WEBHOOK",
      actorRole: "SYSTEM",
    },
  });

  return apiOk({ processed: true, orderReference: order.reference, paymentStatus: "FAILED" }, 200, requestId);
}
