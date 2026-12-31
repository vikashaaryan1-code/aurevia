import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode, sha256 } from "@/lib/crypto";
import { INTERNAL_DOC_DISCLAIMER } from "@/lib/constants";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const ALLOWED_TEMPLATE_FAMILIES = [
  "TRAINING_CERT",
  "FRANCHISE_LOI",
  "APPOINTMENT_LETTER",
  "PHARMACIST_ENGAGEMENT",
  "RIDER_ID",
  "OUTLET_READINESS",
  "WELCOME_KIT",
  "OFFER_LETTER",
];

const ALLOWED_CREDENTIAL_CLASSES = [
  "ACADEMIC_DEGREE",
  "STATE_PHARMACY_COUNCIL_REG",
  "COMPANY_PHARMACIST_ID",
  "TRAINING_CERTIFICATE",
];

const ALLOWED_LICENCE_TYPES = [
  "RETAIL_DRUG_20",
  "RETAIL_DRUG_21",
  "WHOLESALE_20B",
  "FSSAI",
  "GST",
  "SHOPS_EST",
];

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const [jurisdictions, ruleChanges, outletLicences, credentials, documents, outlets, memberships] = await Promise.all([
    prisma.jurisdiction.findMany({ orderBy: [{ type: "asc" }, { name: "asc" }] }),
    prisma.ruleChange.findMany({ include: { jurisdiction: { select: { name: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.outletLicence.findMany({
      where: { tenantId: auth.tenantId },
      include: { outlet: { select: { name: true, outletCode: true, city: true, jurisdictionCode: true } } },
      orderBy: { expiresAt: "asc" },
    }),
    prisma.professionalCredential.findMany({
      where: { tenantId: auth.tenantId },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.generatedDocument.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.outlet.findMany({
      where: { tenantId: auth.tenantId },
      select: { id: true, name: true, outletCode: true, city: true, jurisdictionCode: true, address: true },
      orderBy: { name: "asc" },
    }),
    prisma.membership.findMany({
      where: { tenantId: auth.tenantId },
      select: { role: true, user: { select: { id: true, name: true, email: true } } },
    }),
  ]);

  const userMap = new Map<string, { id: string; name: string; email: string; role: string }>();
  for (const m of memberships) {
    if (!userMap.has(m.user.id)) {
      userMap.set(m.user.id, { ...m.user, role: m.role });
    }
  }
  const users = Array.from(userMap.values()).sort((a, b) => a.name.localeCompare(b.name));

  return apiOk({ jurisdictions, ruleChanges, outletLicences, credentials, documents, outlets, users });
}

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["LEGAL_COMPLIANCE", "PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "HR_SUPERVISOR"],
    requireMutation: true,
  });
  if (error) return error;

  const body = await req.json();

  if (body.kind === "VERIFY_LICENCE") {
    const existingLic = await prisma.outletLicence.findUnique({ where: { id: body.id } });
    if (!existingLic) return apiError("NOT_FOUND", "Outlet licence not found.", 404, undefined, requestId);
    if (!(await assertTenantAccess(auth, existingLic.tenantId, "OutletLicence", requestId))) {
      return apiError("FORBIDDEN", "Cross-tenant licence mutation denied.", 403, undefined, requestId);
    }
    const lic = await prisma.outletLicence.update({
      where: { id: existingLic.id },
      data: {
        status: body.status,
        verifiedById: auth.userId,
        verifiedAt: new Date(),
        evidenceHash: sha256(`${body.id}|${body.status}|${Date.now()}`),
      },
    });
    if (body.status === "VERIFIED") {
      await prisma.outlet.update({
        where: { id: lic.outletId },
        data: { drugLicenceStatus: "VERIFIED", status: "ACTIVE" },
      });
    } else if (body.status === "EXPIRED" || body.status === "SUSPENDED" || body.status === "REVOKED") {
      await prisma.outlet.update({
        where: { id: lic.outletId },
        data: { drugLicenceStatus: body.status, status: "RESTRICTED" },
      });
    }
    await logAudit({
      requestId,
      tenantId: lic.tenantId,
      outletId: lic.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `LICENCE_${body.status}`,
      entityType: "OutletLicence",
      entityId: lic.id,
    });
    return apiOk(lic, 200, requestId);
  }

  if (body.kind === "VERIFY_CREDENTIAL") {
    const existingCred = await prisma.professionalCredential.findUnique({ where: { id: body.id } });
    if (!existingCred) return apiError("NOT_FOUND", "Credential not found.", 404, undefined, requestId);
    if (!(await assertTenantAccess(auth, existingCred.tenantId, "ProfessionalCredential", requestId))) {
      return apiError("FORBIDDEN", "Cross-tenant credential mutation denied.", 403, undefined, requestId);
    }
    const cred = await prisma.professionalCredential.update({
      where: { id: existingCred.id },
      data: {
        status: body.status,
        verifiedById: auth.userId,
        verifiedAt: new Date(),
        notes: body.notes || undefined,
      },
    });
    await logAudit({
      requestId,
      tenantId: cred.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `CREDENTIAL_${body.status}`,
      entityType: "ProfessionalCredential",
      entityId: cred.id,
      after: { credentialClass: cred.credentialClass, status: body.status },
    });
    return apiOk(cred, 200, requestId);
  }

  if (body.kind === "CREATE_DOCUMENT") {
    const docCode = generateOpaqueCode("ADPH-DOC", 3);
    const qrToken = `qr-${generateOpaqueCode("v4", 6).toLowerCase()}`;
    // True maker-checker lifecycle (PRD v4.0 §7.2): drafts start PENDING_APPROVAL unless issued directly by Legal/Platform Super Admin
    const canSelfIssue =
      body.issueNow !== false && ["LEGAL_COMPLIANCE", "PLATFORM_SUPER_ADMIN"].includes(auth.role);
    const status = body.asDraft ? "DRAFT" : canSelfIssue ? "ISSUED" : "PENDING_APPROVAL";

    const doc = await prisma.generatedDocument.create({
      data: {
        tenantId: auth.tenantId,
        outletId: auth.outletId || null,
        docCode,
        qrToken,
        templateFamily: body.templateFamily || "TRAINING_CERT",
        language: body.language || "en",
        jurisdictionCode: body.jurisdictionCode || "IN-BR",
        title: body.title,
        recipientName: body.recipientName,
        recipientType: body.recipientType || "EMPLOYEE",
        bodyText: body.bodyText,
        disclaimerText: INTERNAL_DOC_DISCLAIMER,
        signatureHash: status === "ISSUED" ? sha256(`${docCode}|${body.recipientName}|${Date.now()}`) : null,
        status,
        createdById: auth.userId,
        approvedById: status === "ISSUED" ? auth.userId : null,
        issuedAt: status === "ISSUED" ? new Date() : null,
      },
    });
    if (status === "PENDING_APPROVAL") {
      await prisma.approvalRequest.create({
        data: {
          tenantId: auth.tenantId,
          outletId: auth.outletId || null,
          requestType: "DOCUMENT_ISSUE",
          entityType: "GeneratedDocument",
          entityId: doc.id,
          title: `Approve & Issue Document ${docCode}: ${doc.title}`,
          beforeDiffJson: JSON.stringify({ status: "DRAFT" }),
          afterDiffJson: JSON.stringify({ status: "ISSUED", recipientName: doc.recipientName }),
          requestedById: auth.userId,
          status: "PENDING",
        },
      });
    }
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: status === "ISSUED" ? "DOC_ISSUED" : "DOC_DRAFTED",
      entityType: "GeneratedDocument",
      entityId: doc.id,
      after: { docCode, qrToken, status, templateFamily: doc.templateFamily },
    });
    return apiOk(doc, 201, requestId);
  }

  if (body.kind === "APPROVE_ISSUE_DOCUMENT") {
    if (!["LEGAL_COMPLIANCE", "PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Only Legal/Compliance, HQ Admin, or Platform Admin may approve & issue documents.", 403, undefined, requestId);
    }
    const existingDoc = await prisma.generatedDocument.findUnique({ where: { id: body.id } });
    if (!existingDoc) return apiError("NOT_FOUND", "Document not found.", 404, undefined, requestId);
    if (!(await assertTenantAccess(auth, existingDoc.tenantId, "GeneratedDocument", requestId))) {
      return apiError("FORBIDDEN", "Cross-tenant document approval denied.", 403, undefined, requestId);
    }
    if (existingDoc.status === "REVOKED" || existingDoc.status === "SUPERSEDED") {
      return apiError("INVALID_STATE", `Cannot issue a ${existingDoc.status} document.`, 409, undefined, requestId);
    }
    const doc = await prisma.generatedDocument.update({
      where: { id: existingDoc.id },
      data: {
        status: "ISSUED",
        approvedById: auth.userId,
        issuedAt: new Date(),
        signatureHash: sha256(`${existingDoc.docCode}|${existingDoc.recipientName}|${Date.now()}`),
      },
    });
    await logAudit({
      requestId,
      tenantId: doc.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "DOC_APPROVED_ISSUED",
      entityType: "GeneratedDocument",
      entityId: doc.id,
    });
    return apiOk(doc, 200, requestId);
  }

  if (body.kind === "SUPERSEDE_DOCUMENT") {
    const existingDoc = await prisma.generatedDocument.findUnique({ where: { id: body.id } });
    if (!existingDoc) return apiError("NOT_FOUND", "Document not found.", 404, undefined, requestId);
    if (!(await assertTenantAccess(auth, existingDoc.tenantId, "GeneratedDocument", requestId))) {
      return apiError("FORBIDDEN", "Cross-tenant document supersede denied.", 403, undefined, requestId);
    }
    const doc = await prisma.generatedDocument.update({
      where: { id: existingDoc.id },
      data: { status: "SUPERSEDED", revocationReason: body.reason || "Superseded by newer template version" },
    });
    await logAudit({
      requestId,
      tenantId: doc.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "DOC_SUPERSEDED",
      entityType: "GeneratedDocument",
      entityId: doc.id,
      reason: body.reason,
    });
    return apiOk(doc, 200, requestId);
  }

  if (body.kind === "REVOKE_DOCUMENT") {
    const existingDoc = await prisma.generatedDocument.findUnique({ where: { id: body.id } });
    if (!existingDoc) return apiError("NOT_FOUND", "Document not found.", 404, undefined, requestId);
    if (!(await assertTenantAccess(auth, existingDoc.tenantId, "GeneratedDocument", requestId))) {
      return apiError("FORBIDDEN", "Cross-tenant document revocation denied.", 403, undefined, requestId);
    }
    const doc = await prisma.generatedDocument.update({
      where: { id: existingDoc.id },
      data: { status: "REVOKED", revocationReason: body.reason || "Revoked by compliance officer" },
    });
    await logAudit({
      requestId,
      tenantId: doc.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "DOC_REVOKED",
      entityType: "GeneratedDocument",
      entityId: doc.id,
      reason: body.reason,
    });
    return apiOk(doc, 200, requestId);
  }

  if (body.kind === "ADD_LICENCE") {
    const outletId = String(body.outletId || "").trim();
    const licenceType = String(body.licenceType || "RETAIL_DRUG_20").toUpperCase();
    const licenceNumber = String(body.licenceNumber || "").trim();
    const holderName = String(body.holderName || "").trim();
    const premisesAddress = String(body.premisesAddress || "").trim();
    const expiresAtRaw = body.expiresAt ? new Date(body.expiresAt) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    if (!outletId || !licenceNumber || !holderName || !premisesAddress) {
      return apiError("VALIDATION_ERROR", "Outlet, licence number, holder name, and premises address are required.", 400, undefined, requestId);
    }
    if (!ALLOWED_LICENCE_TYPES.includes(licenceType)) {
      return apiError("VALIDATION_ERROR", `Invalid licence type: ${licenceType}`, 400, undefined, requestId);
    }
    if (Number.isNaN(expiresAtRaw.getTime())) {
      return apiError("VALIDATION_ERROR", "Invalid expiry date.", 400, undefined, requestId);
    }

    const outlet = await prisma.outlet.findUnique({ where: { id: outletId } });
    if (!outlet) return apiError("NOT_FOUND", "Outlet not found.", 404, undefined, requestId);
    if (!(await assertTenantAccess(auth, outlet.tenantId, "OutletLicence", requestId))) {
      return apiError("FORBIDDEN", "Cross-tenant licence creation denied.", 403, undefined, requestId);
    }

    const created = await prisma.outletLicence.create({
      data: {
        tenantId: outlet.tenantId,
        outletId: outlet.id,
        licenceType,
        licenceNumber,
        holderName,
        premisesAddress,
        permittedCatsJson: JSON.stringify(Array.isArray(body.permittedCats) ? body.permittedCats : ["OTC", "RX", "H"]),
        status: "PENDING",
        expiresAt: expiresAtRaw,
      },
    });
    await logAudit({
      requestId,
      tenantId: outlet.tenantId,
      outletId: outlet.id,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "LICENCE_CREATED",
      entityType: "OutletLicence",
      entityId: created.id,
      after: { licenceType, licenceNumber, status: "PENDING" },
    });
    return apiOk(created, 201, requestId);
  }

  if (body.kind === "ADD_CREDENTIAL") {
    const userId = String(body.userId || "").trim();
    const credentialClass = String(body.credentialClass || "").toUpperCase();
    const title = String(body.title || "").trim();
    const issuingAuthority = String(body.issuingAuthority || "").trim();
    const registrationNumber = String(body.registrationNumber || "").trim();
    const jurisdictionCode = String(body.jurisdictionCode || "IN-BR").trim().toUpperCase();
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

    if (!userId || !title || !issuingAuthority || !registrationNumber) {
      return apiError("VALIDATION_ERROR", "User, title, issuing authority, and registration number are required.", 400, undefined, requestId);
    }
    if (!ALLOWED_CREDENTIAL_CLASSES.includes(credentialClass)) {
      return apiError("VALIDATION_ERROR", `Invalid credentialClass: ${credentialClass}`, 400, undefined, requestId);
    }
    const membership = await prisma.membership.findFirst({ where: { userId, tenantId: auth.tenantId } });
    if (!membership) {
      return apiError("FORBIDDEN", "Selected user does not belong to this tenant.", 403, undefined, requestId);
    }

    const created = await prisma.professionalCredential.create({
      data: {
        tenantId: auth.tenantId,
        userId,
        credentialClass,
        title,
        issuingAuthority,
        registrationNumber,
        jurisdictionCode,
        status: "PENDING",
        expiresAt: expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
        notes: body.notes ? String(body.notes).slice(0, 400) : null,
      },
    });
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "CREDENTIAL_CREATED",
      entityType: "ProfessionalCredential",
      entityId: created.id,
      after: { credentialClass, registrationNumber, jurisdictionCode, status: "PENDING" },
    });
    return apiOk(created, 201, requestId);
  }

  if (body.kind === "ADD_RULE_CHANGE") {
    const jurisdictionCode = String(body.jurisdictionCode || "").trim().toUpperCase();
    const title = String(body.title || "").trim();
    const actReference = String(body.actReference || "").trim();
    const summary = String(body.summary || "").trim();
    const effectiveFrom = body.effectiveFrom ? new Date(body.effectiveFrom) : new Date();

    if (!jurisdictionCode || !title || !actReference || !summary) {
      return apiError("VALIDATION_ERROR", "Jurisdiction, title, act reference, and summary are required.", 400, undefined, requestId);
    }
    const j = await prisma.jurisdiction.findUnique({ where: { code: jurisdictionCode } });
    if (!j) return apiError("NOT_FOUND", `Jurisdiction ${jurisdictionCode} not found.`, 404, undefined, requestId);

    const created = await prisma.ruleChange.create({
      data: {
        jurisdictionCode,
        title,
        actReference,
        summary,
        impactAssessment: body.impactAssessment ? String(body.impactAssessment).slice(0, 500) : null,
        effectiveFrom: Number.isNaN(effectiveFrom.getTime()) ? new Date() : effectiveFrom,
        status: "REVIEW_REQUIRED",
        proposedById: auth.userId,
      },
    });
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "RULE_CHANGE_PROPOSED",
      entityType: "RuleChange",
      entityId: created.id,
      after: { jurisdictionCode, title, status: "REVIEW_REQUIRED" },
    });
    return apiOk(created, 201, requestId);
  }

  if (body.kind === "IMPORT_DOCUMENTS") {
    const rawCsv = String(body.csv || "");
    const dryRun = body.dryRun !== false;
    const issueNow = Boolean(body.issueNow) && ["LEGAL_COMPLIANCE", "PLATFORM_SUPER_ADMIN"].includes(auth.role);

    const lines = rawCsv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      return apiError("VALIDATION_ERROR", "CSV must include a header row and at least one document row.", 400, undefined, requestId);
    }

    const validJurisdictions = new Set(
      (await prisma.jurisdiction.findMany({ select: { code: true } })).map((j) => j.code)
    );

    const rows: Array<{
      rowNum: number;
      templateFamily: string;
      language: string;
      jurisdictionCode: string;
      title: string;
      recipientName: string;
      recipientType: string;
      bodyText: string;
      valid: boolean;
      errors: string[];
    }> = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const templateFamily = (cols[0] || "TRAINING_CERT").toUpperCase();
      const title = cols[1] || "";
      const recipientName = cols[2] || "";
      const recipientType = (cols[3] || "EMPLOYEE").toUpperCase();
      const jurisdictionCode = (cols[4] || "IN-BR").toUpperCase();
      const language = (cols[5] || "en").toLowerCase();
      const bodyText = cols[6] || "";
      const errors: string[] = [];

      if (!ALLOWED_TEMPLATE_FAMILIES.includes(templateFamily)) errors.push(`Invalid templateFamily: ${templateFamily}`);
      if (!title || title.length < 3) errors.push("Title required (min 3 chars)");
      if (!recipientName || recipientName.length < 2) errors.push("Recipient name required");
      if (!validJurisdictions.has(jurisdictionCode)) errors.push(`Unknown jurisdictionCode: ${jurisdictionCode}`);
      if (!["en", "hi"].includes(language)) errors.push(`Language must be en or hi`);
      if (!bodyText || bodyText.length < 10) errors.push("Body text required (min 10 chars)");

      rows.push({ rowNum: i + 1, templateFamily, language, jurisdictionCode, title, recipientName, recipientType, bodyText, valid: errors.length === 0, errors });
    }

    const validCount = rows.filter((r) => r.valid).length;
    const invalidCount = rows.length - validCount;

    if (dryRun) {
      return apiOk({ dryRun: true, total: rows.length, validCount, invalidCount, rows }, 200, requestId);
    }

    if (invalidCount > 0) {
      return apiError(
        "IMPORT_VALIDATION_FAILED",
        `Bulk document import aborted (atomic rollback): ${invalidCount} invalid row(s). Fix errors and re-preview.`,
        400,
        undefined,
        requestId
      );
    }

    const status = issueNow ? "ISSUED" : "PENDING_APPROVAL";
    const createdDocs = await prisma.$transaction(async (tx) => {
      const out = [];
      for (const r of rows) {
        const docCode = generateOpaqueCode("ADPH-DOC", 3);
        const qrToken = `qr-${generateOpaqueCode("v4", 6).toLowerCase()}`;
        const d = await tx.generatedDocument.create({
          data: {
            tenantId: auth.tenantId,
            outletId: auth.outletId || null,
            docCode,
            qrToken,
            templateFamily: r.templateFamily,
            language: r.language,
            jurisdictionCode: r.jurisdictionCode,
            title: r.title,
            recipientName: r.recipientName,
            recipientType: r.recipientType,
            bodyText: r.bodyText,
            disclaimerText: INTERNAL_DOC_DISCLAIMER,
            signatureHash: status === "ISSUED" ? sha256(`${docCode}|${r.recipientName}|${Date.now()}`) : null,
            status,
            createdById: auth.userId,
            approvedById: status === "ISSUED" ? auth.userId : null,
            issuedAt: status === "ISSUED" ? new Date() : null,
          },
        });
        out.push({ id: d.id, docCode: d.docCode, qrToken: d.qrToken, status: d.status });
      }
      return out;
    });

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "DOC_BULK_IMPORT",
      entityType: "GeneratedDocument",
      entityId: `BATCH-${createdDocs.length}`,
      after: { count: createdDocs.length, status, docCodes: createdDocs.map((d) => d.docCode) },
    });

    return apiOk({ dryRun: false, importedCount: createdDocs.length, status, documents: createdDocs }, 201, requestId);
  }

  if (body.kind === "PUBLISH_RULE") {
    if (!["LEGAL_COMPLIANCE", "PLATFORM_SUPER_ADMIN"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Legal/Compliance reviewer approval required to publish rule.", 403, undefined, requestId);
    }
    const rule = await prisma.ruleChange.update({
      where: { id: body.id },
      data: { status: "PUBLISHED", approvedById: auth.userId },
    });
    await prisma.jurisdiction.update({
      where: { code: rule.jurisdictionCode },
      data: { status: "ACTIVE", ruleVersion: `2026.${Date.now().toString().slice(-2)}` },
    });
    return apiOk(rule, 200, requestId);
  }

  return apiError("INVALID_ACTION", "Unknown compliance action.", 400, undefined, requestId);
}
