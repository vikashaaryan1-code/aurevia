import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { prisma } from "./prisma";
import { generateSessionToken, sha256 } from "./crypto";
import { isPlatformRole, isReadOnlyRole, ROLES } from "./constants";
import { logAudit, logSecurityEvent } from "./audit";
import { apiError, makeRequestId } from "./api";

export const SESSION_COOKIE_NAME = "adph_session";
const SESSION_TTL_HOURS = 24;

export interface AuthContext {
  sessionId: string;
  userId: string;
  email: string;
  name: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  outletId: string | null;
  role: string;
  preferredLang: string;
  accountType: string;
  registrationStatus: string;
  annualSubActive: boolean;
  mfaEnabled: boolean;
  mfaVerified: boolean;
  isPlatform: boolean;
  isReadOnly: boolean;
}

export async function createSession(params: {
  userId: string;
  tenantId: string;
  outletId?: string | null;
  role: string;
  mfaVerified?: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  const rawToken = generateSessionToken();
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId: params.userId,
      tokenHash,
      activeTenantId: params.tenantId,
      activeOutletId: params.outletId ?? null,
      activeRole: params.role,
      mfaVerified: params.mfaVerified ?? false,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: params.userId },
    data: { lastLoginAt: new Date() },
  });

  return { rawToken, expiresAt };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date) {
  const cookieStore = await cookies();
  const isSecure =
    process.env.COOKIE_SECURE === "true" ||
    process.env.APP_MODE === "PRODUCTION";
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getAuthFromToken(rawToken: string | undefined): Promise<AuthContext | null> {
  if (!rawToken) return null;
  const tokenHash = sha256(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session || session.revokedAt || session.expiresAt < new Date() || !session.user.isActive) {
    return null;
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: session.activeTenantId },
    select: { id: true, slug: true, name: true, status: true, isDemo: true },
  });

  if (!tenant) return null;

  // Verify user still holds active membership for this tenant+role
  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.userId,
      tenantId: session.activeTenantId,
      role: session.activeRole,
      isActive: true,
    },
  });

  if (!membership && !isPlatformRole(session.activeRole)) {
    return null;
  }

  // Annual payment gate: platform roles, client/customer accounts, and seeded pilot demo tenants are active;
  // newly registered business tenants require an active PAID ANNUAL subscription.
  let annualSubActive =
    isPlatformRole(session.activeRole) ||
    session.activeRole === ROLES.CUSTOMER ||
    tenant.isDemo;

  if (!annualSubActive) {
    const activePaidSub = await prisma.subscription.findFirst({
      where: {
        tenantId: tenant.id,
        status: "ACTIVE",
        billingCycle: { in: ["MONTHLY", "ANNUAL", "ONE_TIME"] },
        currentPeriodEnd: { gt: new Date() },
      },
      select: { id: true },
    });
    annualSubActive = Boolean(activePaidSub);
  }

  return {
    sessionId: session.id,
    userId: session.userId,
    email: session.user.email,
    name: session.user.name,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    tenantName: tenant.name,
    outletId: session.activeOutletId ?? membership?.outletId ?? null,
    role: session.activeRole,
    preferredLang: session.user.preferredLang,
    accountType: session.user.accountType,
    registrationStatus: session.user.registrationStatus,
    annualSubActive,
    mfaEnabled: session.user.mfaEnabled,
    mfaVerified: session.mfaVerified,
    isPlatform: isPlatformRole(session.activeRole),
    isReadOnly: isReadOnlyRole(session.activeRole),
  };
}

export async function getServerAuth(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getAuthFromToken(token);
}

export async function getApiAuth(req: NextRequest): Promise<AuthContext | null> {
  const token =
    req.cookies.get(SESSION_COOKIE_NAME)?.value ||
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  return getAuthFromToken(token);
}

export async function requireApiAuth(
  req: NextRequest,
  options?: {
    roles?: string[];
    allowReadOnly?: boolean;
    requireMutation?: boolean;
    allowUnpaidBusiness?: boolean;
  }
): Promise<{ auth: AuthContext; error?: never } | { auth?: never; error: ReturnType<typeof apiError> }> {
  const requestId = makeRequestId();
  const auth = await getApiAuth(req);
  if (!auth) {
    return { error: apiError("UNAUTHORIZED", "Authentication required. Please sign in.", 401, undefined, requestId) };
  }

  if (auth.registrationStatus !== "APPROVED") {
    return {
      error: apiError(
        "REGISTRATION_PENDING",
        "Your registration is awaiting Admin approval before accessing services.",
        403,
        undefined,
        requestId
      ),
    };
  }

  if (!options?.allowUnpaidBusiness && !auth.annualSubActive) {
    return {
      error: apiError(
        "ANNUAL_SUBSCRIPTION_REQUIRED",
        "Active Annual UPI / Gateway subscription is required to access services. Please complete payment on /subscribe.",
        402,
        undefined,
        requestId
      ),
    };
  }

  if (options?.requireMutation && auth.isReadOnly && !options.allowReadOnly) {
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      outletId: auth.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "READONLY_MUTATION_DENIED",
      entityType: "API",
      entityId: req.nextUrl.pathname,
      reason: "Auditor/read-only role cannot mutate records",
    });
    return { error: apiError("FORBIDDEN", "Read-only role cannot modify records.", 403, undefined, requestId) };
  }

  if (options?.roles && options.roles.length > 0 && !options.roles.includes(auth.role)) {
    return {
      error: apiError(
        "FORBIDDEN",
        `Role ${auth.role} is not permitted to perform this action.`,
        403,
        undefined,
        requestId
      ),
    };
  }

  return { auth };
}

/**
 * Enforce strict tenant boundary (Blueprint §1.2, §5, §8.1).
 * Logs a SecurityEvent on any attempted cross-tenant access.
 */
export async function assertTenantAccess(
  auth: AuthContext,
  targetTenantId: string,
  resourceLabel: string,
  requestId?: string
): Promise<boolean> {
  if (auth.tenantId === targetTenantId) return true;
  if (auth.role === ROLES.PLATFORM_SUPER_ADMIN || auth.role === ROLES.PLATFORM_FINANCE) return true;

  await logSecurityEvent({
    severity: "HIGH",
    category: "CROSS_TENANT_ATTEMPT",
    message: `User ${auth.email} (tenant ${auth.tenantId}) attempted to access ${resourceLabel} belonging to tenant ${targetTenantId}`,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    requestId,
  });
  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "CROSS_TENANT_DENIED",
    entityType: resourceLabel,
    entityId: targetTenantId,
    reason: "Tenant boundary enforced server-side",
  });
  return false;
}

/**
 * Enforce outlet-level scope for outlet-assigned staff roles (e.g., pharmacist, cashier).
 */
export function hasOutletAccess(auth: AuthContext, targetOutletId: string | null | undefined): boolean {
  if (
    auth.role === ROLES.PLATFORM_SUPER_ADMIN ||
    auth.role === ROLES.PLATFORM_FINANCE ||
    auth.role === ROLES.BRAND_HQ_ADMIN ||
    auth.role === ROLES.AUDITOR_READONLY ||
    auth.role === ROLES.LEGAL_COMPLIANCE
  ) {
    return true;
  }
  if (!targetOutletId || !auth.outletId) return false;
  return auth.outletId === targetOutletId;
}

/**
 * Verify a pharmacist holds an active VERIFIED State Pharmacy Council registration.
 * PRD v4.0 §5.2: Academic degree alone or Company Pharmacist ID alone NEVER grants dispensing permissions.
 */
export async function verifyPharmacistCouncilStatus(userId: string, tenantId: string): Promise<{
  verified: boolean;
  regNo?: string;
  reason?: string;
}> {
  const cred = await prisma.professionalCredential.findFirst({
    where: {
      userId,
      tenantId,
      credentialClass: "STATE_PHARMACY_COUNCIL_REG",
      status: "VERIFIED",
    },
    orderBy: { verifiedAt: "desc" },
  });

  if (!cred) {
    return {
      verified: false,
      reason: "No verified State Pharmacy Council registration on file. Academic qualification or company ID alone cannot authorise dispensing.",
    };
  }

  if (cred.expiresAt && cred.expiresAt < new Date()) {
    return {
      verified: false,
      regNo: cred.registrationNumber,
      reason: `State Pharmacy Council registration ${cred.registrationNumber} has expired.`,
    };
  }

  return { verified: true, regNo: cred.registrationNumber };
}
