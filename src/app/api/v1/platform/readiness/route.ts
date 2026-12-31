import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiOk } from "@/lib/api";

/**
 * Platform Production Readiness & Integration Status Check (Blueprint §10.1, §14).
 * Strictly NEVER exposes environment secret values — only boolean configured flags!
 */
export async function GET(req: NextRequest) {
  const { error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "LEGAL_COMPLIANCE", "AUDITOR_READONLY"],
  });
  if (error) return error;

  const [
    totalOutlets,
    verifiedLicences,
    expiredLicences,
    pendingRx,
    openSecurityEvents,
    openHighSecurityEvents,
    activeKillSwitches,
    jurisdictionsVerified,
    jurisdictionsReviewReq,
  ] = await Promise.all([
    prisma.outlet.count(),
    prisma.outlet.count({ where: { drugLicenceStatus: "VERIFIED" } }),
    prisma.outlet.count({ where: { drugLicenceStatus: { in: ["EXPIRED", "SUSPENDED", "REVOKED"] } } }),
    prisma.prescription.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.securityEvent.count({ where: { resolved: false } }),
    prisma.securityEvent.count({ where: { resolved: false, severity: { in: ["HIGH", "CRITICAL"] } } }),
    prisma.aiAgentConfig.count({ where: { killSwitch: true } }),
    prisma.jurisdiction.count({ where: { status: { in: ["ACTIVE", "PILOT_VERIFIED"] } } }),
    prisma.jurisdiction.count({ where: { status: "REVIEW_REQUIRED" } }),
  ]);

  const integrations = [
    {
      name: "Database",
      configured: Boolean(process.env.DATABASE_URL),
      mode: process.env.DATABASE_URL?.startsWith("postgres") ? "PostgreSQL" : "SQLite (Pilot)",
    },
    {
      name: "Session Secret",
      configured: Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 24 && !process.env.SESSION_SECRET.includes("dev-secret")),
      mode: process.env.APP_MODE === "PRODUCTION" ? "Strict" : "Demo Pilot",
    },
    {
      name: "Payment Gateway Webhook",
      configured: Boolean(process.env.PAYMENT_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET),
      mode: process.env.PAYMENT_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET ? "Configured" : "Sandbox Fallback",
    },
    {
      name: "WhatsApp Business API",
      configured: Boolean(process.env.WHATSAPP_API_TOKEN),
      mode: process.env.WHATSAPP_API_TOKEN ? "Live" : "Not Connected",
    },
    {
      name: "External AI Provider",
      configured: Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY),
      mode: process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY ? "Live" : "Policy-Guarded Local",
    },
    {
      name: "Robotics Telemetry Webhook",
      configured: Boolean(process.env.ROBOTICS_WEBHOOK_SECRET && process.env.ROBOTICS_WEBHOOK_SECRET.length >= 16),
      mode: process.env.ROBOTICS_WEBHOOK_SECRET ? "HMAC Configured" : "Digital Twin Only",
    },
  ];

  const gates = [
    { id: "GATE_DB", label: "Database reachable & seeded", passed: totalOutlets > 0 },
    { id: "GATE_LICENCE", label: "No expired/suspended active licences", passed: expiredLicences === 0 },
    { id: "GATE_SECURITY", label: "Zero unresolved HIGH/CRITICAL security events", passed: openHighSecurityEvents === 0 },
    { id: "GATE_PROD_SECRET", label: "Production SESSION_SECRET hardened", passed: integrations[1].configured },
  ];

  const masterMatrix = [
    { area: "Website & Mobile Patient PWA", status: totalOutlets > 0 ? "READY" : "NOT_READY", note: "Responsive UI + 5-tab PWA + SOS" },
    { area: "Security & Tenant Isolation", status: openHighSecurityEvents === 0 && integrations[1].configured ? "READY" : "BLOCKED", note: `${openHighSecurityEvents} high/critical incidents` },
    { area: "Compliance & Drug Licences", status: expiredLicences === 0 && verifiedLicences > 0 ? "READY" : expiredLicences > 0 ? "EXPIRED" : "NEEDS_APPROVAL", note: `${verifiedLicences} verified / ${expiredLicences} expired` },
    { area: "AI Governance & Prompt Defence", status: activeKillSwitches === 0 ? "READY" : "BLOCKED", note: `${activeKillSwitches} kill switch(es) active` },
    { area: "External Payment / ABDM / WhatsApp", status: integrations[2].configured && integrations[3].configured ? "READY" : "BLOCKED", note: "External merchant/BSP credentials required for live mode" },
  ];

  return apiOk({
    appMode: process.env.APP_MODE ?? "DEMO_PILOT",
    operational: {
      totalOutlets,
      verifiedLicences,
      expiredLicences,
      pendingRx,
      openSecurityEvents,
      openHighSecurityEvents,
      activeKillSwitches,
      jurisdictionsVerified,
      jurisdictionsReviewReq,
    },
    integrations,
    gates,
    masterMatrix,
    readyForProduction: gates.every((g) => g.passed) && process.env.APP_MODE === "PRODUCTION",
  });
}
