import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import { createSession } from "@/lib/auth";
import { POST as autopilotPost } from "@/app/api/v1/ai/autopilot/route";

const prisma = new PrismaClient();

describe("Phase 7 — A-Z Catalogue, Studio Visuals, Offline PWA & AI Autopilot", () => {
  it("contains all 8 studio banner/category images locally for 100% offline PWA caching", () => {
    const required = [
      "hero-pharmacy-banner.jpg",
      "banner-otc-wellness.jpg",
      "banner-diagnostics.jpg",
      "banner-ayurveda.jpg",
      "banner-delivery.jpg",
      "banner-cold-chain.jpg",
      "cat-derma.jpg",
      "cat-tablets.jpg",
    ];
    for (const file of required) {
      const full = path.resolve(process.cwd(), "public/images", file);
      expect(fs.existsSync(full), `Missing image: ${file}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(50_000);
    }
    expect(fs.existsSync(path.resolve(process.cwd(), "public/sw.js"))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), "public/manifest.webmanifest"))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), "public/offline.html"))).toBe(true);
  });

  it("seeds 100+ curated Indian pharma brands including Cipla, Sun Pharma, Alkem, Himalaya, Dabur & Dr. Reddy's", async () => {
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });
    const total = await prisma.product.count({ where: { tenantId: makkah.id } });
    expect(total).toBeGreaterThanOrEqual(100);

    for (const mfr of ["Cipla", "Sun Pharma", "Alkem", "Himalaya", "Dabur", "Dr. Reddy"]) {
      const count = await prisma.product.count({
        where: { tenantId: makkah.id, manufacturer: { contains: mfr } },
      });
      expect(count, `Expected products from ${mfr}`).toBeGreaterThan(0);
    }
  });

  it("runs AI Sales & Ops Autopilot cleanly while strictly refusing to approve pending prescriptions", async () => {
    const hq = await prisma.user.findUniqueOrThrow({ where: { email: "hq@makkah.demo" } });
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });
    await prisma.tenant.update({ where: { id: makkah.id }, data: { aiKillSwitch: false } });
    const { rawToken } = await createSession({ userId: hq.id, tenantId: makkah.id, role: "BRAND_HQ_ADMIN", mfaVerified: true });

    const beforeRxPending = await prisma.prescription.count({ where: { tenantId: makkah.id, status: "PENDING_REVIEW" } });

    try {
      const res = await autopilotPost(
        new NextRequest("http://localhost:3000/api/v1/ai/autopilot", {
          method: "POST",
          headers: { Authorization: `Bearer ${rawToken}` },
        })
      );
      const json = await res.json();
      expect(res.status).toBe(200);
      expect(json.data.traceId).toBeTruthy();

      // Critical safety check: pending prescriptions MUST remain PENDING_REVIEW!
      const afterRxPending = await prisma.prescription.count({ where: { tenantId: makkah.id, status: "PENDING_REVIEW" } });
      expect(afterRxPending).toBe(beforeRxPending);

      // Kill-switch blocks autopilot cleanly
      await prisma.tenant.update({ where: { id: makkah.id }, data: { aiKillSwitch: true } });
      const blocked = await autopilotPost(
        new NextRequest("http://localhost:3000/api/v1/ai/autopilot", {
          method: "POST",
          headers: { Authorization: `Bearer ${rawToken}` },
        })
      );
      expect(blocked.status).toBe(409);
    } finally {
      await prisma.tenant.update({ where: { id: makkah.id }, data: { aiKillSwitch: false } });
    }
  });
});
