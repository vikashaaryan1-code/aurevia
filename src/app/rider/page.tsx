"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, MapPin, Package, Power, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface RiderData {
  rider: {
    id: string;
    riderCode: string;
    name: string;
    vehicleType: string;
    vehicleNumber?: string;
    licenceStatus: string;
    isOnShift: boolean;
    codCashInHand: number;
    safetyScore: number;
    outlet: { name: string; outletCode: string; address: string };
    assets: Array<{ id: string; assetType: string; serialNumber: string; size?: string; condition: string }>;
    incidents: Array<{ id: string; category: string; description: string; status: string }>;
  };
  jobs: Array<{
    id: string;
    status: string;
    maskedCustomerName: string;
    maskedPhone: string;
    deliveryZone: string;
    addressSummary: string;
    deliveryOtp: string;
    pickupScanCode?: string;
    codAmountToCollect: number;
    order: { reference: string; totalAmount: number; paymentMethod: string; items: Array<{ productName: string; quantity: number }> };
  }>;
}

export default function RiderPage() {
  const [data, setData] = useState<RiderData | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [otpInput, setOtpInput] = useState<Record<string, string>>({});

  async function load() {
    const res = await fetch("/api/v1/rider");
    const json = await res.json();
    if (json.ok) setData(json.data);
    else setMsg({ text: json.message || "Sign in as Delivery Rider to view assignments.", ok: false });
  }

  useEffect(() => {
    load();
  }, []);

  async function act(payload: Record<string, unknown>) {
    setMsg(null);
    const res = await fetch("/api/v1/rider", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setMsg({ text: json.ok ? `Action ${String(payload.kind)} completed.` : json.message, ok: json.ok });
    if (json.ok) load();
  }

  return (
    <AppShell
      title="Dedicated Rider Portal"
      subtitle="Mobile-first delivery execution • Masked customer contact • One-time OTP proof • Zero prescription exposure"
    >
      {msg && (
        <div className={`mb-4 rounded-lg border px-4 py-2.5 text-xs font-semibold ${msg.ok ? "bg-emerald-light border-emerald-border text-emerald-brand" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {msg.text}
        </div>
      )}

      {data && (
        <div className="space-y-5">
          {/* Rider Identity & QR Badge (Light Crystal 3D Glass) */}
          <div className="glass-banner-light p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-brand">
                Unique Rider Identity • {data.rider.riderCode}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy">{data.rider.name}</h2>
              <p className="text-xs text-slate-600 font-medium">
                {data.rider.outlet.name} • {data.rider.vehicleType} ({data.rider.vehicleNumber || "—"}) • Licence: {data.rider.licenceStatus}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs">
                <span className="rounded-xl bg-white/90 border border-emerald-border px-2.5 py-1 font-extrabold text-navy shadow-sm">COD Cash: {formatInr(data.rider.codCashInHand)}</span>
                {data.rider.codCashInHand > 0 && (
                  <button
                    onClick={() => act({ kind: "SETTLE_COD", riderId: data.rider.id, reason: "End-of-shift cash handover" })}
                    className="btn-secondary py-1 px-2.5 text-[11px]"
                  >
                    Settle COD Handover
                  </button>
                )}
                <button
                  onClick={() => act({ kind: "TOGGLE_SHIFT", isOnShift: !data.rider.isOnShift })}
                  className={data.rider.isOnShift ? "btn-primary py-1.5 px-3 text-xs" : "btn-gold py-1.5 px-3 text-xs"}
                >
                  <Power className="h-3.5 w-3.5" />
                  {data.rider.isOnShift ? "On Shift (Tap to End)" : "Off Shift (Tap to Start)"}
                </button>
              </div>
            </div>
            <div className="bg-white p-1.5 rounded-xl border border-emerald-border shadow-md">
              <img
                src={`/api/v1/qr?data=${encodeURIComponent(`RIDER:${data.rider.riderCode}`)}`}
                alt="Rider QR Badge"
                className="h-20 w-20"
              />
            </div>
          </div>

          {/* Delivery Jobs */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-navy">Assigned & Available Deliveries ({data.jobs.length})</h3>
            {data.jobs.map((job) => (
              <div key={job.id} className="glass-3d p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs font-bold text-emerald-brand">{job.order.reference}</div>
                    <div className="text-sm font-extrabold text-navy">
                      {job.maskedCustomerName} <span className="text-xs font-normal text-slate-500">({job.maskedPhone} — masked)</span>
                    </div>
                    <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 text-emerald-brand" /> {job.addressSummary}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={job.status} />
                    {job.codAmountToCollect > 0 && (
                      <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                        Collect COD: {formatInr(job.codAmountToCollect)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 border p-2.5 text-xs text-slate-600">
                  <strong>Sealed Bag Contents (non-clinical count):</strong> {job.order.items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}
                  {job.pickupScanCode && <span className="ml-2 font-mono text-navy">Seal: {job.pickupScanCode}</span>}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(job.status === "UNASSIGNED" || job.status === "OFFERED") && (
                    <>
                      <button onClick={() => act({ kind: "ACCEPT", jobId: job.id })} className="btn-primary py-2 text-xs">Accept Job</button>
                      <button onClick={() => act({ kind: "DECLINE", jobId: job.id, reason: "Safety/workload decline" })} className="btn-secondary py-2 text-xs">Decline (No Penalty)</button>
                    </>
                  )}
                  {job.status === "ACCEPTED" && (
                    <button onClick={() => act({ kind: "PICKUP_SCAN", jobId: job.id })} className="btn-navy py-2 text-xs">
                      <Package className="h-3.5 w-3.5" /> Scan Sealed Bag & Pick Up
                    </button>
                  )}
                  {job.status === "OUT_FOR_DELIVERY" && (
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <input
                        className="input py-2 text-xs font-mono w-40"
                        placeholder={`OTP (demo: ${job.deliveryOtp})`}
                        value={otpInput[job.id] ?? ""}
                        onChange={(e) => setOtpInput((p) => ({ ...p, [job.id]: e.target.value }))}
                      />
                      <button
                        onClick={() => act({ kind: "COMPLETE_OTP", jobId: job.id, otp: otpInput[job.id] })}
                        className="btn-primary py-2 text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Verify OTP & Complete
                      </button>
                    </div>
                  )}
                  {job.status !== "DELIVERED" && (
                    <button
                      onClick={() => {
                        const r = window.prompt("Describe safety/delivery incident:");
                        if (r) act({ kind: "REPORT_INCIDENT", jobId: job.id, category: "SAFETY", reason: r });
                      }}
                      className="btn-secondary py-2 text-xs text-rose-700 border-rose-200"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" /> Report Incident
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Branded Uniform & Safety Asset Kit */}
          <div className="glass-3d p-5">
            <h3 className="text-sm font-extrabold text-navy flex items-center gap-2 mb-3">
              <ShieldCheck className="h-4 w-4 text-emerald-brand" /> Branded Delivery Kit & Safety Assets (PRD v3.0 §6.1)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {data.rider.assets.map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200/80 p-3 text-xs bg-white/80 shadow-sm">
                  <div className="font-bold text-navy">{a.assetType.replace(/_/g, " ")}</div>
                  <div className="font-mono text-[11px] text-emerald-brand mt-0.5">{a.serialNumber}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Size: {a.size || "Std"} • Condition: {a.condition}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
