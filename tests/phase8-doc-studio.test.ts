import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import { createSession } from "@/lib/auth";
import { GET as getCompliance, POST as postCompliance } from "@/app/api/v1/compliance/route";
import { GET as exportCompliance } from "@/app/api/v1/compliance/export/route";
import { POST as postFranchise } from "@/app/api/v1/franchise/route";

const prisma = new PrismaClient();

async function bearerFor(email: string, role: string, tenantSlug = "makkah-pharmacy"): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  const tenant = await prisma.tenant.findUniqueOrThrow({ where: { slug: tenantSlug } });
  const { rawToken } = await createSession({
    userId: user.id,
    tenantId: tenant.id,
    role,
    mfaVerified: true,
  });
  return `Bearer ${rawToken}`;
}

describe("Phase 8 — Document Studio CRUD, Bulk Import/Export, & Brand Assets", () => {
  it("lists scoped outlets & users, creates pending licence & credential, and blocks cross-tenant licence creation", async () => {
    const compAuth = await bearerFor("compliance@akuldravin.demo", "LEGAL_COMPLIANCE");

    const getRes = await getCompliance(
      new NextRequest("http://localhost:3000/api/v1/compliance", { headers: { Authorization: compAuth } })
    );
    expect(getRes.status).toBe(200);
    const data = (await getRes.json()).data;
    expect(Array.isArray(data.outlets)).toBe(true);
    expect(data.outlets.length).toBeGreaterThan(0);
    expect(Array.isArray(data.users)).toBe(true);
    expect(data.users.length).toBeGreaterThan(0);

    // Create a valid licence (stays PENDING until verified)
    const licNo = `TEST-LIC-${Date.now()}`;
    const addLicRes = await postCompliance(
      new NextRequest("http://localhost:3000/api/v1/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: compAuth },
        body: JSON.stringify({
          kind: "ADD_LICENCE",
          outletId: data.outlets[0].id,
          licenceType: "RETAIL_DRUG_20",
          licenceNumber: licNo,
          holderName: "Phase 8 Test Holder",
          premisesAddress: "123 Test Pharmacy Road, Patna",
          expiresAt: "2028-12-31",
        }),
      })
    );
    expect(addLicRes.status).toBe(201);
    const licJson = (await addLicRes.json()).data;
    expect(licJson.status).toBe("PENDING");

    // Cross-tenant licence creation must be blocked
    const otherOutlet = await prisma.outlet.findFirst({ where: { tenantId: { not: licJson.tenantId } } });
    if (otherOutlet) {
      const xRes = await postCompliance(
        new NextRequest("http://localhost:3000/api/v1/compliance", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: compAuth },
          body: JSON.stringify({
            kind: "ADD_LICENCE",
            outletId: otherOutlet.id,
            licenceType: "GST",
            licenceNumber: "CROSS-TENANT-FAIL",
            holderName: "Blocked",
            premisesAddress: "Blocked",
          }),
        })
      );
      expect(xRes.status).toBe(403);
    }

    // Create separated professional credential
    const credReg = `TEST-REG-${Date.now()}`;
    const addCredRes = await postCompliance(
      new NextRequest("http://localhost:3000/api/v1/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: compAuth },
        body: JSON.stringify({
          kind: "ADD_CREDENTIAL",
          userId: data.users[0].id,
          credentialClass: "ACADEMIC_DEGREE",
          title: "B.Pharm (Test Verification)",
          issuingAuthority: "Test Pharmacy University",
          registrationNumber: credReg,
          jurisdictionCode: "IN-BR",
        }),
      })
    );
    expect(addCredRes.status).toBe(201);
    const credJson = (await addCredRes.json()).data;
    expect(credJson.status).toBe("PENDING");
    expect(credJson.credentialClass).toBe("ACADEMIC_DEGREE");

    // Cleanup
    await prisma.outletLicence.delete({ where: { id: licJson.id } });
    await prisma.professionalCredential.delete({ where: { id: credJson.id } });
  });

  it("supports bulk CSV document dry-run validation, atomic rollback on bad row, and clean commit", async () => {
    const compAuth = await bearerFor("compliance@akuldravin.demo", "LEGAL_COMPLIANCE");

    const badCsv = [
      "templateFamily,title,recipientName,recipientType,jurisdictionCode,language,bodyText",
      'INVALID_TYPE,"Bad Row",Test User,EMPLOYEE,IN-XX,en,"Too short"',
    ].join("\n");

    const dryRes = await postCompliance(
      new NextRequest("http://localhost:3000/api/v1/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: compAuth },
        body: JSON.stringify({ kind: "IMPORT_DOCUMENTS", csv: badCsv, dryRun: true }),
      })
    );
    expect(dryRes.status).toBe(200);
    const dryJson = (await dryRes.json()).data;
    expect(dryJson.invalidCount).toBe(1);

    // Atomic rollback on commit with bad row
    const failRes = await postCompliance(
      new NextRequest("http://localhost:3000/api/v1/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: compAuth },
        body: JSON.stringify({ kind: "IMPORT_DOCUMENTS", csv: badCsv, dryRun: false }),
      })
    );
    expect(failRes.status).toBe(400);

    // Clean commit with valid bilingual rows
    const goodCsv = [
      "templateFamily,title,recipientName,recipientType,jurisdictionCode,language,bodyText",
      'WELCOME_KIT,"=cmd|test Onboarding Kit",Phase8 Alpha,FRANCHISE_OWNER,IN-BR,en,"Internal welcome kit reference document only, not a government licence."',
      'OFFER_LETTER,"ऑफ़र लेटर संदर्भ",Phase8 Beta,EMPLOYEE,IN-MH,hi,"यह कंपनी द्वारा जारी आंतरिक ऑफ़र संदर्भ पत्र है।"',
    ].join("\n");

    const okRes = await postCompliance(
      new NextRequest("http://localhost:3000/api/v1/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: compAuth },
        body: JSON.stringify({ kind: "IMPORT_DOCUMENTS", csv: goodCsv, dryRun: false, issueNow: false }),
      })
    );
    expect(okRes.status).toBe(201);
    const okJson = (await okRes.json()).data;
    expect(okJson.importedCount).toBe(2);
    expect(okJson.status).toBe("PENDING_APPROVAL");

    // Verify formula-injection sanitized CSV export (leading = must be prefixed with ')
    const expRes = await exportCompliance(
      new NextRequest("http://localhost:3000/api/v1/compliance/export?type=DOCUMENTS", {
        headers: { Authorization: compAuth },
      })
    );
    expect(expRes.status).toBe(200);
    expect(expRes.headers.get("content-type")).toContain("text/csv");
    const csvText = await expRes.text();
    expect(csvText).toContain("'=cmd|test Onboarding Kit");

    // Cleanup
    for (const d of okJson.documents) {
      await prisma.generatedDocument.delete({ where: { id: d.id } });
    }
  });

  it("enforces RBAC on Brand Asset creation in HQ", async () => {
    const hqAuth = await bearerFor("hq@makkah.demo", "BRAND_HQ_ADMIN");
    const cashierAuth = await bearerFor("cashier@makkah.demo", "CASHIER_POS");

    // Cashier forbidden
    const denyRes = await postFranchise(
      new NextRequest("http://localhost:3000/api/v1/franchise", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: cashierAuth },
        body: JSON.stringify({ kind: "CREATE_BRAND_ASSET", category: "LOGO", title: "Unauthorized Asset" }),
      })
    );
    expect(denyRes.status).toBe(403);

    // HQ allowed
    const okRes = await postFranchise(
      new NextRequest("http://localhost:3000/api/v1/franchise", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: hqAuth },
        body: JSON.stringify({
          kind: "CREATE_BRAND_ASSET",
          category: "DOCUMENT_TEMPLATE",
          title: "Phase 8 Glass Letterhead v4",
          version: "4.0",
          publish: true,
        }),
      })
    );
    expect(okRes.status).toBe(201);
    const asset = (await okRes.json()).data;
    expect(asset.status).toBe("PUBLISHED");

    await prisma.brandAsset.delete({ where: { id: asset.id } });
  });
});
