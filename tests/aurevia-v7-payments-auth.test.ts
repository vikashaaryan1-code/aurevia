import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { SUPPORTED_GATEWAY_CATALOG } from "@/lib/payment-gateways";
import { isRoleAllowedOnPath } from "@/lib/constants";
import { middleware } from "@/middleware";

describe("Multi-Gateway Payments (Razorpay, Soupay, UPI QR)", () => {
  it("includes Razorpay, Soupay, Direct UPI QR, and additional gateway APIs", () => {
    const providers = SUPPORTED_GATEWAY_CATALOG.map((g) => g.provider);
    expect(providers).toContain("RAZORPAY");
    expect(providers).toContain("SOUPAY");
    expect(providers).toContain("UPI_QR");
    expect(providers).toContain("CUSTOM");
    const rzp = SUPPORTED_GATEWAY_CATALOG.find((g) => g.provider === "RAZORPAY");
    const soupay = SUPPORTED_GATEWAY_CATALOG.find((g) => g.provider === "SOUPAY");
    expect(rzp?.supportsQr).toBe(true);
    expect(soupay?.supportsUpi).toBe(true);
  });
});

describe("Strict Landing-to-Portal Auth Gate (Middleware)", () => {
  it("redirects unauthenticated visitors trying to open dashboards/services directly to /login", () => {
    for (const path of ["/mobile", "/app/dashboard", "/robotics", "/clinic", "/hospital", "/pharmacy-pro", "/platform"]) {
      const req = new NextRequest(`http://localhost:3000${path}`);
      const res = middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toContain("/login?next=");
    }
  });

  it("allows public landing, all 15 explore service pages, login, register, subscribe, and pricing pages without login", () => {
    for (const path of [
      "/", "/explore/robotics", "/explore/hms-suite", "/explore/clinic", "/explore/hospital",
      "/explore/pharmacy", "/explore/diagnostics", "/explore/darkstore", "/explore/suitcase",
      "/explore/documents-studio", "/explore/marketing-hub", "/explore/commissions",
      "/explore/whatsapp-bot", "/explore/franchise", "/explore/mobile-pwa", "/explore/compliance",
      "/login", "/register", "/subscribe", "/pricing",
    ]) {
      const req = new NextRequest(`http://localhost:3000${path}`);
      const res = middleware(req);
      expect(res.status).toBe(200);
    }
  });

  it("blocks unauthenticated access to /platform/whatsapp", () => {
    const res = middleware(new NextRequest("http://localhost:3000/platform/whatsapp"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login?next=");
  });

  it("enforces position-scoped dashboard & portal access per role", () => {
    expect(isRoleAllowedOnPath("CUSTOMER", "/mobile")).toBe(true);
    expect(isRoleAllowedOnPath("CUSTOMER", "/platform")).toBe(false);
    expect(isRoleAllowedOnPath("CUSTOMER", "/app/dashboard")).toBe(false);
    expect(isRoleAllowedOnPath("DELIVERY_RIDER", "/rider")).toBe(true);
    expect(isRoleAllowedOnPath("DELIVERY_RIDER", "/platform/finance")).toBe(false);
    expect(isRoleAllowedOnPath("CASHIER_POS", "/app/pos")).toBe(true);
    expect(isRoleAllowedOnPath("CASHIER_POS", "/platform")).toBe(false);
    expect(isRoleAllowedOnPath("PLATFORM_SUPER_ADMIN", "/platform")).toBe(true);
  });
});
