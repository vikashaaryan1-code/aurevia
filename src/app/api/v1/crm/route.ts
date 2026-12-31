import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const leadSchema = z.object({
  leadType: z.enum(["CUSTOMER", "FRANCHISE"]).default("CUSTOMER"),
  name: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email().optional().or(z.literal("")),
  city: z.string().optional(),
  source: z.string().default("WEB"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  notes: z.string().optional(),
});

const CRM_READ_ROLES = [
  "PLATFORM_SUPER_ADMIN",
  "BRAND_HQ_ADMIN",
  "FRANCHISE_OWNER",
  "OUTLET_MANAGER",
  "MARKETING_MANAGER",
  "AUDITOR_READONLY",
  "LEGAL_COMPLIANCE",
];

const CRM_WRITE_ROLES = [
  "PLATFORM_SUPER_ADMIN",
  "BRAND_HQ_ADMIN",
  "FRANCHISE_OWNER",
  "OUTLET_MANAGER",
  "MARKETING_MANAGER",
];

const leadPatchSchema = z.object({
  id: z.string().min(1),
  stage: z.enum(["NEW", "VALIDATED", "ASSIGNED", "CONTACTED", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  notes: z.string().max(1000).optional(),
  interactionNote: z.string().max(500).optional(),
  interactionChannel: z.enum(["CALL", "WHATSAPP", "EMAIL", "VISIT", "NOTE"]).optional(),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, { roles: CRM_READ_ROLES });
  if (error) return error;

  const [leads, customers] = await Promise.all([
    prisma.lead.findMany({
      where: { tenantId: auth.tenantId },
      include: { interactions: { orderBy: { createdAt: "desc" }, take: 5 } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.customer.findMany({
      where: { tenantId: auth.tenantId },
      include: {
        consents: { orderBy: { createdAt: "desc" }, take: 3 },
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return apiOk({ leads, customers });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, { roles: CRM_WRITE_ROLES, requireMutation: true });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = leadSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid lead details.", 400, undefined, requestId);

  const cleanPhone = parsed.data.phone.trim();
  const cleanEmail = parsed.data.email?.trim().toLowerCase() || null;

  // Deduplicate by tenant + phone or email
  const duplicate = await prisma.lead.findFirst({
    where: {
      tenantId: auth.tenantId,
      OR: [
        { phone: cleanPhone },
        ...(cleanEmail ? [{ email: cleanEmail }] : []),
      ],
    },
  });

  if (duplicate) {
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "LEAD_DEDUPLICATED",
      entityType: "Lead",
      entityId: duplicate.id,
      reason: "Existing lead matched by phone/email",
    });
    return apiOk({ deduplicated: true, lead: duplicate }, 200, requestId);
  }

  const lead = await prisma.lead.create({
    data: {
      tenantId: auth.tenantId,
      leadCode: generateOpaqueCode("LD-2026", 3),
      leadType: parsed.data.leadType,
      name: parsed.data.name,
      phone: cleanPhone,
      email: cleanEmail,
      city: parsed.data.city || null,
      source: parsed.data.source,
      priority: parsed.data.priority,
      ownerId: auth.userId,
      notes: parsed.data.notes || null,
      aiSummaryDraft: `First-party ${parsed.data.leadType.toLowerCase()} enquiry (${parsed.data.priority} priority). Verify consent before outbound messaging.`,
    },
  });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "LEAD_CREATED",
    entityType: "Lead",
    entityId: lead.id,
  });

  return apiOk(lead, 201, requestId);
}

export async function PATCH(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, { roles: CRM_WRITE_ROLES, requireMutation: true });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = leadPatchSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid lead update payload.", 400, undefined, requestId);
  const body = parsed.data;
  const lead = await prisma.lead.findFirst({ where: { id: body.id, tenantId: auth.tenantId } });
  if (!lead) return apiError("NOT_FOUND", "Lead not found.", 404, undefined, requestId);

  const updated = await prisma.lead.update({
    where: { id: lead.id },
    data: {
      ...(body.stage ? { stage: body.stage } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
    },
  });

  if (body.interactionNote) {
    await prisma.leadInteraction.create({
      data: {
        leadId: lead.id,
        channel: body.interactionChannel || "NOTE",
        summary: body.interactionNote,
        actorId: auth.userId,
      },
    });
  }

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "LEAD_UPDATED",
    entityType: "Lead",
    entityId: lead.id,
    after: { stage: body.stage, priority: body.priority },
  });

  return apiOk(updated, 200, requestId);
}
