import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

type TxClient = Prisma.TransactionClient;

/**
 * Pick sellable batches for a product at an outlet using FEFO (First-Expiry-First-Out).
 * Excludes QUARANTINE, RECALLED, EXPIRED, and already-expired batches.
 */
export async function findFefoBatches(
  tx: TxClient,
  outletId: string,
  productId: string,
  requiredQty: number
) {
  const now = new Date();
  const batches = await tx.stockBatch.findMany({
    where: {
      outletId,
      productId,
      status: "SELLABLE",
      expiryDate: { gt: now },
    },
    orderBy: { expiryDate: "asc" },
  });

  const allocations: Array<{ batch: (typeof batches)[number]; takeQty: number }> = [];
  let remaining = requiredQty;

  for (const b of batches) {
    const available = b.onHandQty - b.reservedQty - b.damagedQty;
    if (available <= 0) continue;
    const take = Math.min(available, remaining);
    allocations.push({ batch: b, takeQty: take });
    remaining -= take;
    if (remaining <= 0) break;
  }

  return { allocations, shortfall: remaining };
}

/**
 * Atomically record a stock ledger movement and update batch balance inside a Prisma transaction.
 * Never edits stock without an immutable StockLedger row (Blueprint §5.1).
 */
export async function applyStockMovement(
  tx: TxClient,
  params: {
    tenantId: string;
    outletId: string;
    productId: string;
    batchId: string;
    eventType:
      | "GOODS_RECEIVED"
      | "SALE_RESERVED"
      | "SALE_DISPATCHED"
      | "SALE_REVERSED"
      | "CUSTOMER_RETURN"
      | "SUPPLIER_RETURN"
      | "TRANSFER_OUT"
      | "TRANSFER_IN"
      | "DAMAGE"
      | "EXPIRY"
      | "RECALL_HOLD"
      | "COUNT_ADJUSTMENT";
    quantityDelta: number; // positive adds to onHand, negative subtracts from onHand (for reservation pass 0 and update reservedDelta)
    reservedDelta?: number;
    damagedDelta?: number;
    sourceRef: string;
    reason: string;
    actorId: string;
  }
) {
  const batch = await tx.stockBatch.findUnique({ where: { id: params.batchId } });
  if (!batch) throw new Error(`Batch ${params.batchId} not found`);

  const newOnHand = batch.onHandQty + params.quantityDelta;
  const newReserved = Math.max(0, batch.reservedQty + (params.reservedDelta ?? 0));
  const newDamaged = Math.max(0, batch.damagedQty + (params.damagedDelta ?? 0));

  if (newOnHand < 0) {
    throw new Error(`Insufficient stock in batch ${batch.batchNumber}. Available: ${batch.onHandQty}`);
  }

  const updated = await tx.stockBatch.update({
    where: { id: params.batchId },
    data: {
      onHandQty: newOnHand,
      reservedQty: newReserved,
      damagedQty: newDamaged,
      ...(params.eventType === "RECALL_HOLD" ? { status: "RECALLED" } : {}),
      ...(params.eventType === "EXPIRY" && newOnHand === 0 ? { status: "EXPIRED" } : {}),
    },
  });

  const ledger = await tx.stockLedger.create({
    data: {
      tenantId: params.tenantId,
      outletId: params.outletId,
      productId: params.productId,
      batchId: params.batchId,
      eventType: params.eventType,
      quantityDelta: params.quantityDelta,
      balanceAfter: updated.onHandQty,
      sourceRef: params.sourceRef,
      reason: params.reason,
      actorId: params.actorId,
    },
  });

  return { batch: updated, ledger };
}

/**
 * Post an immutable entry to FinancialLedger (never overwrite posted entries).
 */
export async function postFinancialLedger(
  tx: TxClient,
  params: {
    tenantId: string;
    outletId?: string | null;
    entryType:
      | "SALE"
      | "REFUND"
      | "POS_SALE"
      | "ROYALTY_ACCRUAL"
      | "ROYALTY_REVERSAL"
      | "COMMISSION"
      | "SETTLEMENT"
      | "SUBSCRIPTION_PAYMENT"
      | "ADJUSTMENT";
    direction: "CREDIT" | "DEBIT";
    amountInr: number;
    taxInr?: number;
    sourceType: string;
    sourceRef: string;
    description: string;
    actorId: string;
  }
) {
  return tx.financialLedger.create({
    data: {
      tenantId: params.tenantId,
      outletId: params.outletId ?? null,
      entryType: params.entryType,
      direction: params.direction,
      amountInr: Number(params.amountInr.toFixed(2)),
      taxInr: Number((params.taxInr ?? 0).toFixed(2)),
      sourceType: params.sourceType,
      sourceRef: params.sourceRef,
      description: params.description,
      actorId: params.actorId,
    },
  });
}

/**
 * Compute sellable stock for a single product across an outlet (or all active outlets of a tenant).
 */
export async function getSellableStockMap(tenantId: string, outletId?: string) {
  const now = new Date();
  const batches = await prisma.stockBatch.findMany({
    where: {
      tenantId,
      ...(outletId ? { outletId } : {}),
      status: "SELLABLE",
      expiryDate: { gt: now },
    },
    select: {
      productId: true,
      onHandQty: true,
      reservedQty: true,
      damagedQty: true,
      expiryDate: true,
    },
  });

  const map = new Map<string, { available: number; earliestExpiry: Date | null }>();
  for (const b of batches) {
    const avail = Math.max(0, b.onHandQty - b.reservedQty - b.damagedQty);
    const prev = map.get(b.productId);
    if (!prev) {
      map.set(b.productId, { available: avail, earliestExpiry: avail > 0 ? b.expiryDate : null });
    } else {
      const earliest =
        avail > 0 && (!prev.earliestExpiry || b.expiryDate < prev.earliestExpiry)
          ? b.expiryDate
          : prev.earliestExpiry;
      map.set(b.productId, { available: prev.available + avail, earliestExpiry: earliest });
    }
  }
  return map;
}
