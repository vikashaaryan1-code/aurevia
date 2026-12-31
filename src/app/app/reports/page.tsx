"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/ui";
import { formatInr } from "@/lib/constants";

export default function ReportsPage() {
  const [recon, setRecon] = useState<{ totalOrders: number; totalPrescriptions: number; stockLedgerMovements: number; financialCreditsInr: number; financialDebitsInr: number; netReconciledInr: number } | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/v1/audit")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setRecon(json.data.reconciliation);
      });
  }, []);

  async function downloadCsv(reportType: "FINANCIAL" | "STOCK") {
    const res = await fetch("/api/v1/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportType }),
    });
    if (!res.ok) {
      setMsg("Export denied for current role.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `akul-dravin-${reportType.toLowerCase()}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg(`${reportType} CSV exported and logged in immutable AuditEvent trail.`);
  }

  return (
    <AppShell
      title="Reports, Reconciliation & Audit-Logged Exports"
      subtitle="Every exported report is written to AuditEvent with actor, role & timestamp"
    >
      {msg && <div className="mb-4 rounded-lg bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-semibold text-emerald-brand">{msg}</div>}

      {recon && (
        <div className="perspective-stage grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KpiCard title="Financial Credits" value={formatInr(recon.financialCreditsInr)} tone="emerald" />
          <KpiCard title="Refunds / Debits" value={formatInr(recon.financialDebitsInr)} tone="rose" />
          <KpiCard title="Net Reconciled" value={formatInr(recon.netReconciledInr)} tone="navy" />
          <KpiCard title="Stock Ledger Rows" value={recon.stockLedgerMovements} tone="amber" sub={`${recon.totalOrders} orders • ${recon.totalPrescriptions} Rx`} />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="glass-3d p-6 space-y-3">
          <h2 className="text-base font-extrabold text-navy">Financial & GST Ledger CSV</h2>
          <p className="text-xs text-slate-600">Exports all posted CREDIT/DEBIT ledger entries, taxes, source document references & reconciliation status.</p>
          <button onClick={() => downloadCsv("FINANCIAL")} className="btn-primary text-xs">
            <Download className="h-4 w-4" /> Export Financial Ledger CSV
          </button>
        </div>
        <div className="glass-3d p-6 space-y-3">
          <h2 className="text-base font-extrabold text-navy">Batch & Stock Movement Ledger CSV</h2>
          <p className="text-xs text-slate-600">Exports every immutable GOODS_RECEIVED, SALE_DISPATCHED, TRANSFER & RECALL_HOLD movement.</p>
          <button onClick={() => downloadCsv("STOCK")} className="btn-navy text-xs">
            <Download className="h-4 w-4" /> Export Stock Ledger CSV
          </button>
        </div>
      </div>
    </AppShell>
  );
}
