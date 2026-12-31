import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { getSellableStockMap } from "@/lib/ledger";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const createProductSchema = z.object({
  sku: z.string().min(2).max(40),
  name: z.string().min(2).max(160),
  genericComposition: z.string().min(2).max(200),
  manufacturer: z.string().min(2).max(120),
  categoryId: z.string().min(1),
  packSize: z.string().min(1).max(80),
  hsnCode: z.string().default("3004"),
  gstPercent: z.number().min(0).max(28).default(12),
  mrp: z.number().positive(),
  sellingPrice: z.number().positive(),
  drugSchedule: z.enum(["OTC", "FMCG", "RX", "H", "H1", "X"]).default("OTC"),
  prescriptionReq: z.boolean().default(false),
  coldChain: z.boolean().default(false),
  reorderLevel: z.number().int().min(0).default(20),
  barcode: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const q = req.nextUrl.searchParams.get("q")?.trim();
  const products = await prisma.product.findMany({
    where: {
      tenantId: auth.tenantId,
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { sku: { contains: q } },
              { barcode: { contains: q } },
              { genericComposition: { contains: q } },
            ],
          }
        : {}),
    },
    include: { category: { select: { name: true, slug: true } } },
    orderBy: { name: "asc" },
  });

  const stockMap = await getSellableStockMap(auth.tenantId, auth.outletId ?? undefined);
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });

  return apiOk({
    categories,
    products: products.map((p) => ({
      ...p,
      availableQty: stockMap.get(p.id)?.available ?? 0,
      earliestExpiry: stockMap.get(p.id)?.earliestExpiry ?? null,
    })),
  });
}

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "INVENTORY_MANAGER", "REGISTERED_PHARMACIST"],
    requireMutation: true,
  });
  if (error) return error;

  const body = await req.json();
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid product details.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }

  const d = parsed.data;
  if (d.sellingPrice > d.mrp) {
    return apiError("PRICE_INVALID", "Selling price cannot exceed MRP.", 400, undefined, requestId);
  }

  const slug = `${d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${d.sku.toLowerCase()}`;
  const isRx = d.prescriptionReq || ["RX", "H", "H1", "X"].includes(d.drugSchedule);

  const product = await prisma.product.create({
    data: {
      tenantId: auth.tenantId,
      categoryId: d.categoryId,
      sku: d.sku.toUpperCase(),
      slug,
      barcode: d.barcode ?? null,
      name: d.name,
      genericComposition: d.genericComposition,
      manufacturer: d.manufacturer,
      packSize: d.packSize,
      hsnCode: d.hsnCode,
      gstPercent: d.gstPercent,
      mrp: d.mrp,
      sellingPrice: d.sellingPrice,
      drugSchedule: d.drugSchedule,
      prescriptionReq: isRx,
      coldChain: d.coldChain,
      reorderLevel: d.reorderLevel,
      // Regulated schedules stay in PENDING_APPROVAL until authorised review
      approvalStatus: isRx && auth.role !== "REGISTERED_PHARMACIST" && auth.role !== "BRAND_HQ_ADMIN" ? "PENDING_APPROVAL" : "APPROVED",
    },
  });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    outletId: auth.outletId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "PRODUCT_CREATED",
    entityType: "Product",
    entityId: product.id,
    after: { sku: product.sku, schedule: product.drugSchedule, approvalStatus: product.approvalStatus },
  });

  return apiOk(product, 201, requestId);
}
