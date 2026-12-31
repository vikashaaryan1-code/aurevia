import { describe, expect, it } from "vitest";
import { DEFAULT_FOUNDER_PROFILE, DEFAULT_LEADERSHIP_ROLES } from "@/lib/leadership-data";

describe("Founder & Corporate Leadership Profile Integrity", () => {
  it("preserves Vikash Kumar as the sole confirmed Founder & CEO with verified vision headline", () => {
    expect(DEFAULT_FOUNDER_PROFILE.fullName).toBe("Vikash Kumar");
    expect(DEFAULT_FOUNDER_PROFILE.designation).toContain("Founder");
    expect(DEFAULT_FOUNDER_PROFILE.designation).toContain("Director");
    expect(DEFAULT_FOUNDER_PROFILE.designation).toContain("CEO");
    expect(DEFAULT_FOUNDER_PROFILE.visionHeadline).toBe(
      "Building a Smarter Digital World with AI & Innovation."
    );
    expect(DEFAULT_FOUNDER_PROFILE.journeyMilestones.length).toBeGreaterThanOrEqual(4);
  });

  it("never invents names for unappointed executive or head positions", () => {
    expect(DEFAULT_LEADERSHIP_ROLES).toHaveLength(10);
    const appointed = DEFAULT_LEADERSHIP_ROLES.filter((r) => r.status === "APPOINTED");
    const vacant = DEFAULT_LEADERSHIP_ROLES.filter((r) => r.status === "VACANT");

    expect(appointed).toHaveLength(1);
    expect(appointed[0].holderName).toBe("Vikash Kumar");
    expect(vacant).toHaveLength(9);
    expect(vacant.every((r) => r.holderName === null)).toBe(true);
  });
});
