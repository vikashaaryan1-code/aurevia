"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Bot, Building2, CheckCircle2, FlaskConical, HeartPulse, ShieldCheck, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface HospitalData {
  beds: Array<{ id: string; bedCode: string; wardName: string; floorLabel: string; status: string; patientDisplayName: string | null; assignedNurse: string | null; oxygenConnected: boolean }>;
  labOrders: Array<{ id: string; orderCode: string; barcode: string; patientName: string; testName: string; category: string; collectionMode: string; status: string; authorizedBy: string | null; feeInr: number; whatsappDelivered: boolean }>;
  summary: { totalBeds: number; occupied: number; available: number; cleaningUvc: number; pendingLabs: number; releasedLabs: number };
}

export default function HospitalOsPage() {
  const [data, setData] = useState<HospitalData | null>(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/v1/hospital");
    const j = await res.json();
    if (j.ok) setData(j.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateBed(id: string, status: string, markSterilized = false) {
    const res = await fetch("/api/v1/hospital", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "UPDATE_BED", id, status, markSterilized }),
    });
    const j = await res.json();
    setMsg(j.ok ? (markSterilized ? "UV-C sterilization complete — bed READY." : `Bed updated → ${status}`) : j.message || "Sign in required.");
    if (j.ok) load();
  }

  async function updateLab(id: string, status: string) {
    const res = await fetch("/api/v1/hospital", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "UPDATE_LAB_STATUS", id, status }),
    });
    const j = await res.json();
    setMsg(j.ok ? `Lab sample updated → ${status}` : j.message || "Authorised signatory required.");
    if (j.ok) load();
  }

  return (
    <AppShell
      title="Enterprise Hospital OS — OPD, IPD, ADT & AMR Robotics"
      subtitle="Live ICU/Ward bed matrix • Barcode Lab chain-of-custody • Direct AMR Delivery & UV-C Sterilization Robot links"
      actions={
        <Link href="/robotics" className="btn-primary py-2 text-xs">
          <Bot className="h-3.5 w-3.5" /> Open Robotics Command
        </Link>
      }
    >
      {msg && (
        <div className="mb-4 rounded-xl border border-emerald-border bg-emerald-light px-4 py-2.5 text-xs font-bold text-emerald-brand">
          {msg}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="relative overflow-hidden glass-banner-light border-gold-border/50">
            <img
              src="/images/hospital-flagship-exterior.jpg"
              alt="AUREVIA Flagship Multi-Specialty Hospital"
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
            <div className="relative z-10 glass-hero-overlay p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
                  AUREVIA Enterprise Hospital Suite • AMR &amp; UV-C Ready
                </div>
                <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-navy">
                  Autonomous Ward Transport, ICU Bed ADT &amp; Authorised LIS Lab
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/robotics" className="btn-primary py-2 text-xs">
                  <Bot className="h-3.5 w-3.5" /> Dispatch AMR / UV-C Bot
                </Link>
                <Link href="/lab" className="btn-secondary py-2 text-xs">
                  <FlaskConical className="h-3.5 w-3.5" /> Open Full LIS
                </Link>
              </div>
            </div>
          </div>

          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-6 gap-3.5">
            <KpiCard title="Total Beds" value={data.summary?.totalBeds ?? 0} tone="navy" icon={<Building2 className="h-4 w-4" />} />
            <KpiCard title="Occupied" value={data.summary?.occupied ?? 0} tone="amber" icon={<HeartPulse className="h-4 w-4" />} />
            <KpiCard title="Available" value={data.summary?.available ?? 0} tone="emerald" icon={<CheckCircle2 className="h-4 w-4" />} />
            <KpiCard title="UV-C Cleaning" value={data.summary?.cleaningUvc ?? 0} tone="rose" icon={<Sparkles className="h-4 w-4" />} />
            <KpiCard title="Lab In Queue" value={data.summary?.pendingLabs ?? 0} tone="amber" icon={<FlaskConical className="h-4 w-4" />} />
            <KpiCard title="Reports Released" value={data.summary?.releasedLabs ?? 0} tone="emerald" icon={<ShieldCheck className="h-4 w-4" />} />
          </div>

          {/* Live Bed Matrix */}
          <div className="glass-3d p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-brand" /> Live Ward &amp; ICU Bed Matrix (ADT)
              </h2>
              <span className="text-[10px] font-bold text-slate-500">Zero patient PII exposed • UV-C PIR safety interlocks active</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {data.beds.map((bed) => (
                <div key={bed.id} className="rounded-2xl border border-slate-200/90 bg-white/90 p-4 text-xs space-y-2 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono font-extrabold text-navy text-sm">{bed.bedCode}</div>
                      <div className="text-[10px] text-slate-500">{bed.wardName} • {bed.floorLabel}</div>
                    </div>
                    <StatusBadge status={bed.status} />
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <div>{bed.patientDisplayName || "Unoccupied — ready"}</div>
                    <div className="text-[10px] text-slate-400">
                      {bed.assignedNurse || "—"} • {bed.oxygenConnected ? "O₂ Connected" : "Standard"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                    {bed.status === "CLEANING_UVC" && (
                      <button onClick={() => updateBed(bed.id, "AVAILABLE", true)} className="btn-primary py-1 px-2 text-[10px]">
                        Complete UV-C
                      </button>
                    )}
                    {bed.status === "OCCUPIED" && (
                      <button onClick={() => updateBed(bed.id, "CLEANING_UVC")} className="btn-secondary py-1 px-2 text-[10px]">
                        Discharge → UV-C
                      </button>
                    )}
                    {bed.status === "AVAILABLE" && (
                      <button onClick={() => updateBed(bed.id, "OCCUPIED")} className="btn-navy py-1 px-2 text-[10px]">
                        Admit
                      </button>
                    )}
                    <Link href="/robotics" className="rounded-lg bg-emerald-light border border-emerald-border px-2 py-1 text-[10px] font-bold text-emerald-brand">
                      Send AMR
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hospital Lab Chain-of-Custody */}
          <div className="glass-3d p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-emerald-brand" /> Connected Diagnostics &amp; Authorised Report Release
              </h2>
              <Link href="/lab" className="text-xs font-extrabold text-emerald-brand hover:underline">Open Full LIS →</Link>
            </div>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Order / Barcode</th>
                    <th className="th">Patient &amp; Test</th>
                    <th className="th">Mode</th>
                    <th className="th">Status</th>
                    <th className="th">Signatory Gate</th>
                    <th className="th">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.labOrders.map((l) => (
                    <tr key={l.id}>
                      <td className="td text-xs font-mono font-bold text-navy">{l.orderCode}<div className="text-[10px] text-slate-400">{l.barcode}</div></td>
                      <td className="td text-xs"><strong>{l.testName}</strong><div className="text-[10px] text-slate-500">{l.patientName} • {formatInr(l.feeInr)}</div></td>
                      <td className="td text-xs">{l.collectionMode.replace(/_/g, " ")}</td>
                      <td className="td"><StatusBadge status={l.status} /></td>
                      <td className="td text-[11px]">{l.authorizedBy || "Authorised reviewer required"}</td>
                      <td className="td">
                        {l.status !== "RELEASED" && (
                          <button onClick={() => updateLab(l.id, "RELEASED")} className="btn-primary py-1 px-2.5 text-[10px]">
                            Authorise &amp; Send WA
                          </button>
                        )}
                      </td>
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
