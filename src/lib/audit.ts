import { prisma } from "./prisma";
import { makeRequestId } from "./api";

export interface AuditInput {
  requestId?: string;
  tenantId?: string | null;
  outletId?: string | null;
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  reason?: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string | null;
}

export async function logAudit(input: AuditInput) {
  try {
    await prisma.auditEvent.create({
      data: {
        requestId: input.requestId ?? makeRequestId(),
        tenantId: input.tenantId ?? null,
        outletId: input.outletId ?? null,
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        reason: input.reason ?? null,
        beforeJson: input.before !== undefined ? JSON.stringify(input.before) : null,
        afterJson: input.after !== undefined ? JSON.stringify(input.after) : null,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error("[AUDIT_LOG_ERROR]", err);
  }
}

export async function logSecurityEvent(input: {
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  category: "CROSS_TENANT_ATTEMPT" | "AUTH_FAILURE" | "AI_POLICY_BLOCK" | "PROMPT_INJECTION" | "RX_ACCESS" | "BREAK_GLASS" | "RATE_LIMIT";
  message: string;
  tenantId?: string | null;
  actorId?: string | null;
  requestId?: string;
}) {
  try {
    await prisma.securityEvent.create({
      data: {
        severity: input.severity,
        category: input.category,
        message: input.message,
        tenantId: input.tenantId ?? null,
        actorId: input.actorId ?? null,
        requestId: input.requestId ?? makeRequestId(),
      },
    });
  } catch (err) {
    console.error("[SECURITY_EVENT_ERROR]", err);
  }
}
