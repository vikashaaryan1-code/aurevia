import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, hasOutletAccess, requireApiAuth } from "@/lib/auth";
import { applyStockMovement, postFinancialLedger } from "@/lib/ledger";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const voidSchema = z.object({ reason: z.string().min(4) });

/**
 * Reverses a posted POS sale by creating immutable reversing ledger entries (never deletes original sale).
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["OUTLET_MANAGER", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"],
    requireMutation: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const sale = await prisma.posSale.findUnique({ where: { id }, include: { items: true } });
  if (!sale) return apiError("NOT_FOUND", "POS sale not found.", 404, undefined, requestId);
  if (!(await assertTenantAccess(auth, sale.tenantId, "PosSale", requestId))) {
    return apiError("FORBIDDEN", "Cross-tenant access denied.", 403, undefined, requestId);
  }
  if (!hasOutletAccess(auth, sale.outletId)) {
    return apiError("FORBIDDEN", "You may only void POS sales from your assigned outlet.", 403, undefined, requestId);
  }
  if (sale.paymentStatus === "VOIDED") {
    return apiError("ALREADY_VOIDED", "Invoice already reversed.", 409, undefined, requestId);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = voidSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Mandatory void reason required.", 400, undefined, requestId);

  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.posSale.update({
      where: { id: sale.id },
      data: { paymentStatus: "VOIDED", voidReason: parsed.data.reason },
    });

    for (const item of sale.items) {
      await applyStockMovement(tx, {
        tenantId: sale.tenantId,
        outletId: sale.outletId,
        productId: item.productId,
        batchId: item.batchId,
        eventType: "CUSTOMER_RETURN",
        quantityDelta: item.quantity,
        sourceRef: `VOID-${sale.invoiceNumber}`,
        reason: `POS return/void: ${parsed.data.reason}`,
        actorId: auth.userId,
      });
    }

    await postFinancialLedger(tx, {
      tenantId: sale.tenantId,
      outletId: sale.outletId,
      entryType: "REFUND",
      direction: "DEBIT",
      amountInr: sale.totalAmount,
      taxInr: sale.taxAmount,
      sourceType: "POS_SALE",
      sourceRef: `VOID-${sale.invoiceNumber}`,
      description: `Reversal of POS sale ${sale.invoiceNumber}: ${parsed.data.reason}`,
      actorId: auth.userId,
    });

    return res;
  });

  await logAudit({
    requestId,
    tenantId: sale.tenantId,
    outletId: sale.outletId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "POS_SALE_VOIDED",
    entityType: "PosSale",
    entityId: sale.id,
    reason: parsed.data.reason,
  });

  return apiOk(updated, 200, requestId);
}
