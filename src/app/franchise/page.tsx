"use client";

import React, { useEffect, useState } from "react";
import { Award, FileCheck2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDate, formatInr } from "@/lib/constants";

interface FranchiseData {
  franchises: Array<{ id: string; franchiseCode: string; ownerName: string; territoryName: string; operatingFormat: string; status: string; royaltyPercent: number; marketingFundPct: number; expiresAt: string; outlets: Array<{ id: string; outletCode: string; name: string; city: string; status: string; drugLicenceStatus: string }> }>;
  royalties: Array<{ id: string; periodMonth: string; eligibleSalesInr: number; royaltyRatePct: number; royaltyAmountInr: number; marketingFundInr: number; netPayableInr: number; status: string; sourceRefsJson: string; franchise: { franchiseCode: string } }>;
  brandAssets: Array<{ id: string; assetCode: string; category: string; title: string; version: string; usageRules?: string; _count?: { acknowledgements: number } }>;
  salesByOutlet: Record<string, number>;
}

export default function FranchisePage() {
  const [data, setData] = useState<FranchiseData | null>(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/v1/franchise");
    const json = await res.json();
    if (json.ok) setData(json.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function disputeRoyalty(id: string) {
    const note = window.prompt("Enter reason for disputing this royalty statement:");
    if (!note) return;
    const res = await fetch("/api/v1/franchise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "DISPUTE_ROYALTY", royaltyId: id, note }),
    });
    const json = await res.json();
    setMsg(json.ok ? "Dispute submitted to Finance queue." : json.message);
    if (json.ok) load();
  }

  return (
    <AppShell
      title="Franchise Owner Portal"
      subtitle="Unique ADPH-FR code • Outlet readiness • Royalty statements with source transaction drilldown"
    >
      {msg && <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-2 text-xs font-semibold text-amber-900">{msg}</div>}

      {data && (
        <div className="space-y-6">
          {data.franchises.slice(0, 1).map((fr) => (
            <div key={fr.id} className="glass-banner-light p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-brand flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-gold-dark" /> Unique Franchise Code: {fr.franchiseCode}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-navy mt-1">{fr.ownerName} — {fr.territoryName}</h2>
                <p className="text-xs text-slate-600 mt-0.5 font-medium">
                  Format: {fr.operatingFormat} • Royalty: {fr.royaltyPercent}% • Marketing Fund: {fr.marketingFundPct}% • Valid until {formatDate(fr.expiresAt)}
                </p>
              </div>
              <div className="bg-white p-1.5 rounded-xl border border-emerald-border shadow-md">
                <img src={`/api/v1/qr?data=${encodeURIComponent(`FRANCHISE:${fr.franchiseCode}`)}`} alt="Franchise QR" className="h-20 w-20" />
              </div>
            </div>
          ))}

          <div className="perspective-stage grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard title="Franchise Agreements" value={data.franchises.length} tone="navy" />
            <KpiCard title="Royalty Statements" value={data.royalties.length} tone="amber" />
            <KpiCard title="Published Brand Assets" value={data.brandAssets.length} tone="emerald" />
          </div>

          {/* Royalty Ledger with source drilldown */}
          <div className="glass-3d p-5">
            <h3 className="text-sm font-extrabold text-navy mb-3">Royalty & Marketing Fund Statements (Source-Backed)</h3>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Period / Code</th>
                    <th className="th">Eligible Sales</th>
                    <th className="th">Royalty / Mkt</th>
                    <th className="th">Net Payable</th>
                    <th className="th">Source Refs</th>
                    <th className="th">Status</th>
                    <th className="th">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.royalties.map((r) => {
                    const refs: string[] = JSON.parse(r.sourceRefsJson || "[]");
                    return (
                      <tr key={r.id}>
                        <td className="td text-xs font-bold">{r.periodMonth}<div className="text-[10px] font-mono text-slate-500">{r.franchise.franchiseCode}</div></td>
                        <td className="td text-xs">{formatInr(r.eligibleSalesInr)}</td>
                        <td className="td text-xs">{formatInr(r.royaltyAmountInr)} ({r.royaltyRatePct}%) + {formatInr(r.marketingFundInr)}</td>
                        <td className="td text-xs font-extrabold text-navy">{formatInr(r.netPayableInr)}</td>
                        <td className="td font-mono text-[10px] text-slate-600 max-w-xs">{refs.join(", ") || "—"}</td>
                        <td className="td"><StatusBadge status={r.status} /></td>
                        <td className="td">
                          {r.status !== "DISPUTED" && r.status !== "SETTLED" && (
                            <button onClick={() => disputeRoyalty(r.id)} className="text-[11px] font-bold text-rose-600 hover:underline">
                              Dispute
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Brand Kit */}
          <div className="glass-3d p-5">
            <h3 className="text-sm font-extrabold text-navy flex items-center gap-2 mb-3">
              <FileCheck2 className="h-4 w-4 text-emerald-brand" /> Approved Brand Kit & Versioned Assets
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {data.brandAssets.map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200/80 p-3.5 text-xs bg-white/80 shadow-sm">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-[10px] font-bold text-emerald-brand">{a.assetCode}</span>
                    <span className="text-[10px] font-bold text-slate-500">v{a.version}</span>
                  </div>
                  <div className="font-extrabold text-navy mt-1">{a.title}</div>
                  <p className="text-[11px] text-slate-600 mt-1">{a.usageRules}</p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-500">Ack count: {a._count?.acknowledgements ?? 0}</span>
                    <button
                      onClick={async () => {
                        const res = await fetch("/api/v1/franchise", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ kind: "ACKNOWLEDGE_ASSET", assetId: a.id, outletId: data.franchises[0]?.outlets[0]?.id }),
                        });
                        const j = await res.json();
                        setMsg(j.ok ? `Acknowledged ${a.assetCode} v${a.version}.` : j.message);
                        if (j.ok) load();
                      }}
                      className="btn-secondary py-1 px-2 text-[10px]"
                    >
                      Acknowledge
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
