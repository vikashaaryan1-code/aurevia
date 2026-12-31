import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const decisionSchema = z.object({
  userId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  note: z.string().max(300).optional(),
});

export async function GET(req: NextRequest) {
  const { error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "LEGAL_COMPLIANCE"],
  });
  if (error) return error;

  const users = await prisma.user.findMany({
    where: { accountType: "BUSINESS" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      businessName: true,
      city: true,
      gstOrLicenceNo: true,
      registrationStatus: true,
      approvalNote: true,
      createdAt: true,
      memberships: {
        select: {
          role: true,
          tenant: { select: { id: true, name: true, slug: true, status: true, isDemo: true } },
        },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return apiOk({ registrations: users });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "LEGAL_COMPLIANCE"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const parsed = decisionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid approval payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    include: { memberships: { select: { tenantId: true }, take: 1 } },
  });
  if (!target) {
    return apiError("NOT_FOUND", "Registration record not found.", 404, undefined, requestId);
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      registrationStatus: parsed.data.decision,
      approvalNote: parsed.data.note?.trim() || (parsed.data.decision === "APPROVED" ? "Approved by Admin" : "Rejected by Admin"),
    },
    select: { id: true, email: true, registrationStatus: true, approvalNote: true },
  });

  if (parsed.data.decision === "APPROVED" && target.memberships[0]?.tenantId) {
    await prisma.tenant.update({
      where: { id: target.memberships[0].tenantId },
      data: { status: "ACTIVE", licenseVerified: true },
    });
  }

  await logAudit({
    requestId,
    tenantId: target.memberships[0]?.tenantId ?? auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: `REGISTRATION_${parsed.data.decision}`,
    entityType: "User",
    entityId: target.id,
    reason: parsed.data.note,
  });

  return apiOk({ registration: updated }, 200, requestId);
}
