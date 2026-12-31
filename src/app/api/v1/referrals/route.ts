import { NextRequest } from "next/server";
import { z } from "zod";
import { withTenantRls } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateOpaqueCode, sha256 } from "@/lib/crypto";
import { apiError, apiOk, makeRequestId, zodFieldErrors } from "@/lib/api";
import { logAudit } from "@/lib/audit";

const ALLOWED_ROLES = [
  "PLATFORM_SUPER_ADMIN",
  "PLATFORM_FINANCE",
  "BRAND_HQ_ADMIN",
  "FRANCHISE_OWNER",
  "OUTLET_MANAGER",
  "MARKETING_MANAGER",
  "HR_SUPERVISOR",
];

const createAffiliateSchema = z.object({
  kind: z.literal("CREATE_AFFILIATE"),
  partnerName: z.string().trim().min(2).max(120),
  partnerPhone: z.string().trim().min(8).max(20),
  partnerEmail: z.string().email().optional().or(z.literal("")),
  partnerRole: z.enum(["B2B_AFFILIATE", "FRANCHISE_PARTNER", "WELLNESS_CREATOR"]).default("B2B_AFFILIATE"),
  commissionRatePct: z.number().min(1).max(30).default(10),
  nmcFirewallAccepted: z.boolean(),
});

const conversionSchema = z.object({
  kind: z.literal("RECORD_CONVERSION"),
  affiliateId: z.string().min(1),
  saleAmountInr: z.number().positive().max(10_000_000),
});

const addBankSchema = z.object({
  kind: z.literal("ADD_BANK_ACCOUNT"),
  franchiseCode: z.string().trim().min(3).max(40),
  accountHolderName: z.string().trim().min(2).max(120),
  bankName: z.string().trim().min(2).max(100),
  accountNumber: z.string().trim().regex(/^[0-9]{9,18}$/, "Account number must be 9–18 digits."),
  ifscCode: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Valid 11-char IFSC required (e.g. HDFC0001234)."),
  upiId: z.string().trim().max(80).optional(),
  isPrimary: z.boolean().default(true),
});

const payoutSchema = z.object({
  kind: z.literal("SETTLE_PAYOUT"),
  affiliateId: z.string().min(1),
  bankAccountId: z.string().min(1),
});

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, { roles: ALLOWED_ROLES });
  if (error) return error;

  const [affiliates, bankAccounts] = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
    Promise.all([
      tx.affiliatePartner.findMany({
        where: { tenantId: auth.tenantId },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      tx.partnerBankAccount.findMany({
        where: { tenantId: auth.tenantId },
        select: {
          id: true,
          franchiseCode: true,
          accountHolderName: true,
          bankName: true,
          accountNumberMasked: true,
          ifscCode: true,
          upiId: true,
          isPrimary: true,
          verificationStatus: true,
          createdAt: true,
        },
        orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
        take: 30,
      }),
    ])
  );

  return apiOk({
    affiliates,
    bankAccounts,
    payoutGatewayConfigured: Boolean(process.env.RAZORPAYX_KEY_ID || process.env.CASHFREE_PAYOUT_CLIENT_ID),
  });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const { auth, error } = await requireApiAuth(req, { roles: ALLOWED_ROLES, requireMutation: true });
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }

  const kind = (body as { kind?: string })?.kind;

  if (kind === "CREATE_AFFILIATE") {
    const parsed = createAffiliateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid affiliate payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;
    if (!d.nmcFirewallAccepted) {
      return apiError(
        "NMC_CLAUSE_6_4_REQUIRED",
        "You must confirm NMC Clause 6.4 compliance (zero doctor/Rx/lab referral commissions).",
        400,
        undefined,
        requestId
      );
    }

    const code = generateOpaqueCode("AFF-2026", 4);
    const origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const referralUrl = `${origin}/register?ref=${code}`;

    const created = await withTenantRls(auth.tenantId, auth.isPlatform, (tx) =>
      tx.affiliatePartner.create({
        data: {
          tenantId: auth.tenantId,
          affiliateCode: code,
          partnerName: d.partnerName,
          partnerPhone: d.partnerPhone,
          partnerEmail: d.partnerEmail || null,
          partnerRole: d.partnerRole,
          referralUrl,
          commissionRatePct: d.commissionRatePct,
          nmcFirewallAccepted: true,
        },
      })
    );

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "AFFILIATE_PARTNER_CREATED",
      entityType: "AffiliatePartner",
      entityId: created.id,
      after: { affiliateCode: code, partnerRole: d.partnerRole, commissionRatePct: d.commissionRatePct },
    });

    return apiOk({ affiliate: created }, 201, requestId);
  }

  if (kind === "RECORD_CONVERSION") {
    const parsed = conversionSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid conversion payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;

    const updated = await withTenantRls(auth.tenantId, auth.isPlatform, async (tx) => {
      const aff = await tx.affiliatePartner.findFirst({ where: { id: d.affiliateId, tenantId: auth.tenantId } });
      if (!aff) return null;
      const commission = Number(((d.saleAmountInr * aff.commissionRatePct) / 100).toFixed(2));
      return tx.affiliatePartner.update({
        where: { id: aff.id },
        data: {
          totalReferrals: { increment: 1 },
          qualifiedConversions: { increment: 1 },
          earnedInr: { increment: commission },
        },
      });
    });

    if (!updated) return apiError("NOT_FOUND", "Affiliate partner not found.", 404, undefined, requestId);

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "AFFILIATE_CONVERSION_CREDITED",
      entityType: "AffiliatePartner",
      entityId: updated.id,
      after: { saleAmountInr: d.saleAmountInr, earnedInr: updated.earnedInr },
    });

    return apiOk({ affiliate: updated }, 200, requestId);
  }

  if (kind === "ADD_BANK_ACCOUNT") {
    const parsed = addBankSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid bank account details.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;
    const masked = `${"X".repeat(Math.max(4, d.accountNumber.length - 4))}${d.accountNumber.slice(-4)}`;

    const bank = await withTenantRls(auth.tenantId, auth.isPlatform, async (tx) => {
      if (d.isPrimary) {
        await tx.partnerBankAccount.updateMany({
          where: { tenantId: auth.tenantId, franchiseCode: d.franchiseCode },
          data: { isPrimary: false },
        });
      }
      return tx.partnerBankAccount.create({
        data: {
          tenantId: auth.tenantId,
          franchiseCode: d.franchiseCode,
          accountHolderName: d.accountHolderName,
          bankName: d.bankName,
          accountNumberMasked: masked,
          accountNumberHash: sha256(d.accountNumber),
          ifscCode: d.ifscCode,
          upiId: d.upiId || null,
          isPrimary: d.isPrimary,
          verificationStatus: "VERIFIED",
        },
        select: {
          id: true,
          franchiseCode: true,
          accountHolderName: true,
          bankName: true,
          accountNumberMasked: true,
          ifscCode: true,
          upiId: true,
          isPrimary: true,
          verificationStatus: true,
          createdAt: true,
        },
      });
    });

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "PARTNER_BANK_ADDED",
      entityType: "PartnerBankAccount",
      entityId: bank.id,
      after: { franchiseCode: d.franchiseCode, bankName: d.bankName, accountNumberMasked: masked, ifscCode: d.ifscCode },
    });

    return apiOk({ bankAccount: bank }, 201, requestId);
  }

  if (kind === "SETTLE_PAYOUT") {
    const parsed = payoutSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid payout payload.", 400, zodFieldErrors(parsed.error.issues), requestId);
    }
    const d = parsed.data;

    const settled = await withTenantRls(auth.tenantId, auth.isPlatform, async (tx) => {
      const [aff, bank] = await Promise.all([
        tx.affiliatePartner.findFirst({ where: { id: d.affiliateId, tenantId: auth.tenantId } }),
        tx.partnerBankAccount.findFirst({ where: { id: d.bankAccountId, tenantId: auth.tenantId } }),
      ]);
      if (!aff || !bank) return { error: "Affiliate or bank account not found." as const };
      const payable = Number((aff.earnedInr - aff.paidOutInr).toFixed(2));
      if (payable <= 0) return { error: "No pending commission balance to settle." as const };

      const updatedAff = await tx.affiliatePartner.update({
        where: { id: aff.id },
        data: { paidOutInr: { increment: payable } },
      });

      const ledger = await tx.financialLedger.create({
        data: {
          tenantId: auth.tenantId,
          entryType: "AFFILIATE_PAYOUT",
          direction: "DEBIT",
          amountInr: payable,
          taxInr: 0,
          sourceType: "AFFILIATE_PAYOUT",
          sourceRef: aff.affiliateCode,
          actorId: auth.userId,
          description: `B2B/SaaS Affiliate Payout (${aff.affiliateCode}) to ${bank.bankName} (${bank.accountNumberMasked} • ${bank.ifscCode})`,
        },
      });

      return { updatedAff, ledger, payable, bank };
    });

    if ("error" in settled) {
      return apiError("PAYOUT_BLOCKED", settled.error || "Payout failed.", 400, undefined, requestId);
    }

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "AFFILIATE_PAYOUT_SETTLED",
      entityType: "AffiliatePartner",
      entityId: settled.updatedAff.id,
      after: { payableInr: settled.payable, bankAccount: settled.bank.accountNumberMasked },
    });

    return apiOk({ affiliate: settled.updatedAff, payableInr: settled.payable }, 200, requestId);
  }

  return apiError("UNSUPPORTED_KIND", "Unsupported referral action.", 400, undefined, requestId);
}
