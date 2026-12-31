import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasOutletAccess, requireApiAuth, verifyPharmacistCouncilStatus } from "@/lib/auth";
import { applyStockMovement, findFefoBatches, postFinancialLedger } from "@/lib/ledger";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const posSaleSchema = z.object({
  idempotencyKey: z.string().optional(),
  outletId: z.string().optional(),
  customerName: z.string().default("Walk-in Customer"),
  customerPhone: z.string().optional(),
  discountPercent: z.number().min(0).max(20).default(0),
  discountReason: z.string().optional(),
  paymentMethod: z.enum(["CASH", "UPI", "CARD"]).default("CASH"),
  items: z.array(z.object({ productId: z.string(), quantity: z.number().int().positive() })).min(1),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const sales = await prisma.posSale.findMany({
    where: {
      tenantId: auth.tenantId,
      ...(auth.outletId && !["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "AUDITOR_READONLY"].includes(auth.role)
        ? { outletId: auth.outletId }
        : {}),
    },
    include: { items: true, outlet: { select: { name: true, outletCode: true, gstNumber: true, drugLicenceNumber: true } } },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return apiOk(sales);
}

/**
 * Atomic POS Counter Sale:
 * - Server recalculates price, tax, discount cap (max 10% for Cashier, 20% for Manager)
 * - Blocks Schedule H/H1/X without Registered Pharmacist sign-off
 * - Deducts FEFO batches -> immutable StockLedger
 * - Posts invoice -> immutable FinancialLedger
 */
export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["CASHIER_POS", "OUTLET_MANAGER", "REGISTERED_PHARMACIST", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = posSaleSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid POS cart payload.", 400, undefined, requestId);

  const d = parsed.data;
  if (d.idempotencyKey) {
    const existing = await prisma.posSale.findFirst({ where: { idempotencyKey: d.idempotencyKey, tenantId: auth.tenantId }, include: { items: true } });
    if (existing) return apiOk({ sale: existing, deduplicated: true }, 200, requestId);
  }

  const maxAllowedDiscount = auth.role === "CASHIER_POS" ? 10 : 20;
  if (d.discountPercent > maxAllowedDiscount) {
    return apiError(
      "DISCOUNT_CAP_EXCEEDED",
      `Role ${auth.role} may apply at most ${maxAllowedDiscount}% discount. Manager approval required.`,
      403,
      undefined,
      requestId
    );
  }

  let outletId = d.outletId || auth.outletId;
  if (!outletId && ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER"].includes(auth.role)) {
    const defaultOutlet = await prisma.outlet.findFirst({
      where: { tenantId: auth.tenantId, status: "ACTIVE" },
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
    outletId = defaultOutlet?.id ?? null;
  }
  if (!outletId) return apiError("OUTLET_REQUIRED", "No outlet context assigned.", 400, undefined, requestId);
  const outlet = await prisma.outlet.findFirst({ where: { id: outletId, tenantId: auth.tenantId }, select: { id: true } });
  if (!outlet || !hasOutletAccess(auth, outletId)) {
    return apiError("FORBIDDEN", "Outlet is not accessible under your tenant or staff scope.", 403, undefined, requestId);
  }

  // Check pharmacist credential if Rx item is in POS cart
  let pharmacistId: string | null = null;

  try {
    const sale = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      let taxAmount = 0;
      const itemsToCreate: Array<{
        productId: string;
        productName: string;
        batchId: string;
        batchNumber: string;
        expiryDate: Date;
        hsnCode: string;
        gstPercent: number;
        quantity: number;
        unitPrice: number;
        taxAmount: number;
        lineTotal: number;
      }> = [];

      // Aggregate duplicate productId entries before FEFO allocation
      const qtyByProduct = new Map<string, number>();
      for (const reqItem of d.items) {
        qtyByProduct.set(reqItem.productId, (qtyByProduct.get(reqItem.productId) ?? 0) + reqItem.quantity);
      }
      const mergedItems = Array.from(qtyByProduct.entries()).map(([productId, quantity]) => ({ productId, quantity }));

      for (const reqItem of mergedItems) {
        const product = await tx.product.findFirst({
          where: { id: reqItem.productId, tenantId: auth.tenantId, approvalStatus: "APPROVED", isPurchasable: true },
        });
        if (!product) throw new Error("One or more products are unavailable or recalled.");

        if (product.prescriptionReq) {
          if (auth.role !== "REGISTERED_PHARMACIST") {
            throw new Error(`Rx item "${product.name}" (Schedule ${product.drugSchedule}) requires a Verified Registered Pharmacist at the POS counter.`);
          }
          const council = await verifyPharmacistCouncilStatus(auth.userId, auth.tenantId);
          if (!council.verified) {
            throw new Error(council.reason || "Verified State Pharmacy Council registration required.");
          }
          pharmacistId = auth.userId;
        }

        const { allocations, shortfall } = await findFefoBatches(tx, outletId, product.id, reqItem.quantity);
        if (shortfall > 0) {
          throw new Error(`Insufficient sellable stock for ${product.name}.`);
        }

        for (const a of allocations) {
          const base = product.sellingPrice * a.takeQty;
          const tax = Number(((base * product.gstPercent) / 100).toFixed(2));
          subtotal += base;
          taxAmount += tax;
          itemsToCreate.push({
            productId: product.id,
            productName: product.name,
            batchId: a.batch.id,
            batchNumber: a.batch.batchNumber,
            expiryDate: a.batch.expiryDate,
            hsnCode: product.hsnCode,
            gstPercent: product.gstPercent,
            quantity: a.takeQty,
            unitPrice: product.sellingPrice,
            taxAmount: tax,
            lineTotal: Number((base + tax).toFixed(2)),
          });
        }
      }

      const discountAmount = Number(((subtotal * d.discountPercent) / 100).toFixed(2));
      const adjustedTaxAmount = Number((taxAmount * (1 - d.discountPercent / 100)).toFixed(2));
      const totalAmount = Number((subtotal - discountAmount + adjustedTaxAmount).toFixed(2));
      const invoiceNumber = generateOpaqueCode("INV-POS", 3);

      const created = await tx.posSale.create({
        data: {
          tenantId: auth.tenantId,
          outletId,
          invoiceNumber,
          idempotencyKey: d.idempotencyKey || undefined,
          customerName: d.customerName,
          customerPhone: d.customerPhone ?? null,
          cashierId: auth.userId,
          pharmacistId,
          subtotal: Number(subtotal.toFixed(2)),
          discountAmount,
          discountReason: d.discountReason ?? null,
          taxAmount: adjustedTaxAmount,
          totalAmount,
          paymentMethod: d.paymentMethod,
          paymentStatus: "PAID",
          items: { create: itemsToCreate },
        },
        include: { items: true },
      });

      // Deduct each FEFO batch via immutable StockLedger
      for (const line of itemsToCreate) {
        await applyStockMovement(tx, {
          tenantId: auth.tenantId,
          outletId,
          productId: line.productId,
          batchId: line.batchId,
          eventType: "SALE_DISPATCHED",
          quantityDelta: -line.quantity,
          sourceRef: invoiceNumber,
          reason: `POS sale ${invoiceNumber} (${d.paymentMethod})`,
          actorId: auth.userId,
        });
      }

      // Post immutable FinancialLedger entry
      await postFinancialLedger(tx, {
        tenantId: auth.tenantId,
        outletId,
        entryType: "POS_SALE",
        direction: "CREDIT",
        amountInr: totalAmount,
        taxInr: adjustedTaxAmount,
        sourceType: "POS_SALE",
        sourceRef: invoiceNumber,
        description: `Counter POS sale (${d.paymentMethod}) — ${d.customerName}`,
        actorId: auth.userId,
      });

      return created;
    });

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "POS_SALE_COMPLETED",
      entityType: "PosSale",
      entityId: sale.id,
      after: { invoiceNumber: sale.invoiceNumber, totalAmount: sale.totalAmount, paymentMethod: sale.paymentMethod },
    });

    return apiOk({ sale }, 201, requestId);
  } catch (err) {
    return apiError("POS_SALE_FAILED", err instanceof Error ? err.message : "POS billing failed.", 400, undefined, requestId);
  }
}
