import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma, withTenantRls } from "@/lib/prisma";
import { hasOutletAccess, requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const tenantWhere = { tenantId: auth.tenantId };
  const outletWhere =
    auth.outletId && !["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "AUDITOR_READONLY", "LEGAL_COMPLIANCE"].includes(auth.role)
      ? { tenantId: auth.tenantId, outletId: auth.outletId }
      : tenantWhere;

  const in60Days = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [
    financialSales,
    totalOrders,
    pendingOrders,
    pendingRx,
    lowStockProducts,
    expiringBatches,
    openTickets,
    recentOrders,
    recentLedger,
    outlets,
  ] = await Promise.all([
    prisma.financialLedger.findMany({
      where: { ...outletWhere, entryType: { in: ["SALE", "POS_SALE"] }, direction: "CREDIT" },
      select: { amountInr: true, taxInr: true, createdAt: true, entryType: true },
    }),
    prisma.order.count({ where: outletWhere }),
    prisma.order.count({ where: { ...outletWhere, status: { in: ["PENDING_REVIEW", "CONFIRMED", "PACKING", "OUT_FOR_DELIVERY"] } } }),
    prisma.prescription.count({ where: { ...outletWhere, status: "PENDING_REVIEW" } }),
    prisma.product.findMany({
      where: tenantWhere,
      select: { id: true, name: true, sku: true, reorderLevel: true, batches: { where: { status: "SELLABLE" }, select: { onHandQty: true, reservedQty: true } } },
    }),
    prisma.stockBatch.findMany({
      where: { ...outletWhere, status: "SELLABLE", onHandQty: { gt: 0 }, expiryDate: { lte: in60Days } },
      include: { product: { select: { name: true, sku: true } } },
      orderBy: { expiryDate: "asc" },
      take: 6,
    }),
    prisma.supportTicket.count({ where: { ...tenantWhere, status: { in: ["NEW", "ASSIGNED", "IN_PROGRESS"] } } }),
    prisma.order.findMany({
      where: outletWhere,
      include: { customer: { select: { name: true } }, outlet: { select: { outletCode: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.financialLedger.findMany({
      where: outletWhere,
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.outlet.findMany({
      where: tenantWhere,
      select: {
        id: true,
        name: true,
        outletCode: true,
        city: true,
        status: true,
        drugLicenceStatus: true,
        drugLicenceExpiry: true,
        isOpen: true,
        operatingHours: true,
        deliveryEnabled: true,
        pickupEnabled: true,
      },
    }),
  ]);

  const totalSalesInr = financialSales.reduce((s, r) => s + r.amountInr, 0);
  const totalTaxInr = financialSales.reduce((s, r) => s + r.taxInr, 0);
  const onlineSalesInr = financialSales.filter((r) => r.entryType === "SALE").reduce((s, r) => s + r.amountInr, 0);
  const posSalesInr = financialSales.filter((r) => r.entryType === "POS_SALE").reduce((s, r) => s + r.amountInr, 0);

  const lowStockItems = lowStockProducts
    .map((p) => {
      const avail = p.batches.reduce((s, b) => s + Math.max(0, b.onHandQty - b.reservedQty), 0);
      return { id: p.id, name: p.name, sku: p.sku, available: avail, reorderLevel: p.reorderLevel };
    })
    .filter((p) => p.available <= p.reorderLevel);

  return apiOk({
    kpis: {
      totalSalesInr: Number(totalSalesInr.toFixed(2)),
      totalTaxInr: Number(totalTaxInr.toFixed(2)),
      onlineSalesInr: Number(onlineSalesInr.toFixed(2)),
      posSalesInr: Number(posSalesInr.toFixed(2)),
      totalOrders,
      pendingOrders,
      pendingRx,
      lowStockCount: lowStockItems.length,
      expiringBatchCount: expiringBatches.length,
      openTickets,
      activeOutlets: outlets.filter((o) => o.status === "ACTIVE").length,
      licenceAlerts: outlets.filter((o) => o.drugLicenceStatus !== "VERIFIED" || (o.drugLicenceExpiry && o.drugLicenceExpiry < in60Days)).length,
    },
    revenueBreakdown: [
      { channel: "Storefront Online", amount: Number(onlineSalesInr.toFixed(2)) },
      { channel: "Counter POS", amount: Number(posSalesInr.toFixed(2)) },
    ],
    lowStockItems: lowStockItems.slice(0, 6),
    expiringBatches,
    recentOrders,
    recentLedger,
    outlets,
  });
}

const outletToggleSchema = z.object({
  outletId: z.string().min(1),
  isOpen: z.boolean().optional(),
  operatingHours: z.string().trim().min(3).max(60).optional(),
  deliveryEnabled: z.boolean().optional(),
  pickupEnabled: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    requireMutation: true,
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "OUTLET_MANAGER"],
  });
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const parsed = outletToggleSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid outlet operational settings.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }

  const d = parsed.data;
  if (!hasOutletAccess(auth, d.outletId)) {
    return apiError("FORBIDDEN", "You do not have permission to manage this outlet.", 403, undefined, requestId);
  }

  const updated = await withTenantRls(auth.tenantId, auth.isPlatform, async (tx) => {
    const existing = await tx.outlet.findFirst({
      where: { id: d.outletId, tenantId: auth.tenantId },
      select: { id: true, isOpen: true, operatingHours: true, deliveryEnabled: true, pickupEnabled: true },
    });
    if (!existing) return null;

    const next = await tx.outlet.update({
      where: { id: existing.id },
      data: {
        ...(typeof d.isOpen === "boolean" ? { isOpen: d.isOpen } : {}),
        ...(d.operatingHours ? { operatingHours: d.operatingHours } : {}),
        ...(typeof d.deliveryEnabled === "boolean" ? { deliveryEnabled: d.deliveryEnabled } : {}),
        ...(typeof d.pickupEnabled === "boolean" ? { pickupEnabled: d.pickupEnabled } : {}),
      },
      select: {
        id: true,
        name: true,
        outletCode: true,
        city: true,
        status: true,
        drugLicenceStatus: true,
        drugLicenceExpiry: true,
        isOpen: true,
        operatingHours: true,
        deliveryEnabled: true,
        pickupEnabled: true,
      },
    });
    return { existing, next };
  });

  if (!updated) {
    return apiError("NOT_FOUND", "Outlet not found.", 404, undefined, requestId);
  }

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    outletId: updated.next.id,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "OUTLET_OPERATIONS_UPDATED",
    entityType: "Outlet",
    entityId: updated.next.id,
    before: updated.existing,
    after: {
      isOpen: updated.next.isOpen,
      operatingHours: updated.next.operatingHours,
      deliveryEnabled: updated.next.deliveryEnabled,
      pickupEnabled: updated.next.pickupEnabled,
    },
  });

  return apiOk(updated.next, 200, requestId);
}
