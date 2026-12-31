"use client";

import React, { useEffect, useState } from "react";
import { ArrowRightLeft, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDate, formatDateTime, formatInr } from "@/lib/constants";

interface Batch {
  id: string;
  batchNumber: string;
  expiryDate: string;
  onHandQty: number;
  reservedQty: number;
  damagedQty: number;
  purchaseCost: number;
  status: string;
  rackBin: string;
  product: { sku: string; name: string; coldChain: boolean };
  outlet: { id: string; outletCode: string; name: string };
}

interface LedgerRow {
  id: string;
  eventType: string;
  quantityDelta: number;
  balanceAfter: number;
  sourceRef: string;
  reason: string;
  createdAt: string;
  product: { name: string; sku: string };
  batch: { batchNumber: string };
  outlet: { outletCode: string };
}

export default function InventoryPage() {
  const [data, setData] = useState<{ summary: { totalBatches: number; expiringCount: number; recalledCount: number; inventoryCostValueInr: number }; batches: Batch[]; ledger: LedgerRow[]; outlets: Array<{ id: string; name: string; outletCode: string }> } | null>(null);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState<"batches" | "ledger">("batches");

  async function load() {
    const res = await fetch("/api/v1/inventory/batches");
    const json = await res.json();
    if (json.ok) setData(json.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function adjustBatch(batchId: string, eventType: string) {
    const reason = window.prompt(`Mandatory reason for ${eventType}:`);
    if (!reason || reason.trim().length < 4) return;
    const deltaStr = eventType === "RECALL_HOLD" ? "0" : window.prompt("Quantity delta (use negative to deduct):", "-1");
    if (deltaStr === null) return;
    const res = await fetch("/api/v1/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId, eventType, quantityDelta: Number(deltaStr), reason }),
    });
    const json = await res.json();
    setMsg(json.ok ? `Recorded ${eventType} in immutable StockLedger.` : json.message);
    if (json.ok) load();
  }

  async function transferBatch(b: Batch) {
    if (!data) return;
    const dest = data.outlets.find((o) => o.id !== b.outlet.id);
    if (!dest) return alert("Need a second outlet for transfer.");
    const qtyStr = window.prompt(`Transfer qty from ${b.outlet.outletCode} to ${dest.outletCode} (Batch ${b.batchNumber}):`, "5");
    if (!qtyStr) return;
    const res = await fetch("/api/v1/inventory/transfers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId: b.id, toOutletId: dest.id, quantity: Number(qtyStr), reason: "Inter-branch replenishment" }),
    });
    const json = await res.json();
    setMsg(json.ok ? `Transfer ${json.data.transferCode} posted atomically!` : json.message);
    if (json.ok) load();
  }

  return (
    <AppShell
      title="Batch Inventory & Immutable Stock Ledger"
      subtitle="FEFO ordered • Quarantine/recall enforced • Every change creates an append-only ledger movement"
    >
      {msg && <div className="mb-4 rounded-lg bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-semibold text-emerald-brand">{msg}</div>}

      {data && (
        <div className="space-y-5">
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="Active Batches" value={data.summary.totalBatches} tone="navy" />
            <KpiCard title="Expiring ≤ 60d" value={data.summary.expiringCount} tone={data.summary.expiringCount > 0 ? "amber" : "emerald"} />
            <KpiCard title="Recalled / Quarantine" value={data.summary.recalledCount} tone={data.summary.recalledCount > 0 ? "rose" : "emerald"} />
            <KpiCard title="Sellable Cost Value" value={formatInr(data.summary.inventoryCostValueInr)} tone="emerald" />
          </div>

          <div className="flex gap-2">
            <button onClick={() => setTab("batches")} className={tab === "batches" ? "btn-navy text-xs py-2" : "btn-secondary text-xs py-2"}>Batches (FEFO)</button>
            <button onClick={() => setTab("ledger")} className={tab === "ledger" ? "btn-navy text-xs py-2" : "btn-secondary text-xs py-2"}>Stock Ledger ({data.ledger.length})</button>
          </div>

          {tab === "batches" ? (
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Product / Outlet</th>
                    <th className="th">Batch / Rack</th>
                    <th className="th">Expiry</th>
                    <th className="th">On-Hand / Resv</th>
                    <th className="th">Status</th>
                    <th className="th">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.batches.map((b) => (
                    <tr key={b.id}>
                      <td className="td">
                        <div className="text-xs font-bold text-navy">{b.product.name}</div>
                        <div className="text-[10px] text-slate-500">{b.outlet.outletCode} • {b.product.sku}</div>
                      </td>
                      <td className="td font-mono text-xs">{b.batchNumber}<div className="text-[10px] text-slate-400">Bin: {b.rackBin}</div></td>
                      <td className="td text-xs font-semibold">{formatDate(b.expiryDate)}</td>
                      <td className="td text-xs font-bold">{b.onHandQty} <span className="text-slate-400 font-normal">/ {b.reservedQty} resv</span></td>
                      <td className="td"><StatusBadge status={b.status} /></td>
                      <td className="td">
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => adjustBatch(b.id, "COUNT_ADJUSTMENT")} className="text-[10px] font-bold px-2 py-1 rounded bg-slate-100 hover:bg-slate-200">Adjust</button>
                          <button onClick={() => transferBatch(b)} className="text-[10px] font-bold px-2 py-1 rounded bg-sky-50 text-sky-800 inline-flex items-center gap-1"><ArrowRightLeft className="h-3 w-3" />Transfer</button>
                          {b.status === "SELLABLE" && (
                            <button onClick={() => adjustBatch(b.id, "RECALL_HOLD")} className="text-[10px] font-bold px-2 py-1 rounded bg-rose-50 text-rose-700 inline-flex items-center gap-1"><ShieldAlert className="h-3 w-3" />Recall Hold</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Time</th>
                    <th className="th">Event</th>
                    <th className="th">Product / Batch</th>
                    <th className="th">Delta</th>
                    <th className="th">Bal After</th>
                    <th className="th">Ref / Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {data.ledger.map((l) => (
                    <tr key={l.id}>
                      <td className="td text-[11px] whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                      <td className="td"><span className="font-mono text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded">{l.eventType}</span></td>
                      <td className="td text-xs"><strong>{l.product.name}</strong><div className="text-[10px] text-slate-400">{l.batch.batchNumber} • {l.outlet.outletCode}</div></td>
                      <td className={`td text-xs font-bold ${l.quantityDelta > 0 ? "text-emerald-brand" : l.quantityDelta < 0 ? "text-rose-600" : "text-slate-500"}`}>
                        {l.quantityDelta > 0 ? `+${l.quantityDelta}` : l.quantityDelta}
                      </td>
                      <td className="td text-xs font-bold">{l.balanceAfter}</td>
                      <td className="td text-[11px]"><span className="font-mono font-bold text-navy">{l.sourceRef}</span> — {l.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
