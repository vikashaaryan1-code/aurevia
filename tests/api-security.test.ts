import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import {
  createOrderTrackToken,
  detectFileSignature,
  sanitizeCsvCell,
  verifyOrderTrackToken,
} from "@/lib/crypto";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/auth";
import { POST as compliancePost } from "@/app/api/v1/compliance/route";
import { POST as franchisePost } from "@/app/api/v1/franchise/route";
import { POST as workforcePost } from "@/app/api/v1/workforce/route";
import { PATCH as ticketPatch } from "@/app/api/v1/support/tickets/route";
import { GET as orderGet } from "@/app/api/v1/orders/[id]/route";
import { POST as orderTransition } from "@/app/api/v1/orders/[id]/transition/route";
import { POST as aiControlPost } from "@/app/api/v1/ai/control/route";

const prisma = new PrismaClient();

function makeReq(url: string, opts?: { method?: string; token?: string; body?: unknown }) {
  return new NextRequest(url, {
    method: opts?.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(opts?.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    },
    ...(opts?.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
  });
}

describe("Phase 1 Security Hardening — API & Crypto Verification", () => {
  it("sanitizes CSV formula injection cells", () => {
    expect(sanitizeCsvCell("=CMD|' /C calc'!A0")).toBe(`"'=CMD|' /C calc'!A0"`);
    expect(sanitizeCsvCell("+1+1")).toBe(`"'+1+1"`);
    expect(sanitizeCsvCell("-100")).toBe(`"'-100"`);
    expect(sanitizeCsvCell("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
    expect(sanitizeCsvCell("Normal note")).toBe(`"Normal note"`);
  });

  it("validates file magic-byte signatures and rejects fake/SVG files", () => {
    const svg = Buffer.from("<svg><script>alert(1)</script></svg>", "utf8");
    expect(detectFileSignature(svg)).toBe("unknown");

    const pdf = Buffer.from("%PDF-1.7\n1 0 obj", "utf8");
    expect(detectFileSignature(pdf)).toBe("pdf");

    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(detectFileSignature(png)).toBe("png");
  });

  it("creates and verifies signed order tracking tokens and blocks mismatch/tampering", () => {
    const tok = createOrderTrackToken("ORD-2026-1003", 120);
    expect(verifyOrderTrackToken(tok, "ORD-2026-1003")).toBe(true);
    expect(verifyOrderTrackToken(tok, "ORD-2026-9999")).toBe(false);
    expect(verifyOrderTrackToken(tok.slice(0, -3) + "XYZ", "ORD-2026-1003")).toBe(false);
  });

  it("enforces sliding-window rate limiting and lockout", () => {
    const key = "vitest-otp-lockout";
    resetRateLimit(key);
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit(key, 5, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit(key, 5, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    resetRateLimit(key);
  });

  it("blocks unauthenticated order lookup from leaking full phone, address, or secret OTP", async () => {
    const res = await orderGet(
      makeReq("http://localhost:3000/api/v1/orders/ORD-2026-1003"),
      { params: Promise.resolve({ id: "ORD-2026-1003" }) }
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data.customer.phone).toMatch(/^\*{6}\d{4}$/);
    expect(json.data.deliveryAddress).toBeUndefined();
    expect(json.data.deliveryJob?.deliveryOtp).toBeUndefined();

    // Holder of valid signed tracking token CAN see OTP
    const tok = createOrderTrackToken("ORD-2026-1003");
    const resAuth = await orderGet(
      makeReq(`http://localhost:3000/api/v1/orders/ORD-2026-1003?trackToken=${encodeURIComponent(tok)}`),
      { params: Promise.resolve({ id: "ORD-2026-1003" }) }
    );
    const jsonAuth = await resAuth.json();
    expect(jsonAuth.data.deliveryJob?.deliveryOtp).toBe("4829");
  });

  it("blocks Tenant B (CarePlus) IDOR mutations against Tenant A compliance, workforce, and tickets", async () => {
    const ownerB = await prisma.user.findUniqueOrThrow({ where: { email: "owner@careplus.demo" } });
    const careplus = await prisma.tenant.findUniqueOrThrow({ where: { slug: "careplus-wellness" } });
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });

    const { rawToken } = await createSession({
      userId: ownerB.id,
      tenantId: careplus.id,
      role: "OUTLET_MANAGER",
      mfaVerified: true,
    });

    const makkahTask = await prisma.workTask.findFirstOrThrow({ where: { tenantId: makkah.id } });
    const rTask = await workforcePost(
      makeReq("http://localhost:3000/api/v1/workforce", {
        method: "POST",
        token: rawToken,
        body: { kind: "TASK_STATUS", id: makkahTask.id, status: "DONE" },
      })
    );
    expect(rTask.status).toBe(403);

    const makkahTicket = await prisma.supportTicket.findFirstOrThrow({ where: { tenantId: makkah.id } });
    const rTicket = await ticketPatch(
      makeReq("http://localhost:3000/api/v1/support/tickets", {
        method: "PATCH",
        token: rawToken,
        body: { id: makkahTicket.id, status: "RESOLVED" },
      })
    );
    expect(rTicket.status).toBe(403);

    // Also test Tenant B HQ Admin trying to revoke Tenant A's QR document or activate Tenant A's franchise
    await prisma.membership.upsert({
      where: { userId_tenantId_role: { userId: ownerB.id, tenantId: careplus.id, role: "BRAND_HQ_ADMIN" } },
      update: {},
      create: { userId: ownerB.id, tenantId: careplus.id, role: "BRAND_HQ_ADMIN" },
    });
    const { rawToken: hqBToken } = await createSession({
      userId: ownerB.id,
      tenantId: careplus.id,
      role: "BRAND_HQ_ADMIN",
      mfaVerified: true,
    });

    const makkahDoc = await prisma.generatedDocument.findFirstOrThrow({ where: { tenantId: makkah.id, status: "ISSUED" } });
    const rDoc = await compliancePost(
      makeReq("http://localhost:3000/api/v1/compliance", {
        method: "POST",
        token: hqBToken,
        body: { kind: "REVOKE_DOCUMENT", id: makkahDoc.id, reason: "idor attack" },
      })
    );
    expect(rDoc.status).toBe(403);

    const makkahFr = await prisma.franchiseAgreement.findFirstOrThrow({ where: { tenantId: makkah.id } });
    const rFr = await franchisePost(
      makeReq("http://localhost:3000/api/v1/franchise", {
        method: "POST",
        token: hqBToken,
        body: { kind: "ACTIVATE_FRANCHISE", franchiseId: makkahFr.id },
      })
    );
    expect(rFr.status).toBe(403);

    // Ensure single-tenant BRAND_HQ_ADMIN CANNOT toggle global AI kill switch
    const rKill = await aiControlPost(
      makeReq("http://localhost:3000/api/v1/ai/control", {
        method: "POST",
        token: hqBToken,
        body: { kind: "TOGGLE_AGENT_KILL", agentKey: "SUPPORT_CONCIERGE", killSwitch: true },
      })
    );
    expect(rKill.status).toBe(200);
    const globalAgent = await prisma.aiAgentConfig.findUniqueOrThrow({ where: { agentKey: "SUPPORT_CONCIERGE" } });
    expect(globalAgent.killSwitch).toBe(false); // Global switch untouched!
    // Reset CarePlus tenant kill switch back to false
    await prisma.tenant.update({ where: { id: careplus.id }, data: { aiKillSwitch: false } });
  });

  it("blocks double MARK_PAID and cancelling COMPLETED orders", async () => {
    const mgr = await prisma.user.findUniqueOrThrow({ where: { email: "manager@makkah.demo" } });
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });
    const { rawToken } = await createSession({
      userId: mgr.id,
      tenantId: makkah.id,
      role: "OUTLET_MANAGER",
      mfaVerified: true,
    });

    const completedOrder = await prisma.order.findFirstOrThrow({ where: { reference: "ORD-2026-1001" } });

    const dupPay = await orderTransition(
      makeReq(`http://localhost:3000/api/v1/orders/${completedOrder.id}/transition`, {
        method: "POST",
        token: rawToken,
        body: { action: "MARK_PAID" },
      }),
      { params: Promise.resolve({ id: completedOrder.id }) }
    );
    expect(dupPay.status).toBe(400);

    const cancelDone = await orderTransition(
      makeReq(`http://localhost:3000/api/v1/orders/${completedOrder.id}/transition`, {
        method: "POST",
        token: rawToken,
        body: { action: "CANCEL", reason: "invalid test" },
      }),
      { params: Promise.resolve({ id: completedOrder.id }) }
    );
    expect(cancelDone.status).toBe(400);
  });
});
