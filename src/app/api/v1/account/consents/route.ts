import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { generateOpaqueCode } from "@/lib/crypto";

const consentPatchSchema = z.object({
  channel: z.enum(["WHATSAPP", "SMS", "EMAIL"]),
  granted: z.boolean(),
});

const CHANNEL_MAP = {
  WHATSAPP: { purpose: "MARKETING_WHATSAPP", field: "marketingWaOptIn" as const },
  SMS: { purpose: "MARKETING_SMS", field: "marketingSmsOptIn" as const },
  EMAIL: { purpose: "MARKETING_EMAIL", field: "marketingEmailOptIn" as const },
};

/**
 * Persistent DPDP Privacy & Consent Management API for authenticated users.
 */
export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const customer = await prisma.customer.findFirst({
    where: { userId: auth.userId, tenantId: auth.tenantId },
    select: {
      id: true,
      customerRef: true,
      marketingWaOptIn: true,
      marketingSmsOptIn: true,
      marketingEmailOptIn: true,
      suppressed: true,
      consents: {
        orderBy: { createdAt: "desc" },
        take: 15,
        select: { id: true, purpose: true, channel: true, granted: true, noticeVersion: true, createdAt: true },
      },
    },
  });

  return apiOk(
    customer ?? {
      id: null,
      marketingWaOptIn: false,
      marketingSmsOptIn: false,
      marketingEmailOptIn: false,
      suppressed: false,
      consents: [],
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
  const parsed = consentPatchSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid consent preference.", 400, undefined, requestId);

  const meta = CHANNEL_MAP[parsed.data.channel];

  let customer = await prisma.customer.findFirst({
    where: { userId: auth.userId, tenantId: auth.tenantId },
  });
  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        tenantId: auth.tenantId,
        userId: auth.userId,
        customerRef: generateOpaqueCode("ADPH-CU", 3),
        name: auth.name,
        phone: "0000000000",
        email: auth.email,
      },
    });
  }

  const [updated] = await prisma.$transaction([
    prisma.customer.update({
      where: { id: customer.id },
      data: { [meta.field]: parsed.data.granted },
      select: {
        id: true,
        marketingWaOptIn: true,
        marketingSmsOptIn: true,
        marketingEmailOptIn: true,
        suppressed: true,
      },
    }),
    prisma.consentRecord.create({
      data: {
        tenantId: auth.tenantId,
        customerId: customer.id,
        purpose: meta.purpose,
        channel: parsed.data.channel,
        granted: parsed.data.granted,
        noticeVersion: "DPDP-2026-v1",
        source: "ACCOUNT_PORTAL",
      },
    }),
  ]);

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: parsed.data.granted ? "DPDP_CONSENT_GRANTED" : "DPDP_CONSENT_WITHDRAWN",
    entityType: "Customer",
    entityId: customer.id,
    after: { channel: parsed.data.channel, granted: parsed.data.granted },
  });

  return apiOk(updated, 200, requestId);
}
