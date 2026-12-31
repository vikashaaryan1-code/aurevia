"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Factory, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface SupplierOrder {
  id: string;
  orderCode: string;
  skuCode: string;
  kitName: string;
  dimensionsSpec: string;
  materialSpec: string;
  printMethod: string;
  orderedQty: number;
  producedQty: number;
  rejectedQty: number;
  dispatchedQty: number;
  receivedQty: number;
  totalInr: number;
  artworkVersion: number;
  proofStatus: string;
  milestone: string;
  qcNotes?: string | null;
  trackingRef?: string | null;
}

interface SupplierVendorItem {
  id: string;
  supplierCode: string;
  companyName: string;
  contactEmail: string;
  capabilitiesJson: string;
  verificationStatus: string;
  onTimeDeliveryPct: number;
  defectRatePct: number;
}

const MILESTONES = [
  "PO_ISSUED",
  "ARTWORK_PROOF",
  "PROOF_APPROVED",
  "PRODUCTION",
  "QC_PASSED",
  "PACKED",
  "DISPATCHED",
  "DELIVERED",
  "ACCEPTED",
  "CLOSED",
];

export default function SupplierPortalPage() {
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierVendorItem[]>([]);
  const [notice, setNotice] = useState("");
  const [supForm, setSupForm] = useState({ companyName: "", contactEmail: "", ndaSigned: true });

  async function load() {
    const res = await fetch("/api/v1/merchandise");
    const json = await res.json();
    if (json.ok) {
      setOrders(json.data.orders || []);
      setSuppliers(json.data.suppliers || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateMilestone(o: SupplierOrder, nextMilestone: string) {
    setNotice("");
    const res = await fetch("/api/v1/merchandise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "ADVANCE_MILESTONE",
        id: o.id,
        milestone: nextMilestone,
        proofStatus: nextMilestone === "PROOF_APPROVED" || nextMilestone === "PRODUCTION" ? "LOCKED_FOR_PRODUCTION" : o.proofStatus,
        producedQty: ["PRODUCTION", "QC_PASSED", "PACKED", "DISPATCHED", "DELIVERED", "ACCEPTED"].includes(nextMilestone) ? o.orderedQty : o.producedQty,
        dispatchedQty: ["DISPATCHED", "DELIVERED", "ACCEPTED"].includes(nextMilestone) ? o.orderedQty : o.dispatchedQty,
        receivedQty: ["DELIVERED", "ACCEPTED"].includes(nextMilestone) ? o.orderedQty : o.receivedQty,
        qcNotes: nextMilestone === "QC_PASSED" ? "Color, dimension & Dual-Logo placement verified." : o.qcNotes || undefined,
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setNotice(`Updated ${o.orderCode} → ${nextMilestone}`);
      load();
    }
  }

  async function registerSupplier(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/merchandise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "REGISTER_SUPPLIER",
        companyName: supForm.companyName,
        contactEmail: supForm.contactEmail,
        capabilities: ["EMBROIDERY", "ECO_SOLVENT_FLEX", "SUITCASE_OEM"],
        ndaSigned: supForm.ndaSigned,
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setSupForm({ companyName: "", contactEmail: "", ndaSigned: true });
      setNotice(`Onboarded Supplier ${json.data.supplier.supplierCode} with NDA.`);
      load();
    }
  }

  return (
    <AppShell
      title="Supplier & Manufacturer Production, QC & Dispatch Portal"
      subtitle="Strict order-level artwork isolation • Proof approval lock • Quantity reconciliation • Supplier scorecard"
      actions={
        <Link href="/merchandise" className="btn-primary py-2 text-xs">
          Back to Merchandise &amp; Banner Studio
        </Link>
      }
    >
      <div className="space-y-6">
        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-brand" /> {notice}
          </div>
        )}

        {/* Assigned POs & Milestone Reconciliation */}
        <div className="glass-3d p-5 space-y-4">
          <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
            <Factory className="h-4 w-4 text-emerald-brand" /> Assigned Merchandise &amp; Print Production Queue ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <p className="text-xs text-slate-500">No POs in queue yet. Create a PO in Merchandise &amp; Banner Studio.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-mono text-xs font-bold text-emerald-brand">{o.orderCode} • {o.skuCode} (Artwork v{o.artworkVersion}.0)</div>
                      <h3 className="text-sm font-extrabold text-navy">{o.kitName}</h3>
                      <div className="text-slate-600">{o.dimensionsSpec} • {o.materialSpec} • {o.printMethod}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={o.proofStatus} />
                      <StatusBadge status={o.milestone} />
                      <span className="font-extrabold text-navy">{formatInr(o.totalInr)}</span>
                    </div>
                  </div>

                  {/* Quantity Reconciliation Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-center">
                    <div><div className="text-[10px] text-slate-500">Ordered</div><div className="font-extrabold text-navy">{o.orderedQty}</div></div>
                    <div><div className="text-[10px] text-slate-500">Produced</div><div className="font-extrabold text-emerald-brand">{o.producedQty}</div></div>
                    <div><div className="text-[10px] text-slate-500">Rejected</div><div className="font-extrabold text-rose-600">{o.rejectedQty}</div></div>
                    <div><div className="text-[10px] text-slate-500">Dispatched</div><div className="font-extrabold text-sky-700">{o.dispatchedQty}</div></div>
                    <div><div className="text-[10px] text-slate-500">Accepted</div><div className="font-extrabold text-emerald-brand">{o.receivedQty}</div></div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-slate-500">
                      {o.qcNotes ? `QC: ${o.qcNotes}` : "Awaiting proof lock & QC inspection."}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => updateMilestone(o, "PROOF_APPROVED")} className="btn-secondary py-1 px-2.5 text-[10px]">
                        <ShieldCheck className="h-3 w-3" /> Approve &amp; Lock Proof
                      </button>
                      <button type="button" onClick={() => updateMilestone(o, "QC_PASSED")} className="btn-gold py-1 px-2.5 text-[10px]">
                        <PackageCheck className="h-3 w-3" /> Pass QC
                      </button>
                      <button type="button" onClick={() => updateMilestone(o, "DISPATCHED")} className="btn-navy py-1 px-2.5 text-[10px]">
                        <Truck className="h-3 w-3" /> Dispatch
                      </button>
                      <select
                        value={o.milestone}
                        onChange={(e) => updateMilestone(o, e.target.value)}
                        aria-label={`Milestone for ${o.orderCode}`}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-navy"
                      >
                        {MILESTONES.map((m) => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Supplier Onboarding & Scorecard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={registerSupplier} className="lg:col-span-5 glass-3d p-5 space-y-3 text-xs">
            <h2 className="text-sm font-extrabold text-navy">Onboard Print / Apparel Supplier</h2>
            <div><label className="label">Company Name</label><input className="input text-xs" value={supForm.companyName} onChange={(e) => setSupForm({ ...supForm, companyName: e.target.value })} required /></div>
            <div><label className="label">Contact Email</label><input type="email" className="input text-xs" value={supForm.contactEmail} onChange={(e) => setSupForm({ ...supForm, contactEmail: e.target.value })} required /></div>
            <label className="flex items-center gap-2 text-[11px] font-semibold text-navy">
              <input type="checkbox" checked={supForm.ndaSigned} onChange={(e) => setSupForm({ ...supForm, ndaSigned: e.target.checked })} className="accent-emerald-brand" />
              Artwork Confidentiality &amp; Brand NDA Signed
            </label>
            <button type="submit" className="btn-primary w-full py-2 text-xs">Register Verified Supplier</button>
          </form>

          <div className="lg:col-span-7 glass-3d p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-navy">Verified Supplier Scorecard ({suppliers.length})</h2>
            {suppliers.length === 0 ? (
              <p className="text-xs text-slate-500">Default OEM active (SUP-MCH-001). Register additional regional vendors on the left.</p>
            ) : (
              <div className="space-y-2">
                {suppliers.map((s) => (
                  <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-mono font-bold text-emerald-brand">{s.supplierCode}</div>
                      <div className="font-extrabold text-navy">{s.companyName}</div>
                      <div className="text-[10px] text-slate-500">{s.contactEmail}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-navy">OTD: {s.onTimeDeliveryPct}% • Defect: {s.defectRatePct}%</div>
                      <StatusBadge status={s.verificationStatus} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
