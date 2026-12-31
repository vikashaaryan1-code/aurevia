import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { DEFAULT_FOUNDER_PROFILE, DEFAULT_LEADERSHIP_ROLES } from "@/lib/leadership-data";

const ADMIN_ROLES = ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN"];

async function ensureLeadershipSeeded() {
  let profile = await prisma.founderProfile.findUnique({ where: { slug: "vikash-kumar" } });
  if (!profile) {
    profile = await prisma.founderProfile.create({
      data: {
        slug: DEFAULT_FOUNDER_PROFILE.slug,
        fullName: DEFAULT_FOUNDER_PROFILE.fullName,
        designation: DEFAULT_FOUNDER_PROFILE.designation,
        companyName: DEFAULT_FOUNDER_PROFILE.companyName,
        parentTechBrand: DEFAULT_FOUNDER_PROFILE.parentTechBrand,
        portraitUrl: DEFAULT_FOUNDER_PROFILE.portraitUrl,
        linkedinUrl: DEFAULT_FOUNDER_PROFILE.linkedinUrl,
        introCopy: DEFAULT_FOUNDER_PROFILE.introCopy,
        aboutCopy: DEFAULT_FOUNDER_PROFILE.aboutCopy,
        visionHeadline: DEFAULT_FOUNDER_PROFILE.visionHeadline,
        visionCopy: DEFAULT_FOUNDER_PROFILE.visionCopy,
        missionCopy: DEFAULT_FOUNDER_PROFILE.missionCopy,
        founderMessage: DEFAULT_FOUNDER_PROFILE.founderMessage,
        businessStrategy: DEFAULT_FOUNDER_PROFILE.businessStrategy,
        aiAutomationVision: DEFAULT_FOUNDER_PROFILE.aiAutomationVision,
        internationalExpansion: DEFAULT_FOUNDER_PROFILE.internationalExpansion,
        journeyMilestonesJson: JSON.stringify(DEFAULT_FOUNDER_PROFILE.journeyMilestones),
      },
    });
  }

  const roleCount = await prisma.leadershipRole.count();
  if (roleCount === 0) {
    await prisma.leadershipRole.createMany({
      data: DEFAULT_LEADERSHIP_ROLES.map((r) => ({
        roleCode: r.roleCode,
        roleTitle: r.roleTitle,
        department: r.department,
        holderName: r.holderName,
        status: r.status,
        bioSummary: r.bioSummary,
        displayOrder: r.displayOrder,
      })),
    });
  }

  const roles = await prisma.leadershipRole.findMany({
    orderBy: { displayOrder: "asc" },
  });

  return { profile, roles };
}

export async function GET() {
  const { profile, roles } = await ensureLeadershipSeeded();
  let milestones = DEFAULT_FOUNDER_PROFILE.journeyMilestones;
  try {
    const parsed = JSON.parse(profile.journeyMilestonesJson);
    if (Array.isArray(parsed)) milestones = parsed;
  } catch {
    // fallback to defaults
  }

  return apiOk({
    founder: { ...profile, journeyMilestones: milestones },
    roles,
  });
}

const updateFounderSchema = z.object({
  kind: z.literal("UPDATE_FOUNDER"),
  fullName: z.string().trim().min(2).max(120),
  designation: z.string().trim().min(2).max(160),
  portraitUrl: z.string().trim().min(1).max(300),
  linkedinUrl: z.string().trim().url().optional().or(z.literal("")),
  introCopy: z.string().trim().min(10).max(2000),
  aboutCopy: z.string().trim().min(10).max(3000),
  visionHeadline: z.string().trim().min(5).max(300),
  visionCopy: z.string().trim().min(10).max(2000),
  missionCopy: z.string().trim().min(10).max(2000),
  founderMessage: z.string().trim().min(10).max(3000),
  businessStrategy: z.string().trim().min(10).max(2000),
  aiAutomationVision: z.string().trim().min(10).max(2000),
  internationalExpansion: z.string().trim().min(10).max(2000),
});

const updateRoleSchema = z.object({
  kind: z.literal("UPDATE_ROLE"),
  id: z.string().min(1),
  holderName: z.string().trim().max(120).optional().or(z.literal("")),
  status: z.enum(["APPOINTED", "VACANT", "HIDDEN"]),
  bioSummary: z.string().trim().max(500).optional(),
  linkedinUrl: z.string().trim().url().optional().or(z.literal("")),
});

export async function PATCH(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, { roles: ADMIN_ROLES, requireMutation: true });
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const kind = (body as { kind?: string })?.kind;

  if (kind === "UPDATE_FOUNDER") {
    const parsed = updateFounderSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid founder profile payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;
    const updated = await prisma.founderProfile.update({
      where: { slug: "vikash-kumar" },
      data: {
        fullName: d.fullName,
        designation: d.designation,
        portraitUrl: d.portraitUrl,
        linkedinUrl: d.linkedinUrl || null,
        introCopy: d.introCopy,
        aboutCopy: d.aboutCopy,
        visionHeadline: d.visionHeadline,
        visionCopy: d.visionCopy,
        missionCopy: d.missionCopy,
        founderMessage: d.founderMessage,
        businessStrategy: d.businessStrategy,
        aiAutomationVision: d.aiAutomationVision,
        internationalExpansion: d.internationalExpansion,
        updatedById: auth.userId,
      },
    });

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "FOUNDER_PROFILE_UPDATED",
      entityType: "FounderProfile",
      entityId: updated.id,
      after: { fullName: updated.fullName, designation: updated.designation },
    });

    return apiOk({ founder: updated }, 200, requestId);
  }

  if (kind === "UPDATE_ROLE") {
    const parsed = updateRoleSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid leadership role payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;
    if (d.status === "APPOINTED" && !d.holderName?.trim()) {
      return apiError("HOLDER_REQUIRED", "An appointed role must have a verified person's name.", 400, undefined, requestId);
    }

    const updated = await prisma.leadershipRole.update({
      where: { id: d.id },
      data: {
        holderName: d.status === "VACANT" ? null : d.holderName?.trim() || null,
        status: d.status,
        ...(d.bioSummary !== undefined ? { bioSummary: d.bioSummary } : {}),
        linkedinUrl: d.linkedinUrl || null,
        updatedById: auth.userId,
      },
    });

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "LEADERSHIP_ROLE_UPDATED",
      entityType: "LeadershipRole",
      entityId: updated.id,
      after: { roleCode: updated.roleCode, status: updated.status, holderName: updated.holderName },
    });

    return apiOk({ role: updated }, 200, requestId);
  }

  return apiError("UNSUPPORTED_KIND", "Unsupported leadership CMS action.", 400, undefined, requestId);
}
