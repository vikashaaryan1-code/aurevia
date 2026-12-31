import { describe, expect, it } from "vitest";
import { COBRAND_EDIT_ROLES, isSafeLogoUrl } from "@/lib/cobrand-security";
import { ROLES } from "@/lib/constants";

describe("AUREVIA v7.0 — P2 Tenant Co-Brand Synchronization & Security", () => {
  it("validates safe logo URLs and blocks SVG data URIs or javascript URLs", () => {
    expect(isSafeLogoUrl(null)).toBe(true);
    expect(isSafeLogoUrl("https://aurevia.akuldravin.com/logo.png")).toBe(true);
    expect(isSafeLogoUrl("data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==")).toBe(true);
    expect(isSafeLogoUrl("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=")).toBe(false);
    expect(isSafeLogoUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeLogoUrl("http://insecure.example.com/logo.png")).toBe(false);
  });

  it("restricts PUT updates to authorised tenant leadership roles only", () => {
    expect(COBRAND_EDIT_ROLES.has(ROLES.PLATFORM_SUPER_ADMIN)).toBe(true);
    expect(COBRAND_EDIT_ROLES.has(ROLES.BRAND_HQ_ADMIN)).toBe(true);
    expect(COBRAND_EDIT_ROLES.has(ROLES.FRANCHISE_OWNER)).toBe(true);
    expect(COBRAND_EDIT_ROLES.has(ROLES.OUTLET_MANAGER)).toBe(true);
    expect(COBRAND_EDIT_ROLES.has(ROLES.CUSTOMER)).toBe(false);
    expect(COBRAND_EDIT_ROLES.has(ROLES.DELIVERY_RIDER)).toBe(false);
    expect(COBRAND_EDIT_ROLES.has(ROLES.AUDITOR_READONLY)).toBe(false);
  });
});
