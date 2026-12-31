import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, hasOutletAccess, requireApiAuth } from "@/lib/auth";
import { applyStockMovement } from "@/lib/ledger";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const adjustSchema = z.object({
  batchId: z.string(),
  eventType: z.enum(["DAMAGE", "EXPIRY", "RECALL_HOLD", "COUNT_ADJUSTMENT", "SUPPLIER_RETURN"]),
  quantityDelta: z.number().int(),
  reason: z.string().min(4, "Reason is mandatory for stock adjustments"),
});

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "INVENTORY_MANAGER", "REGISTERED_PHARMACIST"],
    requireMutation: true,
  });
  if (error) return error;

  const parsed = adjustSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Provide valid batchId, eventType, quantityDelta, and mandatory reason.", 400, undefined, requestId);
  }

  const batch = await prisma.stockBatch.findUnique({ where: { id: parsed.data.batchId } });
  if (!batch) return apiError("NOT_FOUND", "Stock batch not found.", 404, undefined, requestId);
  if (!(await assertTenantAccess(auth, batch.tenantId, "StockBatch", requestId))) {
    return apiError("FORBIDDEN", "Cross-tenant access denied.", 403, undefined, requestId);
  }
  if (!hasOutletAccess(auth, batch.outletId)) {
    return apiError("FORBIDDEN", "You may only adjust stock batches for your assigned outlet.", 403, undefined, requestId);
  }

  try {
    const res = await prisma.$transaction(async (tx) => {
      return applyStockMovement(tx, {
        tenantId: batch.tenantId,
        outletId: batch.outletId,
        productId: batch.productId,
        batchId: batch.id,
        eventType: parsed.data.eventType,
        quantityDelta: parsed.data.eventType === "RECALL_HOLD" ? 0 : parsed.data.quantityDelta,
        sourceRef: `ADJ-${Date.now().toString().slice(-6)}`,
        reason: parsed.data.reason,
        actorId: auth.userId,
      });
    });

    await logAudit({
      requestId,
      tenantId: batch.tenantId,
      outletId: batch.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `STOCK_${parsed.data.eventType}`,
      entityType: "StockBatch",
      entityId: batch.id,
      reason: parsed.data.reason,
      before: { onHandQty: batch.onHandQty, status: batch.status },
      after: { onHandQty: res.batch.onHandQty, status: res.batch.status },
    });

    return apiOk(res, 200, requestId);
  } catch (err) {
    return apiError("ADJUST_FAILED", err instanceof Error ? err.message : "Adjustment failed", 400, undefined, requestId);
  }
}
