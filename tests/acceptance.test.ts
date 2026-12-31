import { describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import {
  createSignedFileToken,
  hashPassword,
  maskCustomerName,
  maskPhone,
  verifyPassword,
  verifySignedFileToken,
} from "@/lib/crypto";
import { evaluateCampaignPolicy } from "@/lib/ai-engine";
import { findFefoBatches } from "@/lib/ledger";
import { INDIA_JURISDICTIONS } from "@/lib/constants";

const prisma = new PrismaClient();

describe("Akul Dravin Pharmacy AI OS — Acceptance & Security Tests", () => {
  it("covers all 28 States and 8 Union Territories (36 jurisdictions) in code and DB", async () => {
    expect(INDIA_JURISDICTIONS.length).toBe(36);
    const states = INDIA_JURISDICTIONS.filter((j) => j.type === "STATE");
    const uts = INDIA_JURISDICTIONS.filter((j) => j.type === "UNION_TERRITORY");
    expect(states.length).toBe(28);
    expect(uts.length).toBe(8);

    const dbCount = await prisma.jurisdiction.count();
    expect(dbCount).toBe(36);
  });

  it("hashes passwords securely with scrypt and rejects wrong passwords", () => {
    const hash = hashPassword("Demo@12345");
    expect(hash).not.toContain("Demo@12345");
    expect(verifyPassword("Demo@12345", hash)).toBe(true);
    expect(verifyPassword("WrongPass!", hash)).toBe(false);
  });

  it("issues short-lived signed prescription file tokens and rejects tampering", () => {
    const token = createSignedFileToken("rx-123", "user-456", 120);
    const ok = verifySignedFileToken(token);
    expect(ok).toEqual({ prescriptionId: "rx-123", userId: "user-456" });

    const tampered = token.slice(0, -4) + "AAAA";
    expect(verifySignedFileToken(tampered)).toBeNull();
  });

  it("masks customer phone and name for delivery riders", () => {
    expect(maskPhone("+91-98111-22334")).toBe("******2334");
    expect(maskCustomerName("Aisha Khan")).toBe("Aisha K.");
  });

  it("enforces strict tenant isolation between Makkah Pharmacy and CarePlus Wellness", async () => {
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });
    const careplus = await prisma.tenant.findUniqueOrThrow({ where: { slug: "careplus-wellness" } });

    const makkahProducts = await prisma.product.findMany({ where: { tenantId: makkah.id } });
    const careplusSecret = await prisma.product.findFirst({
      where: { tenantId: careplus.id, sku: "CP-SECRET-001" },
    });

    expect(careplusSecret).not.toBeNull();
    expect(makkahProducts.some((p) => p.sku === "CP-SECRET-001")).toBe(false);
  });

  it("blocks unsupported medical claims and Schedule H promotions in campaigns", () => {
    const bad1 = evaluateCampaignPolicy("Guaranteed miracle cure for fever! Buy now.");
    expect(bad1.passed).toBe(false);

    const bad2 = evaluateCampaignPolicy("Special discount on Schedule H Amoxicillin tablets!");
    expect(bad2.passed).toBe(false);

    const good = evaluateCampaignPolicy(
      "Discover approved OTC vitamins and wellness kits. Subject to availability; T&C apply."
    );
    expect(good.passed).toBe(true);
  });

  it("keeps academic degree, State Pharmacy Council reg, and company ID strictly separate", async () => {
    const pharma = await prisma.user.findUniqueOrThrow({ where: { email: "pharmacist@makkah.demo" } });
    const creds = await prisma.professionalCredential.findMany({ where: { userId: pharma.id } });
    const classes = new Set(creds.map((c) => c.credentialClass));

    expect(classes.has("ACADEMIC_DEGREE")).toBe(true);
    expect(classes.has("STATE_PHARMACY_COUNCIL_REG")).toBe(true);
    expect(classes.has("COMPANY_PHARMACIST_ID")).toBe(true);
  });

  it("selects FEFO (earliest-expiry) batch first", async () => {
    const outlet = await prisma.outlet.findUniqueOrThrow({ where: { outletCode: "ADPH-OT-000123-01" } });
    const dolo = await prisma.product.findFirstOrThrow({ where: { sku: "MK-OTC-001" } });

    const res = await prisma.$transaction(async (tx) => {
      return findFefoBatches(tx, outlet.id, dolo.id, 10);
    });
    expect(res.shortfall).toBe(0);
    expect(res.allocations[0].batch.batchNumber).toBe("B26-001-A"); // Earlier expiry than B27-001-B
  });

  it("preserves both valid and revoked QR verification document states", async () => {
    const valid = await prisma.generatedDocument.findUnique({ where: { qrToken: "qr-valid-makkah-ph-456" } });
    const revoked = await prisma.generatedDocument.findUnique({ where: { qrToken: "qr-revoked-old-id-099" } });

    expect(valid?.status).toBe("ISSUED");
    expect(revoked?.status).toBe("REVOKED");
    expect(revoked?.revocationReason).toBeTruthy();
  });

  it("registers all 10 governed AI agents in AiAgentConfig", async () => {
    const agents = await prisma.aiAgentConfig.count();
    expect(agents).toBe(10);
  });
});
