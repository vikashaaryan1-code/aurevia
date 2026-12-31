import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiOk } from "@/lib/api";

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const outletFilter =
    auth.outletId && !["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "AUDITOR_READONLY", "LEGAL_COMPLIANCE"].includes(auth.role)
      ? auth.outletId
      : req.nextUrl.searchParams.get("outletId") || undefined;

  const [batches, ledger, outlets, transfers] = await Promise.all([
    prisma.stockBatch.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(outletFilter ? { outletId: outletFilter } : {}),
      },
      include: {
        product: { select: { sku: true, name: true, reorderLevel: true, drugSchedule: true, coldChain: true } },
        outlet: { select: { id: true, name: true, outletCode: true } },
      },
      orderBy: [{ expiryDate: "asc" }],
    }),
    prisma.stockLedger.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(outletFilter ? { outletId: outletFilter } : {}),
      },
      include: {
        product: { select: { name: true, sku: true } },
        batch: { select: { batchNumber: true } },
        outlet: { select: { outletCode: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.outlet.findMany({
      where: { tenantId: auth.tenantId },
      select: { id: true, name: true, outletCode: true, city: true },
    }),
    prisma.stockTransfer.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const in60Days = Date.now() + 60 * 24 * 60 * 60 * 1000;
  const expiringCount = batches.filter((b) => b.status === "SELLABLE" && b.onHandQty > 0 && b.expiryDate.getTime() <= in60Days).length;
  const recalledCount = batches.filter((b) => b.status === "RECALLED" || b.status === "QUARANTINE").length;
  const totalValue = batches
    .filter((b) => b.status === "SELLABLE")
    .reduce((sum, b) => sum + b.onHandQty * b.purchaseCost, 0);

  return apiOk({
    summary: {
      totalBatches: batches.length,
      expiringCount,
      recalledCount,
      inventoryCostValueInr: Number(totalValue.toFixed(2)),
    },
    batches,
    ledger,
    outlets,
    transfers,
  });
}
