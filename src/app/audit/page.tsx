"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDateTime, formatInr } from "@/lib/constants";

interface AuditData {
  auditEvents: Array<{ id: string; requestId: string; action: string; entityType: string; entityId: string; actorRole?: string; reason?: string; createdAt: string; actor?: { name: string; email: string } }>;
  securityEvents: Array<{ id: string; severity: string; category: string; message: string; resolved: boolean; createdAt: string }>;
  reconciliation: { totalOrders: number; totalPrescriptions: number; stockLedgerMovements: number; financialCreditsInr: number; financialDebitsInr: number; netReconciledInr: number };
}

export default function AuditPage() {
  const [data, setData] = useState<AuditData | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [query, setQuery] = useState("");
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const entityTypes = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.auditEvents.map((e) => e.entityType))).sort();
  }, [data]);

  const filteredEvents = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.auditEvents.filter((ev) => {
      if (entityFilter !== "ALL" && ev.entityType !== entityFilter) return false;
      if (!q) return true;
      return (
        ev.action.toLowerCase().includes(q) ||
        ev.entityType.toLowerCase().includes(q) ||
        ev.entityId.toLowerCase().includes(q) ||
        (ev.actor?.name || "").toLowerCase().includes(q) ||
        (ev.actorRole || "").toLowerCase().includes(q) ||
        (ev.reason || "").toLowerCase().includes(q)
      );
    });
  }, [data, query, entityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredEvents.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    fetch("/api/v1/audit")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setData(json.data);
        else setErr(json.message || "Auditor/Admin role required.");
      });
  }, []);

  async function exportReport(reportType: "FINANCIAL" | "STOCK") {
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
    setMsg(`${reportType} CSV exported & audit-logged.`);
  }

  return (
    <AppShell
      title="Audit Trail & Security Monitor (Read-Only)"
      subtitle="Append-only immutable audit events, cross-tenant denial alerts & ledger reconciliation"
      actions={
        <div className="flex flex-wrap gap-2">
          <button onClick={() => exportReport("FINANCIAL")} className="btn-secondary py-2 text-xs">
            <Download className="h-3.5 w-3.5" /> Financial CSV
          </button>
          <button onClick={() => exportReport("STOCK")} className="btn-navy py-2 text-xs">
            <Download className="h-3.5 w-3.5" /> Stock CSV
          </button>
        </div>
      }
    >
      {msg && <div className="mb-4 rounded-xl bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-semibold text-emerald-brand">{msg}</div>}
      {err && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800">{err}</div>}

      {data && (
        <div className="space-y-6">
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="Audit Events" value={data.auditEvents.length} tone="navy" icon={<ShieldCheck className="h-5 w-5" />} />
            <KpiCard title="Security Alerts" value={data.securityEvents.length} tone={data.securityEvents.length > 0 ? "rose" : "emerald"} icon={<ShieldAlert className="h-5 w-5" />} />
            <KpiCard title="Stock Movements" value={data.reconciliation.stockLedgerMovements} tone="amber" />
            <KpiCard title="Net Ledger" value={formatInr(data.reconciliation.netReconciledInr)} tone="emerald" />
          </div>

          {data.securityEvents.length > 0 && (
            <div className="glass-3d p-5 border-rose-200/80">
              <h2 className="text-sm font-extrabold text-rose-700 mb-3 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" /> Security & Policy Events
              </h2>
              <div className="space-y-2">
                {data.securityEvents.map((s) => (
                  <div key={s.id} className="rounded-lg border border-rose-200 bg-rose-50/50 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-rose-800">{s.category}</span> — {s.message}
                      <div className="text-[10px] text-slate-500 mt-0.5">{formatDateTime(s.createdAt)}</div>
                    </div>
                    <StatusBadge status={s.severity} />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="glass-3d p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-extrabold text-navy">Immutable Append-Only Audit Log</h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    className="input pl-8 py-1.5 text-xs w-52"
                    placeholder="Filter action, actor, reason..."
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <select
                  className="input py-1.5 text-xs w-40"
                  value={entityFilter}
                  onChange={(e) => {
                    setEntityFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="ALL">All Entities ({data.auditEvents.length})</option>
                  {entityTypes.map((et) => (
                    <option key={et} value={et}>{et}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Timestamp</th>
                    <th className="th">Action</th>
                    <th className="th">Entity</th>
                    <th className="th">Actor / Role</th>
                    <th className="th">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <td className="td text-center text-xs text-slate-500 py-6" colSpan={5}>
                        No audit events match your filter.
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((ev) => (
                      <tr key={ev.id}>
                        <td className="td text-[11px] whitespace-nowrap">{formatDateTime(ev.createdAt)}</td>
                        <td className="td font-mono text-[11px] font-bold text-navy">{ev.action}</td>
                        <td className="td text-xs">{ev.entityType}<div className="font-mono text-[10px] text-slate-400">{ev.entityId.slice(0, 14)}</div></td>
                        <td className="td text-xs">{ev.actor?.name ?? "System"}<div className="text-[10px] text-slate-500">{ev.actorRole ?? "—"}</div></td>
                        <td className="td text-xs text-slate-600 max-w-xs">{ev.reason || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Showing {pageRows.length} of {filteredEvents.length} filtered events (Page {safePage}/{totalPages})</span>
              <div className="flex gap-2">
                <button
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary py-1 px-3 text-xs disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="btn-secondary py-1 px-3 text-xs disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
