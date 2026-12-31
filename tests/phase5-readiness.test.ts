import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import { createSession } from "@/lib/auth";
import { GET as readinessGet } from "@/app/api/v1/platform/readiness/route";

const prisma = new PrismaClient();

describe("Phase 5 Production Readiness & RBAC", () => {
  it("blocks non-platform roles (cashier) from platform readiness endpoint", async () => {
    const cashier = await prisma.user.findUniqueOrThrow({ where: { email: "cashier@makkah.demo" } });
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });
    const { rawToken } = await createSession({ userId: cashier.id, tenantId: makkah.id, role: "CASHIER_POS" });

    const res = await readinessGet(
      new NextRequest("http://localhost:3000/api/v1/platform/readiness", {
        headers: { Authorization: `Bearer ${rawToken}` },
      })
    );
    expect(res.status).toBe(403);
  });

  it("returns readiness gates and integration flags without leaking any env secrets", async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: "superadmin@akuldravin.demo" } });
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });
    const { rawToken } = await createSession({
      userId: admin.id,
      tenantId: makkah.id,
      role: "PLATFORM_SUPER_ADMIN",
      mfaVerified: true,
    });

    const res = await readinessGet(
      new NextRequest("http://localhost:3000/api/v1/platform/readiness", {
        headers: { Authorization: `Bearer ${rawToken}` },
      })
    );
    const rawText = await res.text();
    expect(res.status).toBe(200);
    // Must NEVER leak raw SESSION_SECRET value
    if (process.env.SESSION_SECRET) {
      expect(rawText).not.toContain(process.env.SESSION_SECRET);
    }
    const json = JSON.parse(rawText);
    expect(json.data.gates.length).toBeGreaterThanOrEqual(4);
    expect(json.data.integrations.length).toBeGreaterThanOrEqual(5);
    expect(json.data.operational.totalOutlets).toBeGreaterThan(0);
  });
});
