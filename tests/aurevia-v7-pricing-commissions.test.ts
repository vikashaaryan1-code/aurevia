import { describe, expect, it } from "vitest";
import { AUREVIA_FRANCHISE_PLANS, checkCommissionCompliance } from "@/lib/aurevia-data";

describe("AUREVIA v7.0 Pricing, Auto-Renewal & Commission Governance", () => {
  it("enforces NMC Clause 6.4 against clinical referral & prescription kickbacks", () => {
    expect(checkCommissionCompliance("Doctor referral payout", "5% per patient").allowed).toBe(false);
    expect(checkCommissionCompliance("Prescription-linked bonus", "Schedule H target").allowed).toBe(false);
    expect(checkCommissionCompliance("Specimen referral slab", "blood test commission").allowed).toBe(false);
    expect(checkCommissionCompliance("Fee splitting deal", "revenue split with RMP").allowed).toBe(false);
  });

  it("permits non-clinical logistics, B2B SaaS onboarding, and OTC slabs", () => {
    expect(checkCommissionCompliance("Delivery Rider Slab", "Per-drop OTP delivery incentive").allowed).toBe(true);
    expect(checkCommissionCompliance("B2B Sales Exec", "Fixed software onboarding bonus").allowed).toBe(true);
    expect(checkCommissionCompliance("City Master Partner", "Disclosed territory brand-licence share").allowed).toBe(true);
  });

  it("includes explicit exclusions on every PRD v3.0 franchise tier", () => {
    expect(AUREVIA_FRANCHISE_PLANS.length).toBe(8);
    for (const plan of AUREVIA_FRANCHISE_PLANS) {
      expect(plan.exclusions.length).toBeGreaterThanOrEqual(2);
      expect(plan.includes.length).toBeGreaterThanOrEqual(3);
    }
  });
});
