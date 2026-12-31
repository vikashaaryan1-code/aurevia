"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Eye, ShieldAlert, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

interface RxRow {
  id: string;
  rxCode: string;
  patientName: string;
  doctorName?: string;
  doctorRegNo?: string;
  status: string;
  signedViewUrl: string;
  ocrDraftJson?: string;
  reviewerName?: string;
  reviewerRegNo?: string;
  decisionReason?: string;
  createdAt: string;
  order?: { reference: string; status: string; totalAmount: number; items: Array<{ productName: string; prescriptionReq: boolean }> };
}

export default function PrescriptionsPage() {
  const [list, setList] = useState<RxRow[]>([]);
  const [selected, setSelected] = useState<RxRow | null>(null);
  const [reason, setReason] = useState("Verified patient match, valid prescriber registration, Schedule H quantity confirmed.");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function load() {
    const res = await fetch("/api/v1/prescriptions");
    const data = await res.json();
    if (data.ok) {
      setList(data.data);
      if (!selected && data.data.length > 0) setSelected(data.data[0]);
    } else {
      setMsg({ text: data.message || "Sign in as Registered Pharmacist to access private prescriptions.", ok: false });
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function decide(id: string, decision: "APPROVED" | "NEEDS_CUSTOMER_ACTION" | "REJECTED") {
    setMsg(null);
    const res = await fetch(`/api/v1/prescriptions/${id}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, reason }),
    });
    const data = await res.json();
    if (!data.ok) {
      setMsg({ text: data.message, ok: false });
    } else {
      setMsg({ text: `Decision ${decision} recorded with verified council registration audit.`, ok: true });
      load();
    }
  }

  const ocr = selected?.ocrDraftJson ? JSON.parse(selected.ocrDraftJson) : null;

  return (
    <AppShell
      title="Pharmacist Prescription Review Queue"
      subtitle="Only Verified Registered Pharmacists (State Pharmacy Council Reg) may decide • Zero AI approval"
    >
      {msg && (
        <div className={`mb-4 rounded-lg border px-4 py-2.5 text-xs font-semibold ${msg.ok ? "bg-emerald-light border-emerald-border text-emerald-brand" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Queue List */}
        <div className="lg:col-span-4 space-y-2.5">
          {list.length === 0 ? (
            <div className="card p-6 text-xs text-slate-500">No prescriptions in queue (or restricted role).</div>
          ) : (
            list.map((rx) => (
              <button
                key={rx.id}
                onClick={() => setSelected(rx)}
                className={`w-full text-left card p-4 transition-all ${selected?.id === rx.id ? "ring-2 ring-emerald-brand border-emerald-brand" : "hover:border-slate-300"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold text-navy">{rx.rxCode}</span>
                  <StatusBadge status={rx.status} />
                </div>
                <div className="mt-1 text-sm font-bold text-ink">{rx.patientName}</div>
                <div className="text-[11px] text-slate-500">{rx.order ? `Order: ${rx.order.reference}` : "Standalone Upload"} • {formatDateTime(rx.createdAt)}</div>
              </button>
            ))
          )}
        </div>

        {/* Viewer + Decision Panel */}
        <div className="lg:col-span-8">
          {selected ? (
            <div className="glass-3d p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-navy font-mono">{selected.rxCode}</h2>
                    <StatusBadge status={selected.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Patient: <strong>{selected.patientName}</strong> • Prescriber: {selected.doctorName || "Verify on scan"} ({selected.doctorRegNo || "Check Reg"})
                  </p>
                </div>
                <a href={selected.signedViewUrl} target="_blank" rel="noreferrer" className="btn-secondary py-1.5 px-3 text-xs">
                  <Eye className="h-3.5 w-3.5" /> Open Signed URL (5m TTL)
                </a>
              </div>

              {/* Secure embedded viewer */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden p-2">
                <img
                  src={selected.signedViewUrl}
                  alt={`Prescription ${selected.rxCode}`}
                  className="w-full max-h-80 object-contain rounded-lg bg-white"
                />
              </div>

              {/* Non-authoritative OCR Draft */}
              {ocr && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4" /> Non-Authoritative AI OCR Draft
                  </div>
                  <p className="text-[11px] text-amber-800 mt-1">{ocr.disclaimer}</p>
                  {Array.isArray(ocr.extractedItems) && (
                    <div className="mt-1.5 text-[11px] text-ink">
                      Draft items: {ocr.extractedItems.join(" • ")}
                    </div>
                  )}
                </div>
              )}

              {selected.reviewerName && (
                <div className="rounded-lg bg-emerald-light border border-emerald-border p-3 text-xs text-emerald-brand">
                  Reviewed by <strong>{selected.reviewerName}</strong> ({selected.reviewerRegNo}) — {selected.decisionReason}
                </div>
              )}

              {/* Decision Controls */}
              <div className="space-y-3 pt-2 border-t">
                <div>
                  <label className="label">Mandatory Clinical / Verification Reason</label>
                  <textarea className="input text-xs" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => decide(selected.id, "APPROVED")} className="btn-primary text-xs">
                    <CheckCircle2 className="h-4 w-4" /> Approve Prescription (R.Ph Sign-Off)
                  </button>
                  <button onClick={() => decide(selected.id, "NEEDS_CUSTOMER_ACTION")} className="btn-secondary text-xs border-amber-300 text-amber-800">
                    Request Clarification
                  </button>
                  <button onClick={() => decide(selected.id, "REJECTED")} className="btn-danger text-xs">
                    <XCircle className="h-4 w-4" /> Reject Prescription
                  </button>
                </div>
                <p className="text-[10px] text-slate-500">
                  Server strictly verifies role = <code>REGISTERED_PHARMACIST</code> AND active verified State Pharmacy Council registration. Sign in as <code>pharmacist@makkah.demo</code> to approve.
                </p>
              </div>
            </div>
          ) : (
            <div className="card p-10 text-center text-xs text-slate-500">Select a prescription to inspect.</div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
