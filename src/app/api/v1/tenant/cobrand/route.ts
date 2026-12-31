import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { COBRAND_EDIT_ROLES, isSafeLogoUrl } from "@/lib/cobrand-security";

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

const putSchema = z.object({
  partnerEnabled: z.boolean().optional(),
  partnerName: z.string().min(2).max(120).optional(),
  partnerLegalName: z.string().min(2).max(160).optional(),
  partnerCity: z.string().min(2).max(100).optional(),
  partnerTagline: z.string().min(2).max(140).optional(),
  partnerCode: z.string().min(2).max(60).optional(),
  partnerColor: z.string().regex(HEX_COLOR_RE, "Invalid hex color").optional(),
  partnerDarkColor: z.string().regex(HEX_COLOR_RE, "Invalid dark hex color").optional(),
  partnerGoldColor: z.string().regex(HEX_COLOR_RE, "Invalid gold hex color").optional(),
  brandKitPreset: z
    .enum(["AUREVIA_EMERALD", "ROYAL_NAVY", "CLINICAL_TEAL", "PRESTIGE_GOLD", "CUSTOM"])
    .optional(),
  partnerLogoDataUrl: z
    .string()
    .nullable()
    .optional()
    .refine((v) => isSafeLogoUrl(v), {
      message: "Logo must be an HTTPS URL or base64 PNG/JPEG/WEBP image (SVG data URIs are blocked).",
    }),
  partnerPhone: z.string().min(6).max(30).optional(),
  partnerEmail: z.string().email().max(120).optional(),
  partnerLicenceRef: z.string().max(120).optional(),
});

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const auth = await getApiAuth(req);
  if (!auth) {
    return apiError("UNAUTHORIZED", "Authentication required to load tenant co-brand settings.", 401, undefined, requestId);
  }

  const [tenant, latestAudit] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id: auth.tenantId },
      select: {
        id: true,
        brandCode: true,
        name: true,
        legalName: true,
        primaryColor: true,
        accentColor: true,
        supportPhone: true,
        supportEmail: true,
      },
    }),
    prisma.auditEvent.findFirst({
      where: {
        tenantId: auth.tenantId,
        entityType: "Tenant",
        entityId: auth.tenantId,
        action: "COBRAND_UPDATED",
      },
      orderBy: { createdAt: "desc" },
      select: { afterJson: true },
    }),
  ]);

  if (!tenant) {
    return apiError("NOT_FOUND", "Tenant not found.", 404, undefined, requestId);
  }

  let savedOverlay: Record<string, unknown> = {};
  if (latestAudit?.afterJson) {
    try {
      savedOverlay = JSON.parse(latestAudit.afterJson) as Record<string, unknown>;
    } catch {
      savedOverlay = {};
    }
  }

  const cobrand = {
    partnerEnabled: typeof savedOverlay.partnerEnabled === "boolean" ? savedOverlay.partnerEnabled : true,
    partnerName: (savedOverlay.partnerName as string) || tenant.name,
    partnerLegalName: (savedOverlay.partnerLegalName as string) || tenant.legalName,
    partnerCity: (savedOverlay.partnerCity as string) || "Patna, Bihar",
    partnerTagline: (savedOverlay.partnerTagline as string) || "Authorised Network Partner",
    partnerCode: (savedOverlay.partnerCode as string) || tenant.brandCode,
    partnerColor: tenant.primaryColor || "#087F68",
    partnerDarkColor: (savedOverlay.partnerDarkColor as string) || "#041E42",
    partnerGoldColor: tenant.accentColor || "#D49B27",
    brandKitPreset: (savedOverlay.brandKitPreset as string) || "AUREVIA_EMERALD",
    partnerLogoDataUrl: (savedOverlay.partnerLogoDataUrl as string | null) ?? null,
    partnerPhone: tenant.supportPhone || "+91-98765-43210",
    partnerEmail: tenant.supportEmail || "contact@aurevia.akuldravin.com",
    partnerLicenceRef: (savedOverlay.partnerLicenceRef as string) || "DL-BR-PAT-20/21-DEMO",
  };

  return apiOk(
    {
      tenantId: tenant.id,
      canEdit: COBRAND_EDIT_ROLES.has(auth.role),
      cobrand,
    },
    200,
    requestId
  );
}

export async function PUT(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const auth = await getApiAuth(req);
  if (!auth) {
    return apiError("UNAUTHORIZED", "Authentication required.", 401, undefined, requestId);
  }
  if (!COBRAND_EDIT_ROLES.has(auth.role)) {
    return apiError("FORBIDDEN", "Only HQ Admin, Franchise Owner, or Outlet Manager may update tenant co-branding.", 403, undefined, requestId);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Invalid JSON payload.", 400, undefined, requestId);
  }

  const parsed = putSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid co-brand payload.", 400, undefined, requestId);
  }

  const input = parsed.data;
  const existingTenant = await prisma.tenant.findUnique({
    where: { id: auth.tenantId },
    select: {
      id: true,
      primaryColor: true,
      accentColor: true,
      supportPhone: true,
      supportEmail: true,
    },
  });
  if (!existingTenant) {
    return apiError("NOT_FOUND", "Tenant not found.", 404, undefined, requestId);
  }

  // Update ONLY branding & support contact fields on Tenant; preserve name, legalName, gstNumber, status, planId, etc.
  await prisma.tenant.update({
    where: { id: auth.tenantId },
    data: {
      ...(input.partnerColor ? { primaryColor: input.partnerColor } : {}),
      ...(input.partnerGoldColor ? { accentColor: input.partnerGoldColor } : {}),
      ...(input.partnerPhone ? { supportPhone: input.partnerPhone } : {}),
      ...(input.partnerEmail ? { supportEmail: input.partnerEmail } : {}),
    },
  });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    outletId: auth.outletId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "COBRAND_UPDATED",
    entityType: "Tenant",
    entityId: auth.tenantId,
    before: {
      primaryColor: existingTenant.primaryColor,
      accentColor: existingTenant.accentColor,
      supportPhone: existingTenant.supportPhone,
      supportEmail: existingTenant.supportEmail,
    },
    after: input,
    ipAddress: getClientIp(req.headers),
  });

  return apiOk({ updated: true, tenantId: auth.tenantId }, 200, requestId);
}
