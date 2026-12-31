import { describe, expect, it } from "vitest";
import { selectSmartGatewayRoute, SUPPORTED_GATEWAY_CATALOG } from "@/lib/payment-gateways";

describe("Universal Payment Orchestration & Smart Router", () => {
  it("catalogs Indian RBI-authorized and international payment providers with docs URLs", () => {
    const providers = SUPPORTED_GATEWAY_CATALOG.map((g) => g.provider);
    for (const expected of ["RAZORPAY", "CASHFREE", "PAYU", "CCAVENUE", "PHONEPE", "BILLDESK", "PAYTM", "WORLDLINE", "SOUPAY", "UPI_QR", "STRIPE", "ADYEN", "PAYPAL", "CUSTOM"]) {
      expect(providers).toContain(expected);
    }
    for (const entry of SUPPORTED_GATEWAY_CATALOG) {
      expect(entry.docsUrl.startsWith("https://")).toBe(true);
    }
  });

  it("routes INR UPI_QR and USD INTL_CARD to compatible enabled gateways", () => {
    const configured = [
      { provider: "RAZORPAY", isEnabled: true, isDefault: true, priority: 1 },
      { provider: "SOUPAY", isEnabled: true, isDefault: false, priority: 2 },
      { provider: "STRIPE", isEnabled: true, isDefault: false, priority: 3 },
    ];
    const inrRoute = selectSmartGatewayRoute({ configured, method: "UPI_QR", currency: "INR" });
    expect(inrRoute.allowed).toBe(true);
    expect(inrRoute.selectedProvider).toBe("RAZORPAY");
    expect(inrRoute.fallbackChain).toEqual(["RAZORPAY", "SOUPAY"]);

    const usdRoute = selectSmartGatewayRoute({ configured, method: "INTL_CARD", currency: "USD" });
    expect(usdRoute.allowed).toBe(true);
    expect(usdRoute.selectedProvider).toBe("STRIPE");
  });

  it("blocks automatic fallback when prior attempt is PAID or PENDING to prevent duplicate charges", () => {
    const configured = [{ provider: "RAZORPAY", isEnabled: true, isDefault: true, priority: 1 }];
    expect(selectSmartGatewayRoute({ configured, method: "UPI_QR", priorAttemptStatus: "PAID" }).allowed).toBe(false);
    expect(selectSmartGatewayRoute({ configured, method: "UPI_QR", priorAttemptStatus: "PENDING" }).allowed).toBe(false);
    expect(selectSmartGatewayRoute({ configured, method: "UPI_QR", priorAttemptStatus: "FAILED" }).allowed).toBe(true);
  });
});
