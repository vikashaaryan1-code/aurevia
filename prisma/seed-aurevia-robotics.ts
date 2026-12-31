/**
 * Idempotent Seed Script for AUREVIA HEALTH v7.0 AI + Robotics Super-Platform
 * Run: npm run db:seed:aurevia
 */
import { PrismaClient } from "@prisma/client";
import { DEFAULT_ROBOT_FLEET } from "../src/lib/robotics-engine";

const prisma = new PrismaClient();

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function main() {
  console.log("Seeding AUREVIA HEALTH v7.0 Robotics, Clinic, Hospital, Lab, Suitcase & Pharmacy Pro data...");

  const tenant = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" } });
  if (!tenant) {
    console.error("Default tenant 'makkah-pharmacy' not found. Run 'npm run db:seed' first.");
    return;
  }
  const outlet = await prisma.outlet.findFirst({ where: { tenantId: tenant.id } });
  const tenantId = tenant.id;
  const outletId = outlet?.id ?? null;

  // 1. Robotics Fleet (8 units spanning Pharmacy, Hospital, Clinic, Dark-Store)
  for (const bot of DEFAULT_ROBOT_FLEET) {
    await prisma.robotUnit.upsert({
      where: { unitCode: bot.unitCode },
      update: {},
      create: {
        tenantId,
        outletId,
        ...bot,
      },
    });
  }

  // Initial Robot Missions
  const rxArm = await prisma.robotUnit.findUnique({ where: { unitCode: "BOT-PH-001" } });
  const amr1 = await prisma.robotUnit.findUnique({ where: { unitCode: "BOT-HP-001" } });
  const uvBot = await prisma.robotUnit.findUnique({ where: { unitCode: "BOT-HP-003" } });
  const dsBot = await prisma.robotUnit.findUnique({ where: { unitCode: "BOT-DS-001" } });

  if (rxArm) {
    await prisma.robotMission.upsert({
      where: { missionCode: "MSN-2026-0001" },
      update: {},
      create: {
        tenantId,
        robotId: rxArm.id,
        missionCode: "MSN-2026-0001",
        missionType: "RX_DISPENSE",
        facilityType: "PHARMACY",
        sourceLocation: "FEFO Vault Rack B-04",
        targetLocation: "Pharmacist Counter #1",
        payloadSummary: "Amoxicillin + Clavulanic Acid 625mg (1 strip) — Schedule H",
        requiresRphUnlock: true,
        priority: "HIGH",
        status: "AWAITING_RPH_UNLOCK",
        etaSeconds: 45,
        requestedById: "SYSTEM_SEED",
        auditNote: "Held at R.Ph Dual-Key Safety Gate pending Registered Pharmacist unlock.",
      },
    });
  }
  if (amr1) {
    await prisma.robotMission.upsert({
      where: { missionCode: "MSN-2026-0002" },
      update: {},
      create: {
        tenantId,
        robotId: amr1.id,
        missionCode: "MSN-2026-0002",
        missionType: "WARD_DELIVERY",
        facilityType: "HOSPITAL",
        sourceLocation: "Central Hospital Pharmacy",
        targetLocation: "ICU Bed 02 (Floor 2)",
        payloadSummary: "Sealed Emergency IV Hydration Kit (Tamper-evident)",
        requiresRphUnlock: false,
        priority: "HIGH",
        status: "IN_PROGRESS",
        etaSeconds: 110,
        requestedById: "SYSTEM_SEED",
        startedAt: new Date(),
      },
    });
  }
  if (uvBot) {
    await prisma.robotMission.upsert({
      where: { missionCode: "MSN-2026-0003" },
      update: {},
      create: {
        tenantId,
        robotId: uvBot.id,
        missionCode: "MSN-2026-0003",
        missionType: "UVC_STERILIZE",
        facilityType: "HOSPITAL",
        sourceLocation: "Charging Bay 1",
        targetLocation: "OT Room 02",
        payloadSummary: "Automated 15-min UV-C disinfection cycle (PIR occupancy lock)",
        requiresRphUnlock: false,
        priority: "NORMAL",
        status: "QUEUED",
        etaSeconds: 900,
        requestedById: "SYSTEM_SEED",
      },
    });
  }
  if (dsBot) {
    await prisma.robotMission.upsert({
      where: { missionCode: "MSN-2026-0004" },
      update: {},
      create: {
        tenantId,
        robotId: dsBot.id,
        missionCode: "MSN-2026-0004",
        missionType: "OTC_PICK",
        facilityType: "DARK_STORE",
        sourceLocation: "Aisle 3 / Rack C-08",
        targetLocation: "Dispatch Packing Bay 2",
        payloadSummary: "6 OTC wellness SKUs — 10-Min Express Tote #T-409",
        requiresRphUnlock: false,
        priority: "NORMAL",
        status: "IN_PROGRESS",
        etaSeconds: 58,
        requestedById: "SYSTEM_SEED",
        startedAt: new Date(),
      },
    });
  }

  // 2. Doctors & Clinic Appointments
  const doctors = [
    {
      doctorCode: "DOC-001",
      name: "Dr. A. Sharma",
      qualification: "MBBS, MD (Medicine)",
      specialty: "General Medicine",
      nmcRegNo: "DEMO-NMC-44102",
      verificationStatus: "VERIFIED",
      chamberName: "Aurevia Flagship OPD Clinic",
      consultationFeeInr: 500,
      cabinLabel: "CABIN 1",
      status: "BUSY",
      availableSlotsJson: JSON.stringify(["10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "4:30 PM", "5:00 PM"]),
    },
    {
      doctorCode: "DOC-002",
      name: "Dr. R. Mehta",
      qualification: "MBBS, MS (Ortho)",
      specialty: "Orthopedics",
      nmcRegNo: "DEMO-NMC-55218",
      verificationStatus: "VERIFIED",
      chamberName: "Aurevia Multi-Specialty Wing",
      consultationFeeInr: 700,
      cabinLabel: "CABIN 2",
      status: "AVAILABLE",
      availableSlotsJson: JSON.stringify(["10:00 AM", "11:00 AM", "12:30 PM", "5:00 PM", "6:00 PM"]),
    },
    {
      doctorCode: "DOC-003",
      name: "Dr. Priya Iyer",
      qualification: "MBBS, DM (Cardiology)",
      specialty: "Cardiology",
      nmcRegNo: "DEMO-NMC-61830",
      verificationStatus: "VERIFIED",
      chamberName: "Aurevia Heart & Diagnostics",
      consultationFeeInr: 1000,
      cabinLabel: "CABIN 3",
      status: "AVAILABLE",
      availableSlotsJson: JSON.stringify(["11:00 AM", "12:00 PM", "4:00 PM", "5:30 PM"]),
    },
    {
      doctorCode: "DOC-004",
      name: "Dr. N. Khan",
      qualification: "MBBS, DCH",
      specialty: "Pediatrics",
      nmcRegNo: "DEMO-NMC-70941",
      verificationStatus: "VERIFIED",
      chamberName: "Aurevia Family & Kids Care",
      consultationFeeInr: 600,
      cabinLabel: "CABIN 4",
      status: "AVAILABLE",
      availableSlotsJson: JSON.stringify(["10:30 AM", "11:30 AM", "4:30 PM", "6:00 PM"]),
    },
  ];
  for (const d of doctors) {
    await prisma.doctorListing.upsert({
      where: { doctorCode: d.doctorCode },
      update: {},
      create: { tenantId, ...d },
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const existingAppts = await prisma.clinicAppointment.count({ where: { tenantId } });
  if (existingAppts === 0) {
    await prisma.clinicAppointment.createMany({
      data: [
        { tenantId, doctorCode: "DOC-001", doctorName: "Dr. A. Sharma", department: "General Medicine", tokenNumber: "A-16", patientName: "Rahul Verma", patientPhone: "******4410", visitDate: today, slotTime: "11:00 AM", channel: "WHATSAPP_BOT", status: "IN_CABIN", reminderT1Sent: true, reminderT2hSent: true, parchiSummary: "Paracetamol 650 (1-0-1 · 3d), ORS (2x daily)", chosenPharmacyName: "Patient Choice — Makkah Pharmacy", feeInr: 500, paymentMethod: "UPI" },
        { tenantId, doctorCode: "DOC-001", doctorName: "Dr. A. Sharma", department: "General Medicine", tokenNumber: "A-17", patientName: "Priya Nair", patientPhone: "******8821", visitDate: today, slotTime: "11:30 AM", channel: "KIOSK", status: "WAITING", reminderT1Sent: true, reminderT2hSent: true, feeInr: 500, paymentMethod: "UPI" },
        { tenantId, doctorCode: "DOC-002", doctorName: "Dr. R. Mehta", department: "Orthopedics", tokenNumber: "B-08", patientName: "Aman Gupta", patientPhone: "******1904", visitDate: today, slotTime: "12:00 PM", channel: "WEB", status: "CONFIRMED", reminderT1Sent: true, reminderT2hSent: false, feeInr: 700, paymentMethod: "CARD" },
        { tenantId, doctorCode: "DOC-003", doctorName: "Dr. Priya Iyer", department: "Cardiology", tokenNumber: "C-04", patientName: "Sunita Devi", patientPhone: "******3319", visitDate: today, slotTime: "11:00 AM", channel: "VOICE_AI", status: "NO_SHOW", reminderT1Sent: true, reminderT2hSent: true, feeInr: 1000, paymentMethod: "PENDING", paymentStatus: "PENDING" },
      ],
    });
  }

  // 3. Hospital Beds
  const beds = [
    { bedCode: "ICU-01", wardName: "ICU", floorLabel: "Floor 2", status: "OCCUPIED", patientDisplayName: "Patient #401 (Masked)", assignedNurse: "Nurse Anjali", oxygenConnected: true, lastUvcSterilizedAt: daysFromNow(-1) },
    { bedCode: "ICU-02", wardName: "ICU", floorLabel: "Floor 2", status: "OCCUPIED", patientDisplayName: "Patient #402 (Masked)", assignedNurse: "Nurse Kavita", oxygenConnected: true, lastUvcSterilizedAt: daysFromNow(-2) },
    { bedCode: "ICU-03", wardName: "ICU", floorLabel: "Floor 2", status: "CLEANING_UVC", assignedNurse: "LumenShield UV-C", oxygenConnected: true },
    { bedCode: "GEN-101", wardName: "GENERAL", floorLabel: "Floor 1", status: "AVAILABLE", oxygenConnected: false, lastUvcSterilizedAt: daysFromNow(0) },
    { bedCode: "GEN-102", wardName: "GENERAL", floorLabel: "Floor 1", status: "OCCUPIED", patientDisplayName: "Patient #108 (Masked)", assignedNurse: "Nurse Pooja", oxygenConnected: false },
    { bedCode: "PVT-201", wardName: "PRIVATE", floorLabel: "Floor 3", status: "AVAILABLE", oxygenConnected: true, lastUvcSterilizedAt: daysFromNow(0) },
    { bedCode: "EMR-01", wardName: "EMERGENCY", floorLabel: "Ground", status: "OCCUPIED", patientDisplayName: "Triage Case #09", assignedNurse: "Nurse Rakesh", oxygenConnected: true },
    { bedCode: "OT-02", wardName: "OT", floorLabel: "Floor 2", status: "CLEANING_UVC", assignedNurse: "OT Robotics Team", oxygenConnected: true },
  ];
  for (const b of beds) {
    await prisma.hospitalWardBed.upsert({
      where: { bedCode: b.bedCode },
      update: {},
      create: { tenantId, ...b },
    });
  }

  // 4. Lab Orders
  const labs = [
    { orderCode: "LAB-2026-101", barcode: "BC-990101", patientName: "Ravi Kumar", testName: "CBC + ESR Complete Panel", category: "PATHOLOGY", collectionMode: "HOME_PICKUP", status: "RELEASED", authorizedBy: "Dr. S. Kulkarni (MD Path — DEMO)", feeInr: 550, whatsappDelivered: true },
    { orderCode: "LAB-2026-102", barcode: "BC-990102", patientName: "Meena Sharma", testName: "HbA1c & Fasting Glucose", category: "BIOCHEMISTRY", collectionMode: "HOSPITAL_WARD", status: "IN_TRANSIT_ROBOT", feeInr: 680 },
    { orderCode: "LAB-2026-103", barcode: "BC-990103", patientName: "Arjun Patel", testName: "Lipid Profile + ECG", category: "HOME_PANEL", collectionMode: "HOME_PICKUP", status: "AWAITING_SIGNATORY", feeInr: 1299 },
  ];
  for (const l of labs) {
    await prisma.labOrder.upsert({
      where: { orderCode: l.orderCode },
      update: {},
      create: { tenantId, ...l },
    });
  }

  // 5. Suitcase Homecare Visits
  const visits = [
    { visitCode: "SC-2026-201", specialty: "ECG_AT_HOME", patientName: "S. Verma (Senior)", city: "Patna", addressSummary: "Boring Road, Sector 2", visitWindow: "Today 16:00–17:00", assignedTeam: "Nurse Team Alpha", feeInr: 799, status: "EN_ROUTE" },
    { visitCode: "SC-2026-202", specialty: "PHYSIOTHERAPY", patientName: "K. Devi", city: "Patna", addressSummary: "Kankarbagh Main Rd", visitWindow: "Tomorrow 10:00–11:00", assignedTeam: "PT R. Singh (BPT)", feeInr: 999, status: "SCHEDULED" },
  ];
  for (const v of visits) {
    await prisma.suitcaseVisit.upsert({
      where: { visitCode: v.visitCode },
      update: {},
      create: { tenantId, ...v },
    });
  }

  // 6. Chronic Refills, Khata Credit Ageing, Expenses, Cold Chain & Recalls
  const existingRefills = await prisma.chronicRefill.count({ where: { tenantId } });
  if (existingRefills === 0) {
    await prisma.chronicRefill.createMany({
      data: [
        { tenantId, customerName: "Ramesh Kumar", customerPhone: "******2210", medicineName: "Telmisartan 40mg (BP)", frequencyLabel: "1 tab daily", courseDays: 30, lastBillAmountInr: 340, nextDueDate: daysFromNow(2), status: "DUE_SOON" },
        { tenantId, customerName: "Savitri Devi", customerPhone: "******6642", medicineName: "Metformin 500mg + Strips", frequencyLabel: "2 tabs daily", courseDays: 30, lastBillAmountInr: 1370, nextDueDate: daysFromNow(1), status: "DUE_SOON" },
        { tenantId, customerName: "Mohit Jain", customerPhone: "******9108", medicineName: "Levothyroxine 50mcg (Thyroid)", frequencyLabel: "1 tab empty stomach", courseDays: 30, lastBillAmountInr: 220, nextDueDate: daysFromNow(9), status: "UPCOMING" },
      ],
    });
  }

  const existingKhata = await prisma.khataEntry.count({ where: { tenantId } });
  if (existingKhata === 0) {
    await prisma.khataEntry.createMany({
      data: [
        { tenantId, partyName: "Maa Durga Medical Hall", partyType: "WHOLESALE_B2B", routeName: "Bochahan Route", rateSlab: "W", billRef: "SMA/26-27/00482", amountDueInr: 68400, creditDays: 21, dueDate: daysFromNow(-8), status: "OVERDUE" },
        { tenantId, partyName: "City Care Distributors", partyType: "WHOLESALE_B2B", routeName: "Kanti Route", rateSlab: "B", billRef: "SMA/26-27/00511", amountDueInr: 42150, creditDays: 30, dueDate: daysFromNow(12), status: "OPEN" },
        { tenantId, partyName: "Rahim Ali", partyType: "RETAIL", routeName: "Walk-in", rateSlab: "A", billRef: "POS-2026-881", amountDueInr: 860, creditDays: 7, dueDate: daysFromNow(-3), status: "OVERDUE" },
        { tenantId, partyName: "Sunita Devi", partyType: "RETAIL", routeName: "Walk-in", rateSlab: "A", billRef: "POS-2026-904", amountDueInr: 1250, creditDays: 14, dueDate: daysFromNow(5), status: "OPEN" },
      ],
    });
  }

  const existingExpenses = await prisma.expenseEntry.count({ where: { tenantId } });
  if (existingExpenses === 0) {
    await prisma.expenseEntry.createMany({
      data: [
        { tenantId, category: "MEDICINE_SUPPLIER", title: "Monthly Distributor Restock", amountInr: 54650, recordedDate: today },
        { tenantId, category: "RENT", title: "Flagship Premises Lease", amountInr: 42000, recordedDate: today },
        { tenantId, category: "STAFF_SALARY", title: "Clinical, Pharmacy & Rider Payroll", amountInr: 26000, recordedDate: today },
        { tenantId, category: "LAB_ELECTRICITY", title: "Cold-Chain Power & Lab Utilities", amountInr: 13660, recordedDate: today },
        { tenantId, category: "ROBOTICS_MAINT", title: "AMR LiDAR Calibration & UV-C Lamp", amountInr: 6800, recordedDate: today },
      ],
    });
  }

  const existingCC = await prisma.coldChainLog.count({ where: { tenantId } });
  if (existingCC === 0) {
    await prisma.coldChainLog.createMany({
      data: [
        { tenantId, unitName: "Fridge-01 (Insulin & Biologics)", tempCelsius: 4.2, status: "IN_RANGE", source: "BOT_SENSOR" },
        { tenantId, unitName: "Fridge-02 (Vaccines)", tempCelsius: 5.1, status: "IN_RANGE", source: "BOT_SENSOR" },
        { tenantId, unitName: "Cold Van-01 (Route A)", tempCelsius: 7.4, status: "WARNING", source: "BOT_SENSOR" },
      ],
    });
  }

  await prisma.batchRecallNotice.upsert({
    where: { recallCode: "RCL-2026-009" },
    update: {},
    create: {
      tenantId,
      recallCode: "RCL-2026-009",
      productName: "Cough Syrup DX (Demo Alert)",
      batchNumber: "DX-2025-882",
      reason: "Voluntary manufacturer stability inspection — synthetic pilot recall test.",
      affectedCount: 3,
      status: "HOLD_ACTIVE",
    },
  });

  // 7. Doctor ↔ Pharmacy Chamber Marketplace (NMC 6.4 — fixed space rent only!)
  const chambers = [
    { listingCode: "CHM-001", pharmacyName: "Makkah Smart Pharmacy", city: "Patna", addressSummary: "Boring Road Crossing • 180 sq ft AC Chamber", timingSlot: "Morning 09:00–13:00 & Evening 17:00–21:00", monthlyRentInr: 12000, status: "OPEN" },
    { listingCode: "CHM-002", pharmacyName: "Aurevia Wellness Corner", city: "Ghaziabad", addressSummary: "Shalimar Garden Ext-2 • Ready Consultation Room", timingSlot: "Full Day 10:00–20:00", monthlyRentInr: 15000, status: "OPEN" },
  ];
  for (const c of chambers) {
    await prisma.chamberListing.upsert({
      where: { listingCode: c.listingCode },
      update: {},
      create: { tenantId, ...c },
    });
  }

  // 8. Franchise Lead Applications
  const apps = [
    { appCode: "FRAPP-2026-001", applicantName: "Vikram Singh", phone: "******7711", email: "vikram@demo.example", city: "Muzaffarpur", stateCode: "IN-BR", planCode: "CLINIC_PARTNER", stage: "DUE_DILIGENCE", commissionCheckOk: true, notes: "Fixed SaaS & setup fee only — NMC 6.4 cleared." },
    { appCode: "FRAPP-2026-002", applicantName: "Dr. Ananya Rao", phone: "******3388", email: "ananya@demo.example", city: "Pune", stateCode: "IN-MH", planCode: "SUITCASE_CARE", stage: "DEMO", commissionCheckOk: true, notes: "Interested in 2 doorstep suitcase kits + diagnostics." },
  ];
  for (const a of apps) {
    await prisma.franchiseLeadApp.upsert({
      where: { appCode: a.appCode },
      update: {},
      create: { tenantId, ...a },
    });
  }

  // 9. Company Free-of-Cost Virtual WhatsApp Desk (Zero-Cost Sandbox / wa.me + Bot)
  await prisma.franchiseWhatsAppConfig.upsert({
    where: { franchiseCode: "AUREVIA-HQ-VIRTUAL" },
    update: {},
    create: {
      tenantId,
      franchiseCode: "AUREVIA-HQ-VIRTUAL",
      franchiseName: "AUREVIA HEALTH Virtual WhatsApp Desk (Free Sandbox)",
      whatsappNumber: "+918000287384",
      chatbotEnabled: true,
      isActive: true,
    },
  });

  console.log("✅ AUREVIA HEALTH v7.0 AI + Robotics seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
