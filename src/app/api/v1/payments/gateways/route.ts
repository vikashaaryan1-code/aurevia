import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { sha256 } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { ensureDefaultPaymentGateways, SUPPORTED_GATEWAY_CATALOG } from "@/lib/payment-gateways";

const upsertGatewaySchema = z.object({
  id: z.string().optional(),
  provider: z.enum([
    "RAZORPAY", "SOUPAY", "UPI_QR", "CASHFREE", "PAYU", "PHONEPE",
    "CCAVENUE", "BILLDESK", "PAYTM", "WORLDLINE", "STRIPE", "ADYEN", "PAYPAL", "CUSTOM",
  ]),
  displayName: z.string().min(2).max(80),
  merchantId: z.string().max(100).optional(),
  apiKeyId: z.string().max(120).optional(),
  apiSecret: z.string().max(200).optional(),
  webhookSecret: z.string().max(200).optional(),
  upiVpa: z.string().max(100).optional(),
  mode: z.enum(["SANDBOX", "LIVE"]).default("SANDBOX"),
  apiVersion: z.string().max(40).default("2026-v1"),
  priority: z.number().int().min(1).max(99).default(10),
  kycStatus: z.enum(["PENDING", "VERIFIED", "ACTION_REQUIRED"]).default("PENDING"),
  docsUrl: z.string().max(300).optional(),
  isEnabled: z.boolean().default(true),
  isDefault: z.boolean().default(false),
});

function maskSecret(val?: string | null): string | null {
  if (!val || !val.trim()) return null;
  const s = val.trim();
  if (s.length <= 4) return "••••";
  return `••••${s.slice(-4)}`;
}

async function ensureDefaultGateways() {
  return ensureDefaultPaymentGateways(prisma);
}

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "OUTLET_MANAGER"],
    allowUnpaidBusiness: true,
  });
  if (error) return error;

  await ensureDefaultGateways();

  const configs = await prisma.paymentGatewayConfig.findMany({
    where: { OR: [{ tenantId: null }, { tenantId: auth.tenantId }] },
    select: {
      id: true,
      tenantId: true,
      provider: true,
      displayName: true,
      merchantId: true,
      apiKeyId: true,
      apiSecretMasked: true,
      webhookSecretMasked: true,
      upiVpa: true,
      mode: true,
      isEnabled: true,
      isDefault: true,
      updatedAt: true,
    },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  return apiOk({ gateways: configs, catalog: SUPPORTED_GATEWAY_CATALOG });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const parsed = upsertGatewaySchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid payment gateway configuration.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }

  const d = parsed.data;
  const scopeTenantId = ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE"].includes(auth.role) ? null : auth.tenantId;

  if (d.isDefault) {
    await prisma.paymentGatewayConfig.updateMany({
      where: { tenantId: scopeTenantId },
      data: { isDefault: false },
    });
  }

  const dataPayload = {
    tenantId: scopeTenantId,
    provider: d.provider,
    displayName: d.displayName.trim(),
    merchantId: d.merchantId?.trim() || null,
    apiKeyId: d.apiKeyId?.trim() || null,
    ...(d.apiSecret ? { apiSecretMasked: maskSecret(d.apiSecret), apiSecretHash: sha256(d.apiSecret) } : {}),
    ...(d.webhookSecret ? { webhookSecretMasked: maskSecret(d.webhookSecret) } : {}),
    upiVpa: d.upiVpa?.trim() || null,
    mode: d.mode,
    apiVersion: d.apiVersion,
    priority: d.priority,
    kycStatus: d.kycStatus,
    docsUrl: d.docsUrl?.trim() || null,
    isEnabled: d.isEnabled,
    isDefault: d.isDefault,
  };

  let saved;
  if (d.id) {
    const existing = await prisma.paymentGatewayConfig.findFirst({
      where: { id: d.id, OR: [{ tenantId: null }, { tenantId: auth.tenantId }] },
    });
    if (!existing) {
      return apiError("NOT_FOUND", "Gateway config not found.", 404, undefined, requestId);
    }
    saved = await prisma.paymentGatewayConfig.update({ where: { id: existing.id }, data: dataPayload });
  } else {
    saved = await prisma.paymentGatewayConfig.create({ data: dataPayload });
  }

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "PAYMENT_GATEWAY_UPSERTED",
    entityType: "PaymentGatewayConfig",
    entityId: saved.id,
    after: { provider: saved.provider, mode: saved.mode, isEnabled: saved.isEnabled, isDefault: saved.isDefault },
  });

  return apiOk({ gateway: saved }, 200, requestId);
}

export async function DELETE(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "BRAND_HQ_ADMIN"],
    requireMutation: true,
  });
  if (error) return error;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return apiError("VALIDATION_ERROR", "Missing gateway id.", 400, undefined, requestId);

  const existing = await prisma.paymentGatewayConfig.findFirst({
    where: { id, OR: [{ tenantId: null }, { tenantId: auth.tenantId }] },
  });
  if (!existing) return apiError("NOT_FOUND", "Gateway not found.", 404, undefined, requestId);

  await prisma.paymentGatewayConfig.delete({ where: { id: existing.id } });
  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "PAYMENT_GATEWAY_DELETED",
    entityType: "PaymentGatewayConfig",
    entityId: existing.id,
  });

  return apiOk({ deleted: true }, 200, requestId);
}
