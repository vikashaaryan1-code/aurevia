import { prisma } from "@/lib/prisma";
import { apiOk, apiError } from "@/lib/api";

export async function GET() {
  try {
    const [tenantCount, outletCount, jurisdictionCount] = await Promise.all([
      prisma.tenant.count(),
      prisma.outlet.count(),
      prisma.jurisdiction.count(),
    ]);
    return apiOk({
      status: "healthy",
      version: "7.0.0",
      mode: process.env.APP_MODE ?? "DEMO_PILOT",
      counts: { tenantCount, outletCount, jurisdictionCount },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return apiError("DB_UNAVAILABLE", err instanceof Error ? err.message : "Database error", 503);
  }
}
