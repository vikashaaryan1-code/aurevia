import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "AUDITOR_READONLY", "LEGAL_COMPLIANCE"],
  });
  if (error) return error;

  const [tenants, plans, outlets, invoices, approvals, securityEvents, financialLedger, creditAgg, debitAgg] = await Promise.all([
    prisma.tenant.findMany({
      include: {
        plan: { select: { name: true, code: true, monthlyPriceInr: true } },
        _count: { select: { outlets: true, orders: true, products: true, riders: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.plan.findMany({ orderBy: { monthlyPriceInr: "asc" } }),
    prisma.outlet.findMany({
      include: { tenant: { select: { name: true, brandCode: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.saasInvoice.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.approvalRequest.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.securityEvent.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
    prisma.financialLedger.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.financialLedger.aggregate({ where: { direction: "CREDIT" }, _sum: { amountInr: true } }),
    prisma.financialLedger.aggregate({ where: { direction: "DEBIT" }, _sum: { amountInr: true } }),
  ]);

  const totalRevenue = creditAgg._sum.amountInr ?? 0;
  const totalRefunds = debitAgg._sum.amountInr ?? 0;

  return apiOk({
    stats: {
      totalTenants: tenants.length,
      activeOutlets: outlets.filter((o) => o.status === "ACTIVE").length,
      pendingLicences: outlets.filter((o) => o.drugLicenceStatus !== "VERIFIED").length,
      openApprovals: approvals.filter((a) => a.status === "PENDING").length,
      openSecurityEvents: securityEvents.filter((s) => !s.resolved).length,
      totalCreditsInr: Number(totalRevenue.toFixed(2)),
      totalDebitsInr: Number(totalRefunds.toFixed(2)),
    },
    tenants,
    plans,
    outlets,
    invoices,
    approvals,
    securityEvents,
    financialLedger,
    currentRole: auth.role,
  });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE"],
    requireMutation: true,
  });
  if (error) return error;

  let body: Record<string, any>;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  if (body.kind === "MARK_INVOICE_PAID") {
    const inv = await prisma.saasInvoice.findUnique({ where: { id: String(body.invoiceId || "") } });
    if (!inv) return apiError("NOT_FOUND", "SaaS invoice not found.", 404, undefined, requestId);
    if (inv.status === "PAID") return apiError("ALREADY_PAID", "Invoice is already settled.", 409, undefined, requestId);
    const paymentRef = String(body.paymentRef || `SAAS_PAY_${Date.now()}`);
    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.saasInvoice.update({
        where: { id: inv.id },
        data: { status: "PAID", paymentRef, paidAt: new Date() },
      });
      await tx.financialLedger.create({
        data: {
          tenantId: inv.tenantId,
          entryType: "SUBSCRIPTION_PAYMENT",
          direction: "CREDIT",
          amountInr: inv.totalInr,
          taxInr: inv.taxInr,
          sourceType: "SAAS_INVOICE",
          sourceRef: inv.invoiceNumber,
          description: `SaaS invoice settled (${paymentRef})`,
          status: "POSTED",
          actorId: auth.userId,
        },
      });
      return res;
    });
    await logAudit({
      requestId,
      tenantId: inv.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "SAAS_INVOICE_PAID",
      entityType: "SaasInvoice",
      entityId: inv.id,
      after: { paymentRef, totalInr: inv.totalInr },
    });
    return apiOk(updated, 200, requestId);
  }

  if (auth.role !== "PLATFORM_SUPER_ADMIN") {
    return apiError("FORBIDDEN", "Only Platform Super Admin may manage tenants.", 403, undefined, requestId);
  }

  if (body.kind === "CREATE_TENANT") {
    const plan = await prisma.plan.findUnique({ where: { id: body.planId } });
    if (!plan) return apiError("PLAN_NOT_FOUND", "Selected plan not found.", 404, undefined, requestId);

    const slug = String(body.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const tenant = await prisma.tenant.create({
      data: {
        brandCode: generateOpaqueCode("ADPH-BR", 2),
        slug: `${slug}-${Date.now().toString().slice(-3)}`,
        name: body.name,
        legalName: body.legalName || body.name,
        status: "SETUP", // Always starts in restricted SETUP until licence verification!
        planId: plan.id,
        supportPhone: body.supportPhone || null,
        isDemo: true,
      },
    });

    await logAudit({
      requestId,
      tenantId: tenant.id,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "TENANT_CREATED",
      entityType: "Tenant",
      entityId: tenant.id,
    });
    return apiOk(tenant, 201, requestId);
  }

  if (body.kind === "UPDATE_TENANT_STATUS") {
    const updated = await prisma.tenant.update({
      where: { id: body.tenantId },
      data: { status: body.status },
    });
    await logAudit({
      requestId,
      tenantId: updated.id,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `TENANT_${body.status}`,
      entityType: "Tenant",
      entityId: updated.id,
      reason: body.reason || "Platform admin action",
    });
    return apiOk(updated, 200, requestId);
  }

  return apiError("UNKNOWN_ACTION", "Unsupported platform action.", 400, undefined, requestId);
}
