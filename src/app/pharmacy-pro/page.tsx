"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  Calculator,
  CheckCircle2,
  Download,
  Package,
  QrCode,
  ShieldAlert,
  Snowflake,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDate, formatDateTime, formatInr } from "@/lib/constants";

interface ExpiryBatch {
  id: string;
  batchNumber: string;
  onHandQty: number;
  purchaseCost: number;
  expiryDate: string;
  product: { name: string; sku: string; manufacturer: string };
}

interface PharmacyProData {
  refills: Array<{ id: string; customerName: string; customerPhone: string; medicineName: string; frequencyLabel: string; courseDays: number; lastBillAmountInr: number; nextDueDate: string; status: string }>;
  khata: Array<{ id: string; partyName: string; partyType: string; routeName: string; rateSlab: string; billRef: string; amountDueInr: number; creditDays: number; dueDate: string; status: string }>;
  ageing: { overdue: number; d0_30: number; d31_60: number; d61_90: number };
  coldChain: Array<{ id: string; unitName: string; tempCelsius: number; status: string; source: string; recordedAt: string }>;
  recalls: Array<{ id: string; recallCode: string; productName: string; batchNumber: string; reason: string; affectedCount: number; status: string }>;
  expiryBuckets: { d30: ExpiryBatch[]; d60: ExpiryBatch[]; d90: ExpiryBatch[]; d180: ExpiryBatch[] };
  stockAtRiskInr: number;
  gstExport: {
    period: string;
    gstr1Summary: { b2cCount: number; taxableValueInr: number; igstInr: number; cgstInr: number; sgstInr: number; hsnDefault: string };
    gstr3bSummary: { outwardTaxableSupplies: number; totalTaxPayable: number; note: string };
  };
  distributorDepts: Array<{ dept: string; count: number; agents: string[]; desc: string }>;
}

const SLAB_DISCOUNT: Record<string, number> = { A: 0.0, B: 0.06, C: 0.12, W: 0.24 };

export default function PharmacyProPage() {
  const [data, setData] = useState<PharmacyProData | null>(null);
  const [tab, setTab] = useState<"refills" | "wholesale" | "expiry" | "coldchain" | "gst" | "agents">("refills");
  const [msg, setMsg] = useState("");

  // Interactive Strip vs Tab + Party Rate + 10+1 Scheme Calculator
  const [calcUnit, setCalcUnit] = useState<"STRIP" | "TAB">("STRIP");
  const [calcQty, setCalcQty] = useState(10);
  const [calcMrp, setCalcMrp] = useState(155);
  const [calcTabsPerStrip, setCalcTabsPerStrip] = useState(10);
  const [calcSlab, setCalcSlab] = useState<"A" | "B" | "C" | "W">("W");

  const [tempForm, setTempForm] = useState({ unitName: "Fridge-01 (Insulin)", tempCelsius: 4.3 });
  const [refillForm, setRefillForm] = useState({ customerName: "", medicineName: "", frequencyLabel: "1 tab daily", courseDays: 30 });

  async function load() {
    const res = await fetch("/api/v1/pharmacy-ops");
    const j = await res.json();
    if (j.ok) setData(j.data);
  }

  useEffect(() => {
    load();
  }, []);

  const unitPrice = calcUnit === "STRIP" ? calcMrp : calcMrp / Math.max(1, calcTabsPerStrip);
  const slabRate = Number((unitPrice * (1 - SLAB_DISCOUNT[calcSlab])).toFixed(2));
  const freeQty = calcUnit === "STRIP" && calcQty >= 10 ? Math.floor(calcQty / 10) : 0;
  const lineTotal = Number((slabRate * calcQty).toFixed(2));

  function downloadJson(name: string, payload: unknown) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    setMsg(`Downloaded ${name} for CA verification.`);
  }

  async function postOps(payload: Record<string, unknown>, okText: string) {
    const res = await fetch("/api/v1/pharmacy-ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const j = await res.json();
    setMsg(j.ok ? okText : j.message || "Sign in required for mutations.");
    if (j.ok) load();
  }

  return (
    <AppShell
      title="Pharmacy Pro, Wholesale & 63-Agent Distributor OS"
      subtitle="Strip/Tab POS • Party Rates A/B/C/W • 10+1 Schemes • 30/60/90/180 Expiry • Khata Ageing • Cold-Chain • GSTR-1/3B JSON"
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href="/compliance-public" className="btn-secondary py-2 text-xs">Public Store QR</Link>
          <Link href="/verify-batch" className="btn-secondary py-2 text-xs"><QrCode className="h-3.5 w-3.5" /> Batch QR Check</Link>
          <Link href="/robotics" className="btn-primary py-2 text-xs"><Bot className="h-3.5 w-3.5" /> AS/RS &amp; Cold Bot</Link>
        </div>
      }
    >
      {msg && (
        <div className="mb-4 rounded-xl border border-emerald-border bg-emerald-light px-4 py-2.5 text-xs font-bold text-emerald-brand">
          {msg}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-6 gap-3.5">
            <KpiCard title="Refills Due" value={data.refills.length} sub="Doctor decides" tone="emerald" />
            <KpiCard title="Overdue Khata" value={formatInr(data.ageing.overdue)} sub="Credit ageing" tone={data.ageing.overdue > 0 ? "rose" : "emerald"} icon={<Wallet className="h-4 w-4" />} />
            <KpiCard title="Stock at Risk (60d)" value={formatInr(data.stockAtRiskInr)} sub="FEFO priority" tone="amber" icon={<AlertTriangle className="h-4 w-4" />} />
            <KpiCard title="Active Recalls" value={data.recalls.filter((r) => r.status === "HOLD_ACTIVE").length} sub="Batch hold" tone="rose" icon={<ShieldAlert className="h-4 w-4" />} />
            <KpiCard title="Cold-Chain Checks" value={data.coldChain.length} sub="2–8°C SLA" tone="navy" icon={<Snowflake className="h-4 w-4" />} />
            <KpiCard title="Distributor AI" value="63" sub="7 agent depts" tone="emerald" icon={<Bot className="h-4 w-4" />} />
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "refills", label: "Chronic Refill Card" },
              { id: "wholesale", label: "Wholesale A/B/C/W, 10+1 & Khata" },
              { id: "expiry", label: "30/60/90/180 Expiry Buckets" },
              { id: "coldchain", label: "Cold-Chain 2–8°C & Recalls" },
              { id: "gst", label: "GSTR-1 & GSTR-3B JSON Export" },
              { id: "agents", label: "63 Distributor AI Agents" },
            ].map((t) => (
              <button key={t.id} onClick={() => setTab(t.id as typeof tab)} className={tab === t.id ? "btn-navy py-2 text-xs" : "btn-secondary py-2 text-xs"}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === "refills" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                <strong>Safety Notice (RefillDesk Standard):</strong> <strong>ONLY A REMINDER — DOCTOR DECIDES.</strong> Refill reminders never substitute medical review or dispense Schedule H/H1/X without a valid prescription.
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  postOps({ kind: "ADD_REFILL", ...refillForm }, "Chronic refill card added.");
                }}
                className="glass-3d p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
              >
                <div><label className="label">Patient</label><input className="input text-xs" value={refillForm.customerName} onChange={(e) => setRefillForm({ ...refillForm, customerName: e.target.value })} required /></div>
                <div><label className="label">Medicine</label><input className="input text-xs" value={refillForm.medicineName} onChange={(e) => setRefillForm({ ...refillForm, medicineName: e.target.value })} required /></div>
                <div><label className="label">Frequency</label><input className="input text-xs" value={refillForm.frequencyLabel} onChange={(e) => setRefillForm({ ...refillForm, frequencyLabel: e.target.value })} /></div>
                <div><label className="label">Course Days</label><input type="number" className="input text-xs" value={refillForm.courseDays} onChange={(e) => setRefillForm({ ...refillForm, courseDays: Number(e.target.value) })} /></div>
                <button type="submit" className="btn-primary py-2.5 text-xs">Save Card</button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.refills.map((r) => (
                  <div key={r.id} className="glass-3d p-4 text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-navy text-sm">{r.customerName}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <div className="font-bold text-emerald-brand">{r.medicineName}</div>
                    <div className="text-slate-600">{r.frequencyLabel} • {r.courseDays}d course</div>
                    <div className="text-[11px] text-slate-500">Next Refill: <strong>{formatDate(r.nextDueDate)}</strong> • Last bill: {formatInr(r.lastBillAmountInr)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "wholesale" && (
            <div className="space-y-5">
              {/* Interactive Strip/Tab + Party Rate + 10+1 Scheme Calculator */}
              <div className="glass-3d p-5 space-y-4">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-emerald-brand" /> Strip / Loose Tab + Party Rate (A/B/C/W) + Auto 10+1 Scheme
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div>
                    <label className="label">Sell Unit</label>
                    <select className="input text-xs" value={calcUnit} onChange={(e) => setCalcUnit(e.target.value as "STRIP" | "TAB")}>
                      <option value="STRIP">Full Strip</option>
                      <option value="TAB">Loose Tablet</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Party Slab</label>
                    <select className="input text-xs" value={calcSlab} onChange={(e) => setCalcSlab(e.target.value as "A" | "B" | "C" | "W")}>
                      <option value="A">Rate A (0%)</option>
                      <option value="B">Rate B (6%)</option>
                      <option value="C">Rate C (12%)</option>
                      <option value="W">Rate W (24%)</option>
                    </select>
                  </div>
                  <div><label className="label">MRP (Strip ₹)</label><input type="number" className="input text-xs" value={calcMrp} onChange={(e) => setCalcMrp(Number(e.target.value))} /></div>
                  <div><label className="label">Qty</label><input type="number" className="input text-xs" value={calcQty} onChange={(e) => setCalcQty(Math.max(1, Number(e.target.value)))} /></div>
                  <div><label className="label">Tabs / Strip</label><input type="number" className="input text-xs" value={calcTabsPerStrip} onChange={(e) => setCalcTabsPerStrip(Math.max(1, Number(e.target.value)))} /></div>
                </div>
                <div className="rounded-xl bg-emerald-light/80 border border-emerald-border p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <strong>Computed Rate ({calcSlab}):</strong> {formatInr(slabRate)} / {calcUnit}
                    {freeQty > 0 && (
                      <span className="ml-3 rounded-full bg-gold-soft border border-gold-border px-2.5 py-0.5 font-extrabold text-gold-dark">
                        +{freeQty} FREE (Scheme 10+1)
                      </span>
                    )}
                  </div>
                  <div className="text-lg font-extrabold text-navy">Total: {formatInr(lineTotal)}</div>
                </div>
              </div>

              {/* Ageing Summary */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <KpiCard title="Overdue" value={formatInr(data.ageing.overdue)} tone="rose" />
                <KpiCard title="0–30 Days" value={formatInr(data.ageing.d0_30)} tone="amber" />
                <KpiCard title="31–60 Days" value={formatInr(data.ageing.d31_60)} tone="navy" />
                <KpiCard title="61–90 Days" value={formatInr(data.ageing.d61_90)} tone="emerald" />
              </div>

              <div className="table-wrap">
                <table className="w-full">
                  <thead>
                    <tr><th className="th">Party / Route</th><th className="th">Bill / Slab</th><th className="th">Credit / Due</th><th className="th">Amount</th><th className="th">Status</th><th className="th">Action</th></tr>
                  </thead>
                  <tbody>
                    {data.khata.map((k) => (
                      <tr key={k.id}>
                        <td className="td text-xs font-bold text-navy">{k.partyName}<div className="text-[10px] font-normal text-slate-500">{k.partyType} • {k.routeName}</div></td>
                        <td className="td text-xs font-mono">{k.billRef}<div className="text-[10px] text-emerald-brand font-bold">Slab {k.rateSlab}</div></td>
                        <td className="td text-xs">{k.creditDays}d • {formatDate(k.dueDate)}</td>
                        <td className="td text-xs font-extrabold">{formatInr(k.amountDueInr)}</td>
                        <td className="td"><StatusBadge status={k.status} /></td>
                        <td className="td">
                          {k.status !== "SETTLED" && (
                            <button onClick={() => postOps({ kind: "SETTLE_KHATA", id: k.id }, "Khata entry settled.")} className="btn-primary py-1 px-2.5 text-[10px]">
                              Mark Paid
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "expiry" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { key: "d30", title: "≤ 30 Days (Urgent)", items: data.expiryBuckets.d30, tone: "border-rose-200 bg-rose-50/70" },
                { key: "d60", title: "31–60 Days", items: data.expiryBuckets.d60, tone: "border-amber-200 bg-amber-50/70" },
                { key: "d90", title: "61–90 Days", items: data.expiryBuckets.d90, tone: "border-sky-200 bg-sky-50/70" },
                { key: "d180", title: "91–180 Days", items: data.expiryBuckets.d180, tone: "border-emerald-border bg-emerald-light/40" },
              ].map((b) => (
                <div key={b.key} className={`rounded-2xl border p-4 space-y-2.5 text-xs ${b.tone}`}>
                  <div className="font-extrabold text-navy flex items-center justify-between">
                    <span>{b.title}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold">{b.items.length}</span>
                  </div>
                  {b.items.length === 0 ? (
                    <p className="text-[11px] text-slate-500">No batches in this window.</p>
                  ) : (
                    b.items.map((item) => (
                      <div key={item.id} className="rounded-xl bg-white/90 border border-white p-2.5 shadow-sm">
                        <div className="font-bold text-navy">{item.product.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">Batch {item.batchNumber} • Qty {item.onHandQty}</div>
                        <div className="text-[10px] font-bold text-rose-700">Exp: {formatDate(item.expiryDate)}</div>
                      </div>
                    ))
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === "coldchain" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="glass-3d p-5 space-y-4">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-2"><Snowflake className="h-4 w-4 text-sky-600" /> Cold-Chain 2–8°C Log (5-Min Bot Ready)</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    postOps({ kind: "LOG_FRIDGE_TEMP", ...tempForm }, "Temperature log recorded.");
                  }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end"
                >
                  <div><label className="label">Fridge / Van</label><input className="input text-xs" value={tempForm.unitName} onChange={(e) => setTempForm({ ...tempForm, unitName: e.target.value })} /></div>
                  <div><label className="label">Temp °C</label><input type="number" step="0.1" className="input text-xs" value={tempForm.tempCelsius} onChange={(e) => setTempForm({ ...tempForm, tempCelsius: Number(e.target.value) })} /></div>
                  <button type="submit" className="btn-primary py-2 text-xs">Log Reading</button>
                </form>
                <div className="space-y-2">
                  {data.coldChain.map((c) => (
                    <div key={c.id} className="rounded-xl border border-slate-200 bg-white/90 p-3 text-xs flex justify-between items-center">
                      <div>
                        <div className="font-bold text-navy">{c.unitName}</div>
                        <div className="text-[10px] text-slate-400">{c.source} • {formatDateTime(c.recordedAt)}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-navy">{c.tempCelsius}°C</span>
                        <StatusBadge status={c.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-3d p-5 space-y-3">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-2"><Package className="h-4 w-4 text-rose-600" /> Active Batch Recalls &amp; Custody Hold</h2>
                {data.recalls.map((r) => (
                  <div key={r.id} className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-rose-800">{r.recallCode} • Batch {r.batchNumber}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <div className="font-extrabold text-navy">{r.productName}</div>
                    <p className="text-slate-700">{r.reason}</p>
                    <div className="text-[10px] font-bold text-rose-700">Affected Outlets/Orders: {r.affectedCount}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "gst" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="glass-3d p-6 space-y-3 text-xs">
                <h2 className="text-base font-extrabold text-navy">GSTR-1 JSON Export (B2C + HSN 3004)</h2>
                <pre className="rounded-xl bg-slate-50 border border-slate-200 p-3 font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(data.gstExport.gstr1Summary, null, 2)}
                </pre>
                <button
                  onClick={() => downloadJson(`GSTR1-${data.gstExport.period}.json`, data.gstExport.gstr1Summary)}
                  className="btn-primary text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Download GSTR-1 JSON
                </button>
              </div>
              <div className="glass-3d p-6 space-y-3 text-xs">
                <h2 className="text-base font-extrabold text-navy">GSTR-3B Summary JSON (CA Ready)</h2>
                <pre className="rounded-xl bg-slate-50 border border-slate-200 p-3 font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(data.gstExport.gstr3bSummary, null, 2)}
                </pre>
                <button
                  onClick={() => downloadJson(`GSTR3B-${data.gstExport.period}.json`, data.gstExport.gstr3bSummary)}
                  className="btn-navy text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Download GSTR-3B JSON
                </button>
              </div>
            </div>
          )}

          {tab === "agents" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.distributorDepts.map((d) => (
                <div key={d.dept} className="glass-3d p-5 text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-extrabold text-navy text-sm">{d.dept}</span>
                    <span className="rounded-full bg-emerald-light border border-emerald-border px-2.5 py-0.5 font-extrabold text-emerald-brand">
                      {d.count} agents
                    </span>
                  </div>
                  <p className="text-slate-600">{d.desc}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {d.agents.map((a) => (
                      <span key={a} className="inline-flex items-center gap-1 rounded bg-white border border-slate-200 px-2 py-0.5 font-mono text-[10px]">
                        <CheckCircle2 className="h-3 w-3 text-emerald-brand" /> {a}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
