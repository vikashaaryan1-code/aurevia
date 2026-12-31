import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, hasOutletAccess, requireApiAuth, verifyPharmacistCouncilStatus } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit, logSecurityEvent } from "@/lib/audit";

const decisionSchema = z.object({
  decision: z.enum(["APPROVED", "NEEDS_CUSTOMER_ACTION", "REJECTED"]),
  reason: z.string().min(3, "Mandatory decision reason required"),
});

/**
 * Pharmacist-ONLY prescription verification endpoint.
 * Blueprint §4.2, §6, v4.0 §5.2:
 * - No AI approval endpoint exists.
 * - Outlet managers, admins, and cashiers CANNOT approve prescriptions.
 * - Registered Pharmacist MUST hold an active VERIFIED State Pharmacy Council registration.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["REGISTERED_PHARMACIST"],
    requireMutation: true,
  });
  if (error) {
    await logSecurityEvent({
      severity: "MEDIUM",
      category: "RX_ACCESS",
      message: "Non-pharmacist attempted to call prescription decision endpoint.",
      requestId,
    });
    return error;
  }

  // Verify active State Pharmacy Council registration (PRD v4.0 §5.2)
  const council = await verifyPharmacistCouncilStatus(auth.userId, auth.tenantId);
  if (!council.verified) {
    return apiError(
      "PHARMACIST_CREDENTIAL_REQUIRED",
      council.reason || "Verified State Pharmacy Council registration required.",
      403,
      undefined,
      requestId
    );
  }

  const { id } = await context.params;
  const rx = await prisma.prescription.findUnique({ where: { id } });
  if (!rx) return apiError("NOT_FOUND", "Prescription not found.", 404, undefined, requestId);
  if (!(await assertTenantAccess(auth, rx.tenantId, "Prescription", requestId))) {
    return apiError("FORBIDDEN", "Cross-tenant access denied.", 403, undefined, requestId);
  }
  if (!hasOutletAccess(auth, rx.outletId)) {
    return apiError("FORBIDDEN", "Pharmacist may only decide prescriptions assigned to their authorised outlet.", 403, undefined, requestId);
  }
  if (!["PENDING_REVIEW", "NEEDS_CUSTOMER_ACTION"].includes(rx.status)) {
    return apiError("INVALID_STATE", `Prescription is already ${rx.status} and cannot be overwritten.`, 409, undefined, requestId);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const parsed = decisionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Decision and reason are required.", 400, undefined, requestId);
  }

  const { decision, reason } = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.prescription.update({
      where: { id: rx.id },
      data: {
        status: decision,
        reviewedById: auth.userId,
        reviewerName: auth.name,
        reviewerRegNo: council.regNo,
        decisionReason: reason,
        reviewedAt: new Date(),
      },
    });

    await tx.prescriptionReviewEvent.create({
      data: {
        prescriptionId: rx.id,
        eventType: decision,
        note: `${reason} [Verified Council Reg: ${council.regNo}]`,
        actorId: auth.userId,
        actorRole: auth.role,
      },
    });

    if (rx.orderId) {
      const linkedOrder = await tx.order.findUnique({ where: { id: rx.orderId }, select: { status: true } });
      if (linkedOrder && !["PACKING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"].includes(linkedOrder.status)) {
        const nextOrderState =
          decision === "APPROVED"
            ? "APPROVED"
            : decision === "NEEDS_CUSTOMER_ACTION"
            ? "NEEDS_CUSTOMER_ACTION"
            : "REJECTED";

        await tx.order.update({
          where: { id: rx.orderId },
          data: { prescriptionStatus: decision, status: nextOrderState },
        });

        await tx.orderEvent.create({
          data: {
            orderId: rx.orderId,
            eventType: `RX_${decision}`,
            toState: nextOrderState,
            note: `Pharmacist ${auth.name} (${council.regNo}): ${reason}`,
            actorId: auth.userId,
            actorRole: auth.role,
          },
        });
      }
    }

    return res;
  });

  await logAudit({
    requestId,
    tenantId: rx.tenantId,
    outletId: rx.outletId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: `RX_${decision}`,
    entityType: "Prescription",
    entityId: rx.id,
    reason,
    before: { status: rx.status },
    after: { status: decision, reviewerRegNo: council.regNo },
  });

  return apiOk(updated, 200, requestId);
}
