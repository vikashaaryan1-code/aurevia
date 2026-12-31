import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { withTenantRls } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiError } from "@/lib/api";

const ALLOWED_ROLES = [
  "PLATFORM_SUPER_ADMIN",
  "BRAND_HQ_ADMIN",
  "FRANCHISE_OWNER",
  "OUTLET_MANAGER",
  "MARKETING_MANAGER",
  "HR_SUPERVISOR",
];

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { auth, error } = await requireApiAuth(req, { roles: ALLOWED_ROLES });
  if (error) return error;

  const { id } = await context.params;
  const call = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
    tx.callLog.findFirst({
      where: { id, tenantId: auth.tenantId },
      select: { id: true, recordingStorageKey: true, recordingMimeType: true },
    })
  );

  if (!call || !call.recordingStorageKey) {
    return apiError("NOT_FOUND", "Call recording not found.", 404);
  }

  const root = path.resolve(process.env.STORAGE_ROOT || "./storage/private");
  const fullPath = path.resolve(root, call.recordingStorageKey);
  if (!fullPath.startsWith(root) || !fs.existsSync(fullPath)) {
    return apiError("FILE_MISSING", "Recording file is unavailable on disk.", 404);
  }

  const bytes = fs.readFileSync(fullPath);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": call.recordingMimeType || "audio/webm",
      "Cache-Control": "private, no-store",
    },
  });
}
