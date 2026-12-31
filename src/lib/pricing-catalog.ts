export type BillingMode = "MONTHLY" | "ANNUAL" | "ONE_TIME";

export interface CategoryPlanSpec {
  code: string;
  name: string;
  categoryLabel: string;
  tagline: string;
  monthlyInr: number;
  annualTotalInr: number; // 15% savings over 12 months
  oneTimeInr: number;     // One-time perpetual licence + setup
  highlights: string[];
  popular?: boolean;
}

export const CATEGORY_FRANCHISE_PLANS: CategoryPlanSpec[] = [
  {
    code: "MEDICAL_STORE",
    name: "Single Medical Store / Pharmacy",
    categoryLabel: "Medical Store",
    tagline: "FEFO POS, GST billing, R.Ph safety gate, 30/60/90 expiry & storefront QR.",
    monthlyInr: 1499,
    annualTotalInr: Math.round(1499 * 12 * 0.85),
    oneTimeInr: 24999,
    highlights: ["FEFO Batch POS & GST Invoices", "Schedule H/H1/X R.Ph Gate", "GSTR-1/3B JSON & Expiry Alerts"],
    popular: true,
  },
  {
    code: "CLINIC",
    name: "Single Smart Clinic / OPD",
    categoryLabel: "Clinic",
    tagline: "30s online & WhatsApp booking, live OPD token TV, Digital Parchi & 7 AI agents.",
    monthlyInr: 1999,
    annualTotalInr: Math.round(1999 * 12 * 0.85),
    oneTimeInr: 34999,
    highlights: ["Live Waiting Room Token TV", "Digital Parchi (1-0-1) + PDF", "15-Min No-Show Recovery"],
  },
  {
    code: "PHYSIOTHERAPY",
    name: "Physiotherapy & Rehab Centre",
    categoryLabel: "Physiotherapy",
    tagline: "Therapist calendar, session package billing, progress notes & home visits.",
    monthlyInr: 1499,
    annualTotalInr: Math.round(1499 * 12 * 0.85),
    oneTimeInr: 24999,
    highlights: ["Session Attendance & Progress Notes", "Package & Per-Visit Billing", "Home Rehab Scheduling"],
  },
  {
    code: "DIAGNOSTIC_LAB",
    name: "Diagnostic Lab & Sample Collection",
    categoryLabel: "Diagnostic Lab",
    tagline: "60-min home phlebotomy, barcode chain-of-custody & pathologist-signed PDFs.",
    monthlyInr: 2499,
    annualTotalInr: Math.round(2499 * 12 * 0.85),
    oneTimeInr: 44999,
    highlights: ["Test Catalogue & Fasting Prep", "4-Stage Cold-Chain Tracking", "Authorised Signatory PDF Release"],
  },
  {
    code: "BLOOD_BANK",
    name: "Blood Bank & Component Centre",
    categoryLabel: "Blood Bank",
    tagline: "Blood group inventory (O+/O-/AB+), 8-hr 2–6°C cold-chain logs & e-RaktKosh sync.",
    monthlyInr: 3499,
    annualTotalInr: Math.round(3499 * 12 * 0.85),
    oneTimeInr: 59999,
    highlights: ["Schedule F Part XIIB Cold-Chain", "Cross-Match & Low-Reserve Alerts", "e-RaktKosh Reconciliation"],
  },
  {
    code: "SUITCASE_CARE",
    name: "Suitcase Homecare Unit",
    categoryLabel: "Suitcase Homecare",
    tagline: "8 doorstep specialties (ECG, Pediatrics, Pregnancy, Diabetes, Physio & Dental).",
    monthlyInr: 1999,
    annualTotalInr: Math.round(1999 * 12 * 0.85),
    oneTimeInr: 32999,
    highlights: ["Portable Kit Checklists", "Visit Check-In/Out & Consent", "Dual-Logo Partner ID Cards"],
  },
  {
    code: "HOSPITAL",
    name: "Multi-Specialty Hospital OS",
    categoryLabel: "Hospital",
    tagline: "OPD, IPD/ICU/OT bed ADT, LIS/RIS/PACS, ABDM M1–M3, NHCX 2.0 & AMR robotics.",
    monthlyInr: 9999,
    annualTotalInr: Math.round(9999 * 12 * 0.85),
    oneTimeInr: 149999,
    highlights: ["ICU/Ward/OT Bed Matrix & UV-C", "ABDM & NHCX 2.0 Cashless Ready", "Available as Monthly, Annual or One-Time"],
  },
  {
    code: "FRANCHISE_NETWORK",
    name: "Multi-Branch Franchise Network",
    categoryLabel: "Multi-Branch Franchise",
    tagline: "Unlimited city/state branches, Dual-Logo Studio, WhatsApp Bot & Royalty Ledger.",
    monthlyInr: 19999,
    annualTotalInr: Math.round(19999 * 12 * 0.85),
    oneTimeInr: 249999,
    highlights: ["Per-Franchise WhatsApp Cloud API", "16-Doc Dual-Logo Co-Branding", "Commission Slabs (NMC 6.4)"],
  },
];

export function getPriceForMode(plan: CategoryPlanSpec, mode: BillingMode): number {
  if (mode === "ONE_TIME") return plan.oneTimeInr;
  if (mode === "ANNUAL") return plan.annualTotalInr;
  return plan.monthlyInr;
}
