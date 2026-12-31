import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiAuth } from "@/lib/auth";
import { getSellableStockMap } from "@/lib/ledger";
import { apiError, apiOk } from "@/lib/api";

/**
 * Public & Mobile Storefront Catalogue API
 * Returns active tenant products with real FEFO sellable stock quantities and categories.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await getApiAuth(req);
    const brandSlug = req.nextUrl.searchParams.get("brand")?.trim() || auth?.tenantSlug || "makkah-pharmacy";
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";
    const categorySlug = req.nextUrl.searchParams.get("category")?.trim() || "";
    const limit = Math.min(100, Math.max(1, Number(req.nextUrl.searchParams.get("limit") || 40)));

    const tenant = await prisma.tenant.findUnique({
      where: { slug: brandSlug },
      select: { id: true, name: true, slug: true, supportPhone: true },
    });

    if (!tenant) {
      return apiError("TENANT_NOT_FOUND", "Storefront brand not found.", 404);
    }

    const [categories, products, stockMap, defaultOutlet] = await Promise.all([
      prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.product.findMany({
        where: {
          tenantId: tenant.id,
          ...(categorySlug ? { category: { slug: categorySlug } } : {}),
          ...(q
            ? {
                OR: [
                  { name: { contains: q } },
                  { genericComposition: { contains: q } },
                  { manufacturer: { contains: q } },
                  { sku: { contains: q } },
                  { barcode: { contains: q } },
                ],
              }
            : {}),
        },
        include: { category: { select: { id: true, name: true, slug: true } } },
        orderBy: { name: "asc" },
        take: limit,
      }),
      getSellableStockMap(tenant.id),
      prisma.outlet.findFirst({
        where: { tenantId: tenant.id, status: "ACTIVE" },
        select: { id: true, name: true, city: true, outletCode: true },
      }),
    ]);

    return apiOk({
      tenant,
      defaultOutlet,
      categories,
      products: products.map((p) => ({
        id: p.id,
        sku: p.sku,
        slug: p.slug,
        name: p.name,
        genericComposition: p.genericComposition,
        manufacturer: p.manufacturer,
        packSize: p.packSize,
        mrp: p.mrp,
        sellingPrice: p.sellingPrice,
        gstPercent: p.gstPercent,
        drugSchedule: p.drugSchedule,
        prescriptionReq: p.prescriptionReq,
        coldChain: p.coldChain,
        category: p.category,
        availableQty: stockMap.get(p.id)?.available ?? 0,
        earliestExpiry: stockMap.get(p.id)?.earliestExpiry ?? null,
      })),
    });
  } catch (err) {
    return apiError(
      "STOREFRONT_READ_ERROR",
      err instanceof Error ? err.message : "Failed to load storefront catalogue.",
      500
    );
  }
}
