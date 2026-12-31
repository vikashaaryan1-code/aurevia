import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/crypto";
import { verifyTotpCode } from "@/lib/totp";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/rate-limit";
import { createSession, setSessionCookie } from "@/lib/auth";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit, logSecurityEvent } from "@/lib/audit";
import { ROLE_DEFAULT_HOME } from "@/lib/constants";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
  mfaCode: z.string().optional(),
  clientType: z.enum(["web", "mobile"]).optional(),
});

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid login details.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }

    const email = parsed.data.email.trim().toLowerCase();
    const ip = getClientIp(req.headers);
    const rlKey = `login:${email}:${ip}`;
    const rl = checkRateLimit(rlKey, 10, 10 * 60_000);
    if (!rl.allowed) {
      await logSecurityEvent({
        severity: "HIGH",
        category: "RATE_LIMIT",
        message: `Login rate limit exceeded for ${email} from ${ip}`,
        requestId,
      });
      return apiError("RATE_LIMITED", `Too many login attempts. Retry in ${rl.retryAfterSeconds}s.`, 429, undefined, requestId);
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          where: { isActive: true },
          include: { tenant: { select: { id: true, name: true, slug: true, status: true, isDemo: true } } },
        },
      },
    });

    if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
      await logSecurityEvent({
        severity: "MEDIUM",
        category: "AUTH_FAILURE",
        message: `Failed login attempt for ${email}`,
        requestId,
      });
      return apiError("INVALID_CREDENTIALS", "Invalid email or password.", 401, undefined, requestId);
    }

    if (user.registrationStatus === "PENDING_APPROVAL") {
      return apiError(
        "REGISTRATION_PENDING",
        "Your business registration is pending Admin approval. You will be able to sign in once approved.",
        403,
        undefined,
        requestId
      );
    }
    if (user.registrationStatus === "REJECTED") {
      return apiError(
        "REGISTRATION_REJECTED",
        user.approvalNote || "Your registration was rejected by Admin.",
        403,
        undefined,
        requestId
      );
    }

    const primary = user.memberships[0];
    if (!primary) {
      return apiError("NO_MEMBERSHIP", "Account has no active tenant membership.", 403, undefined, requestId);
    }

    // Check annual subscription status for newly registered non-demo business accounts
    let needsAnnualSub = false;
    if (
      user.accountType !== "CLIENT" &&
      primary.role !== "CUSTOMER" &&
      !primary.tenant.isDemo &&
      !["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "LEGAL_COMPLIANCE", "AUDITOR_READONLY"].includes(primary.role)
    ) {
      const activePaidSub = await prisma.subscription.findFirst({
        where: {
          tenantId: primary.tenantId,
          status: "ACTIVE",
          billingCycle: { in: ["MONTHLY", "ANNUAL", "ONE_TIME"] },
          currentPeriodEnd: { gt: new Date() },
        },
        select: { id: true },
      });
      needsAnnualSub = !activePaidSub;
    }

    // MFA verification for privileged roles (only enforce strict prod TOTP when APP_MODE === "PRODUCTION")
    const isProd = process.env.APP_MODE === "PRODUCTION";
    let mfaVerified = false;
    if (user.mfaEnabled) {
      if (!parsed.data.mfaCode) {
        return apiOk(
          {
            mfaRequired: true,
            email: user.email,
            message: isProd
              ? "MFA code required for this privileged account."
              : "MFA code required for this privileged account. (Synthetic pilot demo code: 123456)",
          },
          200,
          requestId
        );
      }
      if (!user.mfaSecret && isProd) {
        return apiError("MFA_NOT_CONFIGURED", "MFA secret is not enrolled for this privileged account.", 403, undefined, requestId);
      }
      const secret = user.mfaSecret || "123456";
      // Support both real RFC 6238 Base32 TOTP secrets and synthetic demo static code (DEMO_PILOT only)
      const isBase32Secret = /^[A-Z2-7]{16,}$/.test(secret);
      const isDemoPilotFallback = !isProd && user.email.endsWith(".demo") && parsed.data.mfaCode === "123456";
      const mfaOk = isDemoPilotFallback || (isBase32Secret
        ? verifyTotpCode(secret, parsed.data.mfaCode)
        : !isProd && parsed.data.mfaCode === secret);
      if (!mfaOk) {
        await logSecurityEvent({
          severity: "MEDIUM",
          category: "AUTH_FAILURE",
          message: `Invalid MFA code for privileged user ${email}`,
          tenantId: primary.tenantId,
          actorId: user.id,
          requestId,
        });
        return apiError("INVALID_MFA", "Invalid MFA verification code.", 401, undefined, requestId);
      }
      mfaVerified = true;
    }

    resetRateLimit(rlKey);

    const { rawToken, expiresAt } = await createSession({
      userId: user.id,
      tenantId: primary.tenantId,
      outletId: primary.outletId,
      role: primary.role,
      mfaVerified,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent") || "unknown",
    });

    await setSessionCookie(rawToken, expiresAt);

    await logAudit({
      requestId,
      tenantId: primary.tenantId,
      outletId: primary.outletId,
      actorId: user.id,
      actorRole: primary.role,
      action: "USER_LOGIN",
      entityType: "Session",
      entityId: user.id,
      after: { role: primary.role, mfaVerified },
    });

    const isMobileClient =
      parsed.data.clientType === "mobile" ||
      req.headers.get("x-client-type")?.toLowerCase() === "mobile";

    return apiOk(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: primary.role,
          tenantId: primary.tenantId,
          tenantSlug: primary.tenant.slug,
          tenantName: primary.tenant.name,
          outletId: primary.outletId,
          preferredLang: user.preferredLang,
          accountType: user.accountType,
          registrationStatus: user.registrationStatus,
          annualSubActive: !needsAnnualSub,
        },
        ...(isMobileClient ? { accessToken: rawToken, expiresAt: expiresAt.toISOString() } : {}),
        redirectTo: needsAnnualSub ? "/subscribe" : (ROLE_DEFAULT_HOME[primary.role] ?? "/"),
      },
      200,
      requestId
    );
  } catch {
    return apiError("SERVER_ERROR", "Login failed due to a server error.", 500, undefined, requestId);
  }
}
