import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { sanitizeCsvCell } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";
import { apiError, makeRequestId } from "@/lib/api";

const ALLOWED_TYPES = ["DOCUMENTS", "LICENCES", "CREDENTIALS", "JURISDICTIONS"] as const;
type ExportType = (typeof ALLOWED_TYPES)[number];

async function buildCsv(type: ExportType, tenantId: string, actorId: string, actorRole: string, requestId: string) {
  let csv = "";
  let filename = `akul-dravin-${type.toLowerCase()}.csv`;

  if (type === "DOCUMENTS") {
    const rows = await prisma.generatedDocument.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
    csv =
      "DocCode,TemplateFamily,Language,Jurisdiction,Title,RecipientName,RecipientType,Status,IssuedAt,QrToken,SignatureHash,RevocationReason\n" +
      rows
        .map((r) =>
          [
            r.docCode,
            r.templateFamily,
            r.language,
            r.jurisdictionCode,
            r.title,
            r.recipientName,
            r.recipientType,
            r.status,
            r.issuedAt ? r.issuedAt.toISOString() : "",
            r.qrToken,
            r.signatureHash ?? "",
            r.revocationReason ?? "",
          ]
            .map(sanitizeCsvCell)
            .join(",")
        )
        .join("\n");
    filename = "akul-dravin-documents-studio.csv";
  } else if (type === "LICENCES") {
    const rows = await prisma.outletLicence.findMany({
      where: { tenantId },
      include: { outlet: { select: { name: true, outletCode: true, jurisdictionCode: true } } },
      orderBy: { expiresAt: "asc" },
    });
    csv =
      "OutletCode,OutletName,Jurisdiction,LicenceType,LicenceNumber,HolderName,PremisesAddress,Status,ExpiresAt,VerifiedAt\n" +
      rows
        .map((r) =>
          [
            r.outlet.outletCode,
            r.outlet.name,
            r.outlet.jurisdictionCode,
            r.licenceType,
            r.licenceNumber,
            r.holderName,
            r.premisesAddress,
            r.status,
            r.expiresAt.toISOString(),
            r.verifiedAt ? r.verifiedAt.toISOString() : "",
          ]
            .map(sanitizeCsvCell)
            .join(",")
        )
        .join("\n");
    filename = "akul-dravin-outlet-licences.csv";
  } else if (type === "CREDENTIALS") {
    const rows = await prisma.professionalCredential.findMany({
      where: { tenantId },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    csv =
      "UserName,UserEmail,CredentialClass,Title,IssuingAuthority,RegistrationNumber,Jurisdiction,Status,ExpiresAt,VerifiedAt,Notes\n" +
      rows
        .map((r) =>
          [
            r.user.name,
            r.user.email,
            r.credentialClass,
            r.title,
            r.issuingAuthority,
            r.registrationNumber,
            r.jurisdictionCode,
            r.status,
            r.expiresAt ? r.expiresAt.toISOString() : "",
            r.verifiedAt ? r.verifiedAt.toISOString() : "",
            r.notes ?? "",
          ]
            .map(sanitizeCsvCell)
            .join(",")
        )
        .join("\n");
    filename = "akul-dravin-credentials.csv";
  } else {
    const rows = await prisma.jurisdiction.findMany({
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });
    csv =
      "Code,Name,Type,DrugControlAuthority,PharmacyCouncil,LabourDepartment,RetailLicenceForms,RuleVersion,Status,OfficialSourceUrl\n" +
      rows
        .map((r) =>
          [
            r.code,
            r.name,
            r.type,
            r.drugControlAuthority,
            r.pharmacyCouncilName,
            r.labourDepartment,
            r.retailLicenceForms,
            r.ruleVersion,
            r.status,
            r.officialSourceUrl,
          ]
            .map(sanitizeCsvCell)
            .join(",")
        )
        .join("\n");
    filename = "akul-dravin-pan-india-jurisdictions.csv";
  }

  await logAudit({
    requestId,
    tenantId,
    actorId,
    actorRole,
    action: "COMPLIANCE_CSV_EXPORTED",
    entityType: "ComplianceExport",
    entityId: type,
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["LEGAL_COMPLIANCE", "PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "AUDITOR_READONLY", "OUTLET_MANAGER", "HR_SUPERVISOR"],
    allowReadOnly: true,
  });
  if (error) return error;

  const rawType = (req.nextUrl.searchParams.get("type") || "DOCUMENTS").toUpperCase();
  if (!ALLOWED_TYPES.includes(rawType as ExportType)) {
    return apiError("VALIDATION_ERROR", `Invalid export type. Allowed: ${ALLOWED_TYPES.join(", ")}`, 400, undefined, requestId);
  }
  return buildCsv(rawType as ExportType, auth.tenantId, auth.userId, auth.role, requestId);
}

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["LEGAL_COMPLIANCE", "PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "AUDITOR_READONLY", "OUTLET_MANAGER", "HR_SUPERVISOR"],
    allowReadOnly: true,
  });
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const rawType = String(body.type || "DOCUMENTS").toUpperCase();
  if (!ALLOWED_TYPES.includes(rawType as ExportType)) {
    return apiError("VALIDATION_ERROR", `Invalid export type. Allowed: ${ALLOWED_TYPES.join(", ")}`, 400, undefined, requestId);
  }
  return buildCsv(rawType as ExportType, auth.tenantId, auth.userId, auth.role, requestId);
}
