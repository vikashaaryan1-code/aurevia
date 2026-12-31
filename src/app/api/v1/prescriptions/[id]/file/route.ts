import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { verifySignedFileToken } from "@/lib/crypto";
import { logAudit, logSecurityEvent } from "@/lib/audit";
import { apiError } from "@/lib/api";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = req.nextUrl.searchParams.get("token") || "";
  const verified = verifySignedFileToken(token);

  if (!verified || verified.prescriptionId !== id) {
    await logSecurityEvent({
      severity: "HIGH",
      category: "RX_ACCESS",
      message: `Invalid or expired signed URL attempted for prescription ${id}`,
    });
    return apiError("INVALID_SIGNED_URL", "Prescription link is invalid or expired.", 403);
  }

  const rx = await prisma.prescription.findUnique({ where: { id } });
  if (!rx) return apiError("NOT_FOUND", "Prescription not found.", 404);

  const storageRoot = path.resolve(process.cwd(), process.env.STORAGE_ROOT || "storage/private");
  const fullPath = path.resolve(storageRoot, rx.storageKey);
  if (!fullPath.startsWith(storageRoot) || !fs.existsSync(fullPath)) {
    return apiError("FILE_MISSING", "Prescription file unavailable.", 404);
  }

  await logAudit({
    tenantId: rx.tenantId,
    outletId: rx.outletId,
    actorId: verified.userId,
    action: "RX_FILE_VIEWED",
    entityType: "Prescription",
    entityId: rx.id,
    reason: "Authorized signed URL view",
  });

  const fileBytes = fs.readFileSync(fullPath);
  return new NextResponse(fileBytes, {
    status: 200,
    headers: {
      "Content-Type": rx.fileMimeType,
      "Cache-Control": "no-store, private, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline';",
    },
  });
}
