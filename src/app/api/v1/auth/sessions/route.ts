import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const sessionActionSchema = z.object({
  kind: z.enum(["REVOKE_ONE", "REVOKE_OTHERS"]),
  sessionId: z.string().min(1).optional(),
});

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const sessions = await prisma.session.findMany({
    where: { userId: auth.userId },
    select: {
      id: true,
      activeRole: true,
      ipAddress: true,
      userAgent: true,
      mfaVerified: true,
      expiresAt: true,
      revokedAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return apiOk(
    {
      currentSessionId: auth.sessionId,
      sessions: sessions.map((s) => ({
        ...s,
        isCurrent: s.id === auth.sessionId,
        isActive: !s.revokedAt && s.expiresAt > new Date(),
      })),
    },
    200,
    requestId
  );
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, { requireMutation: true });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = sessionActionSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid session action.", 400, undefined, requestId);
  const { kind, sessionId } = parsed.data;

  if (kind === "REVOKE_ONE") {
    const target = await prisma.session.findFirst({ where: { id: sessionId, userId: auth.userId } });
    if (!target) return apiError("NOT_FOUND", "Session not found.", 404, undefined, requestId);
    await prisma.session.update({ where: { id: target.id }, data: { revokedAt: new Date() } });
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "SESSION_REVOKED",
      entityType: "Session",
      entityId: target.id,
    });
    return apiOk({ revoked: true, sessionId: target.id }, 200, requestId);
  }

  if (kind === "REVOKE_OTHERS") {
    const res = await prisma.session.updateMany({
      where: {
        userId: auth.userId,
        id: { not: auth.sessionId },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "OTHER_SESSIONS_REVOKED",
      entityType: "Session",
      entityId: auth.userId,
      after: { count: res.count },
    });
    return apiOk({ revokedCount: res.count }, 200, requestId);
  }

  return apiError("INVALID_ACTION", "Unknown session action.", 400, undefined, requestId);
}
