import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearSessionCookie, getApiAuth } from "@/lib/auth";
import { apiOk } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const auth = await getApiAuth(req);
  if (auth) {
    await prisma.session.update({
      where: { id: auth.sessionId },
      data: { revokedAt: new Date() },
    });
    await logAudit({
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "USER_LOGOUT",
      entityType: "Session",
      entityId: auth.sessionId,
    });
  }
  await clearSessionCookie();
  return apiOk({ loggedOut: true });
}
