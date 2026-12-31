"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bot, CheckCircle2, Clock, MapPin, Package, QrCode, Search, Truck, Warehouse } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface DarkStoreData {
  darkStores: Array<{ id: string; outletCode: string; name: string; city: string; pincode: string; status: string; isOpen: boolean }>;
  pickQueue: Array<{ id: string; reference: string; status: string; totalAmount: number; etaRange: string | null }>;
  slaMetrics: { targetPickPackSec: number; targetDispatchTimerMin: number; geofenceRadiusKm: number; duplicateLabelGuard: boolean; softInventoryLockSec: number };
}

export default function DarkStorePage() {
  const [data, setData] = useState<DarkStoreData | null>(null);
  const [etaForm, setEtaForm] = useState({ distanceKm: 1.4, busyPickers: 2, idleRiders: 4, isRaining: false });
  const [etaResult, setEtaResult] = useState<{ windowLabel: string; inGeofence: boolean; breakdown: Record<string, number> } | null>(null);
  const [reprintDigits, setReprintDigits] = useState("");
  const [printedRefs, setPrintedRefs] = useState<string[]>([]);
  const [labelMsg, setLabelMsg] = useState("");

  useEffect(() => {
    fetch("/api/v1/darkstore").then((r) => r.json()).then((j) => j.ok && setData(j.data)).catch(() => {});
  }, []);

  async function calcEta(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/darkstore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "CALCULATE_ETA", ...etaForm }),
    });
    const j = await res.json();
    if (j.ok) setEtaResult(j.data);
  }

  function printLabel(ref: string) {
    if (printedRefs.includes(ref)) {
      setLabelMsg(`DUPLICATE PRINT BLOCKED for ${ref}. Use Damaged-Label Recovery (last 4 digits) to reprint.`);
      return;
    }
    setPrintedRefs((prev) => [...prev, ref]);
    setLabelMsg(`Cropped packing label printed ONCE for ${ref} & logged in duplicate-print guard.`);
  }

  function recoverLabel() {
    const digits = reprintDigits.trim();
    if (!digits) {
      setLabelMsg("Enter the last 4 digits of the order reference to recover a damaged label.");
      return;
    }
    const match = data?.pickQueue.find((o) => o.reference.endsWith(digits));
    setLabelMsg(
      match
        ? `Damaged label recovered & reprinted for ${match.reference} (audit-logged).`
        : `No active order ending in "${digits}".`
    );
  }

  return (
    <AppShell
      title="10-Min Quick-Commerce Dark-Store & Dispatch OS"
      subtitle="Geofence routing • Soft stock lock • Dynamic ML ETA • <2 min Pick-Pack SLA • Duplicate-Label Guard • Robotics Bay"
      actions={
        <div className="flex gap-2">
          <Link href="/verify-batch" className="btn-secondary py-2 text-xs"><QrCode className="h-3.5 w-3.5" /> Anti-Counterfeit QR</Link>
          <Link href="/robotics" className="btn-primary py-2 text-xs"><Bot className="h-3.5 w-3.5" /> Tote Picker Bot</Link>
        </div>
      }
    >
      {labelMsg && (
        <div className="mb-4 rounded-xl border border-emerald-border bg-emerald-light px-4 py-2.5 text-xs font-bold text-emerald-brand">
          {labelMsg}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <KpiCard title="Pick-Pack SLA" value={`<${data.slaMetrics.targetPickPackSec}s`} sub="Shelf-path optimized" tone="emerald" icon={<Clock className="h-4 w-4" />} />
            <KpiCard title="Dispatch Target" value={`${data.slaMetrics.targetDispatchTimerMin} min`} sub="Estimate, not guarantee" tone="navy" icon={<Truck className="h-4 w-4" />} />
            <KpiCard title="Geofence Radius" value={`${data.slaMetrics.geofenceRadiusKm} km`} sub="App-open zone match" tone="amber" icon={<MapPin className="h-4 w-4" />} />
            <KpiCard title="Soft Stock Lock" value={`${Math.round(data.slaMetrics.softInventoryLockSec / 60)} min`} sub="Prevents oversell" tone="emerald" icon={<Package className="h-4 w-4" />} />
            <KpiCard title="Dark Stores" value={data.darkStores.length} sub="Live pilot hubs" tone="navy" icon={<Warehouse className="h-4 w-4" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Dynamic ML ETA Simulator */}
            <form onSubmit={calcEta} className="lg:col-span-5 glass-3d p-5 space-y-3 text-xs">
              <h2 className="text-sm font-extrabold text-navy">Dynamic ETA Model (Supply + Distance + Weather)</h2>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Distance (km)</label><input type="number" step="0.1" className="input text-xs" value={etaForm.distanceKm} onChange={(e) => setEtaForm({ ...etaForm, distanceKm: Number(e.target.value) })} /></div>
                <div><label className="label">Busy Pickers</label><input type="number" className="input text-xs" value={etaForm.busyPickers} onChange={(e) => setEtaForm({ ...etaForm, busyPickers: Number(e.target.value) })} /></div>
                <div><label className="label">Idle Riders</label><input type="number" className="input text-xs" value={etaForm.idleRiders} onChange={(e) => setEtaForm({ ...etaForm, idleRiders: Number(e.target.value) })} /></div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 font-bold text-navy cursor-pointer">
                    <input type="checkbox" checked={etaForm.isRaining} onChange={(e) => setEtaForm({ ...etaForm, isRaining: e.target.checked })} />
                    Heavy Rain Penalty
                  </label>
                </div>
              </div>
              <button type="submit" className="btn-primary w-full text-xs">Compute Dynamic ETA</button>
              {etaResult && (
                <div className="rounded-xl bg-emerald-light border border-emerald-border p-3 space-y-1">
                  <div className="text-sm font-extrabold text-emerald-brand">{etaResult.windowLabel}</div>
                  <div className="text-[11px] text-navy">
                    Pick/Pack: {etaResult.breakdown.pickPackMin}m • Rider Wait: {etaResult.breakdown.riderWaitMin}m • Travel: {etaResult.breakdown.travelMin}m
                  </div>
                  <div className="text-[10px] font-bold">{etaResult.inGeofence ? "✓ Within 2 km priority geofence" : "Outside 2 km — standard hub routing"}</div>
                </div>
              )}
            </form>

            {/* Label Guard & Queue */}
            <div className="lg:col-span-7 glass-3d p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-navy">Pick &amp; Pack Queue + Duplicate-Label Guard</h2>
                <div className="flex items-center gap-1.5">
                  <input
                    className="input text-xs w-28 font-mono"
                    placeholder="Last 4 digits"
                    value={reprintDigits}
                    onChange={(e) => setReprintDigits(e.target.value)}
                  />
                  <button onClick={recoverLabel} className="btn-secondary py-1.5 px-2.5 text-[10px]">
                    <Search className="h-3 w-3" /> Reprint
                  </button>
                </div>
              </div>
              <div className="table-wrap">
                <table className="w-full">
                  <thead>
                    <tr><th className="th">Order Ref</th><th className="th">Status</th><th className="th">Value</th><th className="th">Label Action</th></tr>
                  </thead>
                  <tbody>
                    {data.pickQueue.map((o) => {
                      const printed = printedRefs.includes(o.reference);
                      return (
                        <tr key={o.id}>
                          <td className="td text-xs font-mono font-bold text-navy">{o.reference}</td>
                          <td className="td"><StatusBadge status={o.status} /></td>
                          <td className="td text-xs font-bold">{formatInr(o.totalAmount)}</td>
                          <td className="td">
                            <button onClick={() => printLabel(o.reference)} className={printed ? "btn-secondary py-1 px-2 text-[10px]" : "btn-primary py-1 px-2 text-[10px]"}>
                              {printed ? <><CheckCircle2 className="h-3 w-3" /> Printed (Guard ON)</> : "Print 1-Tap Label"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
