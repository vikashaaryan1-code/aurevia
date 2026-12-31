import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const updateIncidentSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["OPEN", "INVESTIGATING", "ESCALATED", "RESOLVED"]),
  assignedTo: z.string().max(100).optional(),
  remediationNote: z.string().max(500).optional(),
});

const INCIDENT_RUNBOOK = [
  { step: 1, title: "Triage & Contain", detail: "Verify severity; trigger session revocation (/app/settings/security) or AI kill switch if active abuse detected." },
  { step: 2, title: "Preserve Evidence", detail: "Export immutable AuditEvent & SecurityEvent logs with X-Request-Id correlation before remediation." },
  { step: 3, title: "Remediate & Rotate", detail: "Rotate affected API/webhook secrets, quarantine suspicious uploads, and patch root cause." },
  { step: 4, title: "Notify & Close", detail: "Follow DPDP Act 2023 / CERT-In incident notification timelines if personal data is impacted; record post-incident note." },
];

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "LEGAL_COMPLIANCE", "AUDITOR_READONLY", "BRAND_HQ_ADMIN"],
  });
  if (error) return error;

  const isGlobal = ["PLATFORM_SUPER_ADMIN", "LEGAL_COMPLIANCE", "AUDITOR_READONLY"].includes(auth.role);
  const whereScope = isGlobal ? {} : { tenantId: auth.tenantId };

  const [events, activeSessions, totalExports, quarantinedDocs] = await Promise.all([
    prisma.securityEvent.findMany({
      where: whereScope,
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.session.count({ where: { revokedAt: null, expiresAt: { gt: new Date() } } }),
    prisma.auditEvent.count({ where: { ...whereScope, action: { contains: "EXPORT" } } }),
    prisma.documentRecord.count({ where: { ...whereScope, scanResult: "QUARANTINED" } }),
  ]);

  let latestBackup: { fileName: string; sizeBytes: number; verifiedManifest: boolean; createdAt: string } | null = null;
  try {
    const backupDir = path.resolve(process.cwd(), "storage/backups");
    if (fs.existsSync(backupDir)) {
      const files = fs.readdirSync(backupDir).filter((f) => f.endsWith(".db")).sort().reverse();
      if (files[0]) {
        const full = path.join(backupDir, files[0]);
        const stat = fs.statSync(full);
        const hasManifest = fs.existsSync(full.replace(/\.db$/, ".sha256.json"));
        latestBackup = {
          fileName: files[0],
          sizeBytes: stat.size,
          verifiedManifest: hasManifest,
          createdAt: stat.mtime.toISOString(),
        };
      }
    }
  } catch {
    latestBackup = null;
  }

  return apiOk({
    summary: {
      open: events.filter((e) => e.status === "OPEN").length,
      investigating: events.filter((e) => e.status === "INVESTIGATING").length,
      escalated: events.filter((e) => e.status === "ESCALATED").length,
      resolved: events.filter((e) => e.status === "RESOLVED" || e.resolved).length,
      authFailures: events.filter((e) => e.category === "AUTH_FAILURE").length,
      aiBlocks: events.filter((e) => e.category === "AI_POLICY_BLOCK" || e.category === "PROMPT_INJECTION").length,
      crossTenantAttempts: events.filter((e) => e.category === "CROSS_TENANT_ATTEMPT").length,
      activeSessions,
      totalExports,
      quarantinedDocs,
    },
    events,
    latestBackup,
    runbook: INCIDENT_RUNBOOK,
  });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "LEGAL_COMPLIANCE", "BRAND_HQ_ADMIN"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const parsed = updateIncidentSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid incident update payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
  }

  const existing = await prisma.securityEvent.findUnique({ where: { id: parsed.data.id } });
  if (!existing) {
    return apiError("NOT_FOUND", "Security event not found.", 404, undefined, requestId);
  }
  if (existing.tenantId && existing.tenantId !== auth.tenantId && auth.role !== "PLATFORM_SUPER_ADMIN") {
    return apiError("FORBIDDEN", "Cannot modify another tenant's security event.", 403, undefined, requestId);
  }

  const isResolved = parsed.data.status === "RESOLVED";
  const updated = await prisma.securityEvent.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.status,
      assignedTo: parsed.data.assignedTo?.trim() || existing.assignedTo || auth.email,
      remediationNote: parsed.data.remediationNote?.trim() || existing.remediationNote,
      resolved: isResolved,
      resolvedAt: isResolved ? new Date() : null,
    },
  });

  await logAudit({
    requestId,
    tenantId: existing.tenantId ?? auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: `SOC_INCIDENT_${parsed.data.status}`,
    entityType: "SecurityEvent",
    entityId: existing.id,
    reason: parsed.data.remediationNote,
  });

  return apiOk({ incident: updated }, 200, requestId);
}
