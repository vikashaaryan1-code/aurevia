/**
 * AUREVIA HEALTH v7.0 — Master Product, Franchise, Compliance, Robotics & Video-Derived Registries
 * Sources:
 *  - PRD v1.0 Implementation Roadmap & Budget
 *  - PRD v2.0 Global Super-Platform (Branding, Commission Safeguards, Compliance)
 *  - PRD v3.0 Complete Website + Franchise Master PRD
 *  - 33 Reference Videos (Clinic, Hospital, Suitcase, Pharmacy, Wholesale, Dark-Store, AI Ops)
 *
 * All pricing is illustrative for pilot validation; zero guaranteed income/cure claims.
 */

export interface FranchisePlanSpec {
  code: string;
  name: string;
  setupFeeLabel: string;
  setupFeeInr: number | null;
  monthlyFeeLabel: string;
  monthlyFeeInr: number | null;
  scope: string;
  includes: string[];
  exclusions: string[];
  badge: string;
}

export const AUREVIA_FRANCHISE_PLANS: FranchisePlanSpec[] = [
  {
    code: "DIGITAL_ASSOCIATE",
    name: "Digital Associate",
    setupFeeLabel: "₹49,000",
    setupFeeInr: 49000,
    monthlyFeeLabel: "₹2,999/mo",
    monthlyFeeInr: 2999,
    scope: "Digital lead/referral-neutral information desk; no clinical practice or dispensing.",
    includes: ["Partner subdomain & QR card", "Lead CRM dashboard", "Brand asset pack", "Consent-aware WhatsApp templates"],
    exclusions: ["No clinical practice", "No medicine dispensing", "No guaranteed leads/income"],
    badge: "Starter",
  },
  {
    code: "CARE_POINT",
    name: "Care Point",
    setupFeeLabel: "₹1.49 Lakh",
    setupFeeInr: 149000,
    monthlyFeeLabel: "₹5,999/mo",
    monthlyFeeInr: 5999,
    scope: "Small healthcare coordination centre; licensed services only through approved providers.",
    includes: ["Booking desk kiosk UI", "Provider discovery hub", "Patient support ticketing", "Compliance rules library"],
    exclusions: ["Rent & interior fit-out", "Medical equipment", "Drug stock & salaries"],
    badge: "Community",
  },
  {
    code: "CLINIC_PARTNER",
    name: "Clinic Partner",
    setupFeeLabel: "₹2.99 Lakh",
    setupFeeInr: 299000,
    monthlyFeeLabel: "₹9,999/mo",
    monthlyFeeInr: 9999,
    scope: "Clinic OS, appointments, reception token screen, digital parchi, CRM & AI reminders.",
    includes: ["24/7 WhatsApp booking bot", "Live TV token screen", "7 Clinic AI agents", "Expense (Kharcha) & P&L"],
    exclusions: ["Clinical Establishment reg.", "Doctor salaries & equipment", "Local permits & GST"],
    badge: "Popular",
  },
  {
    code: "DIAGNOSTICS_PARTNER",
    name: "Diagnostics Partner",
    setupFeeLabel: "₹4.99 Lakh",
    setupFeeInr: 499000,
    monthlyFeeLabel: "₹14,999/mo",
    monthlyFeeInr: 14999,
    scope: "Collection workflow, barcode chain-of-custody & lab integration; qualified signatories required.",
    includes: ["LIS barcode tracking", "Home sample dispatch", "Authorised report release gate", "WhatsApp PDF delivery"],
    exclusions: ["Lab analysers & reagents", "Pathologist signatory fee", "NABL/state lab fees"],
    badge: "LIS Ready",
  },
  {
    code: "PHARMACY_NETWORK",
    name: "Pharmacy Network Partner",
    setupFeeLabel: "₹2.49 Lakh",
    setupFeeInr: 249000,
    monthlyFeeLabel: "₹7,999/mo",
    monthlyFeeInr: 7999,
    scope: "Licensed pharmacy software, A–Z catalogue, batch/expiry, Rx gate, wholesale & delivery.",
    includes: ["FEFO POS (Strip/Tab)", "Wholesale A/B/C/W & 10+1", "GSTR-1/3B JSON export", "Refill & Khata engine"],
    exclusions: ["Form 20/21 Drug Licence", "Initial drug inventory", "Pharmacist salary & rent"],
    badge: "Core OS",
  },
  {
    code: "SUITCASE_CARE",
    name: "Suitcase Care Partner",
    setupFeeLabel: "₹3.99 Lakh",
    setupFeeInr: 399000,
    monthlyFeeLabel: "₹11,999/mo",
    monthlyFeeInr: 11999,
    scope: "Home/mobile doorstep OPD scheduling, staff roster, route tracking & visit records.",
    includes: ["8 Doorstep specialties", "Equipment checklist", "Field dispatch & OTP", "Emergency escalation rules"],
    exclusions: ["Suitcase hardware kit*", "Vehicles & fuel", "Clinical staffing & insurance"],
    badge: "Mobile OPD",
  },
  {
    code: "CITY_MASTER",
    name: "City Master Partner",
    setupFeeLabel: "₹9.99 Lakh",
    setupFeeInr: 999000,
    monthlyFeeLabel: "₹29,999/mo",
    monthlyFeeInr: 29999,
    scope: "B2B partner acquisition/support territory; no power to issue licences or clinical credentials.",
    includes: ["Territory GIS dashboard", "City partner pipeline CRM", "SLA & audit tower", "Co-brand marketing studio"],
    exclusions: ["Office lease & team payroll", "No regulatory licensing power", "Non-exclusive unless contracted"],
    badge: "Territory",
  },
  {
    code: "HOSPITAL_ENTERPRISE",
    name: "Hospital / Robotics Enterprise",
    setupFeeLabel: "Custom",
    setupFeeInr: null,
    monthlyFeeLabel: "Custom SLA",
    monthlyFeeInr: null,
    scope: "Multi-site hospital OPD/IPD, ADT, beds, pharmacy, lab, and AUREVIA Nexus Robotics OS.",
    includes: ["Full Hospital OS + ADT", "AMR & UV-C robotics gateway", "AS/RS dispensing arm API", "Dedicated SRE & SLA"],
    exclusions: ["Physical robot hardware", "Building retrofit & cabling", "Third-party ERP connectors"],
    badge: "Enterprise",
  },
];

export const AGREEMENT_DRAFT_SPECS = [
  { name: "Franchise Disclosure Pack", clauses: "Entity, business model, fees, exclusions, territory rules, risks & contact details." },
  { name: "Master Franchise Agreement", clauses: "Grant, term, royalty, brand licence, audits, data, IP, indemnity, termination & de-branding." },
  { name: "Territory Schedule", clauses: "Boundary version, exclusivity status, reserved accounts, online leads & review date." },
  { name: "Brand & IP Licence", clauses: "Approved marks, co-brand 'Powered by AUREVIA' rules, misuse takedown & removal." },
  { name: "Technology SaaS Agreement", clauses: "Modules, uptime/SLA, backups, data roles, export, suspension & exit terms." },
  { name: "Data Processing Agreement", clauses: "DPDP roles, purpose limitation, security, subprocessors, breach notice & retention." },
  { name: "Clinical Services Agreement", clauses: "Separate entity contract; credentialing, clinical independence & records." },
  { name: "Pharmacy/Lab Partner Agreement", clauses: "Premises licences, registered pharmacist/signatory, chain-of-custody & recall." },
  { name: "Employment/Contractor Pack", clauses: "Employer, role, wages, working hours, confidentiality, POSH & grievance." },
  { name: "Rider/Logistics Agreement", clauses: "Service scope, transparent fee, custody, OTP/photo proof, cold-chain & safety." },
  { name: "Marketing Consent & Brand Release", clauses: "Opt-in channels, image rights, truthful claims approval & opt-out." },
  { name: "Exit & De-branding Checklist", clauses: "Access revocation, patient continuity, record export, signage removal & settlement." },
];

export const OFFICIAL_GOVT_RULES_LIBRARY = [
  {
    authority: "National Medical Commission (NMC)",
    domain: "Medical Ethics — Anti-Kickback (Clause 6.4)",
    summary: "Prohibits physicians from giving, soliciting, or receiving commission for procuring patients or diagnostic specimens.",
    url: "https://nmc.org.in/page/rules-regulations-rules-regulations-of-erstwhile-mci-code-of-medical-ethics-regulations-2002",
    status: "ACTIVE_RULE",
  },
  {
    authority: "MeitY, Govt. of India",
    domain: "DPDP Rules 2025 (Gazette Notification)",
    summary: "Phased commencement for privacy notices, purpose limitation, verifiable consent, rights/grievance & breach reporting.",
    url: "https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa",
    status: "PHASED",
  },
  {
    authority: "MoHFW — Clinical Establishments Portal",
    domain: "Clinical Establishments Act & Bihar State Rules",
    summary: "Verify state-specific facility category, registration, staffing & infrastructure rules directly on official portal.",
    url: "https://clinicalestablishments.mohfw.gov.in/",
    status: "STATE_SPECIFIC",
  },
  {
    authority: "ABDM (Ayushman Bharat Digital Mission)",
    domain: "FHIR R4 Interoperability & Consent-Led Exchange",
    summary: "Sandbox & conformance required before live ABHA/HIP/HIU record-exchange claims.",
    url: "https://abdm.gov.in/",
    status: "SANDBOX_GATED",
  },
  {
    authority: "CDSCO",
    domain: "Drugs & Cosmetics Act / Pharmacy Licensing",
    summary: "Form 20/21/20B/21B retail & wholesale licences, Schedule H/H1/X, cold-chain storage & recalls.",
    url: "https://cdsco.gov.in/",
    status: "ACTIVE_RULE",
  },
  {
    authority: "GST Portal (CBIC)",
    domain: "Tax Invoicing, GSTR-1 & GSTR-3B Filings",
    summary: "HSN-wise GST invoicing, e-commerce TCS/TDS checks & monthly return preparation.",
    url: "https://www.gst.gov.in/",
    status: "ACTIVE_RULE",
  },
  {
    authority: "Invest India",
    domain: "Franchise Framework FAQ",
    summary: "India has no standalone franchise statute; contract, IP, competition, consumer & tax laws apply.",
    url: "https://www.investindia.gov.in/faq-pdf/86/en",
    status: "REFERENCE",
  },
  {
    authority: "IP India Trade Marks",
    domain: "Brand & Trademark Search / Filing",
    summary: "Original brand clearance & trademark filings before franchising or co-branding.",
    url: "https://ipindia.gov.in/",
    status: "ACTIVE_RULE",
  },
];

export const PROHIBITED_COMMISSION_PATTERNS = [
  /doctor\s*referral/i,
  /physician\s*commission/i,
  /prescription[-\s]*linked/i,
  /specimen\s*referral/i,
  /lab\s*kickback/i,
  /patient\s*steering/i,
  /fee\s*splitting/i,
  /pharmacy\s*kickback/i,
  /cut\s*practice/i,
  /guaranteed\s*(income|return|profit)/i,
];

export function checkCommissionCompliance(modelName: string, description: string): {
  allowed: boolean;
  reason: string;
} {
  const combined = `${modelName} ${description}`;
  for (const pat of PROHIBITED_COMMISSION_PATTERNS) {
    if (pat.test(combined)) {
      return {
        allowed: false,
        reason: `BLOCKED by NMC Code of Medical Ethics Clause 6.4 & PRD v3.0 §10: "${modelName}" matches prohibited commission/steering rule (${pat.source}).`,
      };
    }
  }
  return {
    allowed: true,
    reason: "Permitted non-clinical fee structure (subject to signed contract, GST disclosure & local legal review).",
  };
}

export const SUITCASE_SPECIALTIES = [
  { key: "PEDIATRICS", label: "Pediatrics", feeInr: 899, equipment: ["Pediatric stethoscope", "Digital ear thermometer", "Growth chart tablet", "Pulse oximeter"], etaMin: 35 },
  { key: "GYNAECOLOGY", label: "Gynaecology", feeInr: 1199, equipment: ["BP monitor", "Fetal doppler", "Sterile exam kit", "Tablet EMR"], etaMin: 45 },
  { key: "PREGNANCY_CARE", label: "Pregnancy & Post-Pregnancy", feeInr: 1299, equipment: ["Fetal doppler", "Glucometer", "Maternal vitals kit", "Weight scale"], etaMin: 45 },
  { key: "ECG_AT_HOME", label: "ECG at Home", feeInr: 799, equipment: ["Portable 12-lead ECG", "Electrode gel pack", "Instant cloud upload", "Clinician review link"], etaMin: 30 },
  { key: "HEART_CARE", label: "Heart Care Check", feeInr: 1399, equipment: ["12-lead ECG", "Digital BP cuff", "SpO2 monitor", "Lipid point-of-care strip"], etaMin: 40 },
  { key: "DIABETES_CARE", label: "Diabetes Care", feeInr: 699, equipment: ["Glucometer + strips", "HbA1c POC cartridge", "Foot neuropathy monofilament", "BP monitor"], etaMin: 30 },
  { key: "PHYSIOTHERAPY", label: "Home Physiotherapy", feeInr: 999, equipment: ["Portable TENS unit", "Resistance bands", "Goniometer", "Thermal pack"], etaMin: 40 },
  { key: "DENTAL", label: "Mobile Dental Care", feeInr: 1099, equipment: ["Portable dental unit", "LED curing light", "Sterile mirror/probe pack", "Intraoral camera"], etaMin: 50 },
];

export const CLINIC_7_AI_AGENTS = [
  { key: "FRONT_DESK", name: "Agent 1 — Front Desk", role: "24/7 WhatsApp & call booking, duration-aware slot matching & token issuance.", cadence: "Real-time (<2s)" },
  { key: "RECALLS", name: "Agent 2 — Recalls", role: "Scans 6-month overdue patients & chronic refills; sends reply-to-book options.", cadence: "Daily 09:00" },
  { key: "NO_SHOWS", name: "Agent 3 — No-Show Recovery", role: "Detects missed slots in 15 min, rebooks patient & backfills from waitlist.", cadence: "Event-driven" },
  { key: "TREATMENT_PLANS", name: "Agent 4 — Treatment Quotes", role: "Drafts plain-language quotes; waits for doctor approval before WhatsApp send.", cadence: "Human-gated" },
  { key: "REVIEWS", name: "Agent 5 — Reputation", role: "Sends T+1d Google review link, drafts replies & escalates complaints to owner.", cadence: "Daily 09:00" },
  { key: "PAYMENTS", name: "Agent 6 — Split Billing & Claims", role: "Tracks patient vs insurance split balance & chases overdue Day 3/7/8.", cadence: "Daily 18:00" },
  { key: "CLINIC_OPS", name: "Agent 7 — Clinic Ops & Stock", role: "Checks tomorrow's consumables (patients × qty), sterilization logs & shifts.", cadence: "Nightly 20:00" },
];

export const DISTRIBUTOR_63_AGENT_DEPTS = [
  { dept: "ORDERS", count: 11, agents: ["order-reader", "stock-checker", "licence-gate", "delivery-slot-confirm"], desc: "Reads email/WhatsApp/file orders, verifies stock & buyer drug licence." },
  { dept: "COLD CHAIN", count: 9, agents: ["fridge-watcher", "van-temp-logger", "spike-escalator", "door-open-alert"], desc: "Checks 2–8°C fridge & van sensors every 5 min; alerts before spoilage." },
  { dept: "WAREHOUSE", count: 12, agents: ["batch-picker", "expiry-checker", "fefo-sorter", "dispatch-booker"], desc: "FEFO batch picking, rack optimization, barcode packing & slot booking." },
  { dept: "RECALLS", count: 7, agents: ["batch-finder", "customer-notifier", "return-logger", "cds-report-draft"], desc: "Traces every outlet holding a recalled batch & logs return custody." },
  { dept: "COMPLIANCE", count: 10, agents: ["licence-checker", "order-holder", "h1-register-keeper", "upfsda-sync"], desc: "Holds B2B orders automatically when drug licence expires." },
  { dept: "SUPPLIERS", count: 8, agents: ["inbound-booker", "paperwork-checker", "po-matcher", "ocr-grn-drafter"], desc: "Matches supplier delivery challans against POs & drafts GRN." },
  { dept: "AUDITS", count: 6, agents: ["batch-record-keeper", "inspection-tracker", "training-log-keeper"], desc: "Maintains immutable audit-ready inspection & staff training logs." },
];
