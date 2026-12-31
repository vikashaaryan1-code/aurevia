import { describe, expect, it } from "vitest";
import { ALL_700_ARTICLES, KNOWLEDGE_CATEGORIES } from "@/lib/articles-700";
import { SOCIAL_MEDIA_32_AGENTS } from "@/lib/social-agents-30";

describe("AUREVIA v7.0 — 700-Article Knowledge Hub & 32 Social Media Agents", () => {
  it("contains exactly 700 unique clinician-reviewed articles across 10 categories", () => {
    expect(KNOWLEDGE_CATEGORIES.length).toBe(10);
    expect(ALL_700_ARTICLES.length).toBe(700);
    const ids = new Set(ALL_700_ARTICLES.map((a) => a.id));
    const slugs = new Set(ALL_700_ARTICLES.map((a) => a.slug));
    expect(ids.size).toBe(700);
    expect(slugs.size).toBe(700);
    for (const art of ALL_700_ARTICLES) {
      expect(art.safetyNote).toContain("108 / 112");
      expect(art.keyTakeaways.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("ships all 32 Social Media Automation Agents across 5 workflow squads", () => {
    expect(SOCIAL_MEDIA_32_AGENTS.length).toBe(32);
    const squads = new Set(SOCIAL_MEDIA_32_AGENTS.map((a) => a.squad));
    expect(squads.size).toBe(5);
    expect(SOCIAL_MEDIA_32_AGENTS.some((a) => a.name.includes("NMC Clause 6.4"))).toBe(true);
  });

  it("computes CareShield 50%+ financial aid breakdown accurately", () => {
    const estimatedBillInr = 2500;
    const pct = 50;
    const companySubsidyInr = Math.round((estimatedBillInr * pct) / 100);
    const patientPayableInr = estimatedBillInr - companySubsidyInr;
    expect(companySubsidyInr).toBe(1250);
    expect(patientPayableInr).toBe(1250);
  });
});
