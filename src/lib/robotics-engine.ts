/**
 * AUREVIA Nexus Robotics OS — Shared Safety Interlocks, Telemetry & Mission Helpers
 * Controls robots across PHARMACY, CLINIC, HOSPITAL, DARK_STORE, and LAB facilities.
 *
 * SAFETY INVARIANTS (Non-Negotiable):
 *  1. Emergency Stop (E-STOP) halts ALL active missions immediately and blocks new dispatches.
 *  2. Controlled-substance / Prescription missions (RX_DISPENSE) require human R.Ph Dual-Key Unlock.
 *  3. Robots NEVER diagnose, prescribe, alter lab results, or dispense Schedule H/H1/X autonomously.
 *  4. Every dispatch, unlock, completion, and E-STOP writes an immutable AuditEvent.
 */

export const ROBOT_TYPES = {
  DISPENSING_ARM: {
    label: "AS/RS Dispensing Arm",
    facility: "PHARMACY",
    capabilities: ["RX_DISPENSE", "OTC_PICK", "RESTOCK_SHELF"],
    desc: "High-speed automated rack retrieval, laser barcode check & blister strip picking.",
  },
  COLD_CHAIN_BOT: {
    label: "Cold-Chain 2–8°C Vault Bot",
    facility: "PHARMACY",
    capabilities: ["COLD_CHAIN_AUDIT", "RX_DISPENSE", "SAMPLE_TRANSPORT"],
    desc: "Temperature-locked insulin & vaccine storage bot with 5-minute sensor telemetry.",
  },
  HOSPITAL_AMR: {
    label: "Hospital AMR Transport Bot",
    facility: "HOSPITAL",
    capabilities: ["WARD_DELIVERY", "SAMPLE_TRANSPORT", "WASTE_RETURN"],
    desc: "Autonomous LiDAR mobile robot delivering medicines, IV kits & lab tubes between wards.",
  },
  UVC_STERILIZER: {
    label: "UV-C Sterilization Robot",
    facility: "HOSPITAL",
    capabilities: ["UVC_STERILIZE"],
    desc: "Motion-interlocked autonomous UV-C disinfection robot for ICU, OT & OPD rooms.",
  },
  CLINIC_KIOSK: {
    label: "Clinic Triage & Vitals Robot",
    facility: "CLINIC",
    capabilities: ["TRIAGE_VITALS", "OTC_PICK"],
    desc: "Smart reception kiosk & mobile assistant capturing BP, SpO2, Temp & issuing queue tokens.",
  },
  DARKSTORE_PICKER: {
    label: "Dark-Store Tote Picker",
    facility: "DARK_STORE",
    capabilities: ["OTC_PICK", "RESTOCK_SHELF"],
    desc: "Sub-90-second shelf-path tote picker & auto-label station feeder for 10-min dispatch.",
  },
  DELIVERY_DRONE_PREP: {
    label: "Drone / EV Bay Prep Bot",
    facility: "DARK_STORE",
    capabilities: ["WARD_DELIVERY", "OTC_PICK"],
    desc: "Tamper-seal locker loader & cold-box verification arm for autonomous last-mile handoff.",
  },
} as const;

export const MISSION_TYPES = [
  { code: "RX_DISPENSE", label: "Rx Controlled Dispense", requiresRph: true, defaultEtaSec: 45, priority: "HIGH" },
  { code: "OTC_PICK", label: "OTC Order Pick & Pack", requiresRph: false, defaultEtaSec: 65, priority: "NORMAL" },
  { code: "WARD_DELIVERY", label: "Hospital Ward Delivery", requiresRph: false, defaultEtaSec: 180, priority: "HIGH" },
  { code: "SAMPLE_TRANSPORT", label: "Lab Sample Chain-of-Custody", requiresRph: false, defaultEtaSec: 150, priority: "HIGH" },
  { code: "UVC_STERILIZE", label: "UV-C Room Sterilization", requiresRph: false, defaultEtaSec: 900, priority: "NORMAL" },
  { code: "RESTOCK_SHELF", label: "FEFO Rack Restocking", requiresRph: false, defaultEtaSec: 240, priority: "LOW" },
  { code: "TRIAGE_VITALS", label: "Kiosk Vitals & Token Assist", requiresRph: false, defaultEtaSec: 120, priority: "NORMAL" },
  { code: "COLD_CHAIN_AUDIT", label: "2–8°C Thermal Vault Audit", requiresRph: false, defaultEtaSec: 90, priority: "NORMAL" },
  { code: "WASTE_RETURN", label: "Bio-Waste / Return Run", requiresRph: false, defaultEtaSec: 210, priority: "LOW" },
] as const;

export const DEFAULT_ROBOT_FLEET = [
  {
    unitCode: "BOT-PH-001",
    name: "AUREVIA-RX Arm Alpha",
    robotType: "DISPENSING_ARM",
    facilityType: "PHARMACY",
    zone: "Main Rack A–F (FEFO Vault)",
    status: "IDLE",
    batteryPct: 98,
    temperatureC: 21.4,
    payloadKg: 0,
    maxPayloadKg: 12,
    rphLockEngaged: true,
    currentTaskSummary: "Standing by at Rack B-04 • R.Ph dual-key lock armed",
    missionsCompleted: 1428,
  },
  {
    unitCode: "BOT-PH-002",
    name: "CryoVault Cold-Chain Bot",
    robotType: "COLD_CHAIN_BOT",
    facilityType: "PHARMACY",
    zone: "Cold Room 2–8°C (Insulin/Biologics)",
    status: "ACTIVE",
    batteryPct: 100,
    temperatureC: 4.2,
    payloadKg: 1.8,
    maxPayloadKg: 18,
    rphLockEngaged: true,
    currentTaskSummary: "Continuous 5-min thermal watch • 4.2°C nominal",
    missionsCompleted: 694,
  },
  {
    unitCode: "BOT-HP-001",
    name: "MediRunner AMR-01",
    robotType: "HOSPITAL_AMR",
    facilityType: "HOSPITAL",
    zone: "Corridor Floor 2 (ICU ↔ Pharmacy)",
    status: "ACTIVE",
    batteryPct: 84,
    temperatureC: 23.1,
    payloadKg: 4.5,
    maxPayloadKg: 35,
    rphLockEngaged: false,
    currentTaskSummary: "Delivering sealed IV kit to ICU-02",
    missionsCompleted: 912,
  },
  {
    unitCode: "BOT-HP-002",
    name: "SampleShuttle AMR-02",
    robotType: "HOSPITAL_AMR",
    facilityType: "HOSPITAL",
    zone: "Lab Elevator Dock ↔ Wards",
    status: "IDLE",
    batteryPct: 76,
    temperatureC: 22.8,
    payloadKg: 0,
    maxPayloadKg: 25,
    rphLockEngaged: false,
    currentTaskSummary: "Docked at Pathology Station • Barcode latch clear",
    missionsCompleted: 538,
  },
  {
    unitCode: "BOT-HP-003",
    name: "LumenShield UV-C Bot",
    robotType: "UVC_STERILIZER",
    facilityType: "HOSPITAL",
    zone: "OT Wing / Isolation Ward",
    status: "CHARGING",
    batteryPct: 68,
    temperatureC: 26.0,
    payloadKg: 0,
    maxPayloadKg: 5,
    rphLockEngaged: false,
    currentTaskSummary: "Charging Bay 1 • Occupancy PIR interlock armed",
    missionsCompleted: 304,
  },
  {
    unitCode: "BOT-CL-001",
    name: "VitaKiosk Clinic Concierge",
    robotType: "CLINIC_KIOSK",
    facilityType: "CLINIC",
    zone: "OPD Reception & Waiting Hall",
    status: "ACTIVE",
    batteryPct: 95,
    temperatureC: 24.0,
    payloadKg: 0,
    maxPayloadKg: 3,
    rphLockEngaged: false,
    currentTaskSummary: "Auto check-in, BP/SpO2 capture & live token announcements",
    missionsCompleted: 2156,
  },
  {
    unitCode: "BOT-DS-001",
    name: "HyperPick Tote Bot 01",
    robotType: "DARKSTORE_PICKER",
    facilityType: "DARK_STORE",
    zone: "Aisles 1–12 (10-Min Hub)",
    status: "ACTIVE",
    batteryPct: 89,
    temperatureC: 20.6,
    payloadKg: 3.2,
    maxPayloadKg: 20,
    rphLockEngaged: false,
    currentTaskSummary: "Batch picking 6 OTC SKUs • Target <90s SLA",
    missionsCompleted: 3812,
  },
  {
    unitCode: "BOT-DS-002",
    name: "AeroBay EV Locker Loader",
    robotType: "DELIVERY_DRONE_PREP",
    facilityType: "DARK_STORE",
    zone: "Dispatch Bay 4 (Rider / EV Handover)",
    status: "IDLE",
    batteryPct: 91,
    temperatureC: 22.0,
    payloadKg: 0,
    maxPayloadKg: 15,
    rphLockEngaged: false,
    currentTaskSummary: "Tamper-seal scanner ready • Zero duplicate labels",
    missionsCompleted: 1205,
  },
];

export function evaluateRobotDispatchSafety(params: {
  robotStatus: string;
  estopActive: boolean;
  batteryPct: number;
  missionType: string;
  temperatureC?: number | null;
  robotType: string;
}): { allowed: boolean; status: string; requiresRphUnlock: boolean; reason: string } {
  if (params.estopActive || params.robotStatus === "ESTOP") {
    return {
      allowed: false,
      status: "ESTOP_HALTED",
      requiresRphUnlock: false,
      reason: "Emergency Stop (E-STOP) is engaged. Authorised operator must clear E-STOP before dispatching.",
    };
  }
  if (params.robotStatus === "MAINTENANCE" || params.robotStatus === "FAULT") {
    return {
      allowed: false,
      status: "CANCELLED",
      requiresRphUnlock: false,
      reason: `Robot is currently in ${params.robotStatus} state and cannot accept missions.`,
    };
  }
  if (params.batteryPct < 15) {
    return {
      allowed: false,
      status: "QUEUED",
      requiresRphUnlock: false,
      reason: `Battery critically low (${params.batteryPct}%). Robot must charge above 15% before mission launch.`,
    };
  }
  if (
    params.robotType === "COLD_CHAIN_BOT" &&
    params.temperatureC !== null &&
    params.temperatureC !== undefined &&
    (params.temperatureC < 2 || params.temperatureC > 8)
  ) {
    return {
      allowed: false,
      status: "QUEUED",
      requiresRphUnlock: false,
      reason: `Cold-chain thermal excursion (${params.temperatureC}°C outside 2–8°C). Quarantine & pharmacist check required.`,
    };
  }
  const missionMeta = MISSION_TYPES.find((m) => m.code === params.missionType);
  const requiresRphUnlock = Boolean(missionMeta?.requiresRph);
  if (requiresRphUnlock) {
    return {
      allowed: true,
      status: "AWAITING_RPH_UNLOCK",
      requiresRphUnlock: true,
      reason: "Mission queued behind R.Ph Dual-Key Safety Gate. Verified Registered Pharmacist must unlock dispensing arm.",
    };
  }
  return {
    allowed: true,
    status: "IN_PROGRESS",
    requiresRphUnlock: false,
    reason: "All LiDAR, battery, thermal & policy interlocks passed. Autonomous mission launched.",
  };
}
