import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROBOT_FLEET,
  evaluateRobotDispatchSafety,
} from "@/lib/robotics-engine";
import {
  AUREVIA_FRANCHISE_PLANS,
  checkCommissionCompliance,
  CLINIC_7_AI_AGENTS,
  DISTRIBUTOR_63_AGENT_DEPTS,
  SUITCASE_SPECIALTIES,
} from "@/lib/aurevia-data";
import { getRoboticsAdapterStatus } from "@/lib/robotics-hardware-adapter";

describe("AUREVIA Nexus Robotics OS — Safety Interlocks", () => {
  it("blocks dispatch when Emergency Stop (E-STOP) is active", () => {
    const res = evaluateRobotDispatchSafety({
      robotStatus: "ESTOP",
      estopActive: true,
      batteryPct: 95,
      missionType: "OTC_PICK",
      robotType: "DARKSTORE_PICKER",
    });
    expect(res.allowed).toBe(false);
    expect(res.status).toBe("ESTOP_HALTED");
  });

  it("blocks dispatch when battery is critically low (<15%)", () => {
    const res = evaluateRobotDispatchSafety({
      robotStatus: "IDLE",
      estopActive: false,
      batteryPct: 12,
      missionType: "WARD_DELIVERY",
      robotType: "HOSPITAL_AMR",
    });
    expect(res.allowed).toBe(false);
    expect(res.status).toBe("QUEUED");
  });

  it("blocks Cold-Chain robot on thermal excursion outside 2-8C", () => {
    const res = evaluateRobotDispatchSafety({
      robotStatus: "IDLE",
      estopActive: false,
      batteryPct: 99,
      missionType: "COLD_CHAIN_AUDIT",
      temperatureC: 11.2,
      robotType: "COLD_CHAIN_BOT",
    });
    expect(res.allowed).toBe(false);
    expect(res.status).toBe("QUEUED");
  });

  it("locks RX_DISPENSE behind R.Ph Dual-Key Unlock gate", () => {
    const res = evaluateRobotDispatchSafety({
      robotStatus: "IDLE",
      estopActive: false,
      batteryPct: 98,
      missionType: "RX_DISPENSE",
      robotType: "DISPENSING_ARM",
    });
    expect(res.allowed).toBe(true);
    expect(res.requiresRphUnlock).toBe(true);
    expect(res.status).toBe("AWAITING_RPH_UNLOCK");
  });

  it("covers all 4 core facility types in DEFAULT_ROBOT_FLEET", () => {
    const facilities = new Set(DEFAULT_ROBOT_FLEET.map((r) => r.facilityType));
    expect(facilities.has("PHARMACY")).toBe(true);
    expect(facilities.has("HOSPITAL")).toBe(true);
    expect(facilities.has("CLINIC")).toBe(true);
    expect(facilities.has("DARK_STORE")).toBe(true);
  });

  it("defaults safely to DIGITAL_TWIN_SIMULATION when no hardware endpoints are set", () => {
    const status = getRoboticsAdapterStatus();
    expect(status.mode).toBe("DIGITAL_TWIN_SIMULATION");
    expect(status.liveHardwareConnected).toBe(false);
  });
});

describe("NMC Clause 6.4 Anti-Kickback & PRD v3.0 Registries", () => {
  it("blocks prohibited referral commissions and guaranteed returns", () => {
    expect(checkCommissionCompliance("Doctor referral commission", "per patient").allowed).toBe(false);
    expect(checkCommissionCompliance("Diagnostic specimen referral", "lab kickback").allowed).toBe(false);
    expect(checkCommissionCompliance("Franchise offer", "guaranteed income in 6 months").allowed).toBe(false);
  });

  it("allows transparent fixed SaaS, setup, and logistics fees", () => {
    expect(checkCommissionCompliance("Clinic SaaS Subscription", "Fixed monthly software fee").allowed).toBe(true);
    expect(checkCommissionCompliance("Transparent Delivery Fee", "Flat courier service charge").allowed).toBe(true);
  });

  it("ships all 8 PRD v3.0 franchise plans, 8 suitcase specialties, 7 clinic & 63 distributor agents", () => {
    expect(AUREVIA_FRANCHISE_PLANS.length).toBe(8);
    expect(SUITCASE_SPECIALTIES.length).toBe(8);
    expect(CLINIC_7_AI_AGENTS.length).toBe(7);
    const totalDistAgents = DISTRIBUTOR_63_AGENT_DEPTS.reduce((s, d) => s + d.count, 0);
    expect(totalDistAgents).toBe(63);
  });
});
