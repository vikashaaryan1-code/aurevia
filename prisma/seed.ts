import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";
import { hashPassword, sha256, generateOpaqueCode } from "../src/lib/crypto";
import { INDIA_JURISDICTIONS, INTERNAL_DOC_DISCLAIMER } from "../src/lib/constants";

const prisma = new PrismaClient();

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function ensureSyntheticRxFile(fileName: string, patientName: string, doctorName: string, rxCode: string) {
  const dir = path.resolve(process.cwd(), "storage/private/prescriptions");
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, fileName);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
    <rect width="800" height="520" fill="#ffffff" stroke="#0C3035" stroke-width="4"/>
    <rect width="800" height="84" fill="#071A24"/>
    <text x="32" y="40" fill="#D5B45A" font-family="sans-serif" font-size="18" font-weight="bold">SYNTHETIC DEMO PRESCRIPTION — NOT VALID FOR REAL DISPENSING</text>
    <text x="32" y="66" fill="#ffffff" font-family="sans-serif" font-size="14">${doctorName} • Demo Clinic • Reg: DEMO-MC-2026-009</text>
    <text x="32" y="130" fill="#182A33" font-family="sans-serif" font-size="18" font-weight="bold">Patient: ${patientName}</text>
    <text x="520" y="130" fill="#182A33" font-family="sans-serif" font-size="16">Ref: ${rxCode}</text>
    <text x="32" y="160" fill="#475569" font-family="sans-serif" font-size="14">Date: ${new Date().toISOString().slice(0, 10)} • Age: 34Y</text>
    <line x1="32" y1="185" x2="768" y2="185" stroke="#cbd5e1" stroke-width="2"/>
    <text x="32" y="230" fill="#087F68" font-family="serif" font-size="36" font-weight="bold">Rx</text>
    <text x="90" y="235" fill="#071A24" font-family="sans-serif" font-size="18" font-weight="bold">1. Tab. Amoxicillin + Clavulanic Acid 625mg (Schedule H)</text>
    <text x="115" y="265" fill="#475569" font-family="sans-serif" font-size="15">Qty: 1 strip (10 tablets) — As directed by physician</text>
    <text x="90" y="315" fill="#071A24" font-family="sans-serif" font-size="18" font-weight="bold">2. Tab. Paracetamol 650mg (OTC)</text>
    <text x="115" y="345" fill="#475569" font-family="sans-serif" font-size="15">Qty: 1 strip (15 tablets) — SOS</text>
    <rect x="32" y="405" width="736" height="80" fill="#FBF6E8" stroke="#D5B45A" stroke-width="2"/>
    <text x="50" y="438" fill="#071A24" font-family="sans-serif" font-size="15" font-weight="bold">VERIFICATION CHECK: Store privately outside public/ • Pharmacist Sign-off Required</text>
    <text x="50" y="465" fill="#475569" font-family="sans-serif" font-size="13">AI OCR may only draft fields. Approval requires a Verified Registered Pharmacist.</text>
  </svg>`;
  const buf = Buffer.from(svg, "utf8");
  fs.writeFileSync(filePath, buf);
  return {
    storageKey: `prescriptions/${fileName}`,
    size: buf.length,
    hash: sha256(buf),
  };
}

async function main() {
  console.log("Seeding Akul Dravin Pharmacy AI OS database...");

  const existingSeed = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" } });
  const existingLicences = await prisma.outletLicence.count();
  if (existingSeed && existingLicences > 0) {
    console.log("ℹ️  Database already seeded (idempotent guard active). Skipping duplicate inserts.");
    console.log("   To wipe and re-seed from scratch, run: npm run db:reset");
    return;
  }

  // 1. SaaS Plans
  const plansData = [
    { code: "STARTER", name: "Starter", monthlyPriceInr: 999, maxOutlets: 1, maxUsers: 2, maxRiders: 1, aiMonthlyCredits: 250, featuresJson: JSON.stringify(["STOREFRONT", "CATALOGUE", "BASIC_POS", "BASIC_REPORTS"]) },
    { code: "GROWTH", name: "Growth", monthlyPriceInr: 2499, maxOutlets: 1, maxUsers: 5, maxRiders: 3, aiMonthlyCredits: 1000, featuresJson: JSON.stringify(["STOREFRONT", "CATALOGUE", "POS", "CRM", "WHATSAPP_CONNECTOR"]) },
    { code: "PROFESSIONAL", name: "Professional", monthlyPriceInr: 4999, maxOutlets: 2, maxUsers: 10, maxRiders: 6, aiMonthlyCredits: 2500, featuresJson: JSON.stringify(["STOREFRONT", "POS", "PURCHASES", "BATCH_EXPIRY", "HR", "CAMPAIGNS", "DELIVERY"]) },
    { code: "BUSINESS", name: "Business", monthlyPriceInr: 8999, maxOutlets: 5, maxUsers: 25, maxRiders: 15, aiMonthlyCredits: 6000, featuresJson: JSON.stringify(["MULTI_BRANCH", "CENTRAL_PRICING", "API_WEBHOOKS", "ADVANCED_ROLES", "COMPLIANCE"]) },
    { code: "FRANCHISE_NETWORK", name: "Franchise Network", monthlyPriceInr: 19999, maxOutlets: 50, maxUsers: 200, maxRiders: 100, aiMonthlyCredits: 25000, featuresJson: JSON.stringify(["HQ_CONSOLE", "FRANCHISE_ONBOARDING", "ROYALTY_LEDGER", "BRAND_KIT", "DOCUMENT_STUDIO", "AI_WORKFORCE"]) },
    { code: "ENTERPRISE", name: "Enterprise", monthlyPriceInr: 49999, maxOutlets: 500, maxUsers: 2000, maxRiders: 1000, aiMonthlyCredits: 100000, featuresJson: JSON.stringify(["DEDICATED_DB", "SSO", "CUSTOM_INTEGRATIONS", "PAN_INDIA_COMPLIANCE", "AI_WORKFORCE"]) },
  ];
  for (const p of plansData) {
    await prisma.plan.upsert({ where: { code: p.code }, update: p, create: p });
  }
  const franchisePlan = await prisma.plan.findUniqueOrThrow({ where: { code: "FRANCHISE_NETWORK" } });
  const growthPlan = await prisma.plan.findUniqueOrThrow({ where: { code: "GROWTH" } });

  // 2. All 28 States + 8 Union Territories
  for (const j of INDIA_JURISDICTIONS) {
    const isPilot = ["IN-BR", "IN-MH", "IN-DL", "IN-UP", "IN-KA"].includes(j.code);
    await prisma.jurisdiction.upsert({
      where: { code: j.code },
      update: {},
      create: {
        code: j.code,
        name: j.name,
        type: j.type,
        drugControlAuthority: j.dca,
        pharmacyCouncilName: j.council,
        labourDepartment: j.labour,
        ruleVersion: "2026.1",
        status: isPilot ? "PILOT_VERIFIED" : "REVIEW_REQUIRED",
        retailLicenceForms: "Form 20 (Non-Sch C/C1) & Form 21 (Sch C/C1) — Drugs Rules 1945",
        deliveryRuleSummary: isPilot
          ? "Doorstep delivery permitted subject to verified outlet licence, registered pharmacist supervision & legal counsel confirmation (G.S.R. 220(E) review)."
          : "REVIEW_REQUIRED — Legal counsel must verify state-specific e-pharmacy/doorstep delivery rules before activating outlet.",
        employmentCodeNote: "Check Four Labour Codes transition & state Shops & Establishments registration rules.",
        officialSourceUrl: "https://cdsco.gov.in/opencms/opencms/en/About-us/Functions/",
        nextReviewDate: daysFromNow(180),
      },
    });
  }

  // 3. Tenants (2 isolated tenants to prove multi-tenancy)
  const makkah = await prisma.tenant.upsert({
    where: { slug: "makkah-pharmacy" },
    update: {},
    create: {
      brandCode: "ADPH-BR-0001",
      slug: "makkah-pharmacy",
      name: "Makkah Pharmacy — Smart Store",
      legalName: "Makkah Pharmacy Retail Pvt. Ltd. (Synthetic Demo)",
      status: "ACTIVE",
      planId: franchisePlan.id,
      primaryColor: "#087F68",
      accentColor: "#D5B45A",
      supportPhone: "+91-98765-43210",
      supportEmail: "support@makkahpharmacy.demo",
      gstNumber: "10AABCM1234F1Z5",
      licenseVerified: true,
      agreementAcceptedAt: daysFromNow(-60),
      aiMonthlyBudgetInr: 15000,
      isDemo: true,
    },
  });

  const careplus = await prisma.tenant.upsert({
    where: { slug: "careplus-wellness" },
    update: {},
    create: {
      brandCode: "ADPH-BR-0002",
      slug: "careplus-wellness",
      name: "CarePlus Wellness",
      legalName: "CarePlus Retail LLP (Isolated Tenant B Demo)",
      status: "ACTIVE",
      planId: growthPlan.id,
      primaryColor: "#0C3035",
      accentColor: "#D5B45A",
      supportPhone: "+91-99887-76655",
      supportEmail: "hello@careplus.demo",
      gstNumber: "07AAFCC9999K1Z2",
      licenseVerified: true,
      agreementAcceptedAt: daysFromNow(-30),
      aiMonthlyBudgetInr: 5000,
      isDemo: true,
    },
  });

  // Subscriptions & SaaS Invoices
  const subMakkah = await prisma.subscription.create({
    data: {
      tenantId: makkah.id,
      planId: franchisePlan.id,
      status: "ACTIVE",
      amountInr: 19999,
      currentPeriodEnd: daysFromNow(25),
      usageOrders: 4,
      usageAiCredits: 182,
    },
  });
  await prisma.saasInvoice.upsert({
    where: { invoiceNumber: "SAAS-2026-1001" },
    update: {},
    create: {
      invoiceNumber: "SAAS-2026-1001",
      tenantId: makkah.id,
      subscriptionId: subMakkah.id,
      amountInr: 19999,
      taxInr: 3599.82,
      totalInr: 23598.82,
      status: "PAID",
      paymentRef: "PG_DEMO_SETTLED_1001",
      dueDate: daysFromNow(-5),
      paidAt: daysFromNow(-6),
    },
  });

  const subCareplus = await prisma.subscription.create({
    data: {
      tenantId: careplus.id,
      planId: growthPlan.id,
      status: "ACTIVE",
      amountInr: 2499,
      currentPeriodEnd: daysFromNow(20),
      usageOrders: 1,
      usageAiCredits: 12,
    },
  });
  await prisma.saasInvoice.upsert({
    where: { invoiceNumber: "SAAS-2026-1002" },
    update: {},
    create: {
      invoiceNumber: "SAAS-2026-1002",
      tenantId: careplus.id,
      subscriptionId: subCareplus.id,
      amountInr: 2499,
      taxInr: 449.82,
      totalInr: 2948.82,
      status: "PENDING",
      dueDate: daysFromNow(7),
    },
  });

  // 4. Franchise Agreements
  const frPatna = await prisma.franchiseAgreement.upsert({
    where: { franchiseCode: "ADPH-FR-000123" },
    update: {},
    create: {
      tenantId: makkah.id,
      franchiseCode: "ADPH-FR-000123",
      ownerName: "Imran Siddiqui",
      ownerEmail: "franchise@makkah.demo",
      ownerPhone: "+91-98350-11223",
      operatingFormat: "FOFO",
      territoryName: "Patna Central & Boring Road",
      territoryPincodes: JSON.stringify(["800001", "800013", "800004"]),
      status: "ACTIVE",
      oneTimeFeeInr: 250000,
      royaltyPercent: 6.0,
      marketingFundPct: 2.0,
      expiresAt: daysFromNow(365 * 3),
      dueDiligenceJson: JSON.stringify({ kyc: true, premisesVerified: true, territoryConflictFree: true, legalSigned: true }),
    },
  });

  const frMumbai = await prisma.franchiseAgreement.upsert({
    where: { franchiseCode: "ADPH-FR-000124" },
    update: {},
    create: {
      tenantId: makkah.id,
      franchiseCode: "ADPH-FR-000124",
      ownerName: "Rohan Deshmukh",
      ownerEmail: "rohan.deshmukh@partner.demo",
      ownerPhone: "+91-98200-44556",
      operatingFormat: "FOCO",
      territoryName: "Andheri West, Mumbai",
      territoryPincodes: JSON.stringify(["400053", "400058"]),
      status: "DUE_DILIGENCE",
      oneTimeFeeInr: 350000,
      royaltyPercent: 5.5,
      marketingFundPct: 2.0,
      expiresAt: daysFromNow(365 * 5),
      dueDiligenceJson: JSON.stringify({ kyc: true, premisesVerified: false, territoryConflictFree: true, legalSigned: false }),
    },
  });

  // 5. Outlets
  const patnaOutlet = await prisma.outlet.upsert({
    where: { outletCode: "ADPH-OT-000123-01" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletCode: "ADPH-OT-000123-01",
      name: "Makkah Pharmacy — Patna Flagship",
      operatingFormat: "FOFO",
      jurisdictionCode: "IN-BR",
      address: "Fraser Road, Opposite Dak Bungalow Chauraha, Patna",
      city: "Patna",
      pincode: "800001",
      phone: "+91-98765-43210",
      servicePincodes: JSON.stringify(["800001", "800004", "800013", "800020"]),
      status: "ACTIVE",
      franchiseId: frPatna.id,
      drugLicenceNumber: "BR-PAT-20B/21-DEMO-01",
      drugLicenceStatus: "VERIFIED",
      drugLicenceExpiry: daysFromNow(420),
      gstNumber: "10AABCM1234F1Z5",
    },
  });

  const gayaOutlet = await prisma.outlet.upsert({
    where: { outletCode: "ADPH-OT-000123-02" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletCode: "ADPH-OT-000123-02",
      name: "Makkah Pharmacy — Boring Road Express",
      operatingFormat: "COCO",
      jurisdictionCode: "IN-BR",
      address: "Boring Road Crossing, Patna",
      city: "Patna",
      pincode: "800013",
      phone: "+91-98765-43211",
      servicePincodes: JSON.stringify(["800013", "800001", "800025"]),
      status: "ACTIVE",
      franchiseId: frPatna.id,
      drugLicenceNumber: "BR-PAT-20/21-DEMO-02",
      drugLicenceStatus: "VERIFIED",
      drugLicenceExpiry: daysFromNow(32), // Expiring soon alert!
      gstNumber: "10AABCM1234F1Z5",
    },
  });

  const mumbaiPendingOutlet = await prisma.outlet.upsert({
    where: { outletCode: "ADPH-OT-000124-01" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletCode: "ADPH-OT-000124-01",
      name: "Makkah Pharmacy — Andheri West (Setup)",
      operatingFormat: "FOCO",
      jurisdictionCode: "IN-MH",
      address: "Link Road, Andheri West, Mumbai",
      city: "Mumbai",
      pincode: "400053",
      phone: "+91-98200-44556",
      servicePincodes: JSON.stringify(["400053", "400058"]),
      status: "LICENCE_REVIEW",
      franchiseId: frMumbai.id,
      drugLicenceNumber: "MH-MUM-PENDING",
      drugLicenceStatus: "PENDING",
      drugLicenceExpiry: daysFromNow(365),
    },
  });

  const careplusOutlet = await prisma.outlet.upsert({
    where: { outletCode: "ADPH-OT-000201-01" },
    update: {},
    create: {
      tenantId: careplus.id,
      outletCode: "ADPH-OT-000201-01",
      name: "CarePlus Wellness — Karol Bagh",
      operatingFormat: "COCO",
      jurisdictionCode: "IN-DL",
      address: "Ajmal Khan Road, Karol Bagh, New Delhi",
      city: "New Delhi",
      pincode: "110005",
      phone: "+91-99887-76655",
      servicePincodes: JSON.stringify(["110005", "110008"]),
      status: "ACTIVE",
      drugLicenceNumber: "DL-KB-20/21-DEMO-09",
      drugLicenceStatus: "VERIFIED",
      drugLicenceExpiry: daysFromNow(540),
    },
  });

  // Outlet Licences (form 20 & form 21 kept per-premises!)
  await prisma.outletLicence.createMany({
    data: [
      {
        tenantId: makkah.id,
        outletId: patnaOutlet.id,
        licenceType: "RETAIL_DRUG_20",
        licenceNumber: "BR-PAT-20-DEMO-01",
        holderName: "Makkah Pharmacy Retail Pvt. Ltd.",
        premisesAddress: patnaOutlet.address,
        permittedCatsJson: JSON.stringify(["OTC", "RX", "H"]),
        status: "VERIFIED",
        expiresAt: daysFromNow(420),
        evidenceHash: sha256("BR-PAT-20-DEMO-01"),
        verifiedAt: daysFromNow(-45),
      },
      {
        tenantId: makkah.id,
        outletId: patnaOutlet.id,
        licenceType: "RETAIL_DRUG_21",
        licenceNumber: "BR-PAT-21-DEMO-01",
        holderName: "Makkah Pharmacy Retail Pvt. Ltd.",
        premisesAddress: patnaOutlet.address,
        permittedCatsJson: JSON.stringify(["RX", "H", "H1", "COLD_CHAIN"]),
        status: "VERIFIED",
        expiresAt: daysFromNow(420),
        evidenceHash: sha256("BR-PAT-21-DEMO-01"),
        verifiedAt: daysFromNow(-45),
      },
      {
        tenantId: makkah.id,
        outletId: gayaOutlet.id,
        licenceType: "RETAIL_DRUG_20",
        licenceNumber: "BR-PAT-20-DEMO-02",
        holderName: "Makkah Pharmacy Retail Pvt. Ltd.",
        premisesAddress: gayaOutlet.address,
        permittedCatsJson: JSON.stringify(["OTC", "RX", "H"]),
        status: "VERIFIED",
        expiresAt: daysFromNow(32),
        evidenceHash: sha256("BR-PAT-20-DEMO-02"),
        verifiedAt: daysFromNow(-330),
      },
      {
        tenantId: makkah.id,
        outletId: mumbaiPendingOutlet.id,
        licenceType: "RETAIL_DRUG_20",
        licenceNumber: "MH-MUM-PENDING-01",
        holderName: "Rohan Deshmukh",
        premisesAddress: mumbaiPendingOutlet.address,
        permittedCatsJson: JSON.stringify(["OTC"]),
        status: "PENDING",
        expiresAt: daysFromNow(365),
      },
    ],
  });

  // 6. Users & Memberships (all share synthetic demo password: Demo@12345)
  const demoHash = hashPassword("Demo@12345");
  const usersSpec = [
    { email: "superadmin@akuldravin.demo", name: "Akul Dravin Admin", phone: "+91-90000-00001", role: "PLATFORM_SUPER_ADMIN", tenantId: makkah.id, outletId: null, mfa: true },
    { email: "finance@akuldravin.demo", name: "Priya Mehta (Finance)", phone: "+91-90000-00002", role: "PLATFORM_FINANCE", tenantId: makkah.id, outletId: null, mfa: true },
    { email: "hq@makkah.demo", name: "Tariq Anwar (HQ)", phone: "+91-90000-00003", role: "BRAND_HQ_ADMIN", tenantId: makkah.id, outletId: null, mfa: true },
    { email: "franchise@makkah.demo", name: "Imran Siddiqui", phone: "+91-98350-11223", role: "FRANCHISE_OWNER", tenantId: makkah.id, outletId: patnaOutlet.id, mfa: false },
    { email: "manager@makkah.demo", name: "Amit Verma", phone: "+91-90000-00005", role: "OUTLET_MANAGER", tenantId: makkah.id, outletId: patnaOutlet.id, mfa: false },
    { email: "pharmacist@makkah.demo", name: "Dr. Farhan Qureshi (R.Ph)", phone: "+91-90000-00006", role: "REGISTERED_PHARMACIST", tenantId: makkah.id, outletId: patnaOutlet.id, mfa: false },
    { email: "cashier@makkah.demo", name: "Sunita Kumari", phone: "+91-90000-00007", role: "CASHIER_POS", tenantId: makkah.id, outletId: patnaOutlet.id, mfa: false },
    { email: "inventory@makkah.demo", name: "Rajesh Singh", phone: "+91-90000-00008", role: "INVENTORY_MANAGER", tenantId: makkah.id, outletId: patnaOutlet.id, mfa: false },
    { email: "marketing@makkah.demo", name: "Neha Sharma", phone: "+91-90000-00009", role: "MARKETING_MANAGER", tenantId: makkah.id, outletId: patnaOutlet.id, mfa: false },
    { email: "hr@makkah.demo", name: "Kavita Joshi", phone: "+91-90000-00010", role: "HR_SUPERVISOR", tenantId: makkah.id, outletId: patnaOutlet.id, mfa: false },
    { email: "rider@makkah.demo", name: "Deepak Kumar (Rider)", phone: "+91-90000-00011", role: "DELIVERY_RIDER", tenantId: makkah.id, outletId: patnaOutlet.id, mfa: false },
    { email: "customer@makkah.demo", name: "Aisha Khan", phone: "+91-98111-22334", role: "CUSTOMER", tenantId: makkah.id, outletId: patnaOutlet.id, mfa: false },
    { email: "auditor@makkah.demo", name: "Vikram Nair (Auditor)", phone: "+91-90000-00013", role: "AUDITOR_READONLY", tenantId: makkah.id, outletId: null, mfa: true },
    { email: "compliance@akuldravin.demo", name: "Ananya Roy (Legal)", phone: "+91-90000-00014", role: "LEGAL_COMPLIANCE", tenantId: makkah.id, outletId: null, mfa: true },
    // Isolated Tenant B user
    { email: "owner@careplus.demo", name: "Sanjay Gupta (Tenant B)", phone: "+91-99887-76655", role: "OUTLET_MANAGER", tenantId: careplus.id, outletId: careplusOutlet.id, mfa: false },
  ];

  const userMap: Record<string, { id: string; name: string }> = {};
  for (const u of usersSpec) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        name: u.name,
        phone: u.phone,
        passwordHash: demoHash,
        mfaEnabled: u.mfa,
        mfaSecret: u.mfa ? "123456" : null, // Synthetic pilot MFA OTP
      },
    });
    await prisma.membership.upsert({
      where: { userId_tenantId_role: { userId: user.id, tenantId: u.tenantId, role: u.role } },
      update: {},
      create: {
        userId: user.id,
        tenantId: u.tenantId,
        outletId: u.outletId,
        role: u.role,
      },
    });
    userMap[u.email] = { id: user.id, name: user.name };
  }

  // 7. Separate Professional Credentials (PRD v4.0 §5.1)
  await prisma.professionalCredential.createMany({
    data: [
      {
        tenantId: makkah.id,
        userId: userMap["pharmacist@makkah.demo"].id,
        credentialClass: "ACADEMIC_DEGREE",
        title: "B.Pharm (Bachelor of Pharmacy)",
        issuingAuthority: "Aryabhatta Knowledge University (Synthetic Demo)",
        registrationNumber: "AKU-BP-2019-1142",
        jurisdictionCode: "IN-BR",
        status: "VERIFIED",
        verificationMethod: "MANUAL_DOCUMENT_REVIEW",
        verifiedById: userMap["compliance@akuldravin.demo"].id,
        verifiedAt: daysFromNow(-60),
      },
      {
        tenantId: makkah.id,
        userId: userMap["pharmacist@makkah.demo"].id,
        credentialClass: "STATE_PHARMACY_COUNCIL_REG",
        title: "Registered Pharmacist — Bihar State Pharmacy Council",
        issuingAuthority: "Bihar State Pharmacy Council",
        registrationNumber: "BSPC/2021/48921",
        jurisdictionCode: "IN-BR",
        status: "VERIFIED",
        expiresAt: daysFromNow(365),
        verificationMethod: "MANUAL_OFFICIAL_REGISTER_CHECK",
        verifiedById: userMap["compliance@akuldravin.demo"].id,
        verifiedAt: daysFromNow(-50),
      },
      {
        tenantId: makkah.id,
        userId: userMap["pharmacist@makkah.demo"].id,
        credentialClass: "COMPANY_PHARMACIST_ID",
        title: "Internal Company Pharmacist ID (ADPH-PH-000456)",
        issuingAuthority: "Makkah Pharmacy Retail Pvt. Ltd.",
        registrationNumber: "ADPH-PH-000456",
        jurisdictionCode: "IN-BR",
        status: "VERIFIED",
        verificationMethod: "INTERNAL_HR_ISSUED",
        verifiedById: userMap["hr@makkah.demo"].id,
        verifiedAt: daysFromNow(-45),
        notes: "Internal ID only — NOT a government registration certificate.",
      },
    ],
  });

  // 8. Categories & Products
  const categoriesData = [
    { slug: "fever-pain", name: "Fever & Pain Relief", nameHi: "बुखार और दर्द निवारक", sortOrder: 1 },
    { slug: "antibiotics-rx", name: "Prescription & Antibiotics", nameHi: "प्रिस्क्रिप्शन व एंटीबायोटिक्स", sortOrder: 2 },
    { slug: "diabetes-cardiac", name: "Diabetes & Cardiac Care", nameHi: "मधुमेह व हृदय देखभाल", sortOrder: 3 },
    { slug: "vitamins-wellness", name: "Vitamins & Immunity", nameHi: "विटामिन व इम्यूनिटी", sortOrder: 4 },
    { slug: "digestive-care", name: "Digestive Care", nameHi: "पाचन देखभाल", sortOrder: 5 },
    { slug: "derma-personal", name: "Skin & Personal Care", nameHi: "त्वचा व पर्सनल केयर", sortOrder: 6 },
    { slug: "baby-mother", name: "Baby & Mother Care", nameHi: "शिशु व मातृ देखभाल", sortOrder: 7 },
    { slug: "devices-diagnostics", name: "Health Devices", nameHi: "स्वास्थ्य उपकरण", sortOrder: 8 },
  ];
  const catMap: Record<string, string> = {};
  for (const c of categoriesData) {
    const rec = await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
    catMap[c.slug] = rec.id;
  }

  const productsData = [
    { sku: "MK-OTC-001", slug: "dolo-650-paracetamol", cat: "fever-pain", name: "Dolo 650 Tablet", generic: "Paracetamol (650mg)", mfr: "Micro Labs Ltd.", pack: "Strip of 15 tablets", mrp: 35, price: 31, schedule: "OTC", rx: false, gst: 12, cold: false, barcode: "8901117254012", reorder: 40 },
    { sku: "MK-RX-002", slug: "augmentin-625-duo", cat: "antibiotics-rx", name: "Augmentin 625 Duo Tablet", generic: "Amoxycillin (500mg) + Clavulanic Acid (125mg)", mfr: "GlaxoSmithKline", pack: "Strip of 10 tablets", mrp: 204, price: 185, schedule: "H", rx: true, gst: 12, cold: false, barcode: "8901571012345", reorder: 25 },
    { sku: "MK-RX-003", slug: "azithral-500-tablet", cat: "antibiotics-rx", name: "Azithral 500 Tablet", generic: "Azithromycin (500mg)", mfr: "Alembic Pharmaceuticals", pack: "Strip of 5 tablets", mrp: 126, price: 112, schedule: "H", rx: true, gst: 12, cold: false, barcode: "8901117881234", reorder: 30 },
    { sku: "MK-RX-004", slug: "glycomet-gp-1", cat: "diabetes-cardiac", name: "Glycomet-GP 1 Tablet", generic: "Glimepiride (1mg) + Metformin (500mg)", mfr: "USV Pvt. Ltd.", pack: "Strip of 15 tablets", mrp: 145, price: 129, schedule: "H", rx: true, gst: 12, cold: false, barcode: "8901117445512", reorder: 25 },
    { sku: "MK-RX-005", slug: "telma-40-tablet", cat: "diabetes-cardiac", name: "Telma 40 Tablet", generic: "Telmisartan (40mg)", mfr: "Glenmark Pharma", pack: "Strip of 15 tablets", mrp: 235, price: 209, schedule: "H", rx: true, gst: 12, cold: false, barcode: "8901117992211", reorder: 20 },
    { sku: "MK-OTC-006", slug: "shelcal-500-calcium", cat: "vitamins-wellness", name: "Shelcal 500 Tablet", generic: "Calcium Carbonate (500mg) + Vitamin D3 (250IU)", mfr: "Torrent Pharma", pack: "Strip of 15 tablets", mrp: 144, price: 128, schedule: "OTC", rx: false, gst: 12, cold: false, barcode: "8901117334455", reorder: 35 },
    { sku: "MK-OTC-007", slug: "becosules-z-capsule", cat: "vitamins-wellness", name: "Becosules Z Capsule", generic: "Vitamin B-Complex + Vitamin C + Zinc", mfr: "Pfizer Ltd.", pack: "Strip of 20 capsules", mrp: 62, price: 55, schedule: "OTC", rx: false, gst: 12, cold: false, barcode: "8901117112233", reorder: 40 },
    { sku: "MK-OTC-008", slug: "digene-mint-gel", cat: "digestive-care", name: "Digene Acidity & Gas Gel Mint", generic: "Magnesium Hydroxide + Simethicone + Aluminium Hydroxide", mfr: "Abbott India", pack: "Bottle of 200ml", mrp: 165, price: 148, schedule: "OTC", rx: false, gst: 12, cold: false, barcode: "8901117556677", reorder: 20 },
    { sku: "MK-OTC-009", slug: "ors-electral-sachet", cat: "digestive-care", name: "Electral ORS Powder", generic: "WHO Formula Oral Rehydration Salts", mfr: "FDC Ltd.", pack: "Sachet of 21.8g", mrp: 24, price: 22, schedule: "OTC", rx: false, gst: 5, cold: false, barcode: "8901117667788", reorder: 60 },
    { sku: "MK-FMCG-010", slug: "cetaphil-gentle-cleanser", cat: "derma-personal", name: "Cetaphil Gentle Skin Cleanser", generic: "Soap-Free Dermatological Cleanser", mfr: "Galderma India", pack: "Bottle of 125ml", mrp: 399, price: 355, schedule: "FMCG", rx: false, gst: 18, cold: false, barcode: "8901117009911", reorder: 15 },
    { sku: "MK-FMCG-011", slug: "volini-pain-relief-gel", cat: "fever-pain", name: "Volini Pain Relief Gel", generic: "Diclofenac Diethylamine + Linseed Oil + Menthol", mfr: "Sun Pharma", pack: "Tube of 30g", mrp: 145, price: 129, schedule: "OTC", rx: false, gst: 12, cold: false, barcode: "8901117778899", reorder: 25 },
    { sku: "MK-DEV-012", slug: "omron-bp-monitor-hem7120", cat: "devices-diagnostics", name: "Omron HEM-7120 BP Monitor", generic: "Automatic Upper Arm Digital BP Monitor", mfr: "Omron Healthcare", pack: "1 Unit + Cuff + Batteries", mrp: 2490, price: 2099, schedule: "FMCG", rx: false, gst: 18, cold: false, barcode: "8901117223399", reorder: 5 },
    { sku: "MK-RX-013", slug: "pantocid-d-sr", cat: "digestive-care", name: "Pantocid D SR Capsule", generic: "Pantoprazole (40mg) + Domperidone (30mg)", mfr: "Sun Pharma", pack: "Strip of 15 capsules", mrp: 215, price: 192, schedule: "H", rx: true, gst: 12, cold: false, barcode: "8901117123987", reorder: 25 },
    { sku: "MK-COLD-014", slug: "human-mixtard-30-70", cat: "diabetes-cardiac", name: "Human Mixtard 30/70 Vial", generic: "Insulin Isophane (70%) + Soluble Insulin (30%)", mfr: "Novo Nordisk", pack: "10ml Vial (40 IU/ml) — Cold Chain", mrp: 198, price: 180, schedule: "H", rx: true, gst: 5, cold: true, barcode: "8901117654321", reorder: 10 },
    { sku: "MK-BABY-015", slug: "cerelac-wheat-apple", cat: "baby-mother", name: "Infant Wellness Feeding Kit", generic: "BPA-Free Silicone Bottle & Care Set", mfr: "MeeMee Care", pack: "Combo Pack", mrp: 549, price: 479, schedule: "FMCG", rx: false, gst: 12, cold: false, barcode: "8901117432198", reorder: 10 },
    { sku: "MK-OTC-016", slug: "vitamin-c-chewable-limcee", cat: "vitamins-wellness", name: "Limcee Vitamin C 500mg", generic: "Ascorbic Acid Chewable Tablet", mfr: "Abbott Healthcare", pack: "Strip of 15 tablets", mrp: 25, price: 22, schedule: "OTC", rx: false, gst: 12, cold: false, barcode: "8901117876543", reorder: 50 },
  ];

  const productMap: Record<string, string> = {};
  for (const p of productsData) {
    const prod = await prisma.product.upsert({
      where: { tenantId_sku: { tenantId: makkah.id, sku: p.sku } },
      update: {},
      create: {
        tenantId: makkah.id,
        categoryId: catMap[p.cat],
        sku: p.sku,
        slug: p.slug,
        barcode: p.barcode,
        name: p.name,
        genericComposition: p.generic,
        manufacturer: p.mfr,
        packSize: p.pack,
        gstPercent: p.gst,
        mrp: p.mrp,
        sellingPrice: p.price,
        drugSchedule: p.schedule,
        prescriptionReq: p.rx,
        coldChain: p.cold,
        storageCondition: p.cold ? "Keep refrigerated at 2°C – 8°C (Do not freeze)" : "Store below 25°C in a cool dry place",
        reorderLevel: p.reorder,
        description: `${p.name} (${p.generic}) manufactured by ${p.mfr}. ${p.rx ? "Schedule " + p.schedule + " medicine — valid prescription & pharmacist review required." : "Eligible OTC / wellness product."}`,
      },
    });
    productMap[p.sku] = prod.id;

    // Seed batches + StockLedger for Patna Flagship
    const b1Num = `B26-${p.sku.slice(-3)}-A`;
    const isNearExpiry = p.sku === "MK-OTC-009" || p.sku === "MK-OTC-007";
    const batch1 = await prisma.stockBatch.upsert({
      where: { outletId_productId_batchNumber: { outletId: patnaOutlet.id, productId: prod.id, batchNumber: b1Num } },
      update: {},
      create: {
        tenantId: makkah.id,
        outletId: patnaOutlet.id,
        productId: prod.id,
        batchNumber: b1Num,
        expiryDate: isNearExpiry ? daysFromNow(38) : daysFromNow(340),
        purchaseCost: Number((p.price * 0.72).toFixed(2)),
        mrp: p.mrp,
        rackBin: p.cold ? "FRIDGE-01" : `R-${p.sku.slice(-1)}`,
        onHandQty: p.sku === "MK-DEV-012" ? 8 : 65,
        status: "SELLABLE",
        supplierInvoice: "INV-SUP-2026-01",
      },
    });

    await prisma.stockLedger.create({
      data: {
        tenantId: makkah.id,
        outletId: patnaOutlet.id,
        productId: prod.id,
        batchId: batch1.id,
        eventType: "GOODS_RECEIVED",
        quantityDelta: batch1.onHandQty,
        balanceAfter: batch1.onHandQty,
        sourceRef: "GRN-INIT-2026-001",
        reason: "Opening verified stock receipt",
        actorId: userMap["inventory@makkah.demo"].id,
      },
    });

    // Second batch for selected items to showcase FEFO!
    if (p.sku === "MK-OTC-001" || p.sku === "MK-OTC-007") {
      const b2Num = `B27-${p.sku.slice(-3)}-B`;
      const batch2 = await prisma.stockBatch.upsert({
        where: { outletId_productId_batchNumber: { outletId: patnaOutlet.id, productId: prod.id, batchNumber: b2Num } },
        update: {},
        create: {
          tenantId: makkah.id,
          outletId: patnaOutlet.id,
          productId: prod.id,
          batchNumber: b2Num,
          expiryDate: daysFromNow(620),
          purchaseCost: Number((p.price * 0.71).toFixed(2)),
          mrp: p.mrp,
          rackBin: `R-${p.sku.slice(-1)}`,
          onHandQty: 120,
          status: "SELLABLE",
          supplierInvoice: "INV-SUP-2026-02",
        },
      });
      await prisma.stockLedger.create({
        data: {
          tenantId: makkah.id,
          outletId: patnaOutlet.id,
          productId: prod.id,
          batchId: batch2.id,
          eventType: "GOODS_RECEIVED",
          quantityDelta: 120,
          balanceAfter: 120,
          sourceRef: "GRN-INIT-2026-002",
          reason: "Secondary replenishment batch (FEFO later expiry)",
          actorId: userMap["inventory@makkah.demo"].id,
        },
      });
    }

    // Small stock at Boring Road outlet
    await prisma.stockBatch.upsert({
      where: { outletId_productId_batchNumber: { outletId: gayaOutlet.id, productId: prod.id, batchNumber: `BR26-${p.sku.slice(-3)}` } },
      update: {},
      create: {
        tenantId: makkah.id,
        outletId: gayaOutlet.id,
        productId: prod.id,
        batchNumber: `BR26-${p.sku.slice(-3)}`,
        expiryDate: daysFromNow(290),
        purchaseCost: Number((p.price * 0.72).toFixed(2)),
        mrp: p.mrp,
        rackBin: "B-01",
        onHandQty: 25,
        status: "SELLABLE",
      },
    });
  }

  // Isolated Tenant B Product (MUST NEVER appear in Tenant A queries!)
  const cpProd = await prisma.product.upsert({
    where: { tenantId_sku: { tenantId: careplus.id, sku: "CP-SECRET-001" } },
    update: {},
    create: {
      tenantId: careplus.id,
      categoryId: catMap["vitamins-wellness"],
      sku: "CP-SECRET-001",
      slug: "careplus-exclusive-omega",
      name: "CarePlus Exclusive Omega-3 (Tenant B)",
      genericComposition: "Omega-3 EPA/DHA Softgel",
      manufacturer: "CarePlus Labs",
      packSize: "Bottle of 60",
      mrp: 599,
      sellingPrice: 529,
      drugSchedule: "FMCG",
      prescriptionReq: false,
    },
  });
  await prisma.stockBatch.upsert({
    where: { outletId_productId_batchNumber: { outletId: careplusOutlet.id, productId: cpProd.id, batchNumber: "CP-B01" } },
    update: {},
    create: {
      tenantId: careplus.id,
      outletId: careplusOutlet.id,
      productId: cpProd.id,
      batchNumber: "CP-B01",
      expiryDate: daysFromNow(400),
      purchaseCost: 340,
      mrp: 599,
      onHandQty: 50,
    },
  });

  // 9. Suppliers & Purchase Orders
  const sup1 = await prisma.supplier.upsert({
    where: { tenantId_code: { tenantId: makkah.id, code: "SUP-PAT-01" } },
    update: {},
    create: {
      tenantId: makkah.id,
      code: "SUP-PAT-01",
      name: "MedLife Pharma Distributors Pvt. Ltd.",
      contactPerson: "Suresh Agarwal",
      phone: "+91-94310-12345",
      email: "orders@medlife-dist.demo",
      gstNumber: "10AAACM5555G1Z8",
      drugLicenceNo: "BR-20B-21B-DIST-88",
      leadTimeDays: 1,
      fillRatePct: 97.5,
    },
  });
  const sup2 = await prisma.supplier.upsert({
    where: { tenantId_code: { tenantId: makkah.id, code: "SUP-MUM-02" } },
    update: {},
    create: {
      tenantId: makkah.id,
      code: "SUP-MUM-02",
      name: "Bharat Wellness Wholesale LLP",
      contactPerson: "Karan Patel",
      phone: "+91-98201-98765",
      email: "dispatch@bharatwell.demo",
      gstNumber: "27AABCB2222H1Z1",
      drugLicenceNo: "MH-20B-21B-DIST-44",
      leadTimeDays: 3,
      fillRatePct: 95.0,
    },
  });

  await prisma.purchaseOrder.upsert({
    where: { poNumber: "PO-2026-0001" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      supplierId: sup1.id,
      poNumber: "PO-2026-0001",
      status: "APPROVED",
      totalAmount: 18400,
      notes: "Urgent replenishment for Dolo 650 & Electral ORS before peak season",
      createdById: userMap["inventory@makkah.demo"].id,
      items: {
        create: [
          { productId: productMap["MK-OTC-001"], orderedQty: 100, unitCost: 22.32 },
          { productId: productMap["MK-OTC-009"], orderedQty: 150, unitCost: 15.84 },
        ],
      },
    },
  });

  // 10. Customers & Consents
  const custAisha = await prisma.customer.upsert({
    where: { customerRef: "ADPH-CU-9F4A21" },
    update: {},
    create: {
      tenantId: makkah.id,
      userId: userMap["customer@makkah.demo"].id,
      customerRef: "ADPH-CU-9F4A21",
      name: "Aisha Khan",
      phone: "+91-98111-22334",
      email: "customer@makkah.demo",
      loyaltyPoints: 180,
      marketingSmsOptIn: true,
      marketingWaOptIn: true,
      marketingEmailOptIn: true,
      addresses: {
        create: {
          label: "Home",
          line1: "Flat 302, Al-Noor Residency, Boring Road",
          landmark: "Near Tapasya Complex",
          city: "Patna",
          pincode: "800013",
          isDefault: true,
        },
      },
      consents: {
        create: [
          { tenantId: makkah.id, purpose: "TRANSACTIONAL", channel: "WEB", granted: true, source: "CHECKOUT" },
          { tenantId: makkah.id, purpose: "MARKETING_WHATSAPP", channel: "WHATSAPP", granted: true, source: "OPT_IN_FORM" },
        ],
      },
    },
  });

  const custRahul = await prisma.customer.upsert({
    where: { customerRef: "ADPH-CU-3B7C88" },
    update: {},
    create: {
      tenantId: makkah.id,
      customerRef: "ADPH-CU-3B7C88",
      name: "Rahul Prasad",
      phone: "+91-98352-99881",
      email: "rahul.prasad@example.demo",
      loyaltyPoints: 60,
      marketingSmsOptIn: false,
      marketingWaOptIn: false,
      suppressed: true, // Opted out — must be suppressed in campaigns!
      addresses: {
        create: {
          label: "Office",
          line1: "Block B, Maurya Lok Complex",
          city: "Patna",
          pincode: "800001",
          isDefault: true,
        },
      },
    },
  });

  // 11. Employees & Rider
  const emp1 = await prisma.employee.upsert({
    where: { employeeCode: "ADPH-EMP-000789" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      userId: userMap["manager@makkah.demo"].id,
      employeeCode: "ADPH-EMP-000789",
      name: "Amit Verma",
      designation: "Outlet Manager",
      workerClass: "FULL_TIME_EMPLOYEE",
      jurisdictionCode: "IN-BR",
      phone: "+91-90000-00005",
      email: "manager@makkah.demo",
      shiftName: "Morning 08:00-16:00",
    },
  });

  const emp2 = await prisma.employee.upsert({
    where: { employeeCode: "ADPH-EMP-000790" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      userId: userMap["pharmacist@makkah.demo"].id,
      employeeCode: "ADPH-EMP-000790",
      name: "Dr. Farhan Qureshi (R.Ph)",
      designation: "Lead Registered Pharmacist",
      workerClass: "FULL_TIME_EMPLOYEE",
      jurisdictionCode: "IN-BR",
      phone: "+91-90000-00006",
      email: "pharmacist@makkah.demo",
      shiftName: "Morning 09:00-17:00",
    },
  });

  await prisma.attendanceEvent.createMany({
    data: [
      { tenantId: makkah.id, outletId: patnaOutlet.id, employeeId: emp1.id, eventType: "CLOCK_IN", method: "WEB_PIN" },
      { tenantId: makkah.id, outletId: patnaOutlet.id, employeeId: emp2.id, eventType: "CLOCK_IN", method: "QR" },
    ],
  });

  await prisma.workTask.createMany({
    data: [
      { tenantId: makkah.id, outletId: patnaOutlet.id, employeeId: emp2.id, title: "Review pending Rx upload RX-2026-0001", category: "PHARMACY", priority: "HIGH", status: "OPEN", dueDate: daysFromNow(0) },
      { tenantId: makkah.id, outletId: patnaOutlet.id, employeeId: emp1.id, title: "Renew Boring Road Express Drug Licence (32 days left)", category: "COMPLIANCE", priority: "HIGH", status: "OPEN", dueDate: daysFromNow(10) },
      { tenantId: makkah.id, outletId: patnaOutlet.id, employeeId: emp1.id, title: "Check near-expiry Electral ORS batch B26-009-A", category: "INVENTORY", priority: "NORMAL", status: "IN_PROGRESS", dueDate: daysFromNow(3) },
    ],
  });

  const rider = await prisma.rider.upsert({
    where: { riderCode: "ADPH-RD-000456" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      userId: userMap["rider@makkah.demo"].id,
      riderCode: "ADPH-RD-000456",
      name: "Deepak Kumar",
      phone: "+91-90000-00011",
      vehicleType: "EV_SCOOTER",
      vehicleNumber: "BR-01-EV-4421",
      licenceStatus: "VERIFIED",
      trainingCompleted: true,
      isOnShift: true,
      isAvailable: true,
      activeShiftStart: daysFromNow(0),
      codCashInHand: 420,
    },
  });

  await prisma.riderAsset.createMany({
    data: [
      { riderId: rider.id, assetType: "UNIFORM_SHIRT", serialNumber: "ADPH-UNI-L-0041", size: "L" },
      { riderId: rider.id, assetType: "HELMET", serialNumber: "ADPH-HLM-0041", size: "Standard" },
      { riderId: rider.id, assetType: "INSULATED_BAG", serialNumber: "ADPH-BAG-COLD-0019", size: "45L" },
      { riderId: rider.id, assetType: "ID_BADGE", serialNumber: "ADPH-BADGE-00456", size: "CR80" },
    ],
  });

  // 12. Prescriptions & Orders
  const rxFile = await ensureSyntheticRxFile("demo-rx-0001.svg", "Aisha Khan", "Dr. S. K. Sinha (MD)", "RX-2026-0001");

  const orderCompleted = await prisma.order.upsert({
    where: { reference: "ORD-2026-1001" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      customerId: custAisha.id,
      reference: "ORD-2026-1001",
      fulfilmentType: "DELIVERY",
      deliveryAddress: "Flat 302, Al-Noor Residency, Boring Road, Patna - 800013",
      deliveryPincode: "800013",
      status: "COMPLETED",
      paymentStatus: "PAID",
      paymentMethod: "UPI",
      paymentRef: "UPI_DEMO_88991",
      requiresPrescription: false,
      prescriptionStatus: "NOT_REQUIRED",
      subtotal: 483,
      taxAmount: 57.96,
      deliveryFee: 0,
      totalAmount: 540.96,
      etaRange: "Delivered",
      items: {
        create: [
          { productId: productMap["MK-FMCG-010"], productName: "Cetaphil Gentle Skin Cleanser", sku: "MK-FMCG-010", genericSnapshot: "Soap-Free Dermatological Cleanser", hsnCode: "3004", gstPercent: 18, unitMrp: 399, unitPrice: 355, quantity: 1, taxAmount: 42.6, lineTotal: 397.6, prescriptionReq: false, allocatedBatchNo: "B26-010-A" },
          { productId: productMap["MK-OTC-006"], productName: "Shelcal 500 Tablet", sku: "MK-OTC-006", genericSnapshot: "Calcium Carbonate + Vitamin D3", hsnCode: "3004", gstPercent: 12, unitMrp: 144, unitPrice: 128, quantity: 1, taxAmount: 15.36, lineTotal: 143.36, prescriptionReq: false, allocatedBatchNo: "B26-006-A" },
        ],
      },
      events: {
        create: [
          { eventType: "ORDER_CREATED", toState: "CONFIRMED", note: "Order placed via Customer Storefront", actorId: userMap["customer@makkah.demo"].id, actorRole: "CUSTOMER" },
          { eventType: "DELIVERED", fromState: "OUT_FOR_DELIVERY", toState: "COMPLETED", note: "Verified with one-time OTP", actorId: userMap["rider@makkah.demo"].id, actorRole: "DELIVERY_RIDER" },
        ],
      },
    },
  });

  const orderRxPending = await prisma.order.upsert({
    where: { reference: "ORD-2026-1002" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      customerId: custAisha.id,
      reference: "ORD-2026-1002",
      fulfilmentType: "DELIVERY",
      deliveryAddress: "Flat 302, Al-Noor Residency, Boring Road, Patna - 800013",
      deliveryPincode: "800013",
      status: "PENDING_REVIEW",
      paymentStatus: "PENDING",
      paymentMethod: "UPI",
      requiresPrescription: true,
      prescriptionStatus: "PENDING_REVIEW",
      subtotal: 216,
      taxAmount: 25.92,
      deliveryFee: 30,
      totalAmount: 271.92,
      etaRange: "45–60 mins after Pharmacist Approval",
      items: {
        create: [
          { productId: productMap["MK-RX-002"], productName: "Augmentin 625 Duo Tablet", sku: "MK-RX-002", genericSnapshot: "Amoxycillin 500mg + Clavulanic Acid 125mg", hsnCode: "3004", gstPercent: 12, unitMrp: 204, unitPrice: 185, quantity: 1, taxAmount: 22.2, lineTotal: 207.2, prescriptionReq: true },
          { productId: productMap["MK-OTC-001"], productName: "Dolo 650 Tablet", sku: "MK-OTC-001", genericSnapshot: "Paracetamol 650mg", hsnCode: "3004", gstPercent: 12, unitMrp: 35, unitPrice: 31, quantity: 1, taxAmount: 3.72, lineTotal: 34.72, prescriptionReq: false },
        ],
      },
      events: {
        create: [
          { eventType: "ORDER_CREATED", toState: "PENDING_REVIEW", note: "Held for Registered Pharmacist verification (Schedule H item detected).", actorId: userMap["customer@makkah.demo"].id, actorRole: "CUSTOMER" },
        ],
      },
    },
  });

  await prisma.prescription.upsert({
    where: { rxCode: "RX-2026-0001" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      customerId: custAisha.id,
      orderId: orderRxPending.id,
      rxCode: "RX-2026-0001",
      patientName: "Aisha Khan",
      doctorName: "Dr. S. K. Sinha (MD)",
      doctorRegNo: "DEMO-MC-2026-009",
      storageKey: rxFile.storageKey,
      fileMimeType: "image/svg+xml",
      fileSizeBytes: rxFile.size,
      fileSha256: rxFile.hash,
      ocrDraftJson: JSON.stringify({
        disclaimer: "AI OCR draft only — NOT clinical verification or approval.",
        extractedItems: ["Tab. Amoxicillin + Clavulanic Acid 625mg", "Tab. Paracetamol 650mg"],
        confidence: "MANUAL_VERIFICATION_REQUIRED",
      }),
      status: "PENDING_REVIEW",
      events: {
        create: [
          { eventType: "UPLOADED", note: "Prescription uploaded securely to private storage.", actorId: userMap["customer@makkah.demo"].id, actorRole: "CUSTOMER" },
        ],
      },
    },
  });

  const orderOutForDelivery = await prisma.order.upsert({
    where: { reference: "ORD-2026-1003" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      customerId: custRahul.id,
      reference: "ORD-2026-1003",
      fulfilmentType: "DELIVERY",
      deliveryAddress: "Block B, Maurya Lok Complex, Patna - 800001",
      deliveryPincode: "800001",
      status: "OUT_FOR_DELIVERY",
      paymentStatus: "UNPAID",
      paymentMethod: "COD",
      requiresPrescription: false,
      prescriptionStatus: "NOT_REQUIRED",
      subtotal: 2099,
      taxAmount: 377.82,
      deliveryFee: 0,
      totalAmount: 2476.82,
      etaRange: "15–25 mins",
      items: {
        create: [
          { productId: productMap["MK-DEV-012"], productName: "Omron HEM-7120 BP Monitor", sku: "MK-DEV-012", genericSnapshot: "Automatic Digital BP Monitor", hsnCode: "9018", gstPercent: 18, unitMrp: 2490, unitPrice: 2099, quantity: 1, taxAmount: 377.82, lineTotal: 2476.82, prescriptionReq: false, allocatedBatchNo: "B26-012-A" },
        ],
      },
      events: {
        create: [
          { eventType: "ORDER_CREATED", toState: "CONFIRMED", note: "COD order confirmed", actorId: userMap["manager@makkah.demo"].id, actorRole: "OUTLET_MANAGER" },
          { eventType: "DISPATCHED", fromState: "PACKING", toState: "OUT_FOR_DELIVERY", note: "Assigned to rider ADPH-RD-000456", actorId: userMap["manager@makkah.demo"].id, actorRole: "OUTLET_MANAGER" },
        ],
      },
    },
  });

  await prisma.deliveryJob.upsert({
    where: { orderId: orderOutForDelivery.id },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      orderId: orderOutForDelivery.id,
      riderId: rider.id,
      status: "OUT_FOR_DELIVERY",
      maskedCustomerName: "Rahul P.",
      maskedPhone: "******9881",
      deliveryZone: "800001 — Fraser / Maurya Lok",
      addressSummary: "Block B, Maurya Lok Complex, Patna - 800001",
      deliveryOtp: "4829",
      pickupScanCode: "SEAL-PAT-1003",
      codAmountToCollect: 2476.82,
      acceptedAt: daysFromNow(0),
      pickedUpAt: daysFromNow(0),
    },
  });

  // 13. Financial & Royalty Ledgers (real persisted entries!)
  await prisma.financialLedger.createMany({
    data: [
      { tenantId: makkah.id, outletId: patnaOutlet.id, entryType: "SALE", direction: "CREDIT", amountInr: 540.96, taxInr: 57.96, sourceType: "ORDER", sourceRef: "ORD-2026-1001", description: "Completed storefront order (UPI)", status: "RECONCILED", actorId: userMap["manager@makkah.demo"].id },
      { tenantId: makkah.id, outletId: patnaOutlet.id, entryType: "POS_SALE", direction: "CREDIT", amountInr: 1280.0, taxInr: 137.14, sourceType: "POS_SALE", sourceRef: "INV-POS-2026-0001", description: "Counter walk-in OTC sale (Cash)", status: "POSTED", actorId: userMap["cashier@makkah.demo"].id },
      { tenantId: makkah.id, outletId: patnaOutlet.id, entryType: "POS_SALE", direction: "CREDIT", amountInr: 890.5, taxInr: 95.41, sourceType: "POS_SALE", sourceRef: "INV-POS-2026-0002", description: "Counter walk-in wellness sale (UPI)", status: "RECONCILED", actorId: userMap["cashier@makkah.demo"].id },
      { tenantId: makkah.id, entryType: "SUBSCRIPTION_PAYMENT", direction: "CREDIT", amountInr: 23598.82, taxInr: 3599.82, sourceType: "SAAS_INVOICE", sourceRef: "SAAS-2026-1001", description: "Franchise Network Monthly SaaS Plan", status: "RECONCILED", actorId: userMap["finance@akuldravin.demo"].id },
    ],
  });

  await prisma.royaltyLedger.create({
    data: {
      tenantId: makkah.id,
      franchiseId: frPatna.id,
      outletId: patnaOutlet.id,
      periodMonth: "2026-12",
      eligibleSalesInr: 2711.46,
      royaltyRatePct: 6.0,
      royaltyAmountInr: 162.69,
      marketingFundInr: 54.23,
      netPayableInr: 216.92,
      status: "STATEMENT_ISSUED",
      sourceRefsJson: JSON.stringify(["ORD-2026-1001", "INV-POS-2026-0001", "INV-POS-2026-0002"]),
    },
  });

  // 14. Verified Review, Support Ticket, CRM Leads
  await prisma.review.create({
    data: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      orderId: orderCompleted.id,
      customerId: custAisha.id,
      overallRating: 5,
      packagingRating: 5,
      deliveryRating: 5,
      comment: "Very neat tamper-evident packaging and genuine batch expiry visible on the bill. Fast delivery in Patna!",
      verifiedBadge: true,
      moderationStatus: "PUBLISHED",
      aiSentiment: "POSITIVE",
      aiTopicsJson: JSON.stringify(["packaging", "delivery_speed", "batch_transparency"]),
    },
  });

  await prisma.supportTicket.upsert({
    where: { ticketCode: "TKT-2026-0001" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      customerId: custAisha.id,
      orderRef: "ORD-2026-1002",
      ticketCode: "TKT-2026-0001",
      category: "PRESCRIPTION",
      urgency: "HIGH",
      status: "ASSIGNED",
      subject: "Checking pharmacist review timing for my Rx order",
      description: "Uploaded prescription RX-2026-0001 ten minutes ago. Requesting confirmation ETA.",
      ownerId: userMap["pharmacist@makkah.demo"].id,
      slaDueAt: daysFromNow(1),
    },
  });

  await prisma.lead.createMany({
    data: [
      { tenantId: makkah.id, leadCode: "LD-2026-001", leadType: "FRANCHISE", name: "Dr. Arvind Kumar", phone: "+91-94312-55667", city: "Muzaffarpur", source: "WEB", stage: "QUALIFIED", priority: "HIGH", ownerId: userMap["hq@makkah.demo"].id, notes: "Interested in FOFO model near Sadar Hospital road (800 sq ft premises).", aiSummaryDraft: "High-intent franchise enquiry with existing commercial premises; requires territory conflict check & drug licence checklist." },
      { tenantId: makkah.id, leadCode: "LD-2026-002", leadType: "CUSTOMER", name: "Meena Devi", phone: "+91-98354-77889", city: "Patna", source: "WALK_IN", stage: "CONTACTED", priority: "MEDIUM", ownerId: userMap["manager@makkah.demo"].id, notes: "Requested home delivery subscription info for wellness/vitamins (non-Rx only)." },
      { tenantId: makkah.id, leadCode: "LD-2026-003", leadType: "FRANCHISE", name: "Sandeep Malhotra", phone: "+91-98100-33445", city: "Lucknow", source: "REFERRAL", stage: "PROPOSAL", priority: "HIGH", ownerId: userMap["hq@makkah.demo"].id, notes: "Reviewing FOCO financial disclosures (marked estimates only)." },
    ],
  });

  // 15. Campaigns & Brand Assets
  await prisma.campaign.createMany({
    data: [
      {
        tenantId: makkah.id,
        name: "Winter Wellness & Immunity Essentials (OTC Only)",
        channel: "WHATSAPP",
        objective: "Repeat OTC orders from opted-in customers",
        audienceSegment: "Opted-in Patna Wellness Buyers",
        eligibleCount: 1,
        suppressedCount: 1, // Rahul Prasad suppressed!
        draftCopyEn: "Stay ready this season with approved OTC vitamins, ORS & skin care at Makkah Pharmacy Patna. Order online or visit Fraser Road. Subject to availability; T&C apply.",
        draftCopyHi: "मक्का फ़ार्मेसी पटना में स्वीकृत OTC विटामिन, ORS और स्किन केयर उत्पादों के साथ मौसम के लिए तैयार रहें। नियम व शर्तें लागू।",
        budgetCapInr: 5000,
        policyCheckPassed: true,
        policyWarningsJson: JSON.stringify([]),
        status: "PENDING_APPROVAL",
      },
      {
        tenantId: makkah.id,
        name: "Digital BP Monitor Health Camp Notice",
        channel: "SOCIAL_BANNER",
        objective: "Awareness for diagnostic devices",
        audienceSegment: "Patna Pincodes 800001-800020",
        eligibleCount: 1,
        suppressedCount: 0,
        draftCopyEn: "Check your blood pressure device accuracy with our approved Omron range. No medical claims; consult your physician for readings. T&C apply.",
        budgetCapInr: 2500,
        policyCheckPassed: true,
        status: "PUBLISHED",
        approvedById: userMap["hq@makkah.demo"].id,
        publishedAt: daysFromNow(-4),
      },
    ],
  });

  await prisma.brandAsset.createMany({
    data: [
      { tenantId: makkah.id, assetCode: "ADPH-AST-LOGO-V4", category: "LOGO", title: "Master Logo Lockup (Navy / Emerald / Gold)", version: "4.0", status: "PUBLISHED", description: "Primary vector lockup, clearspace rules & dark/light backgrounds.", usageRules: "Franchisees may not distort or alter core colors without HQ approval." },
      { tenantId: makkah.id, assetCode: "ADPH-AST-BAG-V3", category: "PACKAGING", title: "Tamper-Evident Branded Delivery Bag Spec", version: "3.2", status: "PUBLISHED", description: "Insulated 45L cold-chain bag & seal tag artwork.", usageRules: "Mandatory seal inspection before rider dispatch." },
      { tenantId: makkah.id, assetCode: "ADPH-AST-UNI-V4", category: "UNIFORM", title: "Rider & Pharmacist Dress Code Guide", version: "4.0", status: "PUBLISHED", description: "Shirt, helmet safety marking & company-issued ID badge layout.", usageRules: "Must not imply government employment or regulatory endorsement." },
    ],
  });

  // 16. All 10 AI Agent Configs (PRD v3.0 §8.1 & v4.0 §13.1)
  const agents = [
    { agentKey: "SUPPORT_CONCIERGE", name: "Customer AI Concierge", autonomyTier: "TIER_3_BOUNDED", allowedToolsJson: JSON.stringify(["search_catalogue", "lookup_order_status", "create_support_ticket"]), forbiddenRules: "Cannot diagnose, recommend dosage, substitute medicines or approve prescriptions." },
    { agentKey: "SALES_COPILOT", name: "Sales Copilot", autonomyTier: "TIER_2_PREPARE", allowedToolsJson: JSON.stringify(["summarise_leads", "draft_followup"]), forbiddenRules: "Cannot promise availability, alter prices or send bulk messages unapproved." },
    { agentKey: "INVENTORY_ANALYST", name: "Inventory & Procurement Analyst", autonomyTier: "TIER_1_RECOMMEND", allowedToolsJson: JSON.stringify(["detect_low_stock", "detect_expiry_risk", "draft_po"]), forbiddenRules: "Cannot place POs or write off stock without manager approval." },
    { agentKey: "CAMPAIGN_COPILOT", name: "Campaign Copilot", autonomyTier: "TIER_2_PREPARE", allowedToolsJson: JSON.stringify(["draft_copy", "policy_check_copy", "estimate_audience"]), forbiddenRules: "Cannot promote Schedule H/H1/X, fabricate claims, bypass consent or exceed caps." },
    { agentKey: "CREATIVE_STUDIO", name: "Creative & Brand Studio AI", autonomyTier: "TIER_2_PREPARE", allowedToolsJson: JSON.stringify(["draft_template", "localize_copy"]), forbiddenRules: "Cannot invent government seals, pharmacist credentials or regulatory approvals." },
    { agentKey: "FRANCHISE_ANALYST", name: "Franchise Network Copilot", autonomyTier: "TIER_0_OBSERVE", allowedToolsJson: JSON.stringify(["summarise_outlets", "flag_missing_docs"]), forbiddenRules: "Cannot approve/suspend franchises or alter agreements." },
    { agentKey: "FINANCE_ASSISTANT", name: "Finance Assistant", autonomyTier: "TIER_1_RECOMMEND", allowedToolsJson: JSON.stringify(["summarise_ledger", "explain_royalty_variance"]), forbiddenRules: "Cannot move funds, issue refunds or mutate ledger entries." },
    { agentKey: "HR_ASSISTANT", name: "Workforce & HR Assistant", autonomyTier: "TIER_1_RECOMMEND", allowedToolsJson: JSON.stringify(["draft_roster", "summarise_tasks"]), forbiddenRules: "Cannot hire, fire, discipline, alter pay or infer sensitive employee traits." },
    { agentKey: "COMPLIANCE_ASSISTANT", name: "Compliance Rule Assistant", autonomyTier: "TIER_2_PREPARE", allowedToolsJson: JSON.stringify(["ocr_draft", "impact_assessment_draft"]), forbiddenRules: "Cannot publish legal rules or approve licences/credentials." },
    { agentKey: "DISPATCH_AI", name: "Dispatch Optimizer AI", autonomyTier: "TIER_1_RECOMMEND", allowedToolsJson: JSON.stringify(["recommend_rider", "estimate_eta_range"]), forbiddenRules: "Cannot dispatch awaiting-Rx orders or auto-penalise riders." },
  ];
  for (const a of agents) {
    await prisma.aiAgentConfig.upsert({ where: { agentKey: a.agentKey }, update: {}, create: a });
  }

  // Automation Rules (v3.0 §15 & v4.0 §21)
  await prisma.automationRule.createMany({
    data: [
      { tenantId: makkah.id, triggerEvent: "PrescriptionUploaded", name: "Queue Pharmacist Review Task", actionSummary: "Create pharmacist review task + non-authoritative OCR draft", fallbackPolicy: "No AI approval; hold order in PENDING_REVIEW", executionCount: 1 },
      { tenantId: makkah.id, triggerEvent: "OutletLicenceExpiring", name: "30-Day Licence Renewal Alert", actionSummary: "Alert outlet manager & compliance team; create renewal case", fallbackPolicy: "Restrict regulated categories if expired", executionCount: 1 },
      { tenantId: makkah.id, triggerEvent: "ExpiryRiskDetected", name: "60-Day Batch Expiry Flag", actionSummary: "Flag FEFO batches for supplier return review", fallbackPolicy: "No automatic write-off without approval", executionCount: 2 },
      { tenantId: makkah.id, triggerEvent: "NegativeReviewReceived", name: "Service Recovery Case Creation", actionSummary: "Open ticket & alert outlet manager with SLA", fallbackPolicy: "Do not suppress legitimate criticism", executionCount: 0 },
    ],
  });

  // 17. Compliance Rule Change & Generated Documents with QR Tokens
  await prisma.ruleChange.create({
    data: {
      jurisdictionCode: "IN-BR",
      title: "Bihar Digital Record Retention Review (Form 20/21)",
      actReference: "Drugs Rules, 1945 + State Drug Controller Advisory",
      summary: "Review digital retention schedule and pharmacist sign-off export format for Form 20/21 retail outlets in Bihar.",
      impactAssessment: "Affects Patna Flagship & Boring Road outlets. No operational disruption pending legal sign-off.",
      effectiveFrom: daysFromNow(30),
      status: "REVIEW_REQUIRED",
      proposedById: userMap["compliance@akuldravin.demo"].id,
    },
  });

  await prisma.generatedDocument.upsert({
    where: { docCode: "ADPH-DOC-1001" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      docCode: "ADPH-DOC-1001",
      qrToken: "qr-valid-makkah-ph-456",
      templateFamily: "PHARMACIST_ENGAGEMENT",
      templateVersion: "v4.0",
      language: "en",
      jurisdictionCode: "IN-BR",
      title: "Pharmacist Internal Engagement & ID Confirmation",
      recipientName: "Dr. Farhan Qureshi (R.Ph)",
      recipientType: "REGISTERED_PHARMACIST",
      bodyText: "This confirms internal engagement of Dr. Farhan Qureshi at Makkah Pharmacy — Patna Flagship (ADPH-OT-000123-01). Separately verified Bihar State Pharmacy Council Reg: BSPC/2021/48921.",
      disclaimerText: INTERNAL_DOC_DISCLAIMER,
      signatureHash: sha256("ADPH-DOC-1001|ISSUED"),
      status: "ISSUED",
      createdById: userMap["hr@makkah.demo"].id,
      approvedById: userMap["compliance@akuldravin.demo"].id,
      issuedAt: daysFromNow(-12),
    },
  });

  await prisma.generatedDocument.upsert({
    where: { docCode: "ADPH-DOC-1002" },
    update: {},
    create: {
      tenantId: makkah.id,
      outletId: patnaOutlet.id,
      docCode: "ADPH-DOC-1002",
      qrToken: "qr-revoked-old-id-099",
      templateFamily: "RIDER_ID",
      templateVersion: "v3.0",
      language: "en",
      jurisdictionCode: "IN-BR",
      title: "Superseded Rider Internal ID Badge",
      recipientName: "Former Contractor (Demo)",
      recipientType: "RIDER",
      bodyText: "Previously issued internal ID badge. Now revoked for audit testing.",
      disclaimerText: INTERNAL_DOC_DISCLAIMER,
      signatureHash: sha256("ADPH-DOC-1002|REVOKED"),
      status: "REVOKED",
      revocationReason: "Contract ended — badge deactivated",
      createdById: userMap["hr@makkah.demo"].id,
      approvedById: userMap["hq@makkah.demo"].id,
      issuedAt: daysFromNow(-120),
    },
  });

  // 18. Approval Request & Initial Audit Events
  await prisma.approvalRequest.create({
    data: {
      tenantId: makkah.id,
      outletId: mumbaiPendingOutlet.id,
      requestType: "FRANCHISE_ACTIVATE",
      entityType: "Outlet",
      entityId: mumbaiPendingOutlet.id,
      title: "Activate Outlet ADPH-OT-000124-01 (Andheri West) — Pending Form 20/21 verification",
      beforeDiffJson: JSON.stringify({ status: "LICENCE_REVIEW", drugLicenceStatus: "PENDING" }),
      afterDiffJson: JSON.stringify({ status: "ACTIVE", requiredCheck: "Verify MH FDA Drug Licence first" }),
      requestedById: userMap["hq@makkah.demo"].id,
      status: "PENDING",
    },
  });

  await prisma.auditEvent.createMany({
    data: [
      { requestId: generateOpaqueCode("REQ"), tenantId: makkah.id, outletId: patnaOutlet.id, actorId: userMap["superadmin@akuldravin.demo"].id, actorRole: "PLATFORM_SUPER_ADMIN", action: "TENANT_ACTIVATED", entityType: "Tenant", entityId: makkah.id, reason: "Pilot onboarding checklist passed (synthetic demo)" },
      { requestId: generateOpaqueCode("REQ"), tenantId: makkah.id, outletId: patnaOutlet.id, actorId: userMap["compliance@akuldravin.demo"].id, actorRole: "LEGAL_COMPLIANCE", action: "PHARMACIST_CREDENTIAL_VERIFIED", entityType: "ProfessionalCredential", entityId: "BSPC/2021/48921", reason: "Bihar State Pharmacy Council registration verified separately from academic degree" },
      { requestId: generateOpaqueCode("REQ"), tenantId: makkah.id, outletId: patnaOutlet.id, actorId: userMap["hr@makkah.demo"].id, actorRole: "HR_SUPERVISOR", action: "DOC_ISSUED", entityType: "GeneratedDocument", entityId: "ADPH-DOC-1001", reason: "Approved internal engagement confirmation with QR verification" },
    ],
  });

  console.log("✅ Seed completed successfully!");
  console.log("Demo accounts password for all personas: Demo@12345");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
