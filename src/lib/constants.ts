export const ROLES = {
  PLATFORM_SUPER_ADMIN: "PLATFORM_SUPER_ADMIN",
  PLATFORM_FINANCE: "PLATFORM_FINANCE",
  BRAND_HQ_ADMIN: "BRAND_HQ_ADMIN",
  FRANCHISE_OWNER: "FRANCHISE_OWNER",
  OUTLET_MANAGER: "OUTLET_MANAGER",
  REGISTERED_PHARMACIST: "REGISTERED_PHARMACIST",
  INVENTORY_MANAGER: "INVENTORY_MANAGER",
  CASHIER_POS: "CASHIER_POS",
  MARKETING_MANAGER: "MARKETING_MANAGER",
  HR_SUPERVISOR: "HR_SUPERVISOR",
  DELIVERY_RIDER: "DELIVERY_RIDER",
  CUSTOMER: "CUSTOMER",
  AUDITOR_READONLY: "AUDITOR_READONLY",
  LEGAL_COMPLIANCE: "LEGAL_COMPLIANCE",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ORDER_STATES = [
  "DRAFT",
  "PENDING_REVIEW",
  "NEEDS_CUSTOMER_ACTION",
  "APPROVED",
  "CONFIRMED",
  "PACKING",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
  "EXPIRED",
] as const;

export const PAYMENT_STATES = [
  "UNPAID",
  "PENDING",
  "PAID",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
  "FAILED",
] as const;

export const STOCK_EVENT_TYPES = [
  "GOODS_RECEIVED",
  "SALE_RESERVED",
  "SALE_DISPATCHED",
  "SALE_REVERSED",
  "CUSTOMER_RETURN",
  "SUPPLIER_RETURN",
  "TRANSFER_OUT",
  "TRANSFER_IN",
  "DAMAGE",
  "EXPIRY",
  "RECALL_HOLD",
  "COUNT_ADJUSTMENT",
] as const;

export const AUTONOMY_TIERS = {
  TIER_0_OBSERVE: { label: "Tier 0 — Observe", color: "slate", desc: "Read permitted records & summarise" },
  TIER_1_RECOMMEND: { label: "Tier 1 — Recommend", color: "sky", desc: "Suggest next action; human decides" },
  TIER_2_PREPARE: { label: "Tier 2 — Prepare Draft", color: "amber", desc: "Create drafts only; no external effect" },
  TIER_3_BOUNDED: { label: "Tier 3 — Execute Bounded", color: "emerald", desc: "Pre-approved low-risk ops with undo" },
  TIER_4_APPROVAL: { label: "Tier 4 — Approval Required", color: "rose", desc: "Named human approval mandatory" },
} as const;

export const ROLE_DEFAULT_HOME: Record<string, string> = {
  PLATFORM_SUPER_ADMIN: "/platform",
  PLATFORM_FINANCE: "/platform/finance",
  BRAND_HQ_ADMIN: "/hq",
  FRANCHISE_OWNER: "/franchise",
  OUTLET_MANAGER: "/app/dashboard",
  REGISTERED_PHARMACIST: "/app/prescriptions",
  INVENTORY_MANAGER: "/app/inventory",
  CASHIER_POS: "/app/pos",
  MARKETING_MANAGER: "/app/growth",
  HR_SUPERVISOR: "/app/workforce",
  DELIVERY_RIDER: "/rider",
  CUSTOMER: "/mobile",
  AUDITOR_READONLY: "/audit",
  LEGAL_COMPLIANCE: "/compliance",
};

export const ROLE_ALLOWED_PREFIXES: Record<string, string[]> = {
  PLATFORM_SUPER_ADMIN: ["*"],
  PLATFORM_FINANCE: ["/platform/finance", "/platform/gateways", "/platform/integrations", "/pricing", "/renewals", "/commissions", "/audit", "/subscribe", "/training-kit"],
  LEGAL_COMPLIANCE: ["/compliance", "/dms", "/platform/security", "/platform/ads", "/audit", "/documents-studio", "/franchise-plans", "/training-kit", "/brand-studio"],
  AUDITOR_READONLY: ["/audit", "/compliance", "/platform/security", "/platform/finance", "/app/reports", "/training-kit"],
  BRAND_HQ_ADMIN: ["/hq", "/franchise", "/franchise-plans", "/documents-studio", "/marketing-hub", "/training-kit", "/brand-studio", "/merchandise", "/supplier-portal", "/commissions", "/renewals", "/pricing", "/platform/whatsapp", "/platform/gateways", "/platform/ads", "/app", "/orders", "/help", "/robotics", "/hms-suite", "/clinic", "/hospital", "/doctor", "/lab", "/suitcase", "/pharmacy-pro", "/darkstore", "/super-care", "/subscribe"],
  FRANCHISE_OWNER: ["/franchise", "/franchise-plans", "/documents-studio", "/marketing-hub", "/training-kit", "/brand-studio", "/merchandise", "/commissions", "/renewals", "/pricing", "/platform/whatsapp", "/subscribe", "/app", "/orders", "/help", "/clinic", "/hospital", "/pharmacy-pro", "/darkstore", "/suitcase", "/lab", "/super-care"],
  OUTLET_MANAGER: ["/app", "/orders", "/help", "/pharmacy-pro", "/clinic", "/hospital", "/darkstore", "/lab", "/suitcase", "/robotics", "/documents-studio", "/training-kit", "/brand-studio", "/merchandise", "/renewals", "/commissions", "/platform/whatsapp", "/super-care", "/subscribe"],
  REGISTERED_PHARMACIST: ["/app/prescriptions", "/app/inventory", "/app/orders", "/orders", "/help", "/app/catalogue", "/app/pos", "/pharmacy-pro", "/robotics", "/darkstore", "/training-kit"],
  INVENTORY_MANAGER: ["/app/inventory", "/app/purchases", "/app/catalogue", "/pharmacy-pro", "/darkstore", "/help", "/training-kit", "/merchandise", "/supplier-portal"],
  CASHIER_POS: ["/app/pos", "/app/orders", "/orders", "/app/customers", "/help", "/training-kit"],
  MARKETING_MANAGER: ["/app/growth", "/app/crm", "/app/dialer", "/app/reviews", "/marketing-hub", "/documents-studio", "/brand-studio", "/merchandise", "/training-kit", "/platform/ads", "/platform/whatsapp"],
  HR_SUPERVISOR: ["/app/workforce", "/app/dialer", "/dms", "/documents-studio", "/brand-studio", "/merchandise", "/training-kit", "/commissions"],
  DELIVERY_RIDER: ["/rider", "/help", "/training-kit"],
  CUSTOMER: ["/mobile", "/super-care", "/patient", "/store", "/orders", "/prescription", "/account", "/suitcase", "/help", "/verify-batch"],
};

export function isRoleAllowedOnPath(role: string, pathname: string): boolean {
  const allowed = ROLE_ALLOWED_PREFIXES[role];
  if (!allowed) return false;
  if (allowed.includes("*")) return true;
  return allowed.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));
}

export const ROLE_LABELS: Record<string, string> = {
  PLATFORM_SUPER_ADMIN: "Platform Super Admin",
  PLATFORM_FINANCE: "Platform Finance",
  BRAND_HQ_ADMIN: "Brand / HQ Admin",
  FRANCHISE_OWNER: "Franchise Owner",
  OUTLET_MANAGER: "Outlet Manager",
  REGISTERED_PHARMACIST: "Registered Pharmacist",
  INVENTORY_MANAGER: "Inventory Manager",
  CASHIER_POS: "Cashier / POS Operator",
  MARKETING_MANAGER: "Marketing Manager",
  HR_SUPERVISOR: "HR / Supervisor",
  DELIVERY_RIDER: "Delivery Rider",
  CUSTOMER: "Customer",
  AUDITOR_READONLY: "Auditor (Read-Only)",
  LEGAL_COMPLIANCE: "Legal & Compliance Officer",
};

export const CREDENTIAL_CLASS_META: Record<string, { label: string; proves: string; doesNotProve: string }> = {
  ACADEMIC_DEGREE: {
    label: "Academic Qualification (D.Pharm / B.Pharm / Pharm.D)",
    proves: "Educational qualification subject to institution/course authenticity.",
    doesNotProve: "Does NOT prove State Pharmacy Council registration or authorise pharmacy practice.",
  },
  STATE_PHARMACY_COUNCIL_REG: {
    label: "State Pharmacy Council Registration",
    proves: "Professional registration status confirmed by the State Pharmacy Council.",
    doesNotProve: "Does NOT authorise a specific outlet to sell every drug category.",
  },
  COMPANY_PHARMACIST_ID: {
    label: "Company-Issued Pharmacist ID",
    proves: "Internal employment/engagement identity for an approved role.",
    doesNotProve: "NOT a government registration certificate or statutory licence.",
  },
  TRAINING_CERTIFICATE: {
    label: "Internal Training Completion Certificate",
    proves: "Completion of the company's internal training module & assessment.",
    doesNotProve: "NOT a statutory qualification unless expressly recognised by a competent authority.",
  },
};

export const INTERNAL_DOC_DISCLAIMER =
  "Company-issued internal document. This document is not a government licence, statutory registration, professional qualification or regulatory approval. Verify statutory permissions with the issuing authority.";

export function isPlatformRole(role: string): boolean {
  return role === ROLES.PLATFORM_SUPER_ADMIN || role === ROLES.PLATFORM_FINANCE;
}

export function isReadOnlyRole(role: string): boolean {
  return role === ROLES.AUDITOR_READONLY;
}

export function canApprovePrescription(role: string): boolean {
  return role === ROLES.REGISTERED_PHARMACIST;
}

export function canAccessOutletOps(role: string): boolean {
  return [
    ROLES.PLATFORM_SUPER_ADMIN,
    ROLES.BRAND_HQ_ADMIN,
    ROLES.FRANCHISE_OWNER,
    ROLES.OUTLET_MANAGER,
    ROLES.REGISTERED_PHARMACIST,
    ROLES.INVENTORY_MANAGER,
    ROLES.CASHIER_POS,
    ROLES.MARKETING_MANAGER,
    ROLES.HR_SUPERVISOR,
    ROLES.AUDITOR_READONLY,
    ROLES.LEGAL_COMPLIANCE,
  ].includes(role as never);
}

// All 28 Indian States + 8 Union Territories (Pan-India PRD v4.0 §3.1)
export const INDIA_JURISDICTIONS = [
  { code: "IN-AP", name: "Andhra Pradesh", type: "STATE", dca: "AP Drugs Control Administration", council: "AP State Pharmacy Council", labour: "AP Labour Department" },
  { code: "IN-AR", name: "Arunachal Pradesh", type: "STATE", dca: "Arunachal Pradesh Drug Control", council: "Arunachal Pradesh Pharmacy Council", labour: "Dept. of Labour & Employment, AP" },
  { code: "IN-AS", name: "Assam", type: "STATE", dca: "Assam Drugs Control Administration", council: "Assam Pharmacy Council", labour: "Assam Labour Welfare Dept." },
  { code: "IN-BR", name: "Bihar", type: "STATE", dca: "State Drug Controller, Bihar (Health Dept.)", council: "Bihar State Pharmacy Council", labour: "Labour Resources Dept., Bihar" },
  { code: "IN-CG", name: "Chhattisgarh", type: "STATE", dca: "CG Food & Drug Administration", council: "Chhattisgarh State Pharmacy Council", labour: "CG Labour Department" },
  { code: "IN-GA", name: "Goa", type: "STATE", dca: "Goa Directorate of Food & Drugs Admin.", council: "Goa State Pharmacy Council", labour: "Labour & Employment Dept., Goa" },
  { code: "IN-GJ", name: "Gujarat", type: "STATE", dca: "Gujarat FDCA", council: "Gujarat State Pharmacy Council", labour: "Labour & Employment Dept., Gujarat" },
  { code: "IN-HR", name: "Haryana", type: "STATE", dca: "Haryana FDA (Drugs Control)", council: "Haryana State Pharmacy Council", labour: "Haryana Labour Department" },
  { code: "IN-HP", name: "Himachal Pradesh", type: "STATE", dca: "HP State Drugs Controller", council: "HP State Pharmacy Council", labour: "HP Labour & Employment Dept." },
  { code: "IN-JH", name: "Jharkhand", type: "STATE", dca: "Jharkhand State Drug Control Directorate", council: "Jharkhand State Pharmacy Council", labour: "Labour, Employment & Training, JH" },
  { code: "IN-KA", name: "Karnataka", type: "STATE", dca: "Karnataka Drugs Control Department", council: "Karnataka State Pharmacy Council", labour: "Karnataka Labour Department" },
  { code: "IN-KL", name: "Kerala", type: "STATE", dca: "Kerala Drugs Control Department", council: "Kerala State Pharmacy Council", labour: "Labour & Skills Dept., Kerala" },
  { code: "IN-MP", name: "Madhya Pradesh", type: "STATE", dca: "MP Food & Drug Administration", council: "MP State Pharmacy Council", labour: "MP Labour Department" },
  { code: "IN-MH", name: "Maharashtra", type: "STATE", dca: "Maharashtra FDA", council: "Maharashtra State Pharmacy Council", labour: "Maharashtra Labour Department" },
  { code: "IN-MN", name: "Manipur", type: "STATE", dca: "Manipur Drug Control Authority", council: "Manipur State Pharmacy Council", labour: "Manipur Labour Department" },
  { code: "IN-ML", name: "Meghalaya", type: "STATE", dca: "Meghalaya Drug Control Wing", council: "Meghalaya State Pharmacy Council", labour: "Meghalaya Labour Department" },
  { code: "IN-MZ", name: "Mizoram", type: "STATE", dca: "Mizoram Food & Drug Administration", council: "Mizoram State Pharmacy Council", labour: "LESDE Dept., Mizoram" },
  { code: "IN-NL", name: "Nagaland", type: "STATE", dca: "Nagaland Drugs Control Cell", council: "Nagaland State Pharmacy Council", labour: "Labour & Employment Dept., Nagaland" },
  { code: "IN-OD", name: "Odisha", type: "STATE", dca: "Odisha Drugs Control Directorate", council: "Odisha State Pharmacy Council", labour: "Labour & ESI Dept., Odisha" },
  { code: "IN-PB", name: "Punjab", type: "STATE", dca: "Punjab FDA (Drugs Wing)", council: "Punjab State Pharmacy Council", labour: "Punjab Labour Department" },
  { code: "IN-RJ", name: "Rajasthan", type: "STATE", dca: "Rajasthan Drug Control Organisation", council: "Rajasthan Pharmacy Council", labour: "Rajasthan Labour Department" },
  { code: "IN-SK", name: "Sikkim", type: "STATE", dca: "Sikkim Drugs Control Unit", council: "Sikkim State Pharmacy Council", labour: "Labour Dept., Sikkim" },
  { code: "IN-TN", name: "Tamil Nadu", type: "STATE", dca: "TN Directorate of Drugs Control", council: "Tamil Nadu Pharmacy Council", labour: "TN Labour Welfare Dept." },
  { code: "IN-TS", name: "Telangana", type: "STATE", dca: "Telangana Drugs Control Administration", council: "Telangana State Pharmacy Council", labour: "Telangana Labour Department" },
  { code: "IN-TR", name: "Tripura", type: "STATE", dca: "Tripura Drugs Control Authority", council: "Tripura State Pharmacy Council", labour: "Tripura Labour Directorate" },
  { code: "IN-UP", name: "Uttar Pradesh", type: "STATE", dca: "UP Food Safety & Drug Administration", council: "UP Pharmacy Council", labour: "UP Labour Department" },
  { code: "IN-UK", name: "Uttarakhand", type: "STATE", dca: "Uttarakhand FDA", council: "Uttarakhand Pharmacy Council", labour: "Uttarakhand Labour Dept." },
  { code: "IN-WB", name: "West Bengal", type: "STATE", dca: "WB Directorate of Drugs Control", council: "West Bengal Pharmacy Council", labour: "WB Labour Department" },
  // 8 Union Territories
  { code: "IN-AN", name: "Andaman and Nicobar Islands", type: "UNION_TERRITORY", dca: "A&N Directorate of Health Services (Drugs)", council: "Pharmacy Council (A&N)", labour: "A&N Labour Department" },
  { code: "IN-CH", name: "Chandigarh", type: "UNION_TERRITORY", dca: "Chandigarh Drug Control Department", council: "Chandigarh Pharmacy Council", labour: "UT Labour Dept., Chandigarh" },
  { code: "IN-DN", name: "Dadra & Nagar Haveli and Daman & Diu", type: "UNION_TERRITORY", dca: "DNH & DD Food & Drug Admin.", council: "DNH & DD Pharmacy Council", labour: "Labour Dept., DNH & DD" },
  { code: "IN-DL", name: "Delhi (NCT)", type: "UNION_TERRITORY", dca: "Drugs Control Dept., Govt. of NCT Delhi", council: "Delhi Pharmacy Council", labour: "Labour Dept., GNCTD" },
  { code: "IN-JK", name: "Jammu and Kashmir", type: "UNION_TERRITORY", dca: "J&K Drug & Food Control Organisation", council: "J&K Pharmacy Council", labour: "J&K Labour & Employment" },
  { code: "IN-LA", name: "Ladakh", type: "UNION_TERRITORY", dca: "Ladakh Drugs Control Unit", council: "Ladakh Pharmacy Council", labour: "Ladakh Labour Dept." },
  { code: "IN-LD", name: "Lakshadweep", type: "UNION_TERRITORY", dca: "Lakshadweep Health Services (Drugs)", council: "Lakshadweep Pharmacy Council", labour: "Lakshadweep Labour Dept." },
  { code: "IN-PY", name: "Puducherry", type: "UNION_TERRITORY", dca: "Dept. of Drugs Control, Puducherry", council: "Puducherry Pharmacy Council", labour: "Labour Dept., Puducherry" },
] as const;

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
