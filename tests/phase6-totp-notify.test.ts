import { describe, expect, it, vi } from "vitest";
import { computeTotpCode, generateTotpSecret, generateTotpUri, verifyTotpCode } from "@/lib/totp";
import { sendTransactionalNotification } from "@/lib/notifications";
import { logStructured } from "@/lib/logger";

describe("Phase 6 TOTP MFA, Structured Logger & Notification Adapter", () => {
  it("generates valid RFC 6238 Base32 TOTP secrets, otpauth URIs, and verifies with clock-skew tolerance", () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);

    const uri = generateTotpUri(secret, "admin@akuldravin.demo");
    expect(uri).toContain("otpauth://totp/");
    expect(uri).toContain(`secret=${secret}`);

    const now = Date.now();
    const codeNow = computeTotpCode(secret, 0, now);
    const codePrev = computeTotpCode(secret, -1, now);
    expect(codeNow).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, codeNow, now)).toBe(true);
    expect(verifyTotpCode(secret, codePrev, now)).toBe(true);
    expect(verifyTotpCode(secret, "000000", now) && codeNow !== "000000").toBe(false);
    expect(verifyTotpCode(secret, "abc123", now)).toBe(false);
  });

  it("redacts sensitive keys in structured JSON logs", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    logStructured("info", "TEST_LOG", {
      user: "alice",
      password: "SuperSecretPassword!",
      token: "raw_session_token_value",
      deliveryOtp: "4829",
    });
    expect(spy).toHaveBeenCalledOnce();
    const output = String(spy.mock.calls[0][0]);
    expect(output).not.toContain("SuperSecretPassword!");
    expect(output).not.toContain("raw_session_token_value");
    expect(output).not.toContain("4829");
    expect(output).toContain("[REDACTED]");
    spy.mockRestore();
  });

  it("safely falls back to pilot simulated log when WhatsApp API token is unset", async () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    const res = await sendTransactionalNotification({
      channel: "WHATSAPP",
      to: "+91-98111-22334",
      template: "ORDER_RECEIVED",
      orderRef: "ORD-2026-1001",
      text: "Order received — synthetic test.",
    });
    expect(res.sent).toBe(true);
    expect(res.provider).toBe("pilot_simulated_log");
    expect(res.messageId).toMatch(/^sim_/);
    spy.mockRestore();
  });
});
