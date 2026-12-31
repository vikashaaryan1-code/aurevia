import { NextRequest } from "next/server";
import { z } from "zod";
import { withTenantRls } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { computeGstInvoice } from "@/lib/tax-engine";
import { BANNER_PRESETS, MERCHANDISE_SKUS, SUPPLIER_MILESTONES } from "@/lib/merchandise-catalog";

const ALLOWED_ROLES = [
  "PLATFORM_SUPER_ADMIN",
  "BRAND_HQ_ADMIN",
  "FRANCHISE_OWNER",
  "OUTLET_MANAGER",
  "MARKETING_MANAGER",
  "HR_SUPERVISOR",
  "INVENTORY_MANAGER",
  "LEGAL_COMPLIANCE",
];

const createOrderSchema = z.object({
  kind: z.literal("CREATE_MERCH_ORDER"),
  skuCode: z.string().trim().min(2).max(40),
  kitName: z.string().trim().min(2).max(140),
  category: z.string().trim().min(2).max(60),
  dimensionsSpec: z.string().trim().min(2).max(120),
  materialSpec: z.string().trim().min(2).max(140),
  printMethod: z.enum(["EMBROIDERY", "SCREEN_PRINT", "HEAT_TRANSFER", "ECO_SOLVENT_FLEX", "UV_FLATBED"]),
  logoPlacementZone: z.string().trim().min(2).max(120).default("LEFT_CHEST_DUAL_LOGO"),
  variantColor: z.string().trim().min(3).max(20).default("#03265A"),
  sizeBreakdownJson: z.string().max(500).default("{}"),
  orderedQty: z.number().int().min(1).max(10000),
  unitPriceInr: z.number().positive().max(1_000_000),
  gstPercent: z.number().min(0).max(28).default(18),
  supplierCode: z.string().trim().max(40).default("SUP-MCH-001"),
  supplierName: z.string().trim().max(120).default("Aurevia Certified Print & Apparel OEM"),
});

const milestoneSchema = z.object({
  kind: z.literal("ADVANCE_MILESTONE"),
  id: z.string().min(1),
  milestone: z.enum(SUPPLIER_MILESTONES),
  proofStatus: z.enum(["DRAFT", "REVIEW", "CORRECTIONS", "APPROVED_PROOF", "LOCKED_FOR_PRODUCTION"]).optional(),
  producedQty: z.number().int().min(0).optional(),
  rejectedQty: z.number().int().min(0).optional(),
  dispatchedQty: z.number().int().min(0).optional(),
  receivedQty: z.number().int().min(0).optional(),
  qcNotes: z.string().max(400).optional(),
  trackingRef: z.string().max(80).optional(),
});

const supplierSchema = z.object({
  kind: z.literal("REGISTER_SUPPLIER"),
  companyName: z.string().trim().min(2).max(120),
  contactEmail: z.string().email(),
  capabilities: z.array(z.string()).min(1),
  ndaSigned: z.boolean(),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, { roles: ALLOWED_ROLES });
  if (error) return error;

  const [orders, suppliers] = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
    Promise.all([
      tx.merchandiseOrder.findMany({
        where: { tenantId: auth.tenantId },
        orderBy: { createdAt: "desc" },
        take: 60,
      }),
      tx.supplierVendor.findMany({
        where: { tenantId: auth.tenantId },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ])
  );

  return apiOk({
    orders,
    suppliers,
    catalogue: MERCHANDISE_SKUS,
    bannerPresets: BANNER_PRESETS,
    milestones: SUPPLIER_MILESTONES,
  });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, { roles: ALLOWED_ROLES, requireMutation: true });
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const kind = (body as { kind?: string })?.kind;

  if (kind === "CREATE_MERCH_ORDER") {
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid merchandise PO payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;
    const taxCalc = computeGstInvoice({
      sellerStateCode: "10",
      placeOfSupplyStateCode: "10",
      lines: [
        {
          description: d.kitName,
          hsnSacCode: d.category === "EMPLOYEE_UNIFORM" ? "6205" : "4911",
          quantity: d.orderedQty,
          unitPrice: d.unitPriceInr,
          gstPercent: d.gstPercent,
          taxCategory: d.gstPercent > 0 ? "TAXABLE" : "EXEMPT",
        },
      ],
    });

    const orderCode = generateOpaqueCode("MCH-PO-2026", 4);
    const created = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
      tx.merchandiseOrder.create({
        data: {
          tenantId: auth.tenantId,
          orderCode,
          skuCode: d.skuCode,
          kitName: d.kitName,
          category: d.category,
          dimensionsSpec: d.dimensionsSpec,
          materialSpec: d.materialSpec,
          printMethod: d.printMethod,
          logoPlacementZone: d.logoPlacementZone,
          variantColor: d.variantColor,
          sizeBreakdownJson: d.sizeBreakdownJson,
          orderedQty: d.orderedQty,
          unitPriceInr: d.unitPriceInr,
          taxInr: taxCalc.totalTax,
          totalInr: taxCalc.grandTotal,
          proofStatus: "DRAFT",
          milestone: "PO_ISSUED",
          supplierCode: d.supplierCode,
          supplierName: d.supplierName,
          createdById: auth.userId,
        },
      })
    );

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "MERCHANDISE_PO_CREATED",
      entityType: "MerchandiseOrder",
      entityId: created.id,
      after: { orderCode, skuCode: d.skuCode, orderedQty: d.orderedQty, totalInr: taxCalc.grandTotal },
    });

    return apiOk({ order: created }, 201, requestId);
  }

  if (kind === "ADVANCE_MILESTONE") {
    const parsed = milestoneSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid milestone payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;

    const updated = await withTenantRls(auth.tenantId, auth.isPlatform, async (tx) => {
      const existing = await tx.merchandiseOrder.findFirst({
        where: { id: d.id, tenantId: auth.tenantId },
      });
      if (!existing) return null;

      return tx.merchandiseOrder.update({
        where: { id: existing.id },
        data: {
          milestone: d.milestone,
          ...(d.proofStatus ? { proofStatus: d.proofStatus } : {}),
          ...(typeof d.producedQty === "number" ? { producedQty: d.producedQty } : {}),
          ...(typeof d.rejectedQty === "number" ? { rejectedQty: d.rejectedQty } : {}),
          ...(typeof d.dispatchedQty === "number" ? { dispatchedQty: d.dispatchedQty } : {}),
          ...(typeof d.receivedQty === "number" ? { receivedQty: d.receivedQty } : {}),
          ...(d.qcNotes ? { qcNotes: d.qcNotes } : {}),
          ...(d.trackingRef ? { trackingRef: d.trackingRef } : {}),
        },
      });
    });

    if (!updated) return apiError("NOT_FOUND", "Merchandise PO not found.", 404, undefined, requestId);

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "MERCHANDISE_MILESTONE_UPDATED",
      entityType: "MerchandiseOrder",
      entityId: updated.id,
      after: { milestone: updated.milestone, proofStatus: updated.proofStatus, dispatchedQty: updated.dispatchedQty },
    });

    return apiOk({ order: updated }, 200, requestId);
  }

  if (kind === "REGISTER_SUPPLIER") {
    const parsed = supplierSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid supplier payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;
    if (!d.ndaSigned) {
      return apiError("NDA_REQUIRED", "Confidentiality & Brand Artwork NDA acceptance is required.", 400, undefined, requestId);
    }

    const code = generateOpaqueCode("SUP-MCH", 3);
    const supplier = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
      tx.supplierVendor.create({
        data: {
          tenantId: auth.tenantId,
          supplierCode: code,
          companyName: d.companyName,
          contactEmail: d.contactEmail,
          capabilitiesJson: JSON.stringify(d.capabilities),
          ndaSigned: true,
          verificationStatus: "VERIFIED",
        },
      })
    );

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "MERCHANDISE_SUPPLIER_REGISTERED",
      entityType: "SupplierVendor",
      entityId: supplier.id,
      after: { supplierCode: code, companyName: d.companyName },
    });

    return apiOk({ supplier }, 201, requestId);
  }

  return apiError("UNSUPPORTED_KIND", "Unsupported merchandise action.", 400, undefined, requestId);
}
