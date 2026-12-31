import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import { createSession } from "@/lib/auth";
import { POST as importPost } from "@/app/api/v1/catalogue/import/route";
import { POST as franchisePost } from "@/app/api/v1/franchise/route";
import { POST as compliancePost } from "@/app/api/v1/compliance/route";

const prisma = new PrismaClient();

function makeReq(url: string, token: string, body: unknown) {
  return new NextRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

describe("Phase 3 Core Workflow Completions", () => {
  it("validates CSV bulk import dry-run and flags duplicate SKUs and invalid prices", async () => {
    const hq = await prisma.user.findUniqueOrThrow({ where: { email: "hq@makkah.demo" } });
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });
    const { rawToken } = await createSession({ userId: hq.id, tenantId: makkah.id, role: "BRAND_HQ_ADMIN", mfaVerified: true });

    const csv = [
      "sku,name,genericComposition,manufacturer,categorySlug,packSize,mrp,sellingPrice,gstPercent,drugSchedule",
      "MK-OTC-001,Duplicate Dolo,Paracetamol,Micro Labs,fever-pain,15s,35,31,12,OTC",
      "MK-NEW-999,Bad Price Item,Test Salt,Demo Lab,fever-pain,10s,50,75,12,OTC",
      "MK-NEW-1000,Valid Dry Run Item,Vitamin E,Demo Lab,vitamins-wellness,10s,120,100,12,OTC",
    ].join("\n");

    const res = await importPost(makeReq("http://localhost:3000/api/v1/catalogue/import", rawToken, { csv, dryRun: true }));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data.validCount).toBe(1);
    expect(json.data.invalidCount).toBe(2);

    // Committing with invalid rows must abort (rollback guard)
    const badCommit = await importPost(makeReq("http://localhost:3000/api/v1/catalogue/import", rawToken, { csv, dryRun: false }));
    expect(badCommit.status).toBe(400);
  });

  it("blocks franchise territory pincode overlap conflicts unless explicitly overridden", async () => {
    const hq = await prisma.user.findUniqueOrThrow({ where: { email: "hq@makkah.demo" } });
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });
    const { rawToken } = await createSession({ userId: hq.id, tenantId: makkah.id, role: "BRAND_HQ_ADMIN", mfaVerified: true });

    // 800001 is already assigned to ADPH-FR-000123 (Patna Central)
    const conflictRes = await franchisePost(
      makeReq("http://localhost:3000/api/v1/franchise", rawToken, {
        kind: "NEW_APPLICATION",
        ownerName: "Overlap Test Applicant",
        ownerEmail: "overlap@test.demo",
        ownerPhone: "+91-90000-11111",
        territoryName: "Duplicate Patna Zone",
        pincodes: "800001, 800099",
      })
    );
    expect(conflictRes.status).toBe(409);
    const json = await conflictRes.json();
    expect(json.code).toBe("TERRITORY_CONFLICT");
  });

  it("runs maker-checker Document Studio workflow: non-legal role creates PENDING_APPROVAL -> legal approves & issues -> supersede", async () => {
    const hr = await prisma.user.findUniqueOrThrow({ where: { email: "hr@makkah.demo" } });
    const legal = await prisma.user.findUniqueOrThrow({ where: { email: "compliance@akuldravin.demo" } });
    const makkah = await prisma.tenant.findUniqueOrThrow({ where: { slug: "makkah-pharmacy" } });

    const { rawToken: hrToken } = await createSession({ userId: hr.id, tenantId: makkah.id, role: "HR_SUPERVISOR", mfaVerified: true });
    const { rawToken: legalToken } = await createSession({ userId: legal.id, tenantId: makkah.id, role: "LEGAL_COMPLIANCE", mfaVerified: true });

    const draftRes = await compliancePost(
      makeReq("http://localhost:3000/api/v1/compliance", hrToken, {
        kind: "CREATE_DOCUMENT",
        templateFamily: "TRAINING_CERT",
        title: "Test Maker-Checker Doc",
        recipientName: "Demo Staff",
        bodyText: "Internal training completion notice (not statutory).",
      })
    );
    const draftJson = await draftRes.json();
    expect(draftRes.status).toBe(201);
    expect(draftJson.data.status).toBe("PENDING_APPROVAL");
    const docId = draftJson.data.id;

    // HR CANNOT self-approve & issue
    const hrApprove = await compliancePost(
      makeReq("http://localhost:3000/api/v1/compliance", hrToken, { kind: "APPROVE_ISSUE_DOCUMENT", id: docId })
    );
    expect(hrApprove.status).toBe(403);

    // Legal approves & issues
    const legalApprove = await compliancePost(
      makeReq("http://localhost:3000/api/v1/compliance", legalToken, { kind: "APPROVE_ISSUE_DOCUMENT", id: docId })
    );
    const issuedJson = await legalApprove.json();
    expect(legalApprove.status).toBe(200);
    expect(issuedJson.data.status).toBe("ISSUED");
    expect(issuedJson.data.signatureHash).toBeTruthy();

    // Supersede cleanly
    const supRes = await compliancePost(
      makeReq("http://localhost:3000/api/v1/compliance", legalToken, { kind: "SUPERSEDE_DOCUMENT", id: docId, reason: "Replaced in test" })
    );
    expect((await supRes.json()).data.status).toBe("SUPERSEDED");

    // Clean up test rows so dev.db stays tidy
    await prisma.approvalRequest.deleteMany({ where: { entityId: docId } });
    await prisma.generatedDocument.delete({ where: { id: docId } });
  });
});
