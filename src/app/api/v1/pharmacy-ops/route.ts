import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiAuth, requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { generateOpaqueCode, maskPhone } from "@/lib/crypto";
import { DISTRIBUTOR_63_AGENT_DEPTS } from "@/lib/aurevia-data";

const isProd = () => process.env.APP_MODE === "PRODUCTION";

async function resolveTenantId(req: NextRequest): Promise<string | null> {
  const auth = await getApiAuth(req);
  if (auth) return auth.tenantId;
  if (isProd()) return null;
  const demo = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" }, select: { id: true } });
  return demo?.id ?? null;
}

export async function GET(req: NextRequest) {
  try {
    const auth = await getApiAuth(req);
    if (!auth && isProd()) {
      return apiError("UNAUTHORIZED", "Sign in required to access pharmacy wholesale ops.", 401);
    }
    const tenantId = await resolveTenantId(req);
    if (!tenantId) {
      return apiOk({ refills: [], khata: [], coldChain: [], recalls: [], expiryBuckets: { d30: [], d60: [], d90: [], d180: [] }, distributorDepts: DISTRIBUTOR_63_AGENT_DEPTS });
    }

    const now = Date.now();
    const d = (days: number) => new Date(now + days * 24 * 60 * 60 * 1000);

    const [refills, khata, coldChain, recalls, batches, posSales] = await Promise.all([
      prisma.chronicRefill.findMany({ where: { tenantId }, orderBy: { nextDueDate: "asc" }, take: 30 }),
      prisma.khataEntry.findMany({ where: { tenantId }, orderBy: { dueDate: "asc" }, take: 30 }),
      prisma.coldChainLog.findMany({ where: { tenantId }, orderBy: { recordedAt: "desc" }, take: 20 }),
      prisma.batchRecallNotice.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, take: 20 }),
      prisma.stockBatch.findMany({
        where: { tenantId, onHandQty: { gt: 0 }, expiryDate: { lte: d(180) } },
        include: { product: { select: { name: true, sku: true, manufacturer: true } } },
        orderBy: { expiryDate: "asc" },
        take: 60,
      }),
      prisma.posSale.aggregate({
        where: { tenantId, paymentStatus: "PAID" },
        _count: { id: true },
        _sum: { subtotal: true, taxAmount: true },
      }),
    ]);

    const expiryBuckets = {
      d30: batches.filter((b) => b.expiryDate <= d(30)),
      d60: batches.filter((b) => b.expiryDate > d(30) && b.expiryDate <= d(60)),
      d90: batches.filter((b) => b.expiryDate > d(60) && b.expiryDate <= d(90)),
      d180: batches.filter((b) => b.expiryDate > d(90) && b.expiryDate <= d(180)),
    };

    const stockAtRiskInr = batches
      .filter((b) => b.expiryDate <= d(60))
      .reduce((s, b) => s + b.onHandQty * b.purchaseCost, 0);

    // GSTR-1 / GSTR-3B summary derived strictly from PAID POS sales (excludes VOIDED/REFUNDED)
    const taxableVal = Number((posSales._sum.subtotal ?? 0).toFixed(2));
    const totalTax = Number((posSales._sum.taxAmount ?? 0).toFixed(2));
    const gstExport = {
      period: new Date().toISOString().slice(0, 7),
      gstr1Summary: {
        b2cCount: posSales._count.id,
        taxableValueInr: taxableVal,
        igstInr: 0,
        cgstInr: Number((totalTax / 2).toFixed(2)),
        sgstInr: Number((totalTax / 2).toFixed(2)),
        hsnDefault: "3004",
      },
      gstr3bSummary: {
        outwardTaxableSupplies: taxableVal,
        totalTaxPayable: totalTax,
        note: "Draft CA-ready JSON generated from persisted pilot POS ledger. Verify with CA before filing.",
      },
    };

    const ageing = {
      overdue: khata.filter((k) => k.status !== "SETTLED" && k.dueDate.getTime() < now).reduce((s, k) => s + k.amountDueInr, 0),
      d0_30: khata.filter((k) => k.status !== "SETTLED" && k.dueDate.getTime() >= now && k.dueDate <= d(30)).reduce((s, k) => s + k.amountDueInr, 0),
      d31_60: khata.filter((k) => k.status !== "SETTLED" && k.dueDate > d(30) && k.dueDate <= d(60)).reduce((s, k) => s + k.amountDueInr, 0),
      d61_90: khata.filter((k) => k.status !== "SETTLED" && k.dueDate > d(60)).reduce((s, k) => s + k.amountDueInr, 0),
    };

    return apiOk({
      refills,
      khata,
      ageing,
      coldChain,
      recalls,
      expiryBuckets,
      stockAtRiskInr: Number(stockAtRiskInr.toFixed(2)),
      gstExport,
      distributorDepts: DISTRIBUTOR_63_AGENT_DEPTS,
    });
  } catch (err) {
    return apiError("PHARMACY_OPS_ERROR", err instanceof Error ? err.message : "Failed to load pharmacy ops.", 500);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "OUTLET_MANAGER", "REGISTERED_PHARMACIST", "INVENTORY_MANAGER", "CASHIER_POS", "LEGAL_COMPLIANCE"],
    requireMutation: true,
  });
  if (error) return error;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const kind = String(body.kind || "");

  if (kind === "ADD_REFILL") {
    const days = Math.max(1, Number(body.courseDays || 30));
    const rec = await prisma.chronicRefill.create({
      data: {
        tenantId: auth.tenantId,
        customerName: String(body.customerName || "Patient"),
        customerPhone: maskPhone(String(body.customerPhone || "0000000000")),
        medicineName: String(body.medicineName || "Chronic Medication"),
        frequencyLabel: String(body.frequencyLabel || "1 tab daily"),
        courseDays: days,
        lastBillAmountInr: Number(body.lastBillAmountInr || 350),
        nextDueDate: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
        status: days <= 5 ? "DUE_SOON" : "UPCOMING",
      },
    });
    return apiOk(rec, 201, requestId);
  }

  if (kind === "ADD_KHATA") {
    const creditDays = Math.max(0, Number(body.creditDays || 21));
    const rec = await prisma.khataEntry.create({
      data: {
        tenantId: auth.tenantId,
        partyName: String(body.partyName || "Medical Buyer"),
        partyType: String(body.partyType || "WHOLESALE_B2B"),
        routeName: String(body.routeName || "Main Route"),
        rateSlab: String(body.rateSlab || "W"),
        billRef: generateOpaqueCode("INV-26", 3),
        amountDueInr: Math.max(0, Number(body.amountDueInr || 0)),
        creditDays,
        dueDate: new Date(Date.now() + creditDays * 24 * 60 * 60 * 1000),
        status: "OPEN",
      },
    });
    return apiOk(rec, 201, requestId);
  }

  if (kind === "SETTLE_KHATA") {
    const updated = await prisma.khataEntry.updateMany({
      where: { id: String(body.id), tenantId: auth.tenantId },
      data: { status: "SETTLED" },
    });
    return apiOk({ updated: updated.count }, 200, requestId);
  }

  if (kind === "LOG_FRIDGE_TEMP") {
    const parsedTemp = Number(body.tempCelsius);
    if (!Number.isFinite(parsedTemp)) {
      return apiError("INVALID_TEMP", "Temperature reading must be a valid finite number.", 400, undefined, requestId);
    }
    const temp = parsedTemp;
    const status = temp >= 2 && temp <= 8 ? "IN_RANGE" : temp > 8 && temp <= 9.5 ? "WARNING" : "OUT_OF_RANGE";
    const log = await prisma.coldChainLog.create({
      data: {
        tenantId: auth.tenantId,
        unitName: String(body.unitName || "Fridge-01"),
        tempCelsius: temp,
        status,
        source: String(body.source || "MANUAL_PHOTO"),
      },
    });
    return apiOk(log, 201, requestId);
  }

  if (kind === "CREATE_RECALL") {
    const notice = await prisma.batchRecallNotice.create({
      data: {
        tenantId: auth.tenantId,
        recallCode: generateOpaqueCode("RCL-2026", 3),
        productName: String(body.productName || "Recalled Item"),
        batchNumber: String(body.batchNumber || "BATCH-X"),
        reason: String(body.reason || "Quality verification hold"),
        affectedCount: Math.max(0, Number(body.affectedCount || 0)),
        status: "HOLD_ACTIVE",
      },
    });
    return apiOk(notice, 201, requestId);
  }

  return apiError("INVALID_ACTION", `Unsupported pharmacy-ops action: ${kind}`, 400, undefined, requestId);
}
