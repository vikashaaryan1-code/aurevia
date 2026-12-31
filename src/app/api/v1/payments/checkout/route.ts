import { NextRequest } from "next/server";
import QRCode from "qrcode";
import { z } from "zod";
import { prisma, withTenantRls } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { CATEGORY_FRANCHISE_PLANS, getPriceForMode, type BillingMode } from "@/lib/pricing-catalog";
import { ensureDefaultPaymentGateways } from "@/lib/payment-gateways";

const initiateSchema = z.object({
  kind: z.literal("INITIATE"),
  planCode: z.string().min(2),
  gatewayProvider: z.string().min(2),
  billingCycle: z.enum(["MONTHLY", "ANNUAL", "ONE_TIME"]).default("MONTHLY"),
});

const verifySchema = z.object({
  kind: z.literal("VERIFY_AND_ACTIVATE"),
  transactionId: z.string().min(1),
  utrOrPaymentRef: z.string().min(4).max(80).optional(),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    allowUnpaidBusiness: true,
    allowReadOnly: true,
  });
  if (error) return error;

  await ensureDefaultPaymentGateways(prisma);

  const [plans, gateways, transactions, activeSub] = await Promise.all([
    prisma.plan.findMany({ where: { isActive: true }, orderBy: { monthlyPriceInr: "asc" } }),
    prisma.paymentGatewayConfig.findMany({
      where: { isEnabled: true, OR: [{ tenantId: null }, { tenantId: auth.tenantId }] },
      select: {
        id: true,
        provider: true,
        displayName: true,
        apiKeyId: true,
        upiVpa: true,
        mode: true,
        isDefault: true,
      },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    }),
    prisma.paymentTransaction.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.subscription.findFirst({
      where: { tenantId: auth.tenantId, status: "ACTIVE" },
      include: { plan: { select: { code: true, name: true } } },
      orderBy: { currentPeriodEnd: "desc" },
    }),
  ]);

  return apiOk({
    user: {
      name: auth.name,
      email: auth.email,
      role: auth.role,
      accountType: auth.accountType,
      registrationStatus: auth.registrationStatus,
      annualSubActive: auth.annualSubActive,
      tenantName: auth.tenantName,
    },
    plans: [
      ...CATEGORY_FRANCHISE_PLANS.map((cp) => ({
        code: cp.code,
        name: cp.name,
        categoryLabel: cp.categoryLabel,
        monthlyBaseInr: cp.monthlyInr,
        annualBaseInr: cp.annualTotalInr,
        oneTimeBaseInr: cp.oneTimeInr,
      })),
      ...plans
        .filter((p) => !CATEGORY_FRANCHISE_PLANS.some((cp) => cp.code === p.code))
        .map((p) => ({
          code: p.code,
          name: `${p.name} SaaS`,
          categoryLabel: "SaaS Tier",
          monthlyBaseInr: p.monthlyPriceInr,
          annualBaseInr: Math.round(p.monthlyPriceInr * 12 * 0.85),
          oneTimeBaseInr: Math.round(p.monthlyPriceInr * 18),
        })),
    ],
    gateways,
    transactions,
    activeSubscription: activeSub,
  });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    allowUnpaidBusiness: true,
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: Record<string, unknown>;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  if (rawBody.kind === "INITIATE") {
    const parsed = initiateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid payment initiation request.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }

    const cycle: BillingMode = parsed.data.billingCycle;
    const catPlan = CATEGORY_FRANCHISE_PLANS.find((c) => c.code === parsed.data.planCode);
    const dbPlan = await prisma.plan.findUnique({ where: { code: parsed.data.planCode } });
    if (!catPlan && !dbPlan) {
      return apiError("PLAN_NOT_FOUND", "Selected plan not found.", 404, undefined, requestId);
    }

    const baseInr = catPlan
      ? getPriceForMode(catPlan, cycle)
      : cycle === "ONE_TIME"
      ? Math.round((dbPlan!.monthlyPriceInr) * 18)
      : cycle === "ANNUAL"
      ? Math.round((dbPlan!.monthlyPriceInr) * 12 * 0.85)
      : dbPlan!.monthlyPriceInr;
    const planDisplayCode = catPlan?.code ?? dbPlan!.code;

    const gw = await prisma.paymentGatewayConfig.findFirst({
      where: {
        provider: parsed.data.gatewayProvider,
        isEnabled: true,
        OR: [{ tenantId: null }, { tenantId: auth.tenantId }],
      },
    });
    if (!gw) {
      return apiError("GATEWAY_UNAVAILABLE", `Payment gateway ${parsed.data.gatewayProvider} is not enabled.`, 400, undefined, requestId);
    }

    const gstInr = Number((baseInr * 0.18).toFixed(2));
    const totalInr = Number((baseInr + gstInr).toFixed(2));

    const prefix =
      gw.provider === "RAZORPAY"
        ? "rzp_order"
        : gw.provider === "SOUPAY"
        ? "soupay_ord"
        : "upi_qr";
    const gatewayOrderRef = generateOpaqueCode(prefix, 4).toLowerCase();
    const legacyDemoVpas = new Set(["aureviahealth@icici", "aurevia.soupay@yesbank"]);
    const upiVpa = gw.upiVpa && !legacyDemoVpas.has(gw.upiVpa) ? gw.upiVpa : "vikashaaryan@ptaxis";
    const qrPayload = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent("Akul Dravin Pvt Ltd")}&am=${totalInr.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`${cycle}-${planDisplayCode}-${gatewayOrderRef}`)}`;
    const qrDataUrl = await QRCode.toDataURL(qrPayload, { width: 240, margin: 2 });

    const tx = await prisma.paymentTransaction.create({
      data: {
        tenantId: auth.tenantId,
        userId: auth.userId,
        gatewayProvider: gw.provider,
        purpose: cycle === "ONE_TIME" ? "ONE_TIME_LICENCE" : "SUBSCRIPTION",
        planCode: planDisplayCode,
        billingCycle: cycle,
        amountInr: baseInr,
        gstInr,
        totalInr,
        upiVpa,
        qrPayload,
        gatewayOrderRef,
        status: "QR_GENERATED",
      },
    });

    return apiOk(
      {
        transaction: tx,
        qrDataUrl,
        gateway: {
          provider: gw.provider,
          displayName: gw.displayName,
          apiKeyId: gw.apiKeyId,
          mode: gw.mode,
          upiVpa,
        },
      },
      201,
      requestId
    );
  }

  if (rawBody.kind === "VERIFY_AND_ACTIVATE") {
    const parsed = verifySchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Provide transactionId to verify payment.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }

    const tx = await prisma.paymentTransaction.findFirst({
      where: { id: parsed.data.transactionId, tenantId: auth.tenantId },
    });
    if (!tx) {
      return apiError("NOT_FOUND", "Payment transaction not found.", 404, undefined, requestId);
    }
    if (tx.status === "PAID") {
      return apiOk({ alreadyPaid: true, transaction: tx, annualSubActive: true }, 200, requestId);
    }

    const plan =
      (await prisma.plan.findFirst({ where: { code: tx.planCode || "STARTER" } })) ??
      (await prisma.plan.findFirst({ where: { code: "STARTER" } })) ??
      (await prisma.plan.findFirst());
    if (!plan) {
      return apiError("PLAN_NOT_FOUND", "Base SaaS plan not found.", 404, undefined, requestId);
    }

    const paymentRef = parsed.data.utrOrPaymentRef?.trim() || generateOpaqueCode("UTR", 5);
    const durationDays = tx.billingCycle === "ONE_TIME" ? 3650 : tx.billingCycle === "ANNUAL" ? 365 : 30;
    const nextExpiry = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

    const result = await withTenantRls(auth.tenantId, auth.isPlatform, async (db) => {
      const claim = await db.paymentTransaction.updateMany({
        where: { id: tx.id, status: { not: "PAID" } },
        data: {
          status: "PAID",
          gatewayPaymentRef: paymentRef,
          utrNumber: paymentRef,
          paidAt: new Date(),
        },
      });
      if (claim.count === 0) return null;

      await db.tenant.update({
        where: { id: auth.tenantId },
        data: { status: "ACTIVE", planId: plan.id },
      });

      const existingSub = await db.subscription.findFirst({
        where: { tenantId: auth.tenantId },
        orderBy: { createdAt: "desc" },
      });

      const sub = existingSub
        ? await db.subscription.update({
            where: { id: existingSub.id },
            data: {
              planId: plan.id,
              status: "ACTIVE",
              billingCycle: tx.billingCycle,
              amountInr: tx.amountInr,
              currentPeriodEnd: nextExpiry,
            },
          })
        : await db.subscription.create({
            data: {
              tenantId: auth.tenantId,
              planId: plan.id,
              status: "ACTIVE",
              billingCycle: tx.billingCycle,
              amountInr: tx.amountInr,
              currentPeriodEnd: nextExpiry,
            },
          });

      const invoice = await db.saasInvoice.create({
        data: {
          invoiceNumber: generateOpaqueCode("INV-ANN", 4),
          tenantId: auth.tenantId,
          subscriptionId: sub.id,
          amountInr: tx.amountInr,
          taxInr: tx.gstInr,
          totalInr: tx.totalInr,
          status: "PAID",
          paymentRef: `${tx.gatewayProvider}:${paymentRef}`,
          dueDate: new Date(),
          paidAt: new Date(),
        },
      });

      await db.financialLedger.create({
        data: {
          tenantId: auth.tenantId,
          entryType: "SAAS_SUBSCRIPTION",
          direction: "CREDIT",
          amountInr: tx.totalInr,
          taxInr: tx.gstInr,
          sourceType: tx.gatewayProvider,
          sourceRef: invoice.invoiceNumber,
          description: `Annual ${plan.name} subscription paid via ${tx.gatewayProvider} (${paymentRef})`,
          actorId: auth.userId,
          status: "POSTED",
        },
      });

      return { sub, invoice };
    });

    if (!result) {
      return apiOk({ alreadyPaid: true, annualSubActive: true }, 200, requestId);
    }

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "ANNUAL_SUBSCRIPTION_PAID",
      entityType: "PaymentTransaction",
      entityId: tx.id,
      after: { gateway: tx.gatewayProvider, paymentRef, totalInr: tx.totalInr },
    });

    return apiOk(
      {
        paid: true,
        annualSubActive: true,
        invoice: result.invoice,
        subscription: result.sub,
        redirectTo: "/app/dashboard",
      },
      200,
      requestId
    );
  }

  return apiError("INVALID_ACTION", "Unsupported checkout action.", 400, undefined, requestId);
}
