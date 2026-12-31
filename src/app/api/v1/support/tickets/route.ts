import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma, withTenantRls } from "@/lib/prisma";
import { assertTenantAccess, getApiAuth, requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId } from "@/lib/api";

const ticketSchema = z.object({
  brandSlug: z.string().default("makkah-pharmacy"),
  category: z
    .enum([
      "LATE_DELIVERY",
      "MISSING_ITEM",
      "DAMAGED",
      "WRONG_ITEM",
      "PAYMENT",
      "PRESCRIPTION",
      "EMPLOYEE_OPS",
      "IT_SYSTEM",
      "PAYOUT_ISSUE",
      "GENERAL",
    ])
    .default("GENERAL"),
  urgency: z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]).default("NORMAL"),
  orderRef: z.string().optional(),
  subject: z.string().min(4),
  description: z.string().min(8),
});

function buildImmediateResponse(category: string, urgency: string, ticketCode: string): string {
  const priorityNote =
    urgency === "CRITICAL" || urgency === "HIGH"
      ? "Priority Escalation Active: Assigned for immediate 15-minute triage."
      : "Immediate Triage Logged: Our desk has acknowledged your request.";
  switch (category) {
    case "PAYMENT":
    case "PAYOUT_ISSUE":
      return `${priorityNote} Ticket ${ticketCode} is routed to Billing & Gateway Reconciliation (Razorpay/Soupay/UPI UTR check).`;
    case "LATE_DELIVERY":
    case "MISSING_ITEM":
    case "DAMAGED":
    case "WRONG_ITEM":
      return `${priorityNote} Ticket ${ticketCode} is flagged to the Outlet Dispatch Lead for immediate order & rider verification.`;
    case "PRESCRIPTION":
      return `${priorityNote} Ticket ${ticketCode} is routed directly to the on-duty Registered Pharmacist (R.Ph).`;
    case "EMPLOYEE_OPS":
    case "IT_SYSTEM":
      return `${priorityNote} Internal ticket ${ticketCode} is assigned to HR / Platform Ops.`;
    default:
      return `${priorityNote} Reference ${ticketCode} is active and visible in the live resolution queue.`;
  }
}

export async function GET(req: NextRequest) {
  const ticketCode = req.nextUrl.searchParams.get("ticketCode")?.trim();
  if (ticketCode) {
    const found = await prisma.supportTicket.findUnique({
      where: { ticketCode },
      select: {
        ticketCode: true,
        category: true,
        urgency: true,
        status: true,
        subject: true,
        resolutionNotes: true,
        slaDueAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!found) return apiError("NOT_FOUND", "Ticket not found.", 404);
    return apiOk({ lookup: found });
  }

  const { auth, error } = await requireApiAuth(req, {
    roles: [
      "PLATFORM_SUPER_ADMIN",
      "BRAND_HQ_ADMIN",
      "FRANCHISE_OWNER",
      "OUTLET_MANAGER",
      "HR_SUPERVISOR",
      "REGISTERED_PHARMACIST",
      "MARKETING_MANAGER",
      "AUDITOR_READONLY",
      "LEGAL_COMPLIANCE",
    ],
  });
  if (error) return error;

  const tickets = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
    tx.supportTicket.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
      take: 60,
    })
  );
  return apiOk(tickets);
}

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }
  const parsed = ticketSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Please fill subject and description.");

  const auth = await getApiAuth(req);
  const tenant = auth
    ? await prisma.tenant.findUnique({ where: { id: auth.tenantId } })
    : await prisma.tenant.findUnique({ where: { slug: parsed.data.brandSlug } });
  if (!tenant) return apiError("TENANT_NOT_FOUND", "Store not found.", 404);

  const ticketCode = generateOpaqueCode("TKT-2026", 3);
  const slaHours = parsed.data.urgency === "CRITICAL" || parsed.data.urgency === "HIGH" ? 2 : 4;
  const instantReply = buildImmediateResponse(parsed.data.category, parsed.data.urgency, ticketCode);

  const ticket = await prisma.supportTicket.create({
    data: {
      tenantId: tenant.id,
      outletId: auth?.outletId ?? null,
      orderRef: parsed.data.orderRef ?? null,
      ticketCode,
      category: parsed.data.category,
      urgency: parsed.data.urgency,
      subject: parsed.data.subject,
      description: parsed.data.description,
      resolutionNotes: instantReply,
      slaDueAt: new Date(Date.now() + slaHours * 60 * 60 * 1000),
    },
  });
  return apiOk({ ...ticket, instantReply }, 201);
}

export async function PATCH(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: [
      "PLATFORM_SUPER_ADMIN",
      "BRAND_HQ_ADMIN",
      "FRANCHISE_OWNER",
      "OUTLET_MANAGER",
      "HR_SUPERVISOR",
      "REGISTERED_PHARMACIST",
      "MARKETING_MANAGER",
      "LEGAL_COMPLIANCE",
    ],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const patchSchema = z.object({
    id: z.string().min(1),
    status: z.enum(["NEW", "ASSIGNED", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"]).optional(),
    resolutionNotes: z.string().max(1000).optional(),
  });
  const parsed = patchSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid ticket update payload.", 400, undefined, requestId);
  const { id, status, resolutionNotes } = parsed.data;
  const existing = await prisma.supportTicket.findUnique({ where: { id } });
  if (!existing) return apiError("NOT_FOUND", "Support ticket not found.", 404, undefined, requestId);
  if (!(await assertTenantAccess(auth, existing.tenantId, "SupportTicket", requestId))) {
    return apiError("FORBIDDEN", "Cross-tenant ticket mutation denied.", 403, undefined, requestId);
  }
  const updated = await prisma.supportTicket.update({
    where: { id: existing.id },
    data: {
      ...(status ? { status } : {}),
      ...(resolutionNotes !== undefined ? { resolutionNotes } : {}),
      ownerId: auth.userId,
    },
  });
  return apiOk(updated, 200, requestId);
}
