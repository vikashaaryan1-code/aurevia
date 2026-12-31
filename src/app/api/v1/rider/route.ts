import { timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasOutletAccess, requireApiAuth } from "@/lib/auth";
import { postFinancialLedger } from "@/lib/ledger";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["DELIVERY_RIDER", "OUTLET_MANAGER", "HR_SUPERVISOR", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"],
  });
  if (error) return error;

  const requestedRiderId = req.nextUrl.searchParams.get("riderId")?.trim();
  const rider =
    auth.role === "DELIVERY_RIDER"
      ? await prisma.rider.findFirst({ where: { userId: auth.userId }, include: { assets: true, incidents: { orderBy: { createdAt: "desc" } }, outlet: { select: { name: true, address: true, outletCode: true } } } })
      : requestedRiderId
      ? await prisma.rider.findFirst({ where: { id: requestedRiderId, tenantId: auth.tenantId }, include: { assets: true, incidents: { orderBy: { createdAt: "desc" } }, outlet: { select: { name: true, address: true, outletCode: true } } } })
      : await prisma.rider.findFirst({ where: { tenantId: auth.tenantId }, include: { assets: true, incidents: { orderBy: { createdAt: "desc" } }, outlet: { select: { name: true, address: true, outletCode: true } } } });

  if (!rider) return apiError("RIDER_NOT_FOUND", "No rider profile assigned.", 404);

  const jobs = await prisma.deliveryJob.findMany({
    where: {
      tenantId: auth.tenantId,
      OR: [{ riderId: rider.id }, { status: "UNASSIGNED", outletId: rider.outletId }],
    },
    include: {
      order: { select: { reference: true, totalAmount: true, paymentMethod: true, paymentStatus: true, status: true, items: { select: { productName: true, quantity: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Strict privacy: NEVER expose prescription files or full phone to riders (v3.0 §5.1, §16)
  return apiOk({ rider, jobs });
}

const riderActionSchema = z.object({
  kind: z.enum(["TOGGLE_SHIFT", "ACCEPT", "DECLINE", "PICKUP_SCAN", "COMPLETE_OTP", "REPORT_INCIDENT", "SETTLE_COD"]),
  jobId: z.string().optional(),
  riderId: z.string().optional(),
  otp: z.string().optional(),
  sealCode: z.string().optional(),
  reason: z.string().optional(),
  amount: z.number().positive().optional(),
  isOnShift: z.boolean().optional(),
  category: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["DELIVERY_RIDER", "OUTLET_MANAGER", "PLATFORM_SUPER_ADMIN"],
    requireMutation: true,
  });
  if (error) return error;

  const parsed = riderActionSchema.safeParse(await req.json());
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid rider action.", 400, undefined, requestId);

  const d = parsed.data;
  const rider =
    auth.role === "DELIVERY_RIDER"
      ? await prisma.rider.findFirst({ where: { userId: auth.userId } })
      : await prisma.rider.findFirst({ where: { tenantId: auth.tenantId } });
  if (!rider) return apiError("NOT_FOUND", "Rider not found.", 404, undefined, requestId);

  if (d.kind === "TOGGLE_SHIFT") {
    const nextShift = d.isOnShift ?? !rider.isOnShift;
    const updated = await prisma.rider.update({
      where: { id: rider.id },
      data: { isOnShift: nextShift, isAvailable: nextShift, activeShiftStart: nextShift ? new Date() : null },
    });
    return apiOk(updated, 200, requestId);
  }

  if (d.kind === "SETTLE_COD") {
    if (!["OUTLET_MANAGER", "PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Only Manager/Admin may reconcile rider COD cash handover.", 403, undefined, requestId);
    }
    const targetRider = d.riderId
      ? await prisma.rider.findFirst({ where: { id: d.riderId, tenantId: auth.tenantId } })
      : rider;
    if (!targetRider) return apiError("NOT_FOUND", "Rider not found.", 404, undefined, requestId);
    if (!hasOutletAccess(auth, targetRider.outletId)) {
      return apiError("FORBIDDEN", "You may only settle COD for riders at your assigned outlet.", 403, undefined, requestId);
    }
    const settleAmt = Math.min(d.amount ?? targetRider.codCashInHand, targetRider.codCashInHand);
    if (settleAmt <= 0) return apiError("NOTHING_TO_SETTLE", "Rider has zero COD cash balance to hand over.", 400, undefined, requestId);

    const settled = await prisma.$transaction(async (tx) => {
      const updatedRider = await tx.rider.update({
        where: { id: targetRider.id },
        data: { codCashInHand: { decrement: settleAmt } },
      });
      await postFinancialLedger(tx, {
        tenantId: targetRider.tenantId,
        outletId: targetRider.outletId,
        entryType: "SETTLEMENT",
        direction: "CREDIT",
        amountInr: settleAmt,
        sourceType: "MANUAL_APPROVAL",
        sourceRef: `COD-HANDOVER-${targetRider.riderCode}-${Date.now().toString().slice(-6)}`,
        description: `Verified COD cash handover from ${targetRider.riderCode}: ${d.reason || "Shift reconciliation"}`,
        actorId: auth.userId,
      });
      return updatedRider;
    });
    await logAudit({
      requestId,
      tenantId: targetRider.tenantId,
      outletId: targetRider.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "RIDER_COD_SETTLED",
      entityType: "Rider",
      entityId: targetRider.id,
      after: { settledAmount: settleAmt, remainingCash: settled.codCashInHand },
    });
    return apiOk(settled, 200, requestId);
  }

  if (d.kind === "REPORT_INCIDENT") {
    const incident = await prisma.riderIncident.create({
      data: {
        riderId: rider.id,
        deliveryJobId: d.jobId || null,
        category: d.category || "SAFETY",
        description: d.reason || "Safety/delivery incident reported",
      },
    });
    return apiOk(incident, 201, requestId);
  }

  if (!d.jobId) return apiError("JOB_REQUIRED", "jobId is required.", 400, undefined, requestId);
  const job = await prisma.deliveryJob.findUnique({ where: { id: d.jobId }, include: { order: true } });
  if (!job || job.tenantId !== rider.tenantId) return apiError("NOT_FOUND", "Delivery job not found.", 404, undefined, requestId);

  if (d.kind === "ACCEPT") {
    if (job.riderId && job.riderId !== rider.id) {
      return apiError("FORBIDDEN", "This delivery job is already assigned to another rider.", 403, undefined, requestId);
    }
    const updated = await prisma.deliveryJob.update({
      where: { id: job.id },
      data: { riderId: rider.id, status: "ACCEPTED", acceptedAt: new Date() },
    });
    return apiOk(updated, 200, requestId);
  }

  if (job.riderId !== rider.id && auth.role === "DELIVERY_RIDER") {
    return apiError("FORBIDDEN", "You may only update delivery jobs assigned to you.", 403, undefined, requestId);
  }

  if (d.kind === "DECLINE") {
    // Non-punitive safety/workload decline (PRD v3.0 §5.1)
    const updated = await prisma.deliveryJob.update({
      where: { id: job.id },
      data: { status: "UNASSIGNED", riderId: null, declineReason: d.reason || "Rider declined (safety/workload)" },
    });
    return apiOk(updated, 200, requestId);
  }

  if (d.kind === "PICKUP_SCAN") {
    const updated = await prisma.deliveryJob.update({
      where: { id: job.id },
      data: {
        status: "OUT_FOR_DELIVERY",
        pickupScanCode: d.sealCode || job.pickupScanCode || `SEAL-${Date.now().toString().slice(-4)}`,
        pickedUpAt: new Date(),
      },
    });
    return apiOk(updated, 200, requestId);
  }

  if (d.kind === "COMPLETE_OTP") {
    if (job.status === "DELIVERED") {
      return apiError("ALREADY_DELIVERED", "Duplicate delivery completion blocked (idempotent guard).", 409, undefined, requestId);
    }
    if (job.status !== "OUT_FOR_DELIVERY") {
      return apiError("INVALID_STATE", `Complete pickup scan before OTP handover (current status: ${job.status}).`, 409, undefined, requestId);
    }
    const otpRlKey = `rider-otp:${job.id}`;
    const otpCheck = checkRateLimit(otpRlKey, 5, 15 * 60_000);
    if (!otpCheck.allowed) {
      return apiError(
        "OTP_LOCKED",
        `Too many invalid OTP attempts. Locked for ${otpCheck.retryAfterSeconds}s — contact outlet dispatch.`,
        429,
        undefined,
        requestId
      );
    }
    const providedBuf = Buffer.from((d.otp || "").trim(), "utf8");
    const expectedBuf = Buffer.from(job.deliveryOtp, "utf8");
    const otpMatches = providedBuf.length === expectedBuf.length && timingSafeEqual(providedBuf, expectedBuf);
    if (!otpMatches) {
      return apiError("INVALID_OTP", `One-time delivery OTP mismatch (${otpCheck.remaining} attempts left).`, 400, undefined, requestId);
    }
    resetRateLimit(otpRlKey);

    const completed = await prisma.$transaction(async (tx) => {
      const res = await tx.deliveryJob.update({
        where: { id: job.id },
        data: {
          status: "DELIVERED",
          podMethod: "OTP",
          codCollected: job.codAmountToCollect > 0,
          deliveredAt: new Date(),
        },
      });
      await tx.order.update({
        where: { id: job.orderId },
        data: {
          status: "COMPLETED",
          ...(job.codAmountToCollect > 0 ? { paymentStatus: "PAID", paymentRef: `COD_${Date.now()}` } : {}),
        },
      });
      await tx.orderEvent.create({
        data: {
          orderId: job.orderId,
          eventType: "DELIVERED_POD",
          fromState: job.order.status,
          toState: "COMPLETED",
          note: `Delivered by ${rider.riderCode} with verified customer OTP.`,
          actorId: auth.userId,
          actorRole: auth.role,
        },
      });
      if (job.codAmountToCollect > 0) {
        await tx.rider.update({
          where: { id: rider.id },
          data: { codCashInHand: { increment: job.codAmountToCollect } },
        });
        await postFinancialLedger(tx, {
          tenantId: job.tenantId,
          outletId: job.outletId,
          entryType: "SALE",
          direction: "CREDIT",
          amountInr: job.codAmountToCollect,
          taxInr: job.order.taxAmount,
          sourceType: "ORDER",
          sourceRef: job.order.reference,
          description: `COD collected by rider ${rider.riderCode}`,
          actorId: auth.userId,
        });
      }
      return res;
    });

    await logAudit({
      requestId,
      tenantId: job.tenantId,
      outletId: job.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "DELIVERY_COMPLETED_OTP",
      entityType: "DeliveryJob",
      entityId: job.id,
      after: { orderRef: job.order.reference, codCollected: job.codAmountToCollect },
    });

    return apiOk(completed, 200, requestId);
  }

  return apiError("UNKNOWN_ACTION", "Unsupported rider action.", 400, undefined, requestId);
}
