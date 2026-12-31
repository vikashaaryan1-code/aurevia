import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";

const isProd = () => process.env.APP_MODE === "PRODUCTION";

async function resolveTenantId(req: NextRequest, allowPublicBatch = false): Promise<string | null> {
  const auth = await getApiAuth(req);
  if (auth) return auth.tenantId;
  if (isProd() && !allowPublicBatch) return null;
  const demo = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" }, select: { id: true } });
  return demo?.id ?? null;
}

/**
 * Dark-Store 10-Min Quick-Commerce, Dynamic ETA, Pick-Pack SLA & Anti-Counterfeit Batch Verification API
 */
export async function GET(req: NextRequest) {
  const batchQuery = req.nextUrl.searchParams.get("batch")?.trim();
  const auth = await getApiAuth(req);
  if (!batchQuery && !auth && isProd()) {
    return apiError("UNAUTHORIZED", "Sign in required to view dark-store pick queue.", 401);
  }
  const tenantId = await resolveTenantId(req, Boolean(batchQuery));

  if (batchQuery) {
    const stockBatch = tenantId
      ? await prisma.stockBatch.findFirst({
          where: { tenantId, batchNumber: { contains: batchQuery } },
          include: { product: { select: { name: true, manufacturer: true, genericComposition: true, drugSchedule: true } } },
        })
      : null;
    const recall = tenantId
      ? await prisma.batchRecallNotice.findFirst({
          where: stockBatch
            ? { tenantId, batchNumber: stockBatch.batchNumber }
            : { tenantId, batchNumber: { contains: batchQuery } },
        })
      : null;

    if (!stockBatch && !recall) {
      return apiOk({
        found: false,
        batchNumber: batchQuery.toUpperCase(),
        status: "UNVERIFIED",
        message: "Batch not found in pilot registry. Do not dispense/consume without checking manufacturer invoice & seal.",
      });
    }

    const isExpired = stockBatch ? stockBatch.expiryDate < new Date() : false;
    return apiOk({
      found: true,
      batchNumber: stockBatch?.batchNumber ?? recall?.batchNumber ?? batchQuery,
      productName: stockBatch?.product.name ?? recall?.productName ?? "Unknown",
      manufacturer: stockBatch?.product.manufacturer ?? "Verify Pack",
      genericComposition: stockBatch?.product.genericComposition ?? "—",
      expiryDate: stockBatch?.expiryDate?.toISOString().slice(0, 10) ?? null,
      recalled: Boolean(recall),
      recallReason: recall?.reason ?? null,
      isExpired,
      status: recall ? "RECALLED_DO_NOT_USE" : isExpired ? "EXPIRED" : "AUTHENTIC_PILOT_RECORD",
    });
  }

  const [outlets, orders] = await Promise.all([
    tenantId
      ? prisma.outlet.findMany({
          where: { tenantId },
          select: { id: true, outletCode: true, name: true, city: true, pincode: true, status: true, isOpen: true },
        })
      : [],
    tenantId
      ? prisma.order.findMany({
          where: { tenantId },
          select: { id: true, reference: true, status: true, totalAmount: true, createdAt: true, etaRange: true },
          orderBy: { createdAt: "desc" },
          take: 12,
        })
      : [],
  ]);

  return apiOk({
    darkStores: outlets,
    pickQueue: orders,
    slaMetrics: {
      targetPickPackSec: 120,
      targetDispatchTimerMin: 10,
      geofenceRadiusKm: 2.0,
      duplicateLabelGuard: true,
      softInventoryLockSec: 420,
    },
  });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  if (body.kind === "CALCULATE_ETA") {
    const rawDist = Number(body.distanceKm ?? 1.4);
    const rawPick = Number(body.busyPickers ?? 2);
    const rawRide = Number(body.idleRiders ?? 4);
    const distanceKm = Math.max(0.2, Math.min(15, Number.isFinite(rawDist) ? rawDist : 1.4));
    const busyPickers = Math.max(0, Number.isFinite(rawPick) ? rawPick : 2);
    const idleRiders = Math.max(0, Number.isFinite(rawRide) ? rawRide : 4);
    const isRaining = Boolean(body.isRaining);

    const pickMin = 1.8 + busyPickers * 0.45;
    const riderWaitMin = idleRiders > 0 ? 0.5 : 4.2;
    const travelMin = distanceKm * (isRaining ? 4.4 : 2.9);
    const totalMin = Math.round(pickMin + riderWaitMin + travelMin);

    return apiOk(
      {
        estimatedMinutes: totalMin,
        windowLabel: `${Math.max(5, totalMin - 1)}–${totalMin + 2} mins (estimate, not a guarantee)`,
        breakdown: {
          pickPackMin: Number(pickMin.toFixed(1)),
          riderWaitMin,
          travelMin: Number(travelMin.toFixed(1)),
          weatherPenaltyMin: isRaining ? Number((distanceKm * 1.5).toFixed(1)) : 0,
        },
        inGeofence: distanceKm <= 2.0,
      },
      200,
      requestId
    );
  }

  return apiOk({ ok: true, note: "Request received" }, 200, requestId);
}
