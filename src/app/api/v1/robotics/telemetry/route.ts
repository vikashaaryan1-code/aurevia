import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit, logSecurityEvent } from "@/lib/audit";
import { getRoboticsAdapterStatus } from "@/lib/robotics-hardware-adapter";

/**
 * Hardware Robotics Telemetry Ingestion Endpoint (MQTT/ROS2/Vendor Bridge → AUREVIA Nexus)
 * Header: x-robotics-signature = HMAC-SHA256(rawBody, ROBOTICS_WEBHOOK_SECRET)
 */
export async function GET() {
  return apiOk(getRoboticsAdapterStatus());
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const secret = process.env.ROBOTICS_WEBHOOK_SECRET;

  if (!secret && process.env.APP_MODE === "PRODUCTION") {
    return apiError(
      "CONFIG_MISSING",
      "ROBOTICS_WEBHOOK_SECRET must be set in PRODUCTION mode to accept hardware telemetry.",
      503,
      undefined,
      requestId
    );
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-robotics-signature") || "";

  if (secret) {
    const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
    const sigBuf = Buffer.from(signature, "hex");
    const expBuf = Buffer.from(expected, "hex");
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      await logSecurityEvent({
        severity: "HIGH",
        category: "AUTH_FAILURE",
        message: "Rejected unsigned/invalid robotics hardware telemetry webhook.",
        requestId,
      });
      return apiError("INVALID_SIGNATURE", "Invalid x-robotics-signature HMAC digest.", 401, undefined, requestId);
    }
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return apiError("INVALID_JSON", "Telemetry payload must be valid JSON.", 400, undefined, requestId);
  }

  const unitCode = String(body.unitCode || "").trim();
  if (!unitCode) {
    return apiError("MISSING_UNIT", "unitCode is required.", 400, undefined, requestId);
  }

  const robot = await prisma.robotUnit.findUnique({ where: { unitCode } });
  if (!robot) {
    return apiError("ROBOT_NOT_FOUND", `Unknown robot unitCode: ${unitCode}`, 404, undefined, requestId);
  }

  const rawBattery = body.batteryPct !== undefined ? Number(body.batteryPct) : robot.batteryPct;
  const batteryPct = Number.isFinite(rawBattery) ? Math.max(0, Math.min(100, Math.round(rawBattery))) : robot.batteryPct;

  const rawTemp = body.temperatureC !== undefined && body.temperatureC !== null ? Number(body.temperatureC) : robot.temperatureC;
  const temperatureC = rawTemp !== null && Number.isFinite(rawTemp) ? rawTemp : robot.temperatureC;

  // Never allow remote telemetry to silently clear an active E-STOP lock!
  const allowedStatuses = ["IDLE", "ACTIVE", "CHARGING", "PAUSED", "ESTOP", "MAINTENANCE", "FAULT"];
  const requestedStatus = body.status ? String(body.status) : robot.status;
  const safeStatus = robot.estopActive
    ? "ESTOP"
    : allowedStatuses.includes(requestedStatus)
    ? requestedStatus
    : robot.status;

  const updated = await prisma.robotUnit.update({
    where: { id: robot.id },
    data: {
      batteryPct,
      temperatureC,
      status: safeStatus,
      ...(body.payloadKg !== undefined && Number.isFinite(Number(body.payloadKg))
        ? { payloadKg: Math.max(0, Number(body.payloadKg)) }
        : {}),
      ...(body.currentTaskSummary ? { currentTaskSummary: String(body.currentTaskSummary).slice(0, 180) } : {}),
      lastHeartbeatAt: new Date(),
    },
  });

  // Automatically log cold-chain telemetry & raise alert if excursion occurs
  if (robot.robotType === "COLD_CHAIN_BOT" && temperatureC !== null) {
    const ccStatus = temperatureC >= 2 && temperatureC <= 8 ? "IN_RANGE" : temperatureC > 8 && temperatureC <= 9.5 ? "WARNING" : "OUT_OF_RANGE";
    await prisma.coldChainLog.create({
      data: {
        tenantId: robot.tenantId,
        unitName: `${robot.name} (${robot.unitCode})`,
        tempCelsius: temperatureC,
        status: ccStatus,
        source: "BOT_SENSOR",
      },
    });
    if (ccStatus === "OUT_OF_RANGE") {
      await logSecurityEvent({
        severity: "HIGH",
        category: "BREAK_GLASS",
        message: `Cold-chain excursion on ${robot.unitCode}: ${temperatureC}°C (safe: 2–8°C)`,
        tenantId: robot.tenantId,
        requestId,
      });
    }
  }

  await logAudit({
    requestId,
    tenantId: robot.tenantId,
    actorId: "HARDWARE_BRIDGE",
    actorRole: "ROBOT_UNIT",
    action: "ROBOT_TELEMETRY_INGESTED",
    entityType: "RobotUnit",
    entityId: robot.id,
    after: { unitCode, batteryPct, temperatureC, status: safeStatus },
  });

  return apiOk({ robot: updated, estopPreserved: robot.estopActive }, 200, requestId);
}
