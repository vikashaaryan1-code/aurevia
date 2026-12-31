import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import { createSession } from "@/lib/auth";
import { POST as paymentWebhookPost } from "@/app/api/v1/webhooks/payment/route";
import { GET as sessionsGet, POST as sessionsPost } from "@/app/api/v1/auth/sessions/route";

const prisma = new PrismaClient();
const SECRET = "demo-webhook-secret-change-in-production";

function sign(raw: string) {
  return createHmac("sha256", SECRET).update(raw).digest("hex");
}

describe("Phase 4 Enterprise Integrations & Session Controls", () => {
  it("rejects payment webhooks with invalid HMAC signatures", async () => {
    const raw = JSON.stringify({
      event: "payment.captured",
      orderReference: "ORD-2026-1002",
      paymentRef: "PG_TEST_BAD",
      amountInr: 271.92,
    });
    const req = new NextRequest("http://localhost:3000/api/v1/webhooks/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-webhook-signature": "deadbeef" },
      body: raw,
    });
    const res = await paymentWebhookPost(req);
    expect(res.status).toBe(401);
  });

  it("blocks amount mismatch on signed payment webhook", async () => {
    const raw = JSON.stringify({
      event: "payment.captured",
      orderReference: "ORD-2026-1002",
      paymentRef: "PG_TEST_MISMATCH",
      amountInr: 1.0,
    });
    const req = new NextRequest("http://localhost:3000/api/v1/webhooks/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-webhook-signature": sign(raw) },
      body: raw,
    });
    const res = await paymentWebhookPost(req);
    expect(res.status).toBe(409);
  });

  it("deduplicates signed payment.captured webhook for an already PAID order", async () => {
    const raw = JSON.stringify({
      event: "payment.captured",
      orderReference: "ORD-2026-1001", // already PAID in seed
      paymentRef: "PG_TEST_DUP",
      amountInr: 540.96,
    });
    const req = new NextRequest("http://localhost:3000/api/v1/webhooks/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-webhook-signature": sign(raw) },
      body: raw,
    });
    const res = await paymentWebhookPost(req);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data.deduplicated).toBe(true);
  });

  it("lists and revokes other active sessions for the signed-in user", async () => {
    const mgr = await prisma.user.findUniqueOrThrow({ where: { email: "manager@makkah.demo" } });
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });

    const s1 = await createSession({ userId: mgr.id, tenantId: makkah.id, role: "OUTLET_MANAGER" });
    const s2 = await createSession({ userId: mgr.id, tenantId: makkah.id, role: "OUTLET_MANAGER" });

    const listRes = await sessionsGet(
      new NextRequest("http://localhost:3000/api/v1/auth/sessions", {
        headers: { Authorization: `Bearer ${s1.rawToken}` },
      })
    );
    const listJson = await listRes.json();
    expect(listRes.status).toBe(200);
    expect(listJson.data.sessions.length).toBeGreaterThanOrEqual(2);

    const revRes = await sessionsPost(
      new NextRequest("http://localhost:3000/api/v1/auth/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${s1.rawToken}` },
        body: JSON.stringify({ kind: "REVOKE_OTHERS" }),
      })
    );
    expect(revRes.status).toBe(200);

    // Ensure s2 is now rejected!
    const s2Check = await sessionsGet(
      new NextRequest("http://localhost:3000/api/v1/auth/sessions", {
        headers: { Authorization: `Bearer ${s2.rawToken}` },
      })
    );
    expect(s2Check.status).toBe(401);
  });
});
