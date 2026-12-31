import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiAuth } from "@/lib/auth";
import { apiOk } from "@/lib/api";
import { SUITCASE_SPECIALTIES } from "@/lib/aurevia-data";

export async function GET(req: NextRequest) {
  const auth = await getApiAuth(req);
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";

  let tenantId = auth?.tenantId ?? null;
  if (!tenantId) {
    const demo = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" }, select: { id: true } });
    tenantId = demo?.id ?? null;
  }

  const [products, doctors, labOrders] = await Promise.all([
    tenantId
      ? prisma.product.findMany({
          where: {
            tenantId,
            approvalStatus: "APPROVED",
            isVisible: true,
            ...(q
              ? {
                  OR: [
                    { name: { contains: q } },
                    { genericComposition: { contains: q } },
                    { manufacturer: { contains: q } },
                  ],
                }
              : {}),
          },
          select: {
            id: true,
            sku: true,
            slug: true,
            name: true,
            genericComposition: true,
            manufacturer: true,
            mrp: true,
            sellingPrice: true,
            drugSchedule: true,
            prescriptionReq: true,
          },
          orderBy: { sellingPrice: "asc" },
          take: 24,
        })
      : [],
    tenantId
      ? prisma.doctorListing.findMany({
          where: { tenantId },
          orderBy: { doctorCode: "asc" },
          take: 12,
        })
      : [],
    tenantId
      ? prisma.labOrder.findMany({
          where: { tenantId },
          orderBy: { createdAt: "desc" },
          take: 10,
        })
      : [],
  ]);

  // Group by normalized genericComposition to compute real same-salt savings
  const bySalt = new Map<string, typeof products>();
  for (const p of products) {
    const key = p.genericComposition.trim().toLowerCase();
    const list = bySalt.get(key) ?? [];
    list.push(p);
    bySalt.set(key, list);
  }

  const saltMatches = products.map((p) => {
    const peers = bySalt.get(p.genericComposition.trim().toLowerCase()) ?? [];
    const cheapest = peers[0]; // sorted asc by sellingPrice
    const savingsInr = cheapest && cheapest.id !== p.id ? Number((p.sellingPrice - cheapest.sellingPrice).toFixed(2)) : 0;
    const savingsPct =
      savingsInr > 0 && p.sellingPrice > 0 ? Math.round((savingsInr / p.sellingPrice) * 100) : 0;
    return {
      ...p,
      cheapestAlternative:
        savingsInr > 0 && cheapest
          ? {
              name: cheapest.name,
              manufacturer: cheapest.manufacturer,
              sellingPrice: cheapest.sellingPrice,
              savingsInr,
              savingsPct,
            }
          : null,
    };
  });

  return apiOk({
    saltMatches,
    doctors,
    labOrders,
    suitcaseSpecialties: SUITCASE_SPECIALTIES.map((s) => ({
      code: s.key,
      name: s.label,
      feeInr: s.feeInr,
      kit: s.equipment,
      etaMin: s.etaMin,
    })),
  });
}
