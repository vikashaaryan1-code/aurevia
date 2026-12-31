import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiAuth, requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { generateOpaqueCode, maskPhone } from "@/lib/crypto";
import { CLINIC_7_AI_AGENTS } from "@/lib/aurevia-data";

const isProd = () => process.env.APP_MODE === "PRODUCTION";

async function resolveTenantId(req: NextRequest): Promise<string | null> {
  const auth = await getApiAuth(req);
  if (auth) return auth.tenantId;
  if (isProd()) return null;
  const demo = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" }, select: { id: true } });
  return demo?.id ?? null;
}

export async function GET(req: NextRequest) {
  try {
    const auth = await getApiAuth(req);
    if (!auth && isProd()) {
      return apiError("UNAUTHORIZED", "Sign in required to access clinic operations.", 401);
    }
    const tenantId = await resolveTenantId(req);
    if (!tenantId) {
      return apiOk({ doctors: [], appointments: [], expenses: [], chambers: [], aiAgents: CLINIC_7_AI_AGENTS });
    }
    const [doctors, appointments, expenses, chambers] = await Promise.all([
      prisma.doctorListing.findMany({ where: { tenantId }, orderBy: { doctorCode: "asc" } }),
      prisma.clinicAppointment.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.expenseEntry.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, take: 30 }),
      prisma.chamberListing.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }),
    ]);

    const revenueInr = appointments.filter((a) => a.paymentStatus === "PAID").reduce((s, a) => s + a.feeInr, 0);
    const totalExpensesInr = expenses.reduce((s, e) => s + e.amountInr, 0);

    return apiOk({
      doctors,
      appointments,
      expenses,
      chambers,
      aiAgents: CLINIC_7_AI_AGENTS,
      summary: {
        todayAppointments: appointments.length,
        waiting: appointments.filter((a) => a.status === "WAITING").length,
        inCabin: appointments.filter((a) => a.status === "IN_CABIN").length,
        noShows: appointments.filter((a) => a.status === "NO_SHOW").length,
        revenueInr,
        totalExpensesInr,
        netProfitInr: revenueInr - totalExpensesInr,
      },
    });
  } catch (err) {
    return apiError("CLINIC_READ_ERROR", err instanceof Error ? err.message : "Failed to load clinic data.", 500);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const kind = String(body.kind || "");

  // Public booking allowed via WhatsApp bot / web / kiosk simulator in pilot mode
  if (kind === "BOOK_APPOINTMENT") {
    const auth = await getApiAuth(req);
    if (!auth && isProd()) {
      return apiError("UNAUTHORIZED", "Sign in required in production booking mode.", 401, undefined, requestId);
    }
    const tenantId = await resolveTenantId(req);
    if (!tenantId) return apiError("TENANT_NOT_FOUND", "No demo tenant configured.", 404, undefined, requestId);

    const doctor = await prisma.doctorListing.findFirst({ where: { tenantId, doctorCode: String(body.doctorCode || "DOC-001") } });
    const count = await prisma.clinicAppointment.count({ where: { tenantId } });
    const tokenPrefix = doctor?.cabinLabel?.slice(-1) || "A";
    const tokenNumber = `${tokenPrefix}-${18 + count}`;

    const appt = await prisma.clinicAppointment.create({
      data: {
        tenantId,
        doctorCode: doctor?.doctorCode ?? "DOC-001",
        doctorName: doctor?.name ?? "Dr. A. Sharma",
        department: doctor?.specialty ?? "General Medicine",
        tokenNumber,
        patientName: String(body.patientName || "Guest Patient").slice(0, 80),
        patientPhone: maskPhone(String(body.patientPhone || "9999900000")),
        visitDate: String(body.visitDate || new Date().toISOString().slice(0, 10)),
        slotTime: String(body.slotTime || "11:30 AM"),
        channel: String(body.channel || "WHATSAPP_BOT"),
        status: "CONFIRMED",
        reminderT1Sent: true,
        chosenPharmacyName: body.chosenPharmacyName ? String(body.chosenPharmacyName) : null,
        feeInr: doctor?.consultationFeeInr ?? 500,
        paymentMethod: String(body.paymentMethod || "UPI"),
        paymentStatus: "PENDING",
      },
    });
    return apiOk({ appointment: appt, whatsappPreview: `Confirmed! ${appt.doctorName} (${appt.department}) • ${appt.visitDate} ${appt.slotTime}. Your Token: ${tokenNumber}. Reply 1 to confirm.` }, 201, requestId);
  }

  if (kind === "PATIENT_CANCEL") {
    const { auth, error } = await requireApiAuth(req, { requireMutation: true });
    if (error) return error;
    const appt = await prisma.clinicAppointment.findFirst({
      where: { id: String(body.id || ""), tenantId: auth.tenantId },
    });
    if (!appt) return apiError("NOT_FOUND", "Appointment not found.", 404, undefined, requestId);
    if (!["CONFIRMED", "WAITING"].includes(appt.status)) {
      return apiError("INVALID_STATE", "Only CONFIRMED or WAITING appointments can be cancelled.", 409, undefined, requestId);
    }
    const updated = await prisma.clinicAppointment.update({
      where: { id: appt.id },
      data: { status: "CANCELLED" },
    });
    return apiOk(updated, 200, requestId);
  }

  // All clinical/operational mutations require authorised staff role
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "REGISTERED_PHARMACIST", "FRANCHISE_OWNER", "HR_SUPERVISOR"],
    requireMutation: true,
  });
  if (error) return error;

  if (kind === "UPDATE_STATUS") {
    const nextStatus = String(body.status || "WAITING");
    const target = await prisma.clinicAppointment.findFirst({
      where: { id: String(body.id), tenantId: auth.tenantId },
      select: { id: true, doctorCode: true, tokenNumber: true },
    });
    if (!target) return apiError("NOT_FOUND", "Appointment not found.", 404, undefined, requestId);

    const updated = await prisma.$transaction(async (tx) => {
      // Prevent two patients being IN_CABIN for the same doctor simultaneously
      if (nextStatus === "IN_CABIN") {
        await tx.clinicAppointment.updateMany({
          where: {
            tenantId: auth.tenantId,
            doctorCode: target.doctorCode,
            status: "IN_CABIN",
            id: { not: target.id },
          },
          data: { status: "COMPLETED" },
        });
      }
      return tx.clinicAppointment.update({
        where: { id: target.id },
        data: {
          status: nextStatus,
          ...(body.parchiSummary ? { parchiSummary: String(body.parchiSummary) } : {}),
          ...(body.chosenPharmacyName ? { chosenPharmacyName: String(body.chosenPharmacyName) } : {}),
        },
      });
    });
    return apiOk({ updated: 1, appointment: updated }, 200, requestId);
  }

  if (kind === "ADD_EXPENSE") {
    const exp = await prisma.expenseEntry.create({
      data: {
        tenantId: auth.tenantId,
        category: String(body.category || "MEDICINE_SUPPLIER"),
        title: String(body.title || "Clinic Expense"),
        amountInr: Math.max(0, Number(body.amountInr || 0)),
        recordedDate: new Date().toISOString().slice(0, 10),
        notes: body.notes ? String(body.notes) : null,
      },
    });
    return apiOk(exp, 201, requestId);
  }

  if (kind === "ADD_CHAMBER") {
    const ch = await prisma.chamberListing.create({
      data: {
        tenantId: auth.tenantId,
        listingCode: generateOpaqueCode("CHM", 2),
        pharmacyName: String(body.pharmacyName || "Partner Pharmacy"),
        city: String(body.city || "Patna"),
        addressSummary: String(body.addressSummary || "Verified consultation room"),
        timingSlot: String(body.timingSlot || "09:00–20:00"),
        monthlyRentInr: Math.max(0, Number(body.monthlyRentInr || 0)),
        status: "OPEN",
      },
    });
    return apiOk(ch, 201, requestId);
  }

  return apiError("INVALID_ACTION", `Unsupported clinic action: ${kind}`, 400, undefined, requestId);
}
