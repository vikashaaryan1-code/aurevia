import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellableStockMap } from "@/lib/ledger";
import { apiError, apiOk } from "@/lib/api";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ brand: string }> }
) {
  const { brand } = await context.params;
  const tenant = await prisma.tenant.findUnique({
    where: { slug: brand },
    select: {
      id: true,
      brandCode: true,
      slug: true,
      name: true,
      legalName: true,
      primaryColor: true,
      accentColor: true,
      supportPhone: true,
      supportEmail: true,
      isDemo: true,
      outlets: {
        where: { status: "ACTIVE", drugLicenceStatus: "VERIFIED" },
        select: {
          id: true,
          outletCode: true,
          name: true,
          address: true,
          city: true,
          pincode: true,
          phone: true,
          operatingHours: true,
          drugLicenceNumber: true,
          deliveryEnabled: true,
          pickupEnabled: true,
          isOpen: true,
        },
      },
    },
  });

  if (!tenant) {
    return apiError("BRAND_NOT_FOUND", "Storefront brand not found.", 404);
  }

  const outletId = req.nextUrl.searchParams.get("outletId") || tenant.outlets[0]?.id;
  const search = req.nextUrl.searchParams.get("q")?.trim();
  const category = req.nextUrl.searchParams.get("category")?.trim();
  const rxFilter = req.nextUrl.searchParams.get("rx");

  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });
  const products = await prisma.product.findMany({
    where: {
      tenantId: tenant.id,
      approvalStatus: "APPROVED",
      isVisible: true,
      isPurchasable: true,
      ...(category ? { category: { slug: category } } : {}),
      ...(rxFilter === "otc" ? { prescriptionReq: false } : rxFilter === "rx" ? { prescriptionReq: true } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { genericComposition: { contains: search } },
              { manufacturer: { contains: search } },
              { sku: { contains: search } },
            ],
          }
        : {}),
    },
    include: { category: { select: { name: true, nameHi: true, slug: true } } },
    orderBy: [{ prescriptionReq: "asc" }, { name: "asc" }],
  });

  const stockMap = await getSellableStockMap(tenant.id, outletId);

  const enriched = products.map((p) => {
    const stock = stockMap.get(p.id) ?? { available: 0, earliestExpiry: null };
    return {
      ...p,
      availableQty: stock.available,
      earliestExpiry: stock.earliestExpiry,
      inStock: stock.available > 0,
    };
  });

  return apiOk({ tenant, categories, products: enriched, selectedOutletId: outletId });
}
