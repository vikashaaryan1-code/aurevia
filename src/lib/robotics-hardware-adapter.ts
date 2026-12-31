/**
 * AUREVIA Nexus Robotics OS — Hardware Protocol Adapter Specification
 * Supports ROS2 Bridge / MQTT over TLS / Manufacturer REST Gateways.
 *
 * SAFETY NOTICE:
 * - Physical actuation requires explicit site commissioning, ISO 10218 / IEC 61508
 *   safety review, local medical-device regulatory clearance where applicable, and
 *   hardware E-STOP relay wiring independent of software.
 * - Default mode is DIGITAL_TWIN_SIMULATION when ROBOTICS_MQTT_URL is unset.
 */

export type RoboticsAdapterMode = "DIGITAL_TWIN_SIMULATION" | "MQTT_TLS" | "ROS2_BRIDGE" | "VENDOR_REST";

export interface RobotCommandEnvelope {
  protocol: "AUREVIA-ROBOT-CMD-v1";
  commandId: string;
  unitCode: string;
  facilityType: string;
  missionCode: string;
  missionType: string;
  sourceLocation: string;
  targetLocation: string;
  requiresRphDualKey: boolean;
  rphUnlockedBy?: string | null;
  estopHardLock: boolean;
  issuedAt: string;
}

export interface RobotTelemetryPayload {
  unitCode: string;
  status?: "IDLE" | "ACTIVE" | "CHARGING" | "PAUSED" | "ESTOP" | "MAINTENANCE" | "FAULT";
  batteryPct?: number;
  temperatureC?: number | null;
  payloadKg?: number;
  currentTaskSummary?: string;
}

export function getRoboticsAdapterStatus(): {
  mode: RoboticsAdapterMode;
  liveHardwareConnected: boolean;
  endpointConfigured: boolean;
  supportedProtocols: string[];
  safetyNotice: string;
} {
  const hasMqtt = Boolean(process.env.ROBOTICS_MQTT_URL);
  const hasRos2 = Boolean(process.env.ROBOTICS_ROS2_WS_URL);
  const hasVendor = Boolean(process.env.ROBOTICS_VENDOR_API_URL);

  const mode: RoboticsAdapterMode = hasMqtt
    ? "MQTT_TLS"
    : hasRos2
    ? "ROS2_BRIDGE"
    : hasVendor
    ? "VENDOR_REST"
    : "DIGITAL_TWIN_SIMULATION";

  return {
    mode,
    liveHardwareConnected: mode !== "DIGITAL_TWIN_SIMULATION",
    endpointConfigured: hasMqtt || hasRos2 || hasVendor,
    supportedProtocols: ["MQTT v5 over TLS 1.3", "ROS2 WebSocket Bridge (rosbridge)", "HMAC-Signed REST Webhook"],
    safetyNotice:
      mode === "DIGITAL_TWIN_SIMULATION"
        ? "Running in safe DB-backed Digital Twin mode. Connect physical hardware only after commissioning & hardware E-STOP sign-off."
        : "Hardware endpoint env configured — confirm independent physical E-STOP relay & R.Ph dual-key interlock before live actuation.",
  };
}

export function buildRobotCommandEnvelope(params: {
  commandId: string;
  unitCode: string;
  facilityType: string;
  missionCode: string;
  missionType: string;
  sourceLocation: string;
  targetLocation: string;
  requiresRphDualKey: boolean;
  rphUnlockedBy?: string | null;
  estopHardLock: boolean;
}): RobotCommandEnvelope {
  return {
    protocol: "AUREVIA-ROBOT-CMD-v1",
    issuedAt: new Date().toISOString(),
    ...params,
  };
}
