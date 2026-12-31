import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { checkCommissionCompliance } from "@/lib/aurevia-data";

/**
 * Non-Clinical Employee, Delivery Rider & Franchise Territory Commission Slab Engine.
 * Strictly blocks any doctor referral, prescription-linked, or specimen referral commission
 * in compliance with NMC Code of Medical Ethics Clause 6.4 & PRD v2.0/v3.0.
 */

const NON_CLINICAL_SLABS = [
  {
    id: "RIDER_DELIVERY",
    roleTitle: "Delivery Rider / Last-Mile Partner",
    category: "LOGISTICS",
    baseMonthlyInr: 12000,
    tiers: [
      { label: "0–150 deliveries", min: 0, max: 150, ratePerUnitInr: 22 },
      { label: "151–350 deliveries", min: 151, max: 350, ratePerUnitInr: 28 },
      { label: "351+ deliveries", min: 351, max: 99999, ratePerUnitInr: 35 },
    ],
    bonuses: ["On-time OTP SLA bonus: ₹1,500/mo", "Cold-chain insulated kit bonus: ₹10/drop", "Rain/Night surge: ₹15/drop"],
    unitLabel: "deliveries",
  },
  {
    id: "SALES_EXEC",
    roleTitle: "B2B Sales / Territory Onboarding Executive",
    category: "B2B_SALES",
    baseMonthlyInr: 18000,
    tiers: [
      { label: "1–3 partner SaaS signups", min: 0, max: 3, ratePerUnitInr: 1500 },
      { label: "4–8 partner SaaS signups", min: 4, max: 8, ratePerUnitInr: 2500 },
      { label: "9+ partner SaaS signups", min: 9, max: 999, ratePerUnitInr: 4000 },
    ],
    bonuses: ["Zero-churn 90-day retention bonus: ₹2,000/account", "Fixed SaaS setup only (no clinical steering)"],
    unitLabel: "partners onboarded",
  },
  {
    id: "COUNTER_STAFF",
    roleTitle: "Pharmacy Retail Ops / Cashier Staff",
    category: "RETAIL_OPS",
    baseMonthlyInr: 15000,
    tiers: [
      { label: "0–250 OTC/Wellness bills", min: 0, max: 250, ratePerUnitInr: 5 },
      { label: "251–600 OTC/Wellness bills", min: 251, max: 600, ratePerUnitInr: 8 },
      { label: "601+ OTC/Wellness bills", min: 601, max: 99999, ratePerUnitInr: 12 },
    ],
    bonuses: ["Zero-expiry-loss quarterly bonus: ₹2,500", "Never applies to Schedule H/H1/X Rx items"],
    unitLabel: "OTC bills",
  },
  {
    id: "CITY_FRANCHISE",
    roleTitle: "City Master B2B Territory Partner",
    category: "FRANCHISE_B2B",
    baseMonthlyInr: 0,
    tiers: [
      { label: "1–5 active SaaS partners", min: 0, max: 5, ratePerUnitInr: 3500 },
      { label: "6–15 active SaaS partners", min: 6, max: 15, ratePerUnitInr: 5000 },
      { label: "16+ active SaaS partners", min: 16, max: 999, ratePerUnitInr: 6500 },
    ],
    bonuses: ["Fixed disclosed brand-licence/onboarding share", "Subject to signed agreement & GST invoice"],
    unitLabel: "active B2B partners",
  },
];

const simSchema = z.object({
  slabId: z.string().min(1),
  volume: z.number().min(0).max(50000),
  coldChainDrops: z.number().min(0).max(5000).default(0),
  onTimeSlaMet: z.boolean().default(true),
  customRoleName: z.string().max(120).optional(),
  customDescription: z.string().max(300).optional(),
});

export async function GET() {
  return apiOk({
    slabs: NON_CLINICAL_SLABS,
    complianceRule:
      "NMC Code of Medical Ethics Clause 6.4 strictly forbids doctor referral, prescription-linked, or diagnostic specimen referral commissions. Slabs apply ONLY to non-clinical logistics, B2B software onboarding, and OTC retail operations.",
  });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = simSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid commission simulation payload.", 400, undefined, requestId);

  const d = parsed.data;

  // Hard NMC 6.4 check on any custom role or description
  if (d.customRoleName || d.customDescription) {
    const check = checkCommissionCompliance(d.customRoleName || "", d.customDescription || "");
    if (!check.allowed) {
      return apiError("NMC_6_4_BLOCKED", check.reason, 422, undefined, requestId);
    }
  }

  const slab = NON_CLINICAL_SLABS.find((s) => s.id === d.slabId) ?? NON_CLINICAL_SLABS[0];

  // Progressive tiered calculation
  let remaining = Math.floor(d.volume);
  let variableInr = 0;
  const breakdown: Array<{ label: string; units: number; rate: number; amount: number }> = [];

  for (const tier of slab.tiers) {
    if (remaining <= 0) break;
    const prevMax = tier.min === 0 ? 0 : tier.min - 1;
    const capacity = tier.max - prevMax;
    const take = Math.min(remaining, capacity);
    if (take > 0) {
      const amt = take * tier.ratePerUnitInr;
      variableInr += amt;
      breakdown.push({ label: tier.label, units: take, rate: tier.ratePerUnitInr, amount: amt });
      remaining -= take;
    }
  }

  const slaBonus = d.onTimeSlaMet && slab.id === "RIDER_DELIVERY" ? 1500 : d.onTimeSlaMet && slab.id === "SALES_EXEC" ? 2000 : 0;
  const coldBonus = slab.id === "RIDER_DELIVERY" ? d.coldChainDrops * 10 : 0;
  const grossTotal = slab.baseMonthlyInr + variableInr + slaBonus + coldBonus;
  const indicativeTds = slab.category === "FRANCHISE_B2B" ? Number((grossTotal * 0.02).toFixed(2)) : 0;

  return apiOk(
    {
      slabTitle: slab.roleTitle,
      baseMonthlyInr: slab.baseMonthlyInr,
      variableInr,
      slaBonus,
      coldBonus,
      grossTotalInr: grossTotal,
      indicativeTdsInr: indicativeTds,
      netEstimatedInr: Number((grossTotal - indicativeTds).toFixed(2)),
      breakdown,
      note: "Illustrative simulation for planning only — final payouts require contract, maker-checker approval, and statutory tax compliance.",
    },
    200,
    requestId
  );
}
