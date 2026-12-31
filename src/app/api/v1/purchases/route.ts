import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasOutletAccess, requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const poSchema = z.object({
  supplierId: z.string(),
  outletId: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(z.object({ productId: z.string(), orderedQty: z.number().int().positive(), unitCost: z.number().positive() })).min(1),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const [suppliers, purchaseOrders, products, outlets] = await Promise.all([
    prisma.supplier.findMany({ where: { tenantId: auth.tenantId }, orderBy: { name: "asc" } }),
    prisma.purchaseOrder.findMany({
      where: { tenantId: auth.tenantId },
      include: {
        supplier: { select: { name: true, code: true } },
        outlet: { select: { name: true, outletCode: true } },
        items: { include: { product: { select: { name: true, sku: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      where: { tenantId: auth.tenantId },
      select: { id: true, sku: true, name: true, mrp: true, sellingPrice: true },
      orderBy: { name: "asc" },
    }),
    prisma.outlet.findMany({
      where: { tenantId: auth.tenantId },
      select: { id: true, name: true, outletCode: true },
    }),
  ]);

  return apiOk({ suppliers, purchaseOrders, products, outlets });
}

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "INVENTORY_MANAGER"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = poSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid Purchase Order payload.", 400, undefined, requestId);

  const outletId = parsed.data.outletId || auth.outletId;
  if (!outletId) return apiError("OUTLET_REQUIRED", "Select an outlet for this PO.", 400, undefined, requestId);

  const [outlet, supplier, validProducts] = await Promise.all([
    prisma.outlet.findFirst({ where: { id: outletId, tenantId: auth.tenantId }, select: { id: true } }),
    prisma.supplier.findFirst({ where: { id: parsed.data.supplierId, tenantId: auth.tenantId }, select: { id: true } }),
    prisma.product.findMany({ where: { id: { in: parsed.data.items.map((i) => i.productId) }, tenantId: auth.tenantId }, select: { id: true } }),
  ]);
  if (!outlet || !hasOutletAccess(auth, outletId)) {
    return apiError("FORBIDDEN", "Outlet is not accessible under your tenant or staff scope.", 403, undefined, requestId);
  }
  if (!supplier) {
    return apiError("FORBIDDEN", "Supplier does not belong to your tenant.", 403, undefined, requestId);
  }
  if (validProducts.length !== new Set(parsed.data.items.map((i) => i.productId)).size) {
    return apiError("FORBIDDEN", "One or more products do not belong to your tenant.", 403, undefined, requestId);
  }

  const totalAmount = parsed.data.items.reduce((sum, i) => sum + i.orderedQty * i.unitCost, 0);
  const poNumber = generateOpaqueCode("PO-2026", 3);

  const po = await prisma.purchaseOrder.create({
    data: {
      tenantId: auth.tenantId,
      outletId,
      supplierId: parsed.data.supplierId,
      poNumber,
      status: "APPROVED",
      totalAmount: Number(totalAmount.toFixed(2)),
      notes: parsed.data.notes ?? null,
      createdById: auth.userId,
      items: { create: parsed.data.items },
    },
    include: { items: true },
  });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    outletId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "PO_CREATED",
    entityType: "PurchaseOrder",
    entityId: po.id,
    after: { poNumber, totalAmount: po.totalAmount },
  });

  return apiOk(po, 201, requestId);
}
