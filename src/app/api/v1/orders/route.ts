import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma, withTenantRls } from "@/lib/prisma";
import { getApiAuth, requireApiAuth } from "@/lib/auth";
import { applyStockMovement, findFefoBatches } from "@/lib/ledger";
import { createOrderTrackToken, generateOpaqueCode } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const createOrderSchema = z.object({
  brandSlug: z.string().default("makkah-pharmacy"),
  outletId: z.string().optional(),
  idempotencyKey: z.string().optional(),
  customerName: z.string().min(2),
  customerPhone: z.string().min(8),
  customerEmail: z.string().email().optional().or(z.literal("")),
  fulfilmentType: z.enum(["DELIVERY", "PICKUP"]).default("DELIVERY"),
  deliveryAddress: z.string().optional(),
  deliveryPincode: z.string().optional(),
  paymentMethod: z.enum(["COD", "UPI", "CARD", "OFFLINE"]).default("COD"),
  promoCode: z.string().optional(),
  customerNotes: z.string().optional(),
  consentAccepted: z.boolean().default(false),
  items: z.array(z.object({ productId: z.string(), quantity: z.number().int().min(1).max(50) })).min(1),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const status = req.nextUrl.searchParams.get("status")?.trim();
  const orders = await withTenantRls(auth.tenantId, auth.isPlatform, async (tx) => {
    const where: Record<string, unknown> = { tenantId: auth.tenantId };
    if (auth.role === "CUSTOMER") {
      const cust = await tx.customer.findFirst({ where: { userId: auth.userId, tenantId: auth.tenantId } });
      where.customerId = cust?.id ?? "__none__";
    } else if (auth.outletId && !["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "AUDITOR_READONLY", "LEGAL_COMPLIANCE", "FRANCHISE_OWNER"].includes(auth.role)) {
      where.outletId = auth.outletId;
    }
    if (status) where.status = status;

    return tx.order.findMany({
      where,
      include: {
        customer: { select: { name: true, phone: true, customerRef: true } },
        outlet: { select: { name: true, outletCode: true, city: true } },
        items: true,
        prescriptions: { select: { id: true, rxCode: true, status: true, reviewerName: true } },
        deliveryJob: { select: { id: true, status: true, riderId: true, maskedPhone: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  });

  return apiOk(orders);
}

/**
 * Server-recalculated idempotent order creation.
 * Blueprint §4.2: Rx items automatically enter PENDING_REVIEW and NEVER mark medicine as dispensed.
 * Order state and Payment state remain strictly separated.
 */
export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const rl = checkRateLimit(`orders:${getClientIp(req.headers)}`, 30, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many order requests. Please slow down.", 429, undefined, requestId);
  }
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Please verify order details.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }

    const d = parsed.data;
    if (!d.consentAccepted) {
      return apiError("CONSENT_REQUIRED", "Order processing consent is required.", 400, undefined, requestId);
    }
    if (d.fulfilmentType === "DELIVERY" && (!d.deliveryAddress || d.deliveryAddress.trim().length < 5)) {
      return apiError("ADDRESS_REQUIRED", "Delivery address is required for home delivery.", 400, undefined, requestId);
    }

    const tenant = await prisma.tenant.findUnique({
      where: { slug: d.brandSlug },
      include: { outlets: { where: { status: "ACTIVE", drugLicenceStatus: "VERIFIED" } } },
    });
    if (!tenant) return apiError("BRAND_NOT_FOUND", "Store brand not found.", 404, undefined, requestId);

    // Tenant-scoped idempotency check (prevents cross-tenant order disclosure)
    if (d.idempotencyKey) {
      const existing = await prisma.order.findFirst({
        where: { idempotencyKey: d.idempotencyKey, tenantId: tenant.id },
        select: { id: true, reference: true, status: true, paymentStatus: true, totalAmount: true, requiresPrescription: true },
      });
      if (existing) {
        return apiOk({ order: existing, deduplicated: true }, 200, requestId);
      }
    }

    const outlet = d.outletId
      ? tenant.outlets.find((o) => o.id === d.outletId)
      : tenant.outlets[0];
    if (!outlet) {
      return apiError("OUTLET_UNAVAILABLE", "No verified active licensed outlet available for this request.", 400, undefined, requestId);
    }

    const auth = await getApiAuth(req);

    const result = await withTenantRls(tenant.id, auth?.isPlatform ?? false, async (tx) => {
      // Find or create customer scoped to this tenant
      let customer = auth
        ? await tx.customer.findFirst({ where: { userId: auth.userId, tenantId: tenant.id } })
        : null;
      if (!customer) {
        customer = await tx.customer.findFirst({ where: { tenantId: tenant.id, phone: d.customerPhone } });
      }
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            tenantId: tenant.id,
            userId: auth?.role === "CUSTOMER" ? auth.userId : null,
            customerRef: generateOpaqueCode("ADPH-CU", 3),
            name: d.customerName.trim(),
            phone: d.customerPhone.trim(),
            email: d.customerEmail || null,
          },
        });
      }

      await tx.consentRecord.create({
        data: {
          tenantId: tenant.id,
          customerId: customer.id,
          purpose: "TRANSACTIONAL",
          channel: "WEB",
          granted: true,
          source: "CHECKOUT",
        },
      });

      // Server-side price, tax, eligibility & stock validation (NEVER trust client totals!)
      let subtotal = 0;
      let taxAmount = 0;
      let requiresRx = false;
      const lineItemsData: Array<{
        productId: string;
        productName: string;
        sku: string;
        genericSnapshot: string;
        hsnCode: string;
        gstPercent: number;
        unitMrp: number;
        unitPrice: number;
        quantity: number;
        taxAmount: number;
        lineTotal: number;
        prescriptionReq: boolean;
        allocatedBatchId?: string;
        allocatedBatchNo?: string;
      }> = [];

      const reservations: Array<{ productId: string; batchId: string; qty: number }> = [];

      // Aggregate duplicate productId entries before FEFO allocation to prevent double-allocation
      const qtyByProduct = new Map<string, number>();
      for (const reqItem of d.items) {
        qtyByProduct.set(reqItem.productId, (qtyByProduct.get(reqItem.productId) ?? 0) + reqItem.quantity);
      }
      const mergedItems = Array.from(qtyByProduct.entries()).map(([productId, quantity]) => ({ productId, quantity }));

      for (const reqItem of mergedItems) {
        const product = await tx.product.findFirst({
          where: {
            id: reqItem.productId,
            tenantId: tenant.id,
            approvalStatus: "APPROVED",
            isPurchasable: true,
          },
        });
        if (!product) {
          throw new Error(`Product unavailable or not approved for sale.`);
        }

        const { allocations, shortfall } = await findFefoBatches(tx, outlet.id, product.id, reqItem.quantity);
        if (shortfall > 0) {
          throw new Error(`Insufficient sellable stock for ${product.name} at ${outlet.name}.`);
        }

        if (product.prescriptionReq) requiresRx = true;

        const baseTotal = product.sellingPrice * reqItem.quantity;
        const itemTax = Number(((baseTotal * product.gstPercent) / 100).toFixed(2));
        subtotal += baseTotal;
        taxAmount += itemTax;

        lineItemsData.push({
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          genericSnapshot: product.genericComposition,
          hsnCode: product.hsnCode,
          gstPercent: product.gstPercent,
          unitMrp: product.mrp,
          unitPrice: product.sellingPrice,
          quantity: reqItem.quantity,
          taxAmount: itemTax,
          lineTotal: Number((baseTotal + itemTax).toFixed(2)),
          prescriptionReq: product.prescriptionReq,
          allocatedBatchId: allocations[0]?.batch.id,
          allocatedBatchNo: allocations[0]?.batch.batchNumber,
        });

        for (const a of allocations) {
          reservations.push({ productId: product.id, batchId: a.batch.id, qty: a.takeQty });
        }
      }

      // Server-checked promo discount (OTC/subtotal only capped at 10%)
      let discountAmount = 0;
      if (d.promoCode?.toUpperCase() === "WELCOME10" && !requiresRx) {
        discountAmount = Number(Math.min(subtotal * 0.1, 150).toFixed(2));
      }

      // Compute GST on post-discount taxable value
      const discountRatio = subtotal > 0 ? discountAmount / subtotal : 0;
      const adjustedTaxAmount = Number((taxAmount * (1 - discountRatio)).toFixed(2));

      const deliveryFee = d.fulfilmentType === "PICKUP" || subtotal >= 499 ? 0 : 30;
      const totalAmount = Number((subtotal - discountAmount + adjustedTaxAmount + deliveryFee).toFixed(2));

      const orderRef = `ORD-2026-${Math.floor(1000 + Math.random() * 8999)}-${Date.now().toString().slice(-3)}`;
      const initialStatus = requiresRx ? "PENDING_REVIEW" : "CONFIRMED";
      const initialPaymentStatus = d.paymentMethod === "UPI" || d.paymentMethod === "CARD" ? "PENDING" : "UNPAID";

      const order = await tx.order.create({
        data: {
          tenantId: tenant.id,
          outletId: outlet.id,
          customerId: customer.id,
          reference: orderRef,
          idempotencyKey: d.idempotencyKey || undefined,
          fulfilmentType: d.fulfilmentType,
          deliveryAddress: d.deliveryAddress ?? null,
          deliveryPincode: d.deliveryPincode ?? null,
          status: initialStatus,
          paymentStatus: initialPaymentStatus,
          paymentMethod: d.paymentMethod,
          requiresPrescription: requiresRx,
          prescriptionStatus: requiresRx ? "PENDING_UPLOAD" : "NOT_REQUIRED",
          subtotal: Number(subtotal.toFixed(2)),
          discountAmount,
          taxAmount: adjustedTaxAmount,
          deliveryFee,
          totalAmount,
          promoCode: discountAmount > 0 ? d.promoCode?.toUpperCase() : null,
          etaRange: requiresRx ? "Pending Pharmacist Review" : d.fulfilmentType === "PICKUP" ? "Ready in 20–30 mins" : "35–55 mins",
          customerNotes: d.customerNotes ?? null,
          items: { create: lineItemsData },
          events: {
            create: {
              eventType: "ORDER_CREATED",
              toState: initialStatus,
              note: requiresRx
                ? "Prescription-required item detected. Order held in PENDING_REVIEW until verified Registered Pharmacist approves."
                : "Order validated server-side and stock reserved using FEFO.",
              actorId: auth?.userId ?? customer.id,
              actorRole: auth?.role ?? "CUSTOMER",
            },
          },
        },
        include: { items: true },
      });

      // Reserve stock atomically via immutable StockLedger
      for (const r of reservations) {
        await applyStockMovement(tx, {
          tenantId: tenant.id,
          outletId: outlet.id,
          productId: r.productId,
          batchId: r.batchId,
          eventType: "SALE_RESERVED",
          quantityDelta: 0,
          reservedDelta: r.qty,
          sourceRef: order.reference,
          reason: `FEFO reservation for order ${order.reference}`,
          actorId: auth?.userId ?? customer.id,
        });
      }

      return order;
    });

    await logAudit({
      requestId,
      tenantId: result.tenantId,
      outletId: result.outletId,
      actorId: auth?.userId ?? result.customerId,
      actorRole: auth?.role ?? "CUSTOMER",
      action: "ORDER_CREATED",
      entityType: "Order",
      entityId: result.id,
      after: { reference: result.reference, status: result.status, totalAmount: result.totalAmount, requiresPrescription: result.requiresPrescription },
    });

    const trackingToken = createOrderTrackToken(result.reference);
    return apiOk({ order: result, trackingToken }, 201, requestId);
  } catch (err) {
    return apiError("ORDER_FAILED", err instanceof Error ? err.message : "Could not create order.", 400, undefined, requestId);
  }
}
