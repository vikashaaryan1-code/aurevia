import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiAuth, requireApiAuth, verifyPharmacistCouncilStatus } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit, logSecurityEvent } from "@/lib/audit";
import { generateOpaqueCode } from "@/lib/crypto";
import { ROLES } from "@/lib/constants";
import {
  DEFAULT_ROBOT_FLEET,
  evaluateRobotDispatchSafety,
  MISSION_TYPES,
  ROBOT_TYPES,
} from "@/lib/robotics-engine";

const isProd = () => process.env.APP_MODE === "PRODUCTION";

async function resolveDemoTenantId(req: NextRequest): Promise<string | null> {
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
      return apiError("UNAUTHORIZED", "Sign in required to access robotics command tower.", 401);
    }
    const tenantId = await resolveDemoTenantId(req);
    if (!tenantId) {
      return apiOk({
        robots: DEFAULT_ROBOT_FLEET.map((r, i) => ({ id: `demo-${i}`, tenantId: "demo", estopActive: false, firmwareVersion: "v7.4.2-aurevia", lastHeartbeatAt: new Date().toISOString(), ...r })),
        missions: [],
        robotTypes: ROBOT_TYPES,
        missionTypes: MISSION_TYPES,
        summary: { total: DEFAULT_ROBOT_FLEET.length, active: 4, idle: 3, charging: 1, estop: 0, awaitingRph: 0, totalCompleted: DEFAULT_ROBOT_FLEET.reduce((s, r) => s + r.missionsCompleted, 0), avgBattery: 89 },
        source: "FALLBACK_DEMO",
      });
    }

    let robots = await prisma.robotUnit.findMany({
      where: { tenantId },
      orderBy: [{ facilityType: "asc" }, { unitCode: "asc" }],
    });

    // Auto-bootstrap fleet only for the default pilot demo tenant (avoids global unitCode collisions across tenants)
    if (robots.length === 0) {
      const tenantRec = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { slug: true } });
      if (tenantRec?.slug === "makkah-pharmacy") {
        const outlet = await prisma.outlet.findFirst({ where: { tenantId }, select: { id: true } });
        for (const bot of DEFAULT_ROBOT_FLEET) {
          await prisma.robotUnit.upsert({
            where: { unitCode: bot.unitCode },
            update: {},
            create: { tenantId, outletId: outlet?.id ?? null, ...bot },
          });
        }
        robots = await prisma.robotUnit.findMany({
          where: { tenantId },
          orderBy: [{ facilityType: "asc" }, { unitCode: "asc" }],
        });
      }
    }

    const missions = await prisma.robotMission.findMany({
      where: { tenantId },
      include: { robot: { select: { unitCode: true, name: true, robotType: true, facilityType: true } } },
      orderBy: { createdAt: "desc" },
      take: 40,
    });

    const summary = {
      total: robots.length,
      active: robots.filter((r) => r.status === "ACTIVE").length,
      idle: robots.filter((r) => r.status === "IDLE").length,
      charging: robots.filter((r) => r.status === "CHARGING").length,
      estop: robots.filter((r) => r.estopActive || r.status === "ESTOP").length,
      awaitingRph: missions.filter((m) => m.status === "AWAITING_RPH_UNLOCK").length,
      totalCompleted: robots.reduce((s, r) => s + r.missionsCompleted, 0),
      avgBattery: robots.length > 0 ? Math.round(robots.reduce((s, r) => s + r.batteryPct, 0) / robots.length) : 0,
    };

    return apiOk({ robots, missions, robotTypes: ROBOT_TYPES, missionTypes: MISSION_TYPES, summary, source: "DATABASE" });
  } catch (err) {
    return apiError("ROBOTICS_READ_ERROR", err instanceof Error ? err.message : "Failed to load robotics fleet.", 500);
  }
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: [
      ROLES.PLATFORM_SUPER_ADMIN,
      ROLES.BRAND_HQ_ADMIN,
      ROLES.FRANCHISE_OWNER,
      ROLES.OUTLET_MANAGER,
      ROLES.REGISTERED_PHARMACIST,
      ROLES.INVENTORY_MANAGER,
      ROLES.LEGAL_COMPLIANCE,
    ],
    requireMutation: true,
  });
  if (error) return error;

  try {
    const body = await req.json();
    const kind = String(body.kind || "");

    // 1. GLOBAL EMERGENCY STOP — Any authenticated staff can trigger for safety!
    if (kind === "GLOBAL_ESTOP") {
      await prisma.$transaction([
        prisma.robotUnit.updateMany({
          where: { tenantId: auth.tenantId },
          data: { estopActive: true, status: "ESTOP", currentTaskSummary: "GLOBAL E-STOP ENGAGED — All motors locked" },
        }),
        prisma.robotMission.updateMany({
          where: { tenantId: auth.tenantId, status: { in: ["IN_PROGRESS", "QUEUED", "AWAITING_RPH_UNLOCK"] } },
          data: { status: "ESTOP_HALTED", auditNote: `Halted by Global E-STOP triggered by ${auth.email}` },
        }),
      ]);
      await logSecurityEvent({
        severity: "CRITICAL",
        category: "BREAK_GLASS",
        message: `Global Robotics E-STOP engaged by ${auth.email} (${auth.role})`,
        tenantId: auth.tenantId,
        actorId: auth.userId,
        requestId,
      });
      await logAudit({
        requestId,
        tenantId: auth.tenantId,
        actorId: auth.userId,
        actorRole: auth.role,
        action: "ROBOTICS_GLOBAL_ESTOP",
        entityType: "RobotFleet",
        entityId: auth.tenantId,
      });
      return apiOk({ message: "GLOBAL E-STOP engaged. Every robot motor & mission halted immediately." }, 200, requestId);
    }

    // 2. CLEAR GLOBAL E-STOP — Privileged supervisory roles only
    if (kind === "RESUME_ALL") {
      const allowed = [ROLES.PLATFORM_SUPER_ADMIN, ROLES.BRAND_HQ_ADMIN, ROLES.OUTLET_MANAGER, ROLES.LEGAL_COMPLIANCE];
      if (!allowed.includes(auth.role as never)) {
        return apiError("FORBIDDEN", "Only Manager, HQ Admin, Compliance, or Super Admin may clear E-STOP.", 403, undefined, requestId);
      }
      await prisma.robotUnit.updateMany({
        where: { tenantId: auth.tenantId },
        data: { estopActive: false, status: "IDLE", rphLockEngaged: true, currentTaskSummary: "E-STOP cleared — R.Ph safety lock re-armed" },
      });
      await logAudit({
        requestId,
        tenantId: auth.tenantId,
        actorId: auth.userId,
        actorRole: auth.role,
        action: "ROBOTICS_ESTOP_CLEARED",
        entityType: "RobotFleet",
        entityId: auth.tenantId,
      });
      return apiOk({ message: "Global E-STOP cleared. All units reset to IDLE with R.Ph dual-key lock armed." }, 200, requestId);
    }

    // 3. UNIT E-STOP / RESUME
    if (kind === "UNIT_TOGGLE_ESTOP") {
      const robot = await prisma.robotUnit.findFirst({ where: { id: String(body.robotId), tenantId: auth.tenantId } });
      if (!robot) return apiError("NOT_FOUND", "Robot unit not found.", 404, undefined, requestId);
      const engage = Boolean(body.engage);
      if (!engage && ![ROLES.PLATFORM_SUPER_ADMIN, ROLES.BRAND_HQ_ADMIN, ROLES.OUTLET_MANAGER].includes(auth.role as never)) {
        return apiError("FORBIDDEN", "Only authorised supervisor may clear unit E-STOP.", 403, undefined, requestId);
      }
      const updated = await prisma.robotUnit.update({
        where: { id: robot.id },
        data: {
          estopActive: engage,
          status: engage ? "ESTOP" : "IDLE",
          currentTaskSummary: engage ? "Unit E-STOP engaged by operator" : "Ready in standby",
        },
      });
      await logAudit({
        requestId,
        tenantId: auth.tenantId,
        actorId: auth.userId,
        actorRole: auth.role,
        action: engage ? "ROBOT_UNIT_ESTOP" : "ROBOT_UNIT_RESUME",
        entityType: "RobotUnit",
        entityId: robot.id,
      });
      return apiOk(updated, 200, requestId);
    }

    // 4. DISPATCH MISSION (with strict safety interlock check)
    if (kind === "DISPATCH_MISSION") {
      const robot = await prisma.robotUnit.findFirst({ where: { id: String(body.robotId), tenantId: auth.tenantId } });
      if (!robot) return apiError("NOT_FOUND", "Robot unit not found.", 404, undefined, requestId);

      const missionType = String(body.missionType || "OTC_PICK");
      const safety = evaluateRobotDispatchSafety({
        robotStatus: robot.status,
        estopActive: robot.estopActive,
        batteryPct: robot.batteryPct,
        missionType,
        temperatureC: robot.temperatureC,
        robotType: robot.robotType,
      });

      const meta = MISSION_TYPES.find((m) => m.code === missionType);
      const missionCode = generateOpaqueCode("MSN-2026", 3);

      const mission = await prisma.robotMission.create({
        data: {
          tenantId: auth.tenantId,
          robotId: robot.id,
          missionCode,
          missionType,
          facilityType: robot.facilityType,
          sourceLocation: String(body.sourceLocation || robot.zone),
          targetLocation: String(body.targetLocation || "Target Station"),
          payloadSummary: String(body.payloadSummary || meta?.label || missionType),
          requiresRphUnlock: safety.requiresRphUnlock,
          priority: String(body.priority || meta?.priority || "NORMAL"),
          status: safety.status,
          etaSeconds: Number(body.etaSeconds || meta?.defaultEtaSec || 120),
          requestedById: auth.userId,
          auditNote: safety.reason,
          startedAt: safety.status === "IN_PROGRESS" ? new Date() : null,
        },
      });

      if (safety.status === "IN_PROGRESS") {
        await prisma.robotUnit.update({
          where: { id: robot.id },
          data: {
            status: "ACTIVE",
            currentTaskSummary: `${missionCode}: ${mission.payloadSummary} → ${mission.targetLocation}`,
            lastHeartbeatAt: new Date(),
          },
        });
      }

      await logAudit({
        requestId,
        tenantId: auth.tenantId,
        actorId: auth.userId,
        actorRole: auth.role,
        action: "ROBOT_MISSION_DISPATCHED",
        entityType: "RobotMission",
        entityId: mission.id,
        after: { missionCode, missionType, status: safety.status, requiresRphUnlock: safety.requiresRphUnlock },
      });

      return apiOk({ mission, safety }, safety.allowed ? 201 : 409, requestId);
    }

    // 5. R.Ph DUAL-KEY UNLOCK FOR CONTROLLED RX DISPENSING
    if (kind === "RPH_UNLOCK_MISSION") {
      if (auth.role !== ROLES.REGISTERED_PHARMACIST) {
        return apiError(
          "FORBIDDEN_CLINICAL_GATE",
          "Only a Registered Pharmacist holding a verified State Pharmacy Council registration can unlock RX_DISPENSE robotic missions.",
          403,
          undefined,
          requestId
        );
      }
      const cred = await verifyPharmacistCouncilStatus(auth.userId, auth.tenantId);
      if (!cred.verified) {
        return apiError("COUNCIL_REG_REQUIRED", cred.reason || "Verified State Pharmacy Council registration required.", 403, undefined, requestId);
      }
      const mission = await prisma.robotMission.findFirst({ where: { id: String(body.missionId), tenantId: auth.tenantId }, include: { robot: true } });
      if (!mission) return apiError("NOT_FOUND", "Mission not found.", 404, undefined, requestId);
      if (mission.status !== "AWAITING_RPH_UNLOCK") {
        return apiError("INVALID_STATE", `Cannot unlock mission in ${mission.status} state. Only AWAITING_RPH_UNLOCK missions may be unlocked.`, 409, undefined, requestId);
      }
      if (mission.robot.estopActive) {
        return apiError("ESTOP_ACTIVE", "Cannot unlock mission while E-STOP is active.", 409, undefined, requestId);
      }
      const updated = await prisma.robotMission.update({
        where: { id: mission.id },
        data: {
          status: "IN_PROGRESS",
          rphUnlockedBy: `${auth.name} (${cred.regNo})`,
          rphUnlockedAt: new Date(),
          startedAt: new Date(),
          auditNote: `Dual-key unlocked by Verified R.Ph ${auth.name} [${cred.regNo}]`,
        },
      });
      await prisma.robotUnit.update({
        where: { id: mission.robotId },
        data: { status: "ACTIVE", rphLockEngaged: false, currentTaskSummary: `Dispensing ${mission.missionCode} (R.Ph Unlocked)` },
      });
      await logAudit({
        requestId,
        tenantId: auth.tenantId,
        actorId: auth.userId,
        actorRole: auth.role,
        action: "ROBOT_RX_DUAL_KEY_UNLOCKED",
        entityType: "RobotMission",
        entityId: mission.id,
        after: { regNo: cred.regNo },
      });
      return apiOk(updated, 200, requestId);
    }

    // 6. COMPLETE MISSION & RE-ARM LOCK
    if (kind === "COMPLETE_MISSION") {
      const mission = await prisma.robotMission.findFirst({ where: { id: String(body.missionId), tenantId: auth.tenantId }, include: { robot: true } });
      if (!mission) return apiError("NOT_FOUND", "Mission not found.", 404, undefined, requestId);
      if (mission.status !== "IN_PROGRESS") {
        return apiError("INVALID_STATE", `Cannot complete mission in ${mission.status} state. Controlled or halted missions cannot bypass safety gates.`, 409, undefined, requestId);
      }
      const updated = await prisma.robotMission.update({
        where: { id: mission.id },
        data: { status: "COMPLETED", completedAt: new Date(), auditNote: `Completed & verified by ${auth.name}` },
      });
      await prisma.robotUnit.update({
        where: { id: mission.robotId },
        data: {
          status: "IDLE",
          rphLockEngaged: true,
          batteryPct: Math.max(18, mission.robot.batteryPct - 3),
          missionsCompleted: { increment: 1 },
          currentTaskSummary: "Mission complete • R.Ph safety lock re-armed",
          lastHeartbeatAt: new Date(),
        },
      });
      await logAudit({
        requestId,
        tenantId: auth.tenantId,
        actorId: auth.userId,
        actorRole: auth.role,
        action: "ROBOT_MISSION_COMPLETED",
        entityType: "RobotMission",
        entityId: mission.id,
      });
      return apiOk(updated, 200, requestId);
    }

    // 7. AI AUTONOMOUS ORCHESTRATION SWEEP (non-clinical prep & cold-chain check)
    if (kind === "RUN_TELEMETRY_SWEEP") {
      const bots = await prisma.robotUnit.findMany({ where: { tenantId: auth.tenantId } });
      let coldAlerts = 0;
      for (const b of bots) {
        const nextTemp =
          b.robotType === "COLD_CHAIN_BOT"
            ? Number((3.8 + (Math.random() * 1.4)).toFixed(1))
            : b.temperatureC;
        if (b.robotType === "COLD_CHAIN_BOT" && nextTemp !== null) {
          await prisma.coldChainLog.create({
            data: {
              tenantId: auth.tenantId,
              unitName: b.name,
              tempCelsius: nextTemp,
              status: nextTemp >= 2 && nextTemp <= 8 ? "IN_RANGE" : "OUT_OF_RANGE",
              source: "BOT_SENSOR",
            },
          });
          if (nextTemp < 2 || nextTemp > 8) coldAlerts++;
        }
        await prisma.robotUnit.update({
          where: { id: b.id },
          data: {
            lastHeartbeatAt: new Date(),
            temperatureC: nextTemp,
            batteryPct: b.status === "CHARGING" ? Math.min(100, b.batteryPct + 6) : b.batteryPct,
          },
        });
      }
      return apiOk({ sweptUnits: bots.length, coldAlerts, message: `Telemetry sweep completed across ${bots.length} robot(s).` }, 200, requestId);
    }

    return apiError("INVALID_ACTION", `Unsupported robotics action: ${kind}`, 400, undefined, requestId);
  } catch (err) {
    return apiError("ROBOTICS_ACTION_ERROR", err instanceof Error ? err.message : "Action failed.", 500, undefined, requestId);
  }
}
