"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BriefcaseMedical,
  CheckCircle2,
  FlaskConical,
  Pill,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface SaltMatch {
  id: string;
  sku: string;
  slug: string;
  name: string;
  genericComposition: string;
  manufacturer: string;
  mrp: number;
  sellingPrice: number;
  drugSchedule: string;
  prescriptionReq: boolean;
  cheapestAlternative: {
    name: string;
    manufacturer: string;
    sellingPrice: number;
    savingsInr: number;
    savingsPct: number;
  } | null;
}

interface DoctorItem {
  id: string;
  doctorCode: string;
  name: string;
  specialty: string;
  qualification: string;
  nmcRegNumber: string;
  consultationFeeInr: number;
  cabinLabel: string;
}

interface LabItem {
  id: string;
  orderCode: string;
  barcode: string;
  testName: string;
  status: string;
}

interface SuitcaseSpec {
  code: string;
  name: string;
  feeInr: number;
  kit: string[];
}

export default function SuperCareHubPage() {
  const [tab, setTab] = useState<"salt" | "doctors" | "lab" | "suitcase">("salt");
  const [query, setQuery] = useState("");
  const [salts, setSalts] = useState<SaltMatch[]>([]);
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [labs, setLabs] = useState<LabItem[]>([]);
  const [suitcaseSpecs, setSuitcaseSpecs] = useState<SuitcaseSpec[]>([]);
  const [msg, setMsg] = useState("");

  async function load(q = "") {
    const res = await fetch(`/api/v1/super-app?q=${encodeURIComponent(q)}`);
    const json = await res.json();
    if (json.ok) {
      setSalts(json.data.saltMatches || []);
      setDoctors(json.data.doctors || []);
      setLabs(json.data.labOrders || []);
      setSuitcaseSpecs(json.data.suitcaseSpecialties || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function quickBookDoc(doc: DoctorItem) {
    const res = await fetch("/api/v1/clinic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "BOOK_APPOINTMENT",
        doctorCode: doc.doctorCode,
        patientName: "Super-Care Patient",
        patientPhone: "9876543210",
        slotTime: "04:40 PM",
        channel: "SUPER_CARE_HUB",
      }),
    });
    const j = await res.json();
    setMsg(j.ok ? j.data.whatsappPreview : j.message || "Could not book slot.");
  }

  async function bookSuitcase(spec: SuitcaseSpec) {
    const res = await fetch("/api/v1/suitcase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "BOOK_VISIT",
        specialty: spec.name,
        patientName: "Homecare Patient",
        phone: "9876543210",
        address: "Patna Service Zone",
        scheduledSlot: "Tomorrow 10:00 AM",
      }),
    });
    const j = await res.json();
    setMsg(j.ok ? `Suitcase Visit Scheduled (${spec.name} • ${formatInr(spec.feeInr)})` : j.message || "Sign in with staff/permitted role or use /suitcase.");
  }

  return (
    <AppShell
      title="AUREVIA All-in-One Super-Care Hub"
      subtitle="Unified Doctors & Consults • Same-Salt Generic Savings • 60m Home Lab • Doorstep Suitcase Clinic"
      actions={
        <div className="flex gap-2">
          <Link href="/mobile" className="btn-primary py-2 text-xs">Mobile PWA View</Link>
          <Link href="/store/makkah-pharmacy" className="btn-secondary py-2 text-xs">Open Storefront</Link>
        </div>
      }
    >
      <div className="space-y-6">
        {msg && (
          <div className="rounded-xl bg-emerald-light border border-emerald-border px-4 py-2.5 text-xs font-bold text-emerald-brand flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
          </div>
        )}

        {/* 4 Unified Super-App Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "salt", label: "Generic Salt & Savings Finder", icon: Pill },
            { id: "doctors", label: "30s Doctor Discovery", icon: Stethoscope },
            { id: "lab", label: "Home Diagnostics & Reports", icon: FlaskConical },
            { id: "suitcase", label: "Doorstep Suitcase Clinic (8)", icon: BriefcaseMedical },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={tab === t.id ? "btn-navy text-xs py-2" : "btn-secondary text-xs py-2"}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: SALT SAVINGS */}
        {tab === "salt" && (
          <div className="space-y-4">
            <div className="glass-3d p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  className="input pl-9 text-xs"
                  placeholder="Search medicine or salt (e.g. Paracetamol, Amoxicillin, Pan)..."
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    load(e.target.value);
                  }}
                />
              </div>
              <div className="text-[11px] text-teal-brand font-bold flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> Rx generic substitution requires R.Ph / Doctor confirmation
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {salts.map((item) => (
                <div key={item.id} className="glass-3d p-4 text-xs space-y-2 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-extrabold text-sm text-navy">{item.name}</span>
                      <StatusBadge status={item.prescriptionReq ? "PENDING_REVIEW" : "ACTIVE"} label={item.prescriptionReq ? `Rx ${item.drugSchedule}` : item.drugSchedule} />
                    </div>
                    <div className="text-emerald-brand font-bold">{item.genericComposition}</div>
                    <div className="text-slate-500">{item.manufacturer} • MRP {formatInr(item.mrp)}</div>
                  </div>

                  {item.cheapestAlternative ? (
                    <div className="rounded-xl bg-emerald-light/80 border border-emerald-border p-2.5 space-y-1">
                      <div className="flex items-center justify-between font-extrabold text-emerald-brand">
                        <span className="inline-flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" /> Same-Salt Option</span>
                        <span>Save {item.cheapestAlternative.savingsPct}%</span>
                      </div>
                      <div className="text-navy font-bold">{item.cheapestAlternative.name} ({formatInr(item.cheapestAlternative.sellingPrice)})</div>
                      <div className="text-[10px] text-slate-600">Save {formatInr(item.cheapestAlternative.savingsInr)} per pack • Confirm with R.Ph</div>
                    </div>
                  ) : (
                    <div className="text-base font-extrabold text-navy">{formatInr(item.sellingPrice)}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: DOCTORS */}
        {tab === "doctors" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {doctors.map((d) => (
              <div key={d.id} className="glass-3d p-5 text-xs flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-extrabold text-base text-navy">{d.name}</div>
                  <div className="font-bold text-emerald-brand">{d.specialty} • {d.qualification}</div>
                  <div className="text-slate-500">NMC Reg: {d.nmcRegNumber} • {d.cabinLabel}</div>
                </div>
                <div className="text-right space-y-2 shrink-0">
                  <div className="text-base font-extrabold text-navy">{formatInr(d.consultationFeeInr)}</div>
                  <button onClick={() => quickBookDoc(d)} className="btn-primary py-2 px-3 text-xs">Book Slot</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: HOME LAB */}
        {tab === "lab" && (
          <div className="glass-3d p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy">Home Phlebotomy &amp; Barcoded Sample Tracking</h2>
              <Link href="/lab" className="btn-primary py-1.5 px-3 text-xs">Open Full Lab LIS</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {labs.map((l) => (
                <div key={l.id} className="rounded-xl border border-slate-200 bg-white/85 p-3.5 space-y-1">
                  <div className="font-mono font-bold text-emerald-brand">{l.orderCode} • {l.barcode}</div>
                  <div className="font-extrabold text-navy">{l.testName}</div>
                  <StatusBadge status={l.status} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: DOORSTEP SUITCASE CLINIC */}
        {tab === "suitcase" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {suitcaseSpecs.map((sp) => (
              <div key={sp.code} className="glass-3d p-4 text-xs flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="font-mono text-[10px] font-bold text-emerald-brand">{sp.code}</span>
                  <h3 className="text-sm font-extrabold text-navy">{sp.name}</h3>
                  <div className="text-lg font-extrabold text-emerald-brand">{formatInr(sp.feeInr)}</div>
                  <div className="text-[10px] text-slate-600">Portable Kit: {sp.kit.join(", ")}</div>
                </div>
                <button onClick={() => bookSuitcase(sp)} className="btn-primary w-full py-2 text-xs">
                  Schedule Home Visit
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
