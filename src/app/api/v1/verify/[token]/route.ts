import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, apiOk } from "@/lib/api";

/**
 * Public minimal-disclosure QR Verification endpoint (PRD v4.0 §8).
 * Never exposes Aadhaar, full address, phone, registration scans, or PII!
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const doc = await prisma.generatedDocument.findUnique({
    where: { qrToken: token },
    select: {
      docCode: true,
      title: true,
      templateFamily: true,
      templateVersion: true,
      recipientName: true,
      recipientType: true,
      jurisdictionCode: true,
      status: true,
      revocationReason: true,
      disclaimerText: true,
      signatureHash: true,
      issuedAt: true,
      tenant: { select: { name: true, brandCode: true } },
    },
  });

  if (!doc) {
    return apiError("QR_NOT_FOUND", "No document found for this verification token.", 404);
  }

  return apiOk(doc);
}
