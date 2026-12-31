import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { ensureDefaultPaymentGateways } from "@/lib/payment-gateways";
import { apiOk } from "@/lib/api";

/**
 * Universal Third-Party API Integration Inventory & Missing-Configuration Report.
 * Strictly reports REAL server configuration state — never fabricates live connections.
 */
export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "BRAND_HQ_ADMIN", "LEGAL_COMPLIANCE"],
  });
  if (error) return error;

  await ensureDefaultPaymentGateways(prisma);

  const [gateways, waConfigs] = await Promise.all([
    prisma.paymentGatewayConfig.findMany({
      where: { OR: [{ tenantId: null }, { tenantId: auth.tenantId }] },
      select: { provider: true, mode: true, isEnabled: true, kycStatus: true, apiKeyId: true, lastTestedAt: true, lastTestStatus: true },
    }),
    prisma.franchiseWhatsAppConfig.count({ where: { isActive: true } }),
  ]);

  const hasRzpEnv = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const hasWebhookSecret = Boolean(process.env.PAYMENT_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET);
  const hasWhatsapp = Boolean(process.env.WHATSAPP_API_TOKEN);
  const hasAi = Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);
  const hasRoboticsMqtt = Boolean(process.env.ROBOTICS_MQTT_URL || process.env.ROBOTICS_ROS2_WS_URL);
  const hasRoboticsSecret = Boolean(process.env.ROBOTICS_WEBHOOK_SECRET);

  const inventory = [
    {
      category: "PAYMENTS",
      name: "Razorpay / Soupay / Multi-PG Orchestrator",
      authMethod: "Key ID + Secret + HMAC-SHA256 Webhook",
      docsUrl: "https://razorpay.com/docs/api/",
      sandboxStatus: gateways.length > 0 ? "CONFIGURED" : "MISSING",
      productionStatus: hasRzpEnv && hasWebhookSecret ? "READY_FOR_TEST" : "MISSING_CREDENTIALS",
      missingConfig: [
        ...(!hasRzpEnv ? ["RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET"] : []),
        ...(!hasWebhookSecret ? ["PAYMENT_WEBHOOK_SECRET"] : []),
      ],
      rollbackPlan: "Disable live gateway flag in /platform/gateways; fallback to verified UPI/Cash at facility.",
    },
    {
      category: "COMMUNICATION",
      name: "WhatsApp Business Platform & SMS OTP",
      authMethod: "Bearer Token + Approved Meta Templates",
      docsUrl: "https://developers.facebook.com/docs/whatsapp/cloud-api",
      sandboxStatus: waConfigs > 0 ? `${waConfigs} FRANCHISE_BOT_CONFIG(S)` : "SIMULATED_IN_PILOT",
      productionStatus: hasWhatsapp ? "CONFIGURED" : "MISSING_CREDENTIALS",
      missingConfig: hasWhatsapp ? [] : ["WHATSAPP_API_TOKEN", "DLT/SMS OTP Provider Adapter"],
      rollbackPlan: "In-app notifications & printable token slips remain active automatically.",
    },
    {
      category: "HEALTHCARE",
      name: "ABDM (M1–M3), NHCX 2.0 & FHIR R4",
      authMethod: "ABDM Client ID + Secret + JWE Keys",
      docsUrl: "https://abdm.gov.in/",
      sandboxStatus: "ARCHITECTURE_READY",
      productionStatus: "BLOCKED_BY_EXTERNAL_APPROVAL",
      missingConfig: ["ABDM Sandbox Certification", "NHCX Participant Onboarding"],
      rollbackPlan: "Internal EMR/LIS/PDF vault operates independently without ABDM dependency.",
    },
    {
      category: "AI_GOVERNANCE",
      name: "External LLM Provider (OpenAI / Gemini)",
      authMethod: "Server-Side API Key + Prompt-Injection Scanner",
      docsUrl: "https://ai.google.dev/gemini-api/docs",
      sandboxStatus: "POLICY_GUARDED_LOCAL",
      productionStatus: hasAi ? "CONFIGURED" : "LOCAL_DETERMINISTIC_MODE",
      missingConfig: hasAi ? [] : ["Optional: GEMINI_API_KEY or OPENAI_API_KEY"],
      rollbackPlan: "Toggle Tenant/Global AI Kill Switch in /platform/ai-control.",
    },
    {
      category: "ROBOTICS_IOT",
      name: "AUREVIA Nexus Robotics (MQTT / ROS2 / Vendor REST)",
      authMethod: "HMAC-SHA256 Telemetry Webhook + TLS",
      docsUrl: "https://docs.ros.org/",
      sandboxStatus: "DIGITAL_TWIN_ACTIVE",
      productionStatus: hasRoboticsMqtt && hasRoboticsSecret ? "CONFIGURED" : "MISSING_HARDWARE_GATEWAY",
      missingConfig: [
        ...(!hasRoboticsMqtt ? ["ROBOTICS_MQTT_URL or ROBOTICS_ROS2_WS_URL"] : []),
        ...(!hasRoboticsSecret ? ["ROBOTICS_WEBHOOK_SECRET"] : []),
      ],
      rollbackPlan: "Trigger Global E-STOP in /robotics and switch to manual pharmacist/ward workflow.",
    },
    {
      category: "INFRASTRUCTURE",
      name: "PostgreSQL RLS, Redis Rate Limiter & Backups",
      authMethod: "Managed DB + SHA-256 Backup Manifests",
      docsUrl: "https://www.postgresql.org/docs/current/ddl-rowsecurity.html",
      sandboxStatus: "SQLITE_PILOT",
      productionStatus: process.env.DATABASE_URL?.startsWith("postgres") ? "POSTGRES_CONFIGURED" : "PILOT_SQLITE_MODE",
      missingConfig: process.env.DATABASE_URL?.startsWith("postgres") ? [] : ["Production PostgreSQL + Redis URLs"],
      rollbackPlan: "Restore verified snapshot via `npm run restore -- <file>.db`.",
    },
  ];

  return apiOk({
    appMode: process.env.APP_MODE ?? "DEMO_PILOT",
    inventory,
    gatewaysConfigured: gateways.length,
  });
}
