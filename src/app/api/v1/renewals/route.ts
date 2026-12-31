import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiAuth, requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { generateOpaqueCode } from "@/lib/crypto";

const renewSchema = z.object({
  kind: z.enum(["RENEW_PLAN", "SEND_RENEWAL_NOTICE"]),
  subscriptionId: z.string().min(1).optional(),
  billingCycle: z.enum(["MONTHLY", "ANNUAL"]).default("MONTHLY"),
  channel: z.enum(["WHATSAPP", "EMAIL", "SMS"]).default("WHATSAPP"),
  targetLabel: z.string().max(120).optional(),
});

function daysUntil(date: Date): number {
  return Math.ceil((date.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}

function bucketFor(daysLeft: number): "EXPIRED" | "CRITICAL_7D" | "WARNING_15D" | "UPCOMING_30D" | "HEALTHY" {
  if (daysLeft <= 0) return "EXPIRED";
  if (daysLeft <= 7) return "CRITICAL_7D";
  if (daysLeft <= 15) return "WARNING_15D";
  if (daysLeft <= 30) return "UPCOMING_30D";
  return "HEALTHY";
}

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  try {
    const auth = await getApiAuth(req);
    const isProd = process.env.APP_MODE === "PRODUCTION";
    if (!auth && isProd) {
      return apiError("UNAUTHORIZED", "Sign in required to view renewals.", 401, undefined, requestId);
    }

    const tenantWhere = auth
      ? ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE"].includes(auth.role)
        ? {}
        : { tenantId: auth.tenantId }
      : undefined;

    const demoTenant = !auth
      ? await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" }, select: { id: true } })
      : null;
    const whereClause = tenantWhere ?? (demoTenant ? { tenantId: demoTenant.id } : null);

    if (!whereClause) {
      return apiOk({
        subscriptions: [],
        licences: [],
        agreements: [],
        summary: { expired: 0, critical7d: 0, warning15d: 0, upcoming30d: 0, healthy: 0 },
      }, 200, requestId);
    }

    const [subs, licences, agreements, dmsDocs, credentials] = await Promise.all([
      prisma.subscription.findMany({
        where: whereClause,
        include: {
          plan: { select: { code: true, name: true, monthlyPriceInr: true } },
          tenant: { select: { id: true, name: true, brandCode: true } },
          invoices: { orderBy: { createdAt: "desc" }, take: 3 },
        },
        orderBy: { currentPeriodEnd: "asc" },
      }),
      prisma.outletLicence.findMany({
        where: whereClause,
        include: { outlet: { select: { name: true, outletCode: true, city: true } } },
        orderBy: { expiresAt: "asc" },
        take: 25,
      }),
      prisma.franchiseAgreement.findMany({
        where: whereClause,
        select: { id: true, franchiseCode: true, ownerName: true, territoryName: true, status: true, expiresAt: true },
        orderBy: { expiresAt: "asc" },
        take: 25,
      }),
      prisma.documentRecord.findMany({
        where: { ...(whereClause ?? {}), expiresAt: { not: null } },
        select: { id: true, docCode: true, ownerName: true, ownerType: true, category: true, status: true, expiresAt: true },
        orderBy: { expiresAt: "asc" },
        take: 25,
      }),
      prisma.professionalCredential.findMany({
        where: { ...(whereClause ?? {}), expiresAt: { not: null } },
        select: { id: true, title: true, registrationNumber: true, credentialClass: true, status: true, expiresAt: true },
        orderBy: { expiresAt: "asc" },
        take: 25,
      }),
    ]);

    const mappedSubs = subs.map((s) => {
      const daysLeft = daysUntil(s.currentPeriodEnd);
      return {
        id: s.id,
        tenantId: s.tenantId,
        tenantName: s.tenant.name,
        brandCode: s.tenant.brandCode,
        planCode: s.plan.code,
        planName: s.plan.name,
        billingCycle: s.billingCycle,
        amountInr: s.amountInr,
        status: s.status,
        currentPeriodEnd: s.currentPeriodEnd.toISOString(),
        daysLeft,
        bucket: bucketFor(daysLeft),
        latestInvoice: s.invoices[0] ?? null,
      };
    });

    const mappedLicences = licences.map((l) => {
      const daysLeft = daysUntil(l.expiresAt);
      return {
        id: l.id,
        licenceType: l.licenceType,
        licenceNumber: l.licenceNumber,
        outletName: l.outlet.name,
        outletCode: l.outlet.outletCode,
        status: l.status,
        expiresAt: l.expiresAt.toISOString(),
        daysLeft,
        bucket: bucketFor(daysLeft),
      };
    });

    const mappedAgreements = agreements.map((a) => {
      const daysLeft = daysUntil(a.expiresAt);
      return {
        id: a.id,
        franchiseCode: a.franchiseCode,
        ownerName: a.ownerName,
        territoryName: a.territoryName,
        status: a.status,
        expiresAt: a.expiresAt.toISOString(),
        daysLeft,
        bucket: bucketFor(daysLeft),
      };
    });

    const mappedDocs = dmsDocs.map((doc) => {
      const daysLeft = daysUntil(doc.expiresAt!);
      return {
        id: doc.id,
        docCode: doc.docCode,
        ownerName: doc.ownerName,
        ownerType: doc.ownerType,
        category: doc.category,
        status: doc.status,
        expiresAt: doc.expiresAt!.toISOString(),
        daysLeft,
        bucket: bucketFor(daysLeft),
      };
    });

    const mappedCreds = credentials.map((c) => {
      const daysLeft = daysUntil(c.expiresAt!);
      return {
        id: c.id,
        title: c.title,
        registrationNumber: c.registrationNumber,
        credentialClass: c.credentialClass,
        status: c.status,
        expiresAt: c.expiresAt!.toISOString(),
        daysLeft,
        bucket: bucketFor(daysLeft),
      };
    });

    const allBuckets = [...mappedSubs, ...mappedLicences, ...mappedAgreements, ...mappedDocs, ...mappedCreds].map((x) => x.bucket);
    const summary = {
      expired: allBuckets.filter((b) => b === "EXPIRED").length,
      critical7d: allBuckets.filter((b) => b === "CRITICAL_7D").length,
      warning15d: allBuckets.filter((b) => b === "WARNING_15D").length,
      upcoming30d: allBuckets.filter((b) => b === "UPCOMING_30D").length,
      healthy: allBuckets.filter((b) => b === "HEALTHY").length,
    };

    return apiOk(
      {
        subscriptions: mappedSubs,
        licences: mappedLicences,
        agreements: mappedAgreements,
        expiringDocuments: mappedDocs,
        expiringCredentials: mappedCreds,
        summary,
      },
      200,
      requestId
    );
  } catch (err) {
    return apiError("RENEWALS_ERROR", err instanceof Error ? err.message : "Failed to load renewal status.", 500, undefined, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "OUTLET_MANAGER"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = renewSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid renewal payload.", 400, undefined, requestId);

  const d = parsed.data;

  if (d.kind === "SEND_RENEWAL_NOTICE") {
    const label = d.targetLabel || "Monthly Subscription / Compliance Licence";
    const messagePreview =
      `[AUREVIA HEALTH Auto-Renewal Notice via ${d.channel}] Reminder: "${label}" is approaching expiry. ` +
      `Please renew before the due date to avoid service interruption. GST invoice & secure payment link included inside your portal.`;

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "RENEWAL_NOTICE_DISPATCHED",
      entityType: "RenewalNotice",
      entityId: d.subscriptionId || auth.tenantId,
      after: { channel: d.channel, label },
    });

    return apiOk({ sent: true, channel: d.channel, messagePreview, dispatchedAt: new Date().toISOString() }, 200, requestId);
  }

  if (!d.subscriptionId) {
    return apiError("SUBSCRIPTION_REQUIRED", "subscriptionId is required to renew.", 400, undefined, requestId);
  }

  const sub = await prisma.subscription.findUnique({
    where: { id: d.subscriptionId },
    include: { plan: true },
  });
  if (!sub) return apiError("NOT_FOUND", "Subscription not found.", 404, undefined, requestId);
  if (sub.tenantId !== auth.tenantId && !["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE"].includes(auth.role)) {
    return apiError("FORBIDDEN", "Cannot renew another tenant's subscription.", 403, undefined, requestId);
  }

  const isAnnual = d.billingCycle === "ANNUAL";
  const baseAmt = isAnnual ? Number((sub.plan.monthlyPriceInr * 12 * 0.85).toFixed(2)) : sub.plan.monthlyPriceInr;
  const taxInr = Number((baseAmt * 0.18).toFixed(2));
  const totalInr = Number((baseAmt + taxInr).toFixed(2));
  const baseStart = sub.currentPeriodEnd > new Date() ? sub.currentPeriodEnd : new Date();
  const nextPeriodEnd = new Date(baseStart.getTime() + (isAnnual ? 365 : 30) * 24 * 60 * 60 * 1000);
  const invoiceNumber = generateOpaqueCode("SAAS-REN", 3);

  const result = await prisma.$transaction(async (tx) => {
    const updatedSub = await tx.subscription.update({
      where: { id: sub.id },
      data: {
        status: "ACTIVE",
        billingCycle: d.billingCycle,
        amountInr: baseAmt,
        currentPeriodEnd: nextPeriodEnd,
      },
    });
    const invoice = await tx.saasInvoice.create({
      data: {
        invoiceNumber,
        tenantId: sub.tenantId,
        subscriptionId: sub.id,
        amountInr: baseAmt,
        taxInr,
        totalInr,
        status: "PENDING",
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    return { updatedSub, invoice };
  });

  await logAudit({
    requestId,
    tenantId: sub.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "SUBSCRIPTION_RENEWED",
    entityType: "Subscription",
    entityId: sub.id,
    after: { billingCycle: d.billingCycle, invoiceNumber, totalInr, nextPeriodEnd: nextPeriodEnd.toISOString() },
  });

  return apiOk(result, 200, requestId);
}
