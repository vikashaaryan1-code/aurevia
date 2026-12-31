"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDate, formatDateTime, formatInr } from "@/lib/constants";

interface FinanceData {
  stats: { totalCreditsInr: number; totalDebitsInr: number };
  invoices: Array<{ id: string; invoiceNumber: string; totalInr: number; taxInr: number; status: string; dueDate: string; paymentRef?: string }>;
  financialLedger: Array<{ id: string; entryType: string; direction: string; amountInr: number; taxInr: number; sourceType: string; sourceRef: string; description: string; status: string; createdAt: string }>;
}

export default function PlatformFinancePage() {
  const [data, setData] = useState<FinanceData | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function load() {
    const r = await fetch("/api/v1/platform");
    const json = await r.json();
    if (json.ok) setData(json.data);
    else setErr(json.message || "Finance/Platform Admin role required.");
  }

  useEffect(() => {
    load();
  }, []);

  async function markPaid(invoiceId: string) {
    setMsg("");
    setErr("");
    const res = await fetch("/api/v1/platform", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "MARK_INVOICE_PAID", invoiceId }),
    });
    const j = await res.json();
    if (j.ok) {
      setMsg(`Invoice ${j.data.invoiceNumber} settled and posted to immutable FinancialLedger.`);
      load();
    } else setErr(j.message || "Could not settle invoice.");
  }

  async function exportFinancialCsv() {
    const res = await fetch("/api/v1/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportType: "FINANCIAL" }),
    });
    if (!res.ok) {
      setErr("CSV export failed or denied for current role.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aurevia-financial-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
    setMsg("Financial Ledger CSV exported.");
  }

  async function runReconciliation() {
    setMsg("");
    setErr("");
    const res = await fetch("/api/v1/payments/reconcile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "RUN_RECONCILIATION" }),
    });
    const j = await res.json();
    if (j.ok) {
      setMsg(`Reconciliation complete: ${j.data.matchedCount} matched, ${j.data.flaggedCount} flagged.`);
      load();
    } else setErr(j.message || "Reconciliation failed.");
  }

  return (
    <AppShell
      title="Platform Finance & Settlements"
      subtitle="SaaS subscription invoices, refunds, taxes & immutable append-only ledger"
      actions={
        <div className="flex flex-wrap gap-2">
          <button onClick={runReconciliation} className="btn-primary py-2 text-xs">
            Run Payment Reconciliation
          </button>
          <button onClick={exportFinancialCsv} className="btn-secondary py-2 text-xs">
            <Download className="h-3.5 w-3.5" /> Export Ledger CSV
          </button>
        </div>
      }
    >
      {msg && <div className="mb-4 rounded-lg bg-emerald-light border border-emerald-border px-4 py-2.5 text-xs font-bold text-emerald-brand">{msg}</div>}
      {err && <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800">{err}</div>}

      {data && (
        <div className="space-y-6">
          <div className="perspective-stage grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard title="Gross Ledger Credits" value={formatInr(data.stats.totalCreditsInr)} tone="emerald" />
            <KpiCard title="Refunds / Debits" value={formatInr(data.stats.totalDebitsInr)} tone="rose" />
            <KpiCard title="Net Settled Position" value={formatInr(data.stats.totalCreditsInr - data.stats.totalDebitsInr)} tone="navy" />
          </div>

          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3">SaaS Subscription Invoices</h2>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Invoice #</th>
                    <th className="th">Due Date</th>
                    <th className="th">GST</th>
                    <th className="th text-right">Total</th>
                    <th className="th">Status</th>
                    <th className="th">Payment Ref / Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="td font-mono text-xs font-bold">{inv.invoiceNumber}</td>
                      <td className="td text-xs">{formatDate(inv.dueDate)}</td>
                      <td className="td text-xs">{formatInr(inv.taxInr)}</td>
                      <td className="td text-right text-xs font-bold">{formatInr(inv.totalInr)}</td>
                      <td className="td"><StatusBadge status={inv.status} /></td>
                      <td className="td font-mono text-[10px] text-slate-500">
                        {inv.status === "PENDING" ? (
                          <button onClick={() => markPaid(inv.id)} className="btn-primary py-1 px-2.5 text-[10px] font-sans">
                            Mark Paid
                          </button>
                        ) : (
                          inv.paymentRef || "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3">Immutable Financial Ledger</h2>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Time</th>
                    <th className="th">Type / Source</th>
                    <th className="th">Description</th>
                    <th className="th text-right">Amount</th>
                    <th className="th">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.financialLedger.map((f) => (
                    <tr key={f.id}>
                      <td className="td text-[11px] whitespace-nowrap">{formatDateTime(f.createdAt)}</td>
                      <td className="td text-xs font-mono font-bold">{f.entryType}<div className="text-[10px] text-slate-400">{f.sourceRef}</div></td>
                      <td className="td text-xs">{f.description}</td>
                      <td className={`td text-right text-xs font-bold ${f.direction === "CREDIT" ? "text-emerald-brand" : "text-rose-600"}`}>
                        {f.direction === "CREDIT" ? "+" : "-"}{formatInr(f.amountInr)}
                      </td>
                      <td className="td"><StatusBadge status={f.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
