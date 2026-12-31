import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiAuth, requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode, verifyOrderTrackToken } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const reviewSchema = z.object({
  orderId: z.string(),
  trackToken: z.string().optional(),
  overallRating: z.number().int().min(1).max(5),
  packagingRating: z.number().int().min(1).max(5).default(5),
  deliveryRating: z.number().int().min(1).max(5).default(5),
  comment: z.string().min(4).max(1000),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req);
  if (error) return error;

  const reviews = await prisma.review.findMany({
    where: { tenantId: auth.tenantId },
    include: {
      customer: { select: { name: true, customerRef: true } },
      order: { select: { reference: true } },
      outlet: { select: { name: true, outletCode: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return apiOk(reviews);
}

/**
 * Verified review submission: ONLY allowed for a COMPLETED order! (PRD v3.0 §4.2)
 * Negative review (<=2 stars) automatically creates a Service Recovery Ticket.
 */
export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const rl = checkRateLimit(`reviews:${getClientIp(req.headers)}`, 10, 10 * 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many review submissions. Please retry later.", 429, undefined, requestId);
  }
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = reviewSchema.safeParse(rawBody);
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid review payload.", 400, undefined, requestId);

  const order = await prisma.order.findFirst({
    where: { OR: [{ id: parsed.data.orderId }, { reference: parsed.data.orderId }] },
    include: { customer: { select: { userId: true } } },
  });
  if (!order) return apiError("NOT_FOUND", "Order not found.", 404, undefined, requestId);
  if (order.status !== "COMPLETED") {
    return apiError("REVIEW_NOT_ELIGIBLE", "Reviews can only be submitted for COMPLETED orders (Verified Buyer rule).", 409, undefined, requestId);
  }
  const auth = await getApiAuth(req);
  const isOwner = auth && order.customer.userId === auth.userId;
  const hasValidToken = parsed.data.trackToken ? verifyOrderTrackToken(parsed.data.trackToken, order.reference) : false;
  if (!isOwner && !hasValidToken) {
    return apiError("ORDER_AUTH_REQUIRED", "Sign in as the verified buyer or supply the order tracking token to submit a review.", 403, undefined, requestId);
  }

  const sentiment = parsed.data.overallRating >= 4 ? "POSITIVE" : parsed.data.overallRating === 3 ? "NEUTRAL" : "NEGATIVE";
  const draftResp =
    sentiment === "NEGATIVE"
      ? "Thank you for flagging this. We have opened a priority service recovery case with our outlet manager and will follow up shortly. (No personal health details exposed.)"
      : "Thank you for your verified review! We appreciate your trust in our licensed pharmacy team.";

  const review = await prisma.review.create({
    data: {
      tenantId: order.tenantId,
      outletId: order.outletId,
      orderId: order.id,
      customerId: order.customerId,
      overallRating: parsed.data.overallRating,
      packagingRating: parsed.data.packagingRating,
      deliveryRating: parsed.data.deliveryRating,
      comment: parsed.data.comment,
      verifiedBadge: true,
      moderationStatus: "PUBLISHED",
      aiSentiment: sentiment,
      responseDraft: draftResp,
    },
  });

  // Event-driven automation: NegativeReviewReceived -> Service Recovery Case
  if (sentiment === "NEGATIVE") {
    await prisma.supportTicket.create({
      data: {
        tenantId: order.tenantId,
        outletId: order.outletId,
        customerId: order.customerId,
        orderRef: order.reference,
        ticketCode: generateOpaqueCode("SRT", 3),
        category: "GENERAL",
        urgency: "HIGH",
        status: "NEW",
        subject: `Service Recovery — ${parsed.data.overallRating}★ review on ${order.reference}`,
        description: parsed.data.comment,
        slaDueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
  }

  await logAudit({
    requestId,
    tenantId: order.tenantId,
    outletId: order.outletId,
    action: "VERIFIED_REVIEW_CREATED",
    entityType: "Review",
    entityId: review.id,
    after: { rating: review.overallRating, aiSentiment: sentiment },
  });

  return apiOk(review, 201, requestId);
}

export async function PATCH(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["OUTLET_MANAGER", "FRANCHISE_OWNER", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"],
    requireMutation: true,
  });
  if (error) return error;

  const { id, publicResponse } = await req.json();
  const r = await prisma.review.findFirst({ where: { id, tenantId: auth.tenantId } });
  if (!r) return apiError("NOT_FOUND", "Review not found.", 404);

  const updated = await prisma.review.update({
    where: { id: r.id },
    data: { publicResponse, respondedById: auth.userId, respondedAt: new Date() },
  });
  return apiOk(updated);
}
