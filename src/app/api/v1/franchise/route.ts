import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertTenantAccess, requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "BRAND_HQ_ADMIN", "FRANCHISE_OWNER", "AUDITOR_READONLY", "LEGAL_COMPLIANCE"],
  });
  if (error) return error;

  const isSingleOwner = auth.role === "FRANCHISE_OWNER";
  const [franchises, outlets, royalties, brandAssets, tickets] = await Promise.all([
    prisma.franchiseAgreement.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(isSingleOwner ? { ownerEmail: auth.email.toLowerCase() } : {}),
      },
      include: { outlets: { select: { id: true, outletCode: true, name: true, city: true, status: true, drugLicenceStatus: true, drugLicenceExpiry: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.outlet.findMany({
      where: { tenantId: auth.tenantId },
      include: { licences: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.royaltyLedger.findMany({
      where: { tenantId: auth.tenantId },
      include: { franchise: { select: { franchiseCode: true, ownerName: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.brandAsset.findMany({
      where: { tenantId: auth.tenantId },
      include: { _count: { select: { acknowledgements: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.supportTicket.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  // Real persisted sales per outlet
  const salesByOutlet: Record<string, number> = {};
  const finSales = await prisma.financialLedger.findMany({
    where: { tenantId: auth.tenantId, entryType: { in: ["SALE", "POS_SALE"] }, direction: "CREDIT" },
  });
  for (const s of finSales) {
    if (s.outletId) salesByOutlet[s.outletId] = (salesByOutlet[s.outletId] ?? 0) + s.amountInr;
  }

  return apiOk({ franchises, outlets, royalties, brandAssets, tickets, salesByOutlet });
}

export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN", "FRANCHISE_OWNER"],
    requireMutation: true,
  });
  if (error) return error;

  const body = await req.json();

  if (body.kind === "NEW_APPLICATION") {
    const newPincodes: string[] = String(body.pincodes || "")
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);

    const canOverrideConflict = ["BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"].includes(auth.role);
    const effectiveOverride = Boolean(body.overrideConflict) && canOverrideConflict;

    // Territory pincode overlap / conflict validation (PRD v3.0 §3.3, v2.0 §6.2)
    if (newPincodes.length > 0 && !effectiveOverride) {
      const existing = await prisma.franchiseAgreement.findMany({
        where: {
          tenantId: auth.tenantId,
          status: { in: ["APPLIED", "DUE_DILIGENCE", "AGREEMENT_PENDING", "ACTIVE"] },
        },
        select: { franchiseCode: true, territoryName: true, territoryPincodes: true },
      });
      const conflicts: string[] = [];
      for (const fr of existing) {
        let existingPins: string[] = [];
        try {
          existingPins = JSON.parse(fr.territoryPincodes || "[]");
        } catch {
          existingPins = [];
        }
        const overlap = newPincodes.filter((p) => existingPins.includes(p));
        if (overlap.length > 0) {
          conflicts.push(`${fr.franchiseCode} (${fr.territoryName}): ${overlap.join(", ")}`);
        }
      }
      if (conflicts.length > 0) {
        return apiError(
          "TERRITORY_CONFLICT",
          `Territory pincode overlap detected with: ${conflicts.join(" | ")}. Legal review & explicit override required.`,
          409,
          undefined,
          requestId
        );
      }
    }

    const code = generateOpaqueCode("ADPH-FR", 3);
    const fr = await prisma.franchiseAgreement.create({
      data: {
        tenantId: auth.tenantId,
        franchiseCode: code,
        ownerName: body.ownerName,
        ownerEmail: body.ownerEmail,
        ownerPhone: body.ownerPhone,
        operatingFormat: body.operatingFormat || "FOFO",
        territoryName: body.territoryName,
        territoryPincodes: JSON.stringify(newPincodes),
        status: "APPLIED",
        oneTimeFeeInr: Number(body.oneTimeFeeInr || 250000),
        royaltyPercent: Number(body.royaltyPercent || 6),
        expiresAt: new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000),
      },
    });
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: body.overrideConflict ? "FRANCHISE_APPLICATION_CONFLICT_OVERRIDE" : "FRANCHISE_APPLICATION_CREATED",
      entityType: "FranchiseAgreement",
      entityId: fr.id,
      after: { code, territory: fr.territoryName, pincodes: newPincodes },
    });
    return apiOk(fr, 201, requestId);
  }

  if (body.kind === "CREATE_BRAND_ASSET") {
    if (!["BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Only Brand HQ or Platform Super Admin may create brand assets.", 403, undefined, requestId);
    }
    const title = String(body.title || "").trim();
    const category = String(body.category || "DOCUMENT_TEMPLATE").toUpperCase();
    const allowedCategories = ["LOGO", "PACKAGING", "SIGNAGE", "UNIFORM", "SOCIAL_TEMPLATE", "DOCUMENT_TEMPLATE"];
    if (!title || title.length < 3) {
      return apiError("VALIDATION_ERROR", "Asset title is required (min 3 chars).", 400, undefined, requestId);
    }
    if (!allowedCategories.includes(category)) {
      return apiError("VALIDATION_ERROR", `Invalid asset category: ${category}`, 400, undefined, requestId);
    }
    const assetCode = generateOpaqueCode("ADPH-BA", 3);
    const asset = await prisma.brandAsset.create({
      data: {
        tenantId: auth.tenantId,
        assetCode,
        category,
        title,
        version: String(body.version || "1.0").trim(),
        status: body.publish ? "PUBLISHED" : "DRAFT",
        description: body.description ? String(body.description).slice(0, 500) : null,
        previewUrl: body.previewUrl ? String(body.previewUrl).slice(0, 300) : null,
        usageRules: body.usageRules ? String(body.usageRules).slice(0, 500) : null,
        approvedById: body.publish ? auth.userId : null,
      },
    });
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "BRAND_ASSET_CREATED",
      entityType: "BrandAsset",
      entityId: asset.id,
      after: { assetCode, category, title, status: asset.status },
    });
    return apiOk(asset, 201, requestId);
  }

  if (body.kind === "ACKNOWLEDGE_ASSET") {
    const asset = await prisma.brandAsset.findUnique({ where: { id: body.assetId } });
    if (!asset) return apiError("NOT_FOUND", "Brand asset not found.", 404, undefined, requestId);
    if (!(await assertTenantAccess(auth, asset.tenantId, "BrandAsset", requestId))) {
      return apiError("FORBIDDEN", "Cross-tenant brand asset acknowledgement denied.", 403, undefined, requestId);
    }
    const targetOutletId = body.outletId || auth.outletId;
    if (!targetOutletId) return apiError("OUTLET_REQUIRED", "Select an outlet to acknowledge asset.", 400, undefined, requestId);
    const outlet = await prisma.outlet.findFirst({ where: { id: targetOutletId, tenantId: auth.tenantId } });
    if (!outlet) return apiError("FORBIDDEN", "Outlet does not belong to this tenant.", 403, undefined, requestId);

    const ack = await prisma.brandAcknowledgement.create({
      data: { assetId: asset.id, outletId: outlet.id, actorId: auth.userId },
    });
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      outletId: outlet.id,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "BRAND_ASSET_ACKNOWLEDGED",
      entityType: "BrandAsset",
      entityId: asset.id,
      after: { version: asset.version, outletCode: outlet.outletCode },
    });
    return apiOk(ack, 201, requestId);
  }

  if (body.kind === "GENERATE_ROYALTY") {
    if (!["BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Only HQ Admin or Platform Finance may generate royalty statements.", 403, undefined, requestId);
    }
    const fr = await prisma.franchiseAgreement.findFirst({ where: { id: body.franchiseId, tenantId: auth.tenantId }, include: { outlets: true } });
    if (!fr || !fr.outlets[0]) return apiError("NOT_FOUND", "Franchise or outlet not found.", 404, undefined, requestId);
    const outletId = fr.outlets[0].id;
    const periodMonth = /^\d{4}-\d{2}$/.test(String(body.periodMonth || ""))
      ? String(body.periodMonth)
      : new Date().toISOString().slice(0, 7);
    const [yr, mo] = periodMonth.split("-").map(Number);
    const periodStart = new Date(Date.UTC(yr, mo - 1, 1));
    const periodEnd = new Date(Date.UTC(yr, mo, 1));
    const eligibleEntries = await prisma.financialLedger.findMany({
      where: {
        tenantId: auth.tenantId,
        outletId,
        entryType: { in: ["SALE", "POS_SALE"] },
        direction: "CREDIT",
        createdAt: { gte: periodStart, lt: periodEnd },
      },
    });
    const eligibleSales = eligibleEntries.reduce((s, e) => s + e.amountInr, 0);
    const royaltyAmt = Number(((eligibleSales * fr.royaltyPercent) / 100).toFixed(2));
    const mktAmt = Number(((eligibleSales * fr.marketingFundPct) / 100).toFixed(2));
    const stmt = await prisma.royaltyLedger.create({
      data: {
        tenantId: auth.tenantId,
        franchiseId: fr.id,
        outletId,
        periodMonth,
        eligibleSalesInr: Number(eligibleSales.toFixed(2)),
        royaltyRatePct: fr.royaltyPercent,
        royaltyAmountInr: royaltyAmt,
        marketingFundInr: mktAmt,
        netPayableInr: Number((royaltyAmt + mktAmt).toFixed(2)),
        status: "DRAFT",
        sourceRefsJson: JSON.stringify(eligibleEntries.map((e) => e.sourceRef)),
      },
    });
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "ROYALTY_STATEMENT_GENERATED",
      entityType: "RoyaltyLedger",
      entityId: stmt.id,
      after: { periodMonth, eligibleSales, netPayableInr: stmt.netPayableInr },
    });
    return apiOk(stmt, 201, requestId);
  }

  if (body.kind === "DISPUTE_ROYALTY") {
    const existingRoyalty = await prisma.royaltyLedger.findUnique({
      where: { id: body.royaltyId },
      include: { franchise: { select: { ownerEmail: true } } },
    });
    if (!existingRoyalty) return apiError("NOT_FOUND", "Royalty statement not found.", 404, undefined, requestId);
    if (!(await assertTenantAccess(auth, existingRoyalty.tenantId, "RoyaltyLedger", requestId))) {
      return apiError("FORBIDDEN", "Cross-tenant royalty dispute denied.", 403, undefined, requestId);
    }
    if (auth.role === "FRANCHISE_OWNER" && existingRoyalty.franchise.ownerEmail.toLowerCase() !== auth.email.toLowerCase()) {
      return apiError("FORBIDDEN", "You may only dispute statements for your own franchise.", 403, undefined, requestId);
    }
    const updated = await prisma.royaltyLedger.update({
      where: { id: existingRoyalty.id },
      data: { status: "DISPUTED", disputeNote: body.note || "Disputed by franchise owner" },
    });
    await logAudit({
      requestId,
      tenantId: existingRoyalty.tenantId,
      outletId: existingRoyalty.outletId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "ROYALTY_DISPUTED",
      entityType: "RoyaltyLedger",
      entityId: existingRoyalty.id,
      reason: body.note,
    });
    return apiOk(updated, 200, requestId);
  }

  if (body.kind === "ACTIVATE_FRANCHISE") {
    if (!["BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN"].includes(auth.role)) {
      return apiError("FORBIDDEN", "Only HQ/Platform Admin may activate franchise agreements.", 403, undefined, requestId);
    }
    const existingFr = await prisma.franchiseAgreement.findUnique({ where: { id: body.franchiseId } });
    if (!existingFr) return apiError("NOT_FOUND", "Franchise agreement not found.", 404, undefined, requestId);
    if (!(await assertTenantAccess(auth, existingFr.tenantId, "FranchiseAgreement", requestId))) {
      return apiError("FORBIDDEN", "Cross-tenant franchise activation denied.", 403, undefined, requestId);
    }
    const updated = await prisma.franchiseAgreement.update({
      where: { id: existingFr.id },
      data: { status: "ACTIVE", approvedById: auth.userId },
    });
    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "FRANCHISE_ACTIVATED",
      entityType: "FranchiseAgreement",
      entityId: updated.id,
    });
    return apiOk(updated, 200, requestId);
  }

  return apiError("INVALID_ACTION", "Unknown franchise action.", 400, undefined, requestId);
}
