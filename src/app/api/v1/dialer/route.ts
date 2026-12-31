import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { prisma, withTenantRls } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const ALLOWED_ROLES = [
  "PLATFORM_SUPER_ADMIN",
  "BRAND_HQ_ADMIN",
  "FRANCHISE_OWNER",
  "OUTLET_MANAGER",
  "MARKETING_MANAGER",
  "HR_SUPERVISOR",
];

const ALLOWED_AUDIO_MIME = new Set([
  "audio/webm",
  "audio/wav",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/mp4",
  "audio/x-m4a",
]);
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

const logCallSchema = z.object({
  kind: z.literal("LOG_CALL"),
  callerNumber: z.string().trim().min(6).max(24),
  targetPhone: z.string().trim().min(6).max(24),
  targetName: z.string().trim().max(120).optional(),
  leadId: z.string().optional(),
  callMode: z.enum(["EMPLOYEE_DIALER", "AI_VOICE_AGENT", "WHATSAPP_VOICE"]).default("EMPLOYEE_DIALER"),
  leadSource: z
    .enum(["DIRECT", "META_ADS", "LINKEDIN_ADS", "GOOGLE_ADS", "INSTAGRAM", "WHATSAPP", "WEBSITE"])
    .default("DIRECT"),
  durationSeconds: z.number().int().min(0).max(86400).default(0),
  status: z.enum(["INITIATED", "CONNECTED", "COMPLETED", "NO_ANSWER", "VOICEMAIL", "RECORDED"]).default("COMPLETED"),
  consentDisclosed: z.boolean().default(true),
  aiScriptDraft: z.string().max(2000).optional(),
  outcomeNote: z.string().max(500).optional(),
  paymentSlipRef: z.string().max(80).optional(),
});

const aiOutreachSchema = z.object({
  kind: z.literal("GENERATE_AI_OUTREACH"),
  leadName: z.string().trim().min(2).max(120),
  leadPhone: z.string().trim().min(6).max(24),
  leadType: z.enum(["CUSTOMER", "FRANCHISE"]).default("FRANCHISE"),
  leadSource: z
    .enum(["DIRECT", "META_ADS", "LINKEDIN_ADS", "GOOGLE_ADS", "INSTAGRAM", "WHATSAPP", "WEBSITE"])
    .default("LINKEDIN_ADS"),
  planName: z.string().trim().max(100).default("Smart Clinic & Pharmacy Pro (Annual)"),
  amountInr: z.number().positive().max(10_000_000).default(14999),
  lang: z.enum(["en", "hi"]).default("hi"),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, { roles: ALLOWED_ROLES });
  if (error) return error;

  const [callLogs, leads, waConfig] = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
    Promise.all([
      tx.callLog.findMany({
        where: { tenantId: auth.tenantId },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      tx.lead.findMany({
        where: { tenantId: auth.tenantId },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      tx.franchiseWhatsAppConfig.findFirst({
        where: { tenantId: auth.tenantId, isActive: true },
        select: { franchiseCode: true, franchiseName: true, whatsappNumber: true },
      }),
    ])
  );

  return apiOk({
    callLogs,
    leads,
    waConfig,
    telephonyStatus: {
      cloudTelephonyConfigured: Boolean(process.env.EXOTEL_API_KEY || process.env.TWILIO_ACCOUNT_SID),
      whatsappCloudConfigured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
      aiVoiceProviderConfigured: Boolean(process.env.ELEVENLABS_API_KEY || process.env.OPENAI_API_KEY),
    },
  });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, { roles: ALLOWED_ROLES, requireMutation: true });
  if (error) return error;

  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("recording");
    const callId = String(form.get("callId") || "").trim();
    const callerNumber = String(form.get("callerNumber") || auth.email).trim();
    const targetPhone = String(form.get("targetPhone") || "UNKNOWN").trim();
    const targetName = String(form.get("targetName") || "").trim() || null;
    const durationSeconds = Math.max(0, Number(form.get("durationSeconds") || 0));

    if (!(file instanceof File) || file.size === 0) {
      return apiError("RECORDING_REQUIRED", "Please attach or record an audio clip.", 400, undefined, requestId);
    }
    const baseMime = file.type.split(";")[0].trim().toLowerCase();
    if (!ALLOWED_AUDIO_MIME.has(baseMime)) {
      return apiError("INVALID_AUDIO_TYPE", "Only WebM, WAV, MP3, OGG, or M4A audio files are supported.", 400, undefined, requestId);
    }
    if (file.size > MAX_AUDIO_BYTES) {
      return apiError("FILE_TOO_LARGE", "Maximum recording size is 10 MB.", 400, undefined, requestId);
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const callCode = generateOpaqueCode("CALL-2026", 4);
    const ext = baseMime.includes("wav") ? "wav" : baseMime.includes("mpeg") || baseMime.includes("mp3") ? "mp3" : baseMime.includes("ogg") ? "ogg" : "webm";
    const storageDir = path.resolve(process.env.STORAGE_ROOT || "./storage/private", "recordings");
    fs.mkdirSync(storageDir, { recursive: true });
    const fileName = `${callCode}.${ext}`;
    fs.writeFileSync(path.join(storageDir, fileName), buf);

    const saved = await withTenantRls(auth.tenantId, auth.isPlatform, async (tx) => {
      if (callId) {
        const existing = await tx.callLog.findFirst({ where: { id: callId, tenantId: auth.tenantId } });
        if (existing) {
          return tx.callLog.update({
            where: { id: existing.id },
            data: {
              status: "RECORDED",
              durationSeconds: durationSeconds || existing.durationSeconds,
              recordingStorageKey: `recordings/${fileName}`,
              recordingMimeType: baseMime,
              recordingBytes: buf.length,
            },
          });
        }
      }
      return tx.callLog.create({
        data: {
          tenantId: auth.tenantId,
          callCode,
          actorUserId: auth.userId,
          actorName: auth.name,
          callerNumber,
          targetPhone,
          targetName,
          callMode: "EMPLOYEE_DIALER",
          status: "RECORDED",
          consentDisclosed: true,
          durationSeconds,
          recordingStorageKey: `recordings/${fileName}`,
          recordingMimeType: baseMime,
          recordingBytes: buf.length,
        },
      });
    });

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "CALL_RECORDING_STORED",
      entityType: "CallLog",
      entityId: saved.id,
      after: { callCode: saved.callCode, bytes: buf.length, mime: baseMime },
    });

    return apiOk({ callLog: saved }, 201, requestId);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const kind = (body as { kind?: string })?.kind;

  if (kind === "GENERATE_AI_OUTREACH") {
    const parsed = aiOutreachSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid AI outreach payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;
    const isHi = d.lang === "hi";
    const slipRef = generateOpaqueCode("SLIP-2026", 4);
    const digits = d.leadPhone.replace(/[^0-9]/g, "");
    const waTarget = digits.length === 10 ? `91${digits}` : digits;

    const aiVoiceScript = isHi
      ? `नमस्ते ${d.leadName} जी, मैं AUREVIA HEALTH से AI असिस्टेंट बोल रही हूँ। आपने ${d.leadSource.replace(/_/g, " ")} पर हमारे ${d.leadType === "FRANCHISE" ? "फ्रेंचाइज़ी / क्लिनिक पार्टनर प्लान" : "हेल्थकेयर सेवा"} में रुचि दिखाई थी। इस कॉल को गुणवत्ता प्रशिक्षण हेतु रिकॉर्ड किया जा सकता है। हमारे ${d.planName} (₹${d.amountInr.toLocaleString("en-IN")}) में आपको Dual-Logo ब्रांडिंग, WhatsApp ऑटोमेशन, और 24×7 बुकिंग मिलती है। क्या मैं आपके WhatsApp पर पेमेंट स्लिप और डेमो लिंक भेज दूँ?`
      : `Hello ${d.leadName}, this is the AUREVIA HEALTH AI Outreach Assistant following up on your ${d.leadSource.replace(/_/g, " ")} inquiry. Please note this call may be recorded for quality assurance. With ${d.planName} (₹${d.amountInr.toLocaleString("en-IN")}), you receive Dual-Logo branding, WhatsApp API automation, and 24×7 patient booking. Shall I drop your Payment Slip & demo link on WhatsApp?`;

    const whatsappMessage = isHi
      ? `नमस्ते ${d.leadName} जी! *AUREVIA HEALTH* में आपकी ${d.leadSource.replace(/_/g, " ")} लीड के लिए धन्यवाद।\n\n*प्लान:* ${d.planName}\n*पेमेंट स्लिप रेफ:* ${slipRef}\n*कुल राशि:* ₹${d.amountInr.toLocaleString("en-IN")}\n\nतुरंत UPI/Razorpay/Soupay से एक्टिवेट करने के लिए पोर्टल पर लॉगिन करें या इस मैसेज का जवाब दें।`
      : `Hello ${d.leadName}! Thank you for your ${d.leadSource.replace(/_/g, " ")} inquiry with *AUREVIA HEALTH*.\n\n*Plan:* ${d.planName}\n*Payment Slip Ref:* ${slipRef}\n*Amount:* ₹${d.amountInr.toLocaleString("en-IN")}\n\nReply YES to schedule your live onboarding or pay securely via UPI/Razorpay/Soupay.`;

    const waDeepLink = `https://wa.me/${waTarget}?text=${encodeURIComponent(whatsappMessage)}`;
    const upiDeepLink = `upi://pay?pa=${encodeURIComponent(process.env.MERCHANT_UPI_VPA || "aureviahealth@okaxis")}&pn=${encodeURIComponent("AUREVIA HEALTH")}&am=${d.amountInr.toFixed(2)}&cu=INR&tn=${encodeURIComponent(slipRef)}`;

    return apiOk(
      {
        slipRef,
        aiVoiceScript,
        whatsappMessage,
        waDeepLink,
        upiDeepLink,
      },
      200,
      requestId
    );
  }

  const parsed = logCallSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid call log payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }
  const d = parsed.data;
  const callCode = generateOpaqueCode("CALL-2026", 4);

  const created = await withTenantRls(auth.tenantId, auth.isPlatform, async (tx) => {
    const call = await tx.callLog.create({
      data: {
        tenantId: auth.tenantId,
        callCode,
        actorUserId: auth.userId,
        actorName: auth.name,
        callerNumber: d.callerNumber,
        targetPhone: d.targetPhone,
        targetName: d.targetName || null,
        leadId: d.leadId || null,
        callMode: d.callMode,
        leadSource: d.leadSource,
        durationSeconds: d.durationSeconds,
        status: d.status,
        consentDisclosed: d.consentDisclosed,
        aiScriptDraft: d.aiScriptDraft || null,
        outcomeNote: d.outcomeNote || null,
        paymentSlipRef: d.paymentSlipRef || null,
      },
    });

    if (d.leadId) {
      await tx.lead.updateMany({
        where: { id: d.leadId, tenantId: auth.tenantId },
        data: {
          stage: d.paymentSlipRef ? "PROPOSAL" : "CONTACTED",
          aiSummaryDraft: d.aiScriptDraft || undefined,
        },
      });
    }

    return call;
  });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "DIALER_CALL_LOGGED",
    entityType: "CallLog",
    entityId: created.id,
    after: { callCode, callMode: d.callMode, leadSource: d.leadSource, status: d.status },
  });

  return apiOk({ callLog: created }, 201, requestId);
}
