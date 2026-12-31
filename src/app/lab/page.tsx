"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bot, CheckCircle2, FlaskConical, Plus, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface LabOrder {
  id: string;
  orderCode: string;
  barcode: string;
  patientName: string;
  testName: string;
  category: string;
  collectionMode: string;
  status: string;
  authorizedBy: string | null;
  feeInr: number;
  whatsappDelivered: boolean;
}

export default function LabPortalPage() {
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({ patientName: "", testName: "CBC + ESR Complete Panel", category: "PATHOLOGY", collectionMode: "HOME_PICKUP", feeInr: 550 });

  async function load() {
    const res = await fetch("/api/v1/hospital");
    const j = await res.json();
    if (j.ok) setOrders(j.data.labOrders || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function createOrder(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/hospital", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "CREATE_LAB_ORDER", ...form }),
    });
    const j = await res.json();
    setMsg(j.ok ? `Lab sample booked with barcode ${j.data.barcode}.` : j.message || "Sign in required.");
    if (j.ok) {
      setForm({ ...form, patientName: "" });
      load();
    }
  }

  async function advance(id: string, status: string) {
    const res = await fetch("/api/v1/hospital", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "UPDATE_LAB_STATUS", id, status }),
    });
    const j = await res.json();
    setMsg(j.ok ? `Updated to ${status}` : j.message || "Authorised signatory required for RELEASED.");
    if (j.ok) load();
  }

  return (
    <AppShell
      title="Diagnostics & LIS Control Portal"
      subtitle="Barcode sample chain-of-custody • AMR tube transport • Authorised signatory release gate • WhatsApp PDF delivery"
      actions={<Link href="/robotics" className="btn-navy py-2 text-xs"><Bot className="h-3.5 w-3.5" /> Lab Sample AMR Bot</Link>}
    >
      {msg && <div className="mb-4 rounded-xl border border-emerald-border bg-emerald-light px-4 py-2.5 text-xs font-bold text-emerald-brand">{msg}</div>}

      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="Total Orders" value={orders.length} tone="navy" icon={<FlaskConical className="h-4 w-4" />} />
          <KpiCard title="Robot In-Transit" value={orders.filter((o) => o.status === "IN_TRANSIT_ROBOT").length} tone="amber" icon={<Bot className="h-4 w-4" />} />
          <KpiCard title="Awaiting Signatory" value={orders.filter((o) => o.status === "AWAITING_SIGNATORY").length} tone="rose" icon={<ShieldCheck className="h-4 w-4" />} />
          <KpiCard title="Released & Sent" value={orders.filter((o) => o.status === "RELEASED").length} tone="emerald" icon={<CheckCircle2 className="h-4 w-4" />} />
        </div>

        <form onSubmit={createOrder} className="glass-3d p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div><label className="label">Patient</label><input className="input text-xs" value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} required /></div>
          <div className="lg:col-span-2"><label className="label">Test Panel</label><input className="input text-xs" value={form.testName} onChange={(e) => setForm({ ...form, testName: e.target.value })} required /></div>
          <div>
            <label className="label">Collection</label>
            <select className="input text-xs" value={form.collectionMode} onChange={(e) => setForm({ ...form, collectionMode: e.target.value })}>
              <option value="HOME_PICKUP">Home Pickup</option>
              <option value="HOSPITAL_WARD">Hospital Ward (AMR)</option>
              <option value="CLINIC">Clinic Walk-In</option>
            </select>
          </div>
          <div><label className="label">Fee (INR)</label><input type="number" className="input text-xs" value={form.feeInr} onChange={(e) => setForm({ ...form, feeInr: Number(e.target.value) })} /></div>
          <button type="submit" className="btn-primary py-2.5 text-xs"><Plus className="h-3.5 w-3.5" /> Book Test</button>
        </form>

        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr><th className="th">Order / Barcode</th><th className="th">Patient &amp; Test</th><th className="th">Collection</th><th className="th">Status</th><th className="th">Authorised By</th><th className="th">Workflow</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="td text-xs font-mono font-bold text-navy">{o.orderCode}<div className="text-[10px] text-emerald-brand">{o.barcode}</div></td>
                  <td className="td text-xs"><strong>{o.testName}</strong><div className="text-[10px] text-slate-500">{o.patientName} • {formatInr(o.feeInr)}</div></td>
                  <td className="td text-xs">{o.collectionMode.replace(/_/g, " ")}</td>
                  <td className="td"><StatusBadge status={o.status} /></td>
                  <td className="td text-[11px]">{o.authorizedBy || "Pending signatory"}</td>
                  <td className="td">
                    <div className="flex flex-wrap gap-1.5">
                      {o.status === "BOOKED" && <button onClick={() => advance(o.id, "SAMPLE_COLLECTED")} className="btn-secondary py-1 px-2 text-[10px]">Collected</button>}
                      {o.status === "SAMPLE_COLLECTED" && <button onClick={() => advance(o.id, "IN_TRANSIT_ROBOT")} className="btn-navy py-1 px-2 text-[10px]">Send via AMR</button>}
                      {o.status === "IN_TRANSIT_ROBOT" && <button onClick={() => advance(o.id, "AWAITING_SIGNATORY")} className="btn-secondary py-1 px-2 text-[10px]">Mark QC Done</button>}
                      {o.status === "AWAITING_SIGNATORY" && <button onClick={() => advance(o.id, "RELEASED")} className="btn-primary py-1 px-2 text-[10px]">Sign &amp; Release</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
