import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, hasOutletAccess, requireApiAuth } from "@/lib/auth";
import { applyStockMovement, postFinancialLedger } from "@/lib/ledger";
import { generateOtp, maskCustomerName, maskPhone } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const transitionSchema = z.object({
  action: z.enum([
    "CONFIRM",
    "PACK",
    "READY_FOR_PICKUP",
    "DISPATCH",
    "MARK_PAID",
    "COMPLETE",
    "CANCEL",
    "REFUND",
  ]),
  reason: z.string().optional(),
  riderId: z.string().optional(),
  paymentRef: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "OUTLET_MANAGER", "REGISTERED_PHARMACIST", "CASHIER_POS", "INVENTORY_MANAGER"],
    requireMutation: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, customer: true, deliveryJob: true },
  });
  if (!order) return apiError("NOT_FOUND", "Order not found.", 404, undefined, requestId);
  if (!(await assertTenantAccess(auth, order.tenantId, "Order", requestId))) {
    return apiError("FORBIDDEN", "Cross-tenant access denied.", 403, undefined, requestId);
  }
  if (!hasOutletAccess(auth, order.outletId)) {
    return apiError("FORBIDDEN", "Staff may only transition orders belonging to their assigned outlet.", 403, undefined, requestId);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = transitionSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid transition action.", 400, undefined, requestId);

  const { action, reason, riderId, paymentRef } = parsed.data;

  // CRITICAL PHARMACY SAFETY GATE (Blueprint §4.2, v3.0 §5.1, v4.0 §10)
  // Cannot pack, dispatch, or complete a prescription-required order before pharmacist approval!
  if (
    ["CONFIRM", "PACK", "READY_FOR_PICKUP", "DISPATCH", "COMPLETE"].includes(action) &&
    order.requiresPrescription &&
    order.prescriptionStatus !== "APPROVED"
  ) {
    return apiError(
      "RX_GATE_BLOCKED",
      "Cannot pack, dispatch, or fulfil a prescription-required order until an authorised Verified Registered Pharmacist approves the prescription.",
      409,
      undefined,
      requestId
    );
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (action === "MARK_PAID") {
        if (order.paymentStatus === "PAID") {
          throw new Error("Order is already marked PAID (duplicate ledger posting blocked).");
        }
        if (order.paymentStatus === "REFUNDED") {
          throw new Error("Cannot mark a refunded order as PAID.");
        }
        if (order.status === "CANCELLED" || order.status === "REJECTED") {
          throw new Error(`Cannot mark a ${order.status} order as PAID.`);
        }
        const res = await tx.order.update({
          where: { id: order.id },
          data: { paymentStatus: "PAID", paymentRef: paymentRef || `PAY_${Date.now()}` },
        });
        await postFinancialLedger(tx, {
          tenantId: order.tenantId,
          outletId: order.outletId,
          entryType: "SALE",
          direction: "CREDIT",
          amountInr: order.totalAmount,
          taxInr: order.taxAmount,
          sourceType: "ORDER",
          sourceRef: order.reference,
          description: `Payment verified for order ${order.reference} (${order.paymentMethod})`,
          actorId: auth.userId,
        });
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            eventType: "PAYMENT_VERIFIED",
            fromState: order.paymentStatus,
            toState: "PAID",
            note: `Payment recorded (${paymentRef || order.paymentMethod})`,
            actorId: auth.userId,
            actorRole: auth.role,
          },
        });
        return res;
      }

      if (action === "REFUND") {
        if (!["OUTLET_MANAGER", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE"].includes(auth.role)) {
          throw new Error("Only Manager, HQ Admin, or Finance may issue order refunds.");
        }
        if (order.paymentStatus !== "PAID" && order.paymentStatus !== "PARTIALLY_REFUNDED") {
          throw new Error(`Cannot refund an order in payment status ${order.paymentStatus}.`);
        }
        if (!reason) throw new Error("Mandatory reason required for refund.");
        const res = await tx.order.update({
          where: { id: order.id },
          data: { paymentStatus: "REFUNDED" },
        });
        await postFinancialLedger(tx, {
          tenantId: order.tenantId,
          outletId: order.outletId,
          entryType: "REFUND",
          direction: "DEBIT",
          amountInr: order.totalAmount,
          taxInr: order.taxAmount,
          sourceType: "ORDER",
          sourceRef: order.reference,
          description: `Refund reversal for ${order.reference}: ${reason}`,
          actorId: auth.userId,
        });
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            eventType: "REFUND_ISSUED",
            fromState: order.paymentStatus,
            toState: "REFUNDED",
            note: reason,
            actorId: auth.userId,
            actorRole: auth.role,
          },
        });
        return res;
      }

      if (action === "CANCEL") {
        if (order.status === "CANCELLED") {
          throw new Error("Order is already cancelled (duplicate stock reversal blocked).");
        }
        if (order.status === "COMPLETED" || order.status === "OUT_FOR_DELIVERY") {
          throw new Error(`Orders in ${order.status} state cannot be cancelled — initiate a return/refund workflow instead.`);
        }
        const res = await tx.order.update({
          where: { id: order.id },
          data: { status: "CANCELLED", cancelReason: reason || "Cancelled by staff" },
        });
        // Reverse stock reservation in immutable ledger
        for (const item of order.items) {
          if (item.allocatedBatchId) {
            await applyStockMovement(tx, {
              tenantId: order.tenantId,
              outletId: order.outletId,
              productId: item.productId,
              batchId: item.allocatedBatchId,
              eventType: "SALE_REVERSED",
              quantityDelta: 0,
              reservedDelta: -item.quantity,
              sourceRef: order.reference,
              reason: `Reservation released on cancel: ${reason || "Cancelled"}`,
              actorId: auth.userId,
            });
          }
        }
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            eventType: "CANCELLED",
            fromState: order.status,
            toState: "CANCELLED",
            note: reason || "Cancelled by staff",
            actorId: auth.userId,
            actorRole: auth.role,
          },
        });
        return res;
      }

      let targetStatus = order.status;
      if (["CANCELLED", "COMPLETED", "REJECTED"].includes(order.status)) {
        throw new Error(`Cannot run ${action} on an order already in terminal state ${order.status}.`);
      }
      if (action === "CONFIRM") targetStatus = "CONFIRMED";
      if (action === "PACK") targetStatus = "PACKING";
      if (action === "READY_FOR_PICKUP") targetStatus = "READY_FOR_PICKUP";
      if (action === "DISPATCH") targetStatus = "OUT_FOR_DELIVERY";
      if (action === "COMPLETE") targetStatus = "COMPLETED";

      if (action === "COMPLETE" && order.fulfilmentType === "PICKUP") {
        // Ensure reserved stock is deducted on pickup completion
        for (const item of order.items) {
          if (item.allocatedBatchId) {
            await applyStockMovement(tx, {
              tenantId: order.tenantId,
              outletId: order.outletId,
              productId: item.productId,
              batchId: item.allocatedBatchId,
              eventType: "SALE_DISPATCHED",
              quantityDelta: -item.quantity,
              reservedDelta: -item.quantity,
              sourceRef: order.reference,
              reason: `Pickup handed over for ${order.reference}`,
              actorId: auth.userId,
            });
          }
        }
      }

      if (action === "DISPATCH") {
        if (order.status === "OUT_FOR_DELIVERY" || order.status === "COMPLETED") {
          throw new Error(`Order is already ${order.status}.`);
        }
      }

      if (action === "DISPATCH" && order.fulfilmentType === "DELIVERY" && !order.deliveryJob) {
        // Assign specified or first available verified ON-SHIFT rider
        const eligibleRider = riderId
          ? await tx.rider.findFirst({ where: { id: riderId, tenantId: order.tenantId, licenceStatus: "VERIFIED", isOnShift: true } })
          : await tx.rider.findFirst({ where: { tenantId: order.tenantId, outletId: order.outletId, isOnShift: true, isAvailable: true, licenceStatus: "VERIFIED" } });

        await tx.deliveryJob.create({
          data: {
            tenantId: order.tenantId,
            outletId: order.outletId,
            orderId: order.id,
            riderId: eligibleRider?.id ?? null,
            status: eligibleRider ? "OFFERED" : "UNASSIGNED",
            maskedCustomerName: maskCustomerName(order.customer.name),
            maskedPhone: maskPhone(order.customer.phone),
            deliveryZone: order.deliveryPincode || "LOCAL",
            addressSummary: order.deliveryAddress || "See outlet dispatch sheet",
            deliveryOtp: generateOtp(),
            pickupScanCode: `SEAL-${order.reference.slice(-6)}`,
            codAmountToCollect: order.paymentMethod === "COD" && order.paymentStatus !== "PAID" ? order.totalAmount : 0,
          },
        });

        // Deduct reserved stock as SALE_DISPATCHED
        for (const item of order.items) {
          if (item.allocatedBatchId) {
            await applyStockMovement(tx, {
              tenantId: order.tenantId,
              outletId: order.outletId,
              productId: item.productId,
              batchId: item.allocatedBatchId,
              eventType: "SALE_DISPATCHED",
              quantityDelta: -item.quantity,
              reservedDelta: -item.quantity,
              sourceRef: order.reference,
              reason: `Dispatched order ${order.reference}`,
              actorId: auth.userId,
            });
          }
        }
      }

      const res = await tx.order.update({
        where: { id: order.id },
        data: { status: targetStatus },
      });

      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          eventType: action,
          fromState: order.status,
          toState: targetStatus,
          note: reason || `Order transitioned to ${targetStatus}`,
          actorId: auth.userId,
          actorRole: auth.role,
        },
      });

      return res;
    });

    await logAudit({
      requestId,
      tenantId: order.tenantId,
      outletId: order.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `ORDER_${action}`,
      entityType: "Order",
      entityId: order.id,
      reason,
      before: { status: order.status, paymentStatus: order.paymentStatus },
      after: { status: updated.status, paymentStatus: updated.paymentStatus },
    });

    return apiOk(updated, 200, requestId);
  } catch (err) {
    return apiError("TRANSITION_FAILED", err instanceof Error ? err.message : "Could not update order.", 400, undefined, requestId);
  }
}
