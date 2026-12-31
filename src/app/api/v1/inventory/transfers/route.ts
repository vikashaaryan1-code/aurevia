import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, hasOutletAccess, requireApiAuth } from "@/lib/auth";
import { applyStockMovement } from "@/lib/ledger";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const transferSchema = z.object({
  batchId: z.string(),
  toOutletId: z.string(),
  quantity: z.number().int().positive(),
  reason: z.string().min(3),
});

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "INVENTORY_MANAGER"],
    requireMutation: true,
  });
  if (error) return error;

  const parsed = transferSchema.safeParse(await req.json());
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid transfer request.", 400, undefined, requestId);

  const srcBatch = await prisma.stockBatch.findUnique({ where: { id: parsed.data.batchId } });
  const toOutlet = await prisma.outlet.findUnique({ where: { id: parsed.data.toOutletId } });
  if (!srcBatch || !toOutlet) return apiError("NOT_FOUND", "Source batch or destination outlet not found.", 404, undefined, requestId);
  if (!(await assertTenantAccess(auth, srcBatch.tenantId, "StockBatch", requestId))) {
    return apiError("FORBIDDEN", "Cross-tenant transfer denied.", 403, undefined, requestId);
  }
  if (!hasOutletAccess(auth, srcBatch.outletId)) {
    return apiError("FORBIDDEN", "You may only initiate transfers out of your assigned outlet.", 403, undefined, requestId);
  }
  if (srcBatch.status !== "SELLABLE" || srcBatch.expiryDate <= new Date()) {
    return apiError(
      "BATCH_NOT_TRANSFERABLE",
      `Cannot transfer batch ${srcBatch.batchNumber} in status ${srcBatch.status} or past expiry.`,
      409,
      undefined,
      requestId
    );
  }
  if (srcBatch.tenantId !== toOutlet.tenantId) {
    return apiError("FORBIDDEN", "Cannot transfer stock across different tenants.", 403, undefined, requestId);
  }
  if (srcBatch.outletId === toOutlet.id) {
    return apiError("INVALID_TRANSFER", "Destination outlet must differ from source outlet.", 400, undefined, requestId);
  }

  const transferCode = generateOpaqueCode("TRF", 3);

  try {
    const result = await prisma.$transaction(async (tx) => {
      await applyStockMovement(tx, {
        tenantId: srcBatch.tenantId,
        outletId: srcBatch.outletId,
        productId: srcBatch.productId,
        batchId: srcBatch.id,
        eventType: "TRANSFER_OUT",
        quantityDelta: -parsed.data.quantity,
        sourceRef: transferCode,
        reason: `Transfer out to ${toOutlet.outletCode}: ${parsed.data.reason}`,
        actorId: auth.userId,
      });

      const destBatch = await tx.stockBatch.upsert({
        where: {
          outletId_productId_batchNumber: {
            outletId: toOutlet.id,
            productId: srcBatch.productId,
            batchNumber: srcBatch.batchNumber,
          },
        },
        update: {},
        create: {
          tenantId: srcBatch.tenantId,
          outletId: toOutlet.id,
          productId: srcBatch.productId,
          batchNumber: srcBatch.batchNumber,
          expiryDate: srcBatch.expiryDate,
          purchaseCost: srcBatch.purchaseCost,
          mrp: srcBatch.mrp,
          rackBin: "TR-IN",
          onHandQty: 0,
          status: srcBatch.status,
        },
      });

      await applyStockMovement(tx, {
        tenantId: srcBatch.tenantId,
        outletId: toOutlet.id,
        productId: srcBatch.productId,
        batchId: destBatch.id,
        eventType: "TRANSFER_IN",
        quantityDelta: parsed.data.quantity,
        sourceRef: transferCode,
        reason: `Transfer in from source batch ${srcBatch.batchNumber}`,
        actorId: auth.userId,
      });

      return tx.stockTransfer.create({
        data: {
          tenantId: srcBatch.tenantId,
          transferCode,
          fromOutletId: srcBatch.outletId,
          toOutletId: toOutlet.id,
          productId: srcBatch.productId,
          batchNumber: srcBatch.batchNumber,
          quantity: parsed.data.quantity,
          status: "COMPLETED",
          reason: parsed.data.reason,
          actorId: auth.userId,
        },
      });
    });

    await logAudit({
      requestId,
      tenantId: srcBatch.tenantId,
      outletId: srcBatch.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "STOCK_TRANSFERRED",
      entityType: "StockTransfer",
      entityId: result.id,
      after: { transferCode, qty: parsed.data.quantity, toOutlet: toOutlet.outletCode },
    });

    return apiOk(result, 201, requestId);
  } catch (err) {
    return apiError("TRANSFER_FAILED", err instanceof Error ? err.message : "Transfer failed", 400, undefined, requestId);
  }
}
