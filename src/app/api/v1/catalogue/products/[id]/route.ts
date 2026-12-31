import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const patchSchema = z.object({
  approvalStatus: z.enum(["DRAFT", "PENDING_APPROVAL", "APPROVED", "BLOCKED", "RECALLED", "ARCHIVED"]).optional(),
  isVisible: z.boolean().optional(),
  isPurchasable: z.boolean().optional(),
  sellingPrice: z.number().positive().optional(),
  reorderLevel: z.number().int().min(0).optional(),
  reason: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "INVENTORY_MANAGER", "REGISTERED_PHARMACIST"],
    requireMutation: true,
  });
  if (error) return error;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return apiError("NOT_FOUND", "Product not found", 404, undefined, requestId);
  if (!(await assertTenantAccess(auth, existing.tenantId, "Product", requestId))) {
    return apiError("FORBIDDEN", "Cross-tenant access denied", 403, undefined, requestId);
  }

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid update payload", 400, undefined, requestId);

  if (parsed.data.sellingPrice && parsed.data.sellingPrice > existing.mrp) {
    return apiError("PRICE_INVALID", "Selling price cannot exceed MRP", 400, undefined, requestId);
  }
  if (
    parsed.data.approvalStatus === "APPROVED" &&
    existing.prescriptionReq &&
    !["REGISTERED_PHARMACIST", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"].includes(auth.role)
  ) {
    return apiError(
      "RX_APPROVAL_GATE",
      "Only Registered Pharmacist, Brand HQ, or Super Admin may approve prescription-required catalogue SKUs.",
      403,
      undefined,
      requestId
    );
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...(parsed.data.approvalStatus ? { approvalStatus: parsed.data.approvalStatus } : {}),
      ...(parsed.data.isVisible !== undefined ? { isVisible: parsed.data.isVisible } : {}),
      ...(parsed.data.isPurchasable !== undefined ? { isPurchasable: parsed.data.isPurchasable } : {}),
      ...(parsed.data.sellingPrice !== undefined ? { sellingPrice: parsed.data.sellingPrice } : {}),
      ...(parsed.data.reorderLevel !== undefined ? { reorderLevel: parsed.data.reorderLevel } : {}),
      ...(parsed.data.approvalStatus === "RECALLED" || parsed.data.approvalStatus === "BLOCKED" ? { isPurchasable: false } : {}),
    },
  });

  await logAudit({
    requestId,
    tenantId: existing.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: parsed.data.approvalStatus === "RECALLED" ? "PRODUCT_RECALLED" : "PRODUCT_UPDATED",
    entityType: "Product",
    entityId: id,
    reason: parsed.data.reason,
    before: { approvalStatus: existing.approvalStatus, sellingPrice: existing.sellingPrice },
    after: { approvalStatus: updated.approvalStatus, sellingPrice: updated.sellingPrice },
  });

  return apiOk(updated, 200, requestId);
}
