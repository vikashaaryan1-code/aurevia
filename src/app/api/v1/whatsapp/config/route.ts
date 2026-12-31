import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { sha256 } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const upsertSchema = z.object({
  franchiseCode: z.string().min(3).max(40),
  franchiseName: z.string().min(2).max(100),
  whatsappNumber: z.string().min(10).max(20),
  phoneNumberId: z.string().max(60).optional(),
  businessAccountId: z.string().max(60).optional(),
  apiToken: z.string().max(300).optional(),
  webhookVerifyToken: z.string().max(100).optional(),
  chatbotEnabled: z.boolean().default(true),
  botGreetingEn: z.string().min(5).max(400),
  botGreetingHi: z.string().min(5).max(400),
  isActive: z.boolean().default(true),
});

function maskToken(val?: string | null): string | null {
  if (!val || !val.trim()) return null;
  const s = val.trim();
  return s.length <= 6 ? "••••••" : `••••••${s.slice(-6)}`;
}

async function ensureDefaultConfigs(tenantId: string) {
  const count = await prisma.franchiseWhatsAppConfig.count({ where: { tenantId } });
  if (count > 0) return;
  await prisma.franchiseWhatsAppConfig.createMany({
    data: [
      {
        tenantId,
        franchiseCode: "ADPH-FR-000123",
        franchiseName: "Makkah Smart Pharmacy & Clinic (Patna Flagship)",
        whatsappNumber: "+919876543210",
        phoneNumberId: "demo_phone_id_patna_01",
        businessAccountId: "demo_waba_patna_01",
        apiTokenMasked: "••••••demo01",
        webhookVerifyToken: "aurevia_wa_verify_patna",
        chatbotEnabled: true,
        isActive: true,
      },
      {
        tenantId,
        franchiseCode: "ADPH-FR-000201",
        franchiseName: "AUREVIA Care Point (Delhi NCR Hub)",
        whatsappNumber: "+919811122334",
        phoneNumberId: "demo_phone_id_delhi_02",
        businessAccountId: "demo_waba_delhi_02",
        apiTokenMasked: "••••••demo02",
        webhookVerifyToken: "aurevia_wa_verify_delhi",
        chatbotEnabled: true,
        isActive: true,
      },
    ],
  });
}

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "OUTLET_MANAGER", "MARKETING_MANAGER"],
  });
  if (error) return error;

  await ensureDefaultConfigs(auth.tenantId);

  const configs = await prisma.franchiseWhatsAppConfig.findMany({
    where: auth.role === "PLATFORM_SUPER_ADMIN" ? {} : { tenantId: auth.tenantId },
    select: {
      id: true,
      tenantId: true,
      franchiseCode: true,
      franchiseName: true,
      whatsappNumber: true,
      phoneNumberId: true,
      businessAccountId: true,
      apiTokenMasked: true,
      webhookVerifyToken: true,
      chatbotEnabled: true,
      botGreetingEn: true,
      botGreetingHi: true,
      isActive: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return apiOk({ configs });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "OUTLET_MANAGER"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const parsed = upsertSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid WhatsApp API configuration.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }

  const d = parsed.data;
  const code = d.franchiseCode.trim().toUpperCase();
  const existing = await prisma.franchiseWhatsAppConfig.findUnique({ where: { franchiseCode: code } });
  if (existing && existing.tenantId !== auth.tenantId && auth.role !== "PLATFORM_SUPER_ADMIN") {
    return apiError("FORBIDDEN", "Cannot modify another tenant's franchise WhatsApp config.", 403, undefined, requestId);
  }

  const payload = {
    tenantId: existing?.tenantId ?? auth.tenantId,
    franchiseCode: code,
    franchiseName: d.franchiseName.trim(),
    whatsappNumber: d.whatsappNumber.trim(),
    phoneNumberId: d.phoneNumberId?.trim() || null,
    businessAccountId: d.businessAccountId?.trim() || null,
    ...(d.apiToken ? { apiTokenMasked: maskToken(d.apiToken), apiTokenHash: sha256(d.apiToken) } : {}),
    webhookVerifyToken: d.webhookVerifyToken?.trim() || null,
    chatbotEnabled: d.chatbotEnabled,
    botGreetingEn: d.botGreetingEn.trim(),
    botGreetingHi: d.botGreetingHi.trim(),
    isActive: d.isActive,
  };

  const saved = existing
    ? await prisma.franchiseWhatsAppConfig.update({ where: { id: existing.id }, data: payload })
    : await prisma.franchiseWhatsAppConfig.create({ data: payload });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "FRANCHISE_WHATSAPP_UPSERTED",
    entityType: "FranchiseWhatsAppConfig",
    entityId: saved.id,
    after: { franchiseCode: code, whatsappNumber: saved.whatsappNumber, chatbotEnabled: saved.chatbotEnabled },
  });

  return apiOk({ config: saved }, 200, requestId);
}
