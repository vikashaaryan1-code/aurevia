import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateOpaqueCode, hashPassword } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createSession, setSessionCookie } from "@/lib/auth";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const registerSchema = z.object({
  accountType: z.enum(["CLIENT", "BUSINESS"]).default("CLIENT"),
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(8).max(20),
  password: z.string().min(8).max(100),
  businessName: z.string().max(120).optional(),
  city: z.string().max(80).optional(),
  gstOrLicenceNo: z.string().max(60).optional(),
  franchiseCategory: z
    .enum(["MEDICAL_STORE", "CLINIC", "PHYSIOTHERAPY", "DIAGNOSTIC_LAB", "BLOOD_BANK", "SUITCASE_CARE", "HOSPITAL", "FRANCHISE_NETWORK"])
    .default("MEDICAL_STORE"),
  preferredBillingCycle: z.enum(["MONTHLY", "ANNUAL", "ONE_TIME"]).default("MONTHLY"),
  requestedRole: z.enum(["FRANCHISE_OWNER", "OUTLET_MANAGER"]).default("OUTLET_MANAGER"),
  clientType: z.enum(["web", "mobile"]).optional(),
});

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many registration attempts. Please try again later.", 429, undefined, requestId);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const parsed = registerSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Please check your registration details.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }

  const d = parsed.data;
  const email = d.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return apiError("EMAIL_EXISTS", "An account with this email already exists. Please sign in.", 409, undefined, requestId);
  }

  if (d.accountType === "BUSINESS" && (!d.businessName || d.businessName.trim().length < 2)) {
    return apiError("VALIDATION_ERROR", "Business / Clinic / Pharmacy name is required for partner registration.", 400, undefined, requestId);
  }

  const passwordHash = hashPassword(d.password);

  // CLIENT: Auto-approved and logged in immediately after registration
  if (d.accountType === "CLIENT") {
    const defaultTenant = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" } });
    if (!defaultTenant) {
      return apiError("TENANT_NOT_FOUND", "Default storefront tenant is not configured.", 500, undefined, requestId);
    }

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          phone: d.phone.trim(),
          name: d.name.trim(),
          passwordHash,
          accountType: "CLIENT",
          registrationStatus: "APPROVED",
          city: d.city?.trim() || null,
        },
      });
      await tx.membership.create({
        data: {
          userId: createdUser.id,
          tenantId: defaultTenant.id,
          role: "CUSTOMER",
          isActive: true,
        },
      });
      await tx.customer.create({
        data: {
          tenantId: defaultTenant.id,
          userId: createdUser.id,
          customerRef: generateOpaqueCode("ADPH-CU", 4),
          name: d.name.trim(),
          phone: d.phone.trim(),
          email,
        },
      });
      return createdUser;
    });

    const { rawToken, expiresAt } = await createSession({
      userId: user.id,
      tenantId: defaultTenant.id,
      role: "CUSTOMER",
      mfaVerified: false,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent") || "unknown",
    });
    await setSessionCookie(rawToken, expiresAt);

    await logAudit({
      requestId,
      tenantId: defaultTenant.id,
      actorId: user.id,
      actorRole: "CUSTOMER",
      action: "CLIENT_REGISTERED",
      entityType: "User",
      entityId: user.id,
    });

    const isMobileClient =
      d.clientType === "mobile" ||
      req.headers.get("x-client-type")?.toLowerCase() === "mobile";

    return apiOk(
      {
        accountType: "CLIENT",
        registrationStatus: "APPROVED",
        autoLoggedIn: true,
        ...(isMobileClient ? { accessToken: rawToken, expiresAt: expiresAt.toISOString() } : {}),
        redirectTo: "/store/makkah-pharmacy",
        message: "Client registration successful! Signed in directly.",
      },
      201,
      requestId
    );
  }

  // BUSINESS: Created with PENDING_APPROVAL + isolated Tenant (inactive until Admin approves + Annual UPI/Gateway payment)
  const starterPlan = await prisma.plan.findFirst({ where: { code: "STARTER" } }) ?? (await prisma.plan.findFirst());
  if (!starterPlan) {
    return apiError("PLAN_NOT_FOUND", "SaaS plans are not seeded.", 500, undefined, requestId);
  }

  const slugBase = d.businessName!
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28) || "partner";
  const uniqueSlug = `${slugBase}-${generateOpaqueCode("", 2).replace("-", "").toLowerCase()}`;

  const created = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        brandCode: generateOpaqueCode("ADPH-BR", 3),
        slug: uniqueSlug,
        name: d.businessName!.trim(),
        legalName: d.businessName!.trim(),
        status: "SETUP",
        planId: starterPlan.id,
        supportPhone: d.phone.trim(),
        supportEmail: email,
        gstNumber: d.gstOrLicenceNo?.trim() || null,
        isDemo: false,
      },
    });
    const user = await tx.user.create({
      data: {
        email,
        phone: d.phone.trim(),
        name: d.name.trim(),
        passwordHash,
        accountType: "BUSINESS",
        registrationStatus: "PENDING_APPROVAL",
        franchiseCategory: d.franchiseCategory,
        preferredBillingCycle: d.preferredBillingCycle,
        businessName: d.businessName!.trim(),
        city: d.city?.trim() || null,
        gstOrLicenceNo: d.gstOrLicenceNo?.trim() || null,
      },
    });
    await tx.membership.create({
      data: {
        userId: user.id,
        tenantId: tenant.id,
        role: d.requestedRole,
        isActive: true,
      },
    });
    return { user, tenant };
  });

  await logAudit({
    requestId,
    tenantId: created.tenant.id,
    actorId: created.user.id,
    actorRole: d.requestedRole,
    action: "BUSINESS_REGISTRATION_SUBMITTED",
    entityType: "User",
    entityId: created.user.id,
    after: { businessName: d.businessName, franchiseCategory: d.franchiseCategory, preferredBillingCycle: d.preferredBillingCycle, gstOrLicenceNo: d.gstOrLicenceNo },
  });

  return apiOk(
    {
      accountType: "BUSINESS",
      registrationStatus: "PENDING_APPROVAL",
      autoLoggedIn: false,
      message:
        "Registration submitted! Your business details are pending Admin approval. Once approved, sign in and complete Annual UPI / Gateway payment to unlock all services.",
    },
    201,
    requestId
  );
}
