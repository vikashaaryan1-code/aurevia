import { describe, expect, it } from "vitest";
import {
  ABDM_MILESTONES,
  AYUSH_CARE_MODULES,
  HMS_34_BENCHMARKS,
  MARKETING_CAMPAIGN_TEMPLATES,
  OT_AND_BLOOD_BANK,
  RIS_PACS_QUEUE,
} from "@/lib/hms-benchmarks";
import { buildGlobalJsonLd } from "@/lib/seo-schema";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";

describe("AUREVIA v7.0 Global HMS Suite (34 Platforms) & Marketing Hub", () => {
  it("contains all 33 benchmarked competitors plus AUREVIA HEALTH v7.0", () => {
    expect(HMS_34_BENCHMARKS.length).toBe(34);
    expect(HMS_34_BENCHMARKS.some((b) => b.name.includes("MocDoc"))).toBe(true);
    expect(HMS_34_BENCHMARKS.some((b) => b.name.includes("TatvaCare"))).toBe(true);
    expect(HMS_34_BENCHMARKS.some((b) => b.name.includes("KareXpert"))).toBe(true);
    expect(HMS_34_BENCHMARKS.some((b) => b.name.includes("AUREVIA HEALTH"))).toBe(true);
  });

  it("correctly marks US-only platforms as not available in India", () => {
    const epic = HMS_34_BENCHMARKS.find((b) => b.name === "Epic");
    const nextgen = HMS_34_BENCHMARKS.find((b) => b.name === "NextGen Healthcare");
    expect(epic?.indiaAvailable).toBe(false);
    expect(nextgen?.indiaAvailable).toBe(false);
  });

  it("ships ABDM/NHCX, RIS/PACS, OT/Blood Bank, AYUSH, and compliant bilingual marketing packs", () => {
    expect(ABDM_MILESTONES.length).toBe(4);
    expect(RIS_PACS_QUEUE.length).toBeGreaterThanOrEqual(4);
    expect(OT_AND_BLOOD_BANK.length).toBeGreaterThanOrEqual(5);
    expect(AYUSH_CARE_MODULES.length).toBe(4);
    expect(MARKETING_CAMPAIGN_TEMPLATES.length).toBe(8);
    for (const m of MARKETING_CAMPAIGN_TEMPLATES) {
      expect(m.copyEn.length).toBeGreaterThan(20);
      expect(m.copyHi.length).toBeGreaterThan(20);
      expect(m.copyEn.toLowerCase()).not.toContain("guaranteed cure");
    }
  });
});

describe("SEO & AEO Structured Data (JSON-LD)", () => {
  it("generates WebSite, MedicalOrganization, SoftwareApplication, and FAQPage schemas", () => {
    const schemas = buildGlobalJsonLd();
    const types = schemas.map((s) => s["@type"]);
    expect(types).toContain("WebSite");
    expect(types).toContain("MedicalOrganization");
    expect(types).toContain("SoftwareApplication");
    expect(types).toContain("FAQPage");
  });

  it("sitemap and robots expose public /explore/* showcase pages and block private dashboards", () => {
    const entries = sitemap().map((e) => e.url);
    expect(entries.some((u) => u.endsWith("/explore/robotics"))).toBe(true);
    expect(entries.some((u) => u.endsWith("/explore/whatsapp-bot"))).toBe(true);
    expect(entries.some((u) => u.endsWith("/pricing"))).toBe(true);
    expect(entries.some((u) => u.endsWith("/app/dashboard"))).toBe(false);
    expect(entries.some((u) => u.endsWith("/platform"))).toBe(false);

    const rob = robots();
    const rules = Array.isArray(rob.rules) ? rob.rules : [rob.rules];
    expect(rules.some((r) => r.userAgent === "OAI-SearchBot")).toBe(true);
  });
});
