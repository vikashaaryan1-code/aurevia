import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, hasOutletAccess, requireApiAuth } from "@/lib/auth";
import { applyStockMovement } from "@/lib/ledger";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const grnSchema = z.object({
  supplierInvoice: z.string().min(2),
  lines: z.array(
    z.object({
      itemId: z.string(),
      receivedQty: z.number().int().positive(),
      batchNumber: z.string().min(2),
      expiryDate: z.string(),
      unitCost: z.number().positive(),
    })
  ).min(1),
});

/**
 * Atomic Goods Receipt Note (GRN) posting into StockBatch + immutable StockLedger.
 * Blueprint §4.3 step 22.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "INVENTORY_MANAGER"],
    requireMutation: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const po = await prisma.purchaseOrder.findUnique({ where: { id }, include: { items: { include: { product: true } } } });
  if (!po) return apiError("NOT_FOUND", "Purchase Order not found.", 404, undefined, requestId);
  if (!(await assertTenantAccess(auth, po.tenantId, "PurchaseOrder", requestId))) {
    return apiError("FORBIDDEN", "Cross-tenant access denied.", 403, undefined, requestId);
  }
  if (!hasOutletAccess(auth, po.outletId)) {
    return apiError("FORBIDDEN", "You may only receive GRNs for your assigned outlet.", 403, undefined, requestId);
  }
  if (po.status === "RECEIVED" || po.status === "CANCELLED") {
    return apiError("INVALID_PO_STATE", `Purchase Order in status ${po.status} cannot be received.`, 409, undefined, requestId);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = grnSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid GRN data.", 400, undefined, requestId);

  const grnRef = `GRN-${po.poNumber}`;

  const updated = await prisma.$transaction(async (tx) => {
    for (const line of parsed.data.lines) {
      const poItem = po.items.find((i) => i.id === line.itemId);
      if (!poItem) continue;

      const expiryDate = new Date(line.expiryDate);
      if (Number.isNaN(expiryDate.getTime())) {
        throw new Error(`Invalid expiry date "${line.expiryDate}" for batch ${line.batchNumber}.`);
      }
      const isAlreadyExpired = expiryDate <= new Date();

      const existingBatch = await tx.stockBatch.findUnique({
        where: {
          outletId_productId_batchNumber: {
            outletId: po.outletId,
            productId: poItem.productId,
            batchNumber: line.batchNumber.toUpperCase(),
          },
        },
      });
      if (existingBatch && isAlreadyExpired && existingBatch.status === "SELLABLE") {
        throw new Error(`Refusing to add expired stock into existing SELLABLE batch ${existingBatch.batchNumber}.`);
      }

      const batch = existingBatch ?? await tx.stockBatch.create({
        data: {
          tenantId: po.tenantId,
          outletId: po.outletId,
          productId: poItem.productId,
          batchNumber: line.batchNumber.toUpperCase(),
          expiryDate,
          purchaseCost: line.unitCost,
          mrp: poItem.product.mrp,
          onHandQty: 0,
          // Quarantine expired goods automatically so they are NOT sellable (Blueprint §4.3 step 21)
          status: isAlreadyExpired ? "QUARANTINE" : "SELLABLE",
          supplierInvoice: parsed.data.supplierInvoice,
        },
      });

      await applyStockMovement(tx, {
        tenantId: po.tenantId,
        outletId: po.outletId,
        productId: poItem.productId,
        batchId: batch.id,
        eventType: isAlreadyExpired ? "EXPIRY" : "GOODS_RECEIVED",
        quantityDelta: line.receivedQty,
        sourceRef: grnRef,
        reason: `GRN against ${po.poNumber} (Invoice: ${parsed.data.supplierInvoice})${isAlreadyExpired ? " — QUARANTINED (EXPIRED)" : ""}`,
        actorId: auth.userId,
      });

      await tx.purchaseOrderItem.update({
        where: { id: poItem.id },
        data: {
          receivedQty: poItem.receivedQty + line.receivedQty,
          batchNumber: line.batchNumber.toUpperCase(),
          expiryDate,
        },
      });
    }

    return tx.purchaseOrder.update({
      where: { id: po.id },
      data: {
        status: "RECEIVED",
        supplierInvoice: parsed.data.supplierInvoice,
        receivedAt: new Date(),
      },
    });
  });

  await logAudit({
    requestId,
    tenantId: po.tenantId,
    outletId: po.outletId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "GRN_POSTED",
    entityType: "PurchaseOrder",
    entityId: po.id,
    after: { grnRef, supplierInvoice: parsed.data.supplierInvoice },
  });

  return apiOk(updated, 200, requestId);
}
