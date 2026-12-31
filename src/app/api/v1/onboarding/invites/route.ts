import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateSessionToken, sha256 } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const createInviteSchema = z.object({
  kind: z.literal("CREATE_INVITE"),
  inviteType: z.enum(["DOCTOR", "EMPLOYEE", "FRANCHISE"]),
  applicantName: z.string().min(2).max(100),
  applicantEmail: z.string().email(),
  applicantPhone: z.string().min(8).max(20),
  targetRole: z.string().min(2).max(40),
  checklist: z.array(z.string()).min(1).max(15),
  expiryHours: z.number().int().min(1).max(168).default(72),
});

const submitInviteSchema = z.object({
  kind: z.literal("SUBMIT_ONBOARDING"),
  token: z.string().min(16),
  submittedDocLabels: z.array(z.string()).min(1).max(20),
});

export async function GET(req: NextRequest) {
  const rawToken = req.nextUrl.searchParams.get("token")?.trim();

  // Public token verification for applicant onboarding portal (no secrets/Aadhaar in URL)
  if (rawToken) {
    const invite = await prisma.onboardingInvite.findUnique({
      where: { tokenHash: sha256(rawToken) },
      select: {
        id: true,
        inviteType: true,
        applicantName: true,
        targetRole: true,
        checklistJson: true,
        uploadedDocsJson: true,
        status: true,
        expiresAt: true,
        usedAt: true,
      },
    });
    if (!invite) {
      return apiError("INVALID_TOKEN", "Onboarding link is invalid.", 404);
    }
    if (invite.expiresAt < new Date() || invite.status === "REVOKED" || invite.usedAt) {
      return apiError("TOKEN_EXPIRED", "This single-use onboarding link has expired or already been used.", 410);
    }
    return apiOk({
      invite: {
        ...invite,
        checklist: JSON.parse(invite.checklistJson) as string[],
      },
    });
  }

  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "HR_SUPERVISOR", "LEGAL_COMPLIANCE", "OUTLET_MANAGER"],
  });
  if (error) return error;

  const invites = await prisma.onboardingInvite.findMany({
    where: { tenantId: auth.tenantId },
    select: {
      id: true,
      inviteType: true,
      applicantName: true,
      applicantEmail: true,
      targetRole: true,
      checklistJson: true,
      status: true,
      expiresAt: true,
      usedAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return apiOk({ invites });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  let rawBody: Record<string, unknown>;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  if (rawBody.kind === "SUBMIT_ONBOARDING") {
    const parsed = submitInviteSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid onboarding submission.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const tokenHash = sha256(parsed.data.token);
    const invite = await prisma.onboardingInvite.findUnique({ where: { tokenHash } });
    if (!invite || invite.expiresAt < new Date() || invite.usedAt || invite.status === "REVOKED") {
      return apiError("TOKEN_EXPIRED", "Single-use onboarding link is expired or already submitted.", 410, undefined, requestId);
    }

    const updated = await prisma.onboardingInvite.update({
      where: { id: invite.id },
      data: {
        status: "SUBMITTED",
        usedAt: new Date(),
        uploadedDocsJson: JSON.stringify(parsed.data.submittedDocLabels),
      },
    });

    await logAudit({
      requestId,
      tenantId: invite.tenantId,
      actorRole: "APPLICANT",
      action: "ONBOARDING_INVITE_SUBMITTED",
      entityType: "OnboardingInvite",
      entityId: invite.id,
      after: { inviteType: invite.inviteType, docsCount: parsed.data.submittedDocLabels.length },
    });

    return apiOk({ submitted: true, status: updated.status }, 200, requestId);
  }

  if (rawBody.kind === "CREATE_INVITE") {
    const { auth, error } = await requireApiAuth(req, {
      roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "HR_SUPERVISOR", "LEGAL_COMPLIANCE"],
      requireMutation: true,
    });
    if (error) return error;

    const parsed = createInviteSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid onboarding invite payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }

    const rawToken = generateSessionToken();
    const expiresAt = new Date(Date.now() + parsed.data.expiryHours * 60 * 60 * 1000);

    const invite = await prisma.onboardingInvite.create({
      data: {
        tenantId: auth.tenantId,
        tokenHash: sha256(rawToken),
        inviteType: parsed.data.inviteType,
        applicantName: parsed.data.applicantName.trim(),
        applicantEmail: parsed.data.applicantEmail.trim().toLowerCase(),
        applicantPhone: parsed.data.applicantPhone.trim(),
        targetRole: parsed.data.targetRole.trim(),
        checklistJson: JSON.stringify(parsed.data.checklist),
        expiresAt,
        createdById: auth.userId,
      },
    });

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "ONBOARDING_INVITE_CREATED",
      entityType: "OnboardingInvite",
      entityId: invite.id,
      after: { inviteType: invite.inviteType, expiresAt },
    });

    return apiOk(
      {
        inviteId: invite.id,
        onboardingUrl: `/onboard/${rawToken}`,
        expiresAt,
      },
      201,
      requestId
    );
  }

  return apiError("INVALID_ACTION", "Unsupported onboarding action.", 400, undefined, requestId);
}
