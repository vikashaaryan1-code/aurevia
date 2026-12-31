import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiOk } from "@/lib/api";
import { sanitizeCsvCell } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["AUDITOR_READONLY", "LEGAL_COMPLIANCE", "PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "PLATFORM_FINANCE", "OUTLET_MANAGER"],
  });
  if (error) return error;

  const isGlobal = ["PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "LEGAL_COMPLIANCE"].includes(auth.role);
  const tenantWhere = isGlobal ? {} : { tenantId: auth.tenantId };
  const limitParam = Number(req.nextUrl.searchParams.get("limit") || 100);
  const take = Math.min(500, Math.max(10, Number.isFinite(limitParam) ? limitParam : 100));

  const [auditEvents, securityEvents, rxCount, orderCount, creditAgg, debitAgg, stockLedgerEntries] = await Promise.all([
    prisma.auditEvent.findMany({
      where: tenantWhere,
      include: { actor: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take,
    }),
    prisma.securityEvent.findMany({
      where: isGlobal ? {} : { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.prescription.count({ where: tenantWhere }),
    prisma.order.count({ where: tenantWhere }),
    prisma.financialLedger.aggregate({
      where: { ...tenantWhere, direction: "CREDIT" },
      _sum: { amountInr: true },
    }),
    prisma.financialLedger.aggregate({
      where: { ...tenantWhere, direction: "DEBIT" },
      _sum: { amountInr: true },
    }),
    prisma.stockLedger.count({ where: tenantWhere }),
  ]);

  const credits = creditAgg._sum.amountInr ?? 0;
  const debits = debitAgg._sum.amountInr ?? 0;

  return apiOk({
    auditEvents,
    securityEvents,
    reconciliation: {
      totalOrders: orderCount,
      totalPrescriptions: rxCount,
      stockLedgerMovements: stockLedgerEntries,
      financialCreditsInr: Number(credits.toFixed(2)),
      financialDebitsInr: Number(debits.toFixed(2)),
      netReconciledInr: Number((credits - debits).toFixed(2)),
    },
  });
}

export async function POST(req: NextRequest) {
  const { auth, error } = await requireApiAuth(req, {
    roles: ["OUTLET_MANAGER", "BRAND_HQ_ADMIN", "PLATFORM_SUPER_ADMIN", "PLATFORM_FINANCE", "AUDITOR_READONLY"],
    allowReadOnly: true,
  });
  if (error) return error;

  let body: { reportType?: string };
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const { reportType } = body;
  let csv = "";
  if (reportType === "FINANCIAL") {
    const rows = await prisma.financialLedger.findMany({ where: { tenantId: auth.tenantId }, orderBy: { createdAt: "desc" } });
    csv = "Date,Type,Direction,AmountINR,TaxINR,SourceType,SourceRef,Status,Description\n" +
      rows.map((r) => [
        sanitizeCsvCell(r.createdAt.toISOString()),
        sanitizeCsvCell(r.entryType),
        sanitizeCsvCell(r.direction),
        sanitizeCsvCell(r.amountInr),
        sanitizeCsvCell(r.taxInr),
        sanitizeCsvCell(r.sourceType),
        sanitizeCsvCell(r.sourceRef),
        sanitizeCsvCell(r.status),
        sanitizeCsvCell(r.description),
      ].join(",")).join("\n");
  } else {
    const rows = await prisma.stockLedger.findMany({
      where: { tenantId: auth.tenantId },
      include: { product: { select: { sku: true, name: true } }, batch: { select: { batchNumber: true } } },
      orderBy: { createdAt: "desc" },
    });
    csv = "Date,SKU,Product,Batch,EventType,QtyDelta,BalanceAfter,SourceRef,Reason\n" +
      rows.map((r) => [
        sanitizeCsvCell(r.createdAt.toISOString()),
        sanitizeCsvCell(r.product.sku),
        sanitizeCsvCell(r.product.name),
        sanitizeCsvCell(r.batch.batchNumber),
        sanitizeCsvCell(r.eventType),
        sanitizeCsvCell(r.quantityDelta),
        sanitizeCsvCell(r.balanceAfter),
        sanitizeCsvCell(r.sourceRef),
        sanitizeCsvCell(r.reason),
      ].join(",")).join("\n");
  }

  await logAudit({
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "REPORT_EXPORTED",
    entityType: "CSVExport",
    entityId: reportType || "STOCK",
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="akul-dravin-${(reportType || "stock").toLowerCase()}-report.csv"`,
    },
  });
}
