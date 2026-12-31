import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, requireApiAuth } from "@/lib/auth";
import { apiError, apiOk } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["HR_SUPERVISOR", "OUTLET_MANAGER", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN", "FRANCHISE_OWNER", "AUDITOR_READONLY", "LEGAL_COMPLIANCE"],
  });
  if (error) return error;

  const [employees, attendance, tasks, leaves, riders] = await Promise.all([
    prisma.employee.findMany({
      where: { tenantId: auth.tenantId },
      include: { outlet: { select: { name: true, outletCode: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.attendanceEvent.findMany({
      where: { tenantId: auth.tenantId },
      include: { employee: { select: { name: true, employeeCode: true } } },
      orderBy: { timestamp: "desc" },
      take: 40,
    }),
    prisma.workTask.findMany({
      where: { tenantId: auth.tenantId },
      include: { employee: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.leaveRequest.findMany({
      where: { tenantId: auth.tenantId },
      include: { employee: { select: { name: true, employeeCode: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.rider.findMany({
      where: { tenantId: auth.tenantId },
      include: { assets: true, _count: { select: { jobs: true } } },
    }),
  ]);

  return apiOk({ employees, attendance, tasks, leaves, riders });
}

export async function POST(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["HR_SUPERVISOR", "OUTLET_MANAGER", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN", "FRANCHISE_OWNER"],
    requireMutation: true,
  });
  if (error) return error;

  let body: Record<string, any>;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  if (body.kind === "ATTENDANCE") {
    const emp = await prisma.employee.findFirst({ where: { id: body.employeeId, tenantId: auth.tenantId } });
    if (!emp) return apiError("NOT_FOUND", "Employee not found", 404);
    const ev = await prisma.attendanceEvent.create({
      data: {
        tenantId: auth.tenantId,
        outletId: emp.outletId,
        employeeId: emp.id,
        eventType: body.eventType || "CLOCK_IN",
        method: body.method || "WEB_PIN",
        correctionNote: body.correctionNote || null,
        approvalStatus: body.eventType === "CORRECTION_REQUEST" ? "PENDING_APPROVAL" : "RECORDED",
      },
    });
    await logAudit({
      tenantId: auth.tenantId,
      outletId: emp.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `ATTENDANCE_${ev.eventType}`,
      entityType: "AttendanceEvent",
      entityId: ev.id,
    });
    return apiOk(ev, 201);
  }

  if (body.kind === "MEETING_ATTEND_ALL") {
    const meetingTitle = String(body.meetingTitle || "Team Standup").trim();
    const employees = await prisma.employee.findMany({
      where: { tenantId: auth.tenantId, status: "ACTIVE" },
      select: { id: true, outletId: true },
    });
    if (employees.length === 0) return apiError("NO_EMPLOYEES", "No active employees found.", 404);

    await prisma.attendanceEvent.createMany({
      data: employees.map((emp) => ({
        tenantId: auth.tenantId,
        outletId: emp.outletId,
        employeeId: emp.id,
        eventType: "MEETING_ATTENDED",
        method: "MEETING_HUB",
        correctionNote: meetingTitle,
        approvalStatus: "RECORDED",
      })),
    });

    await logAudit({
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "TEAM_MEETING_ATTENDANCE_RECORDED",
      entityType: "AttendanceEvent",
      entityId: auth.tenantId,
      after: { meetingTitle, attendeeCount: employees.length },
    });
    return apiOk({ attendeeCount: employees.length, meetingTitle }, 201);
  }

  if (body.kind === "CREATE_EMPLOYEE") {
    const targetOutletId = auth.outletId || String(body.outletId || "");
    const outlet = targetOutletId
      ? await prisma.outlet.findFirst({ where: { id: targetOutletId, tenantId: auth.tenantId } })
      : await prisma.outlet.findFirst({ where: { tenantId: auth.tenantId } });
    if (!outlet) return apiError("OUTLET_NOT_FOUND", "No outlet found to assign employee.", 404);

    const empCode = `EMP-${Date.now().toString().slice(-5)}`;
    const emp = await prisma.employee.create({
      data: {
        tenantId: auth.tenantId,
        outletId: outlet.id,
        employeeCode: empCode,
        name: String(body.name || "Staff Member").trim(),
        phone: String(body.phone || "+919876543210").trim(),
        designation: String(body.designation || "Hospital Support Staff").trim(),
        workerClass: String(body.workerClass || "SUPPORT_HOUSEKEEPING").trim(),
        jurisdictionCode: outlet.jurisdictionCode,
        shiftName: String(body.shiftName || "DAY_SHIFT (08:00-16:00)").trim(),
        status: "ACTIVE",
      },
      include: { outlet: { select: { name: true, outletCode: true } } },
    });

    await logAudit({
      tenantId: auth.tenantId,
      outletId: outlet.id,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "EMPLOYEE_CREATED",
      entityType: "Employee",
      entityId: emp.id,
      after: { employeeCode: empCode, designation: emp.designation, workerClass: emp.workerClass },
    });
    return apiOk(emp, 201);
  }

  if (body.kind === "TASK") {
    const targetOutletId = auth.outletId || body.outletId;
    if (!targetOutletId) return apiError("OUTLET_REQUIRED", "Valid outletId is required.", 400);
    const outlet = await prisma.outlet.findFirst({ where: { id: targetOutletId, tenantId: auth.tenantId } });
    if (!outlet) return apiError("FORBIDDEN", "Selected outlet does not belong to your tenant.", 403);
    const task = await prisma.workTask.create({
      data: {
        tenantId: auth.tenantId,
        outletId: outlet.id,
        employeeId: body.employeeId || null,
        title: body.title,
        category: body.category || "OPERATIONS",
        priority: body.priority || "NORMAL",
        status: "OPEN",
      },
    });
    return apiOk(task, 201);
  }

  if (body.kind === "TASK_STATUS") {
    const existingTask = await prisma.workTask.findUnique({ where: { id: body.id } });
    if (!existingTask) return apiError("NOT_FOUND", "Task not found.", 404);
    if (!(await assertTenantAccess(auth, existingTask.tenantId, "WorkTask"))) {
      return apiError("FORBIDDEN", "Cross-tenant task update denied.", 403);
    }
    const updated = await prisma.workTask.update({
      where: { id: existingTask.id },
      data: { status: body.status },
    });
    return apiOk(updated);
  }

  if (body.kind === "REQUEST_LEAVE") {
    const emp = await prisma.employee.findFirst({ where: { id: body.employeeId, tenantId: auth.tenantId } });
    if (!emp) return apiError("NOT_FOUND", "Employee not found.", 404);
    const leave = await prisma.leaveRequest.create({
      data: {
        tenantId: auth.tenantId,
        employeeId: emp.id,
        fromDate: new Date(body.fromDate),
        toDate: new Date(body.toDate),
        reason: body.reason || "Personal leave",
        status: "PENDING",
      },
    });
    await logAudit({
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "LEAVE_REQUESTED",
      entityType: "LeaveRequest",
      entityId: leave.id,
    });
    return apiOk(leave, 201);
  }

  if (body.kind === "DECIDE_LEAVE") {
    if (!["HR_SUPERVISOR", "OUTLET_MANAGER", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Only HR/Manager may approve or reject leave requests.", 403);
    }
    const existing = await prisma.leaveRequest.findUnique({ where: { id: body.id } });
    if (!existing) return apiError("NOT_FOUND", "Leave request not found.", 404);
    if (!(await assertTenantAccess(auth, existing.tenantId, "LeaveRequest"))) {
      return apiError("FORBIDDEN", "Cross-tenant leave decision denied.", 403);
    }
    const updated = await prisma.leaveRequest.update({
      where: { id: existing.id },
      data: { status: body.status === "APPROVED" ? "APPROVED" : "REJECTED", approvedById: auth.userId },
    });
    await logAudit({
      tenantId: existing.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: `LEAVE_${updated.status}`,
      entityType: "LeaveRequest",
      entityId: updated.id,
    });
    return apiOk(updated);
  }

  if (body.kind === "DECIDE_ATTENDANCE") {
    if (!["HR_SUPERVISOR", "OUTLET_MANAGER", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Only HR/Manager may approve attendance corrections.", 403);
    }
    const existing = await prisma.attendanceEvent.findUnique({ where: { id: body.id } });
    if (!existing) return apiError("NOT_FOUND", "Attendance event not found.", 404);
    if (!(await assertTenantAccess(auth, existing.tenantId, "AttendanceEvent"))) {
      return apiError("FORBIDDEN", "Cross-tenant attendance decision denied.", 403);
    }
    const updated = await prisma.attendanceEvent.update({
      where: { id: existing.id },
      data: { approvalStatus: body.status === "APPROVED" ? "APPROVED" : "REJECTED", approvedById: auth.userId },
    });
    return apiOk(updated);
  }

  return apiError("INVALID_KIND", "Unknown workforce action.");
}
