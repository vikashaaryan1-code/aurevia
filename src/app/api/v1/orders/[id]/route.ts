import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, getApiAuth } from "@/lib/auth";
import { maskCustomerName, maskPhone, verifyOrderTrackToken } from "@/lib/crypto";
import { apiError, apiOk } from "@/lib/api";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id }, { reference: id.toUpperCase() }],
    },
    include: {
      outlet: { select: { id: true, name: true, outletCode: true, address: true, city: true, phone: true } },
      customer: { select: { id: true, userId: true, name: true, customerRef: true, phone: true } },
      items: true,
      events: { orderBy: { createdAt: "asc" } },
      prescriptions: { select: { id: true, rxCode: true, status: true, reviewerName: true, decisionReason: true, reviewedAt: true } },
      deliveryJob: {
        select: {
          id: true,
          status: true,
          maskedPhone: true,
          deliveryOtp: true,
          rider: { select: { name: true, riderCode: true, vehicleType: true } },
        },
      },
      reviews: true,
    },
  });

  if (!order) return apiError("ORDER_NOT_FOUND", "Order not found.", 404);

  const auth = await getApiAuth(req);
  const trackToken = req.nextUrl.searchParams.get("trackToken") || "";
  const hasValidTrackToken = trackToken ? verifyOrderTrackToken(trackToken, order.reference) : false;

  // Enforce strict tenant isolation for authenticated staff
  if (auth && auth.role !== "CUSTOMER") {
    if (!(await assertTenantAccess(auth, order.tenantId, "Order"))) {
      return apiError("FORBIDDEN", "Cross-tenant access denied.", 403);
    }
    // Staff see full order details EXCEPT customer's secret delivery OTP (prevents self-completion fraud)
    return apiOk({
      ...order,
      deliveryJob: order.deliveryJob
        ? {
            id: order.deliveryJob.id,
            status: order.deliveryJob.status,
            maskedPhone: order.deliveryJob.maskedPhone,
            rider: order.deliveryJob.rider,
          }
        : null,
    });
  }

  // Authorized customer owner OR holder of valid signed tracking token sees OTP & full contact
  const isOwnerCustomer = Boolean(auth && order.customer.userId && order.customer.userId === auth.userId);
  if (isOwnerCustomer || hasValidTrackToken) {
    return apiOk(order);
  }

  // Minimal-disclosure public lookup (no full phone, no street address, no secret OTP, no internal notes/Rx reviewer names!)
  return apiOk({
    id: order.id,
    reference: order.reference,
    status: order.status,
    fulfilmentType: order.fulfilmentType,
    paymentStatus: order.paymentStatus,
    totalAmount: order.totalAmount,
    etaRange: order.etaRange,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    outlet: {
      name: order.outlet.name,
      city: order.outlet.city,
    },
    customer: {
      customerRef: order.customer.customerRef,
      name: maskCustomerName(order.customer.name),
      phone: maskPhone(order.customer.phone),
    },
    itemCount: order.items.reduce((s, it) => s + it.quantity, 0),
    prescriptionRequired: order.prescriptions.length > 0,
    prescriptionStatus: order.prescriptions[0]?.status ?? null,
    deliveryJob: order.deliveryJob
      ? {
          status: order.deliveryJob.status,
          riderFirstName: order.deliveryJob.rider?.name?.split(" ")[0] ?? null,
          vehicleType: order.deliveryJob.rider?.vehicleType ?? null,
        }
      : null,
  });
}
