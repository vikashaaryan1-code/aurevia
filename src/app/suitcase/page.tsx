"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, HeartPulse, MapPin, ShieldAlert, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface Specialty {
  key: string;
  label: string;
  feeInr: number;
  equipment: string[];
  etaMin: number;
}

interface Visit {
  id: string;
  visitCode: string;
  specialty: string;
  patientName: string;
  city: string;
  addressSummary: string;
  visitWindow: string;
  assignedTeam: string;
  status: string;
  feeInr: number;
}

export default function SuitcaseClinicPage() {
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    specialty: "ECG_AT_HOME",
    patientName: "Senior Citizen Care",
    city: "Patna",
    addressSummary: "Boring Road, Near Park",
    visitWindow: "Tomorrow 10:00–11:00",
  });

  async function load() {
    const res = await fetch("/api/v1/suitcase");
    const j = await res.json();
    if (j.ok) {
      setSpecialties(j.data.specialties || []);
      setVisits(j.data.visits || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function book(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/suitcase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "BOOK_VISIT", ...form }),
    });
    const j = await res.json();
    setMsg(j.ok ? `Suitcase Visit Scheduled: ${j.data.visit.visitCode}` : j.message || "Booking failed.");
    if (j.ok) load();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="services" subtitle="Suitcase & Mobile Doorstep Care" />

      <section className="relative overflow-hidden border-b border-gold-border/40">
        <img src="/images/doctor-patient-home-visit.jpg" alt="Doctor visiting patient home with medical suitcase" className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <div className="relative glass-hero-overlay">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 text-navy grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-gold-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-navy shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-gold-dark" /> AUREVIA Mobile &amp; Suitcase Care Network
              </div>
              <h1 className="mt-3 text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl text-navy">
                Hospital OPD, Diagnostics &amp; Pharmacy at Your Doorstep
              </h1>
              <p className="mt-3 text-sm text-slate-700 max-w-2xl">
                Verified clinicians &amp; nurses arrive at your home with calibrated portable diagnostic suitcases (ECG, vitals, point-of-care kits) across 8 scheduled specialties.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/franchise-plans" className="btn-gold py-2.5 px-5 text-xs">
                  Suitcase Care Franchise (₹3.99L Draft) <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/robotics" className="btn-navy py-2.5 px-5 text-xs">
                  View Smart Triage Robotics
                </Link>
              </div>
            </div>
            <div className="lg:col-span-4 hidden lg:block">
              <div className="rounded-2xl overflow-hidden border-2 border-[#D49B27]/60 shadow-xl bg-white">
                <img src="/images/doctor-suitcase-care.jpg" alt="Doctor carrying medical suitcase" className="w-full h-48 object-cover" />
                <div className="p-3 bg-navy text-white text-xs font-bold flex items-center justify-between">
                  <span>Calibrated Diagnostic Suitcase</span>
                  <span className="text-[#F3D37A]">8 Specialties</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-10">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-900 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            <strong>Emergency Limitation Notice:</strong> Doorstep Suitcase Care is strictly for <strong>non-emergency scheduled visits</strong>. For chest pain, severe bleeding, unconsciousness, or breathing difficulty, call <strong>108 / 112</strong> or visit the nearest hospital ER immediately.
          </span>
        </div>

        {/* 8 Specialties */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 perspective-stage">
          {specialties.map((s) => (
            <div key={s.key} className="glass-3d p-5 text-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <HeartPulse className="h-4 w-4 text-emerald-brand" />
                  <span className="rounded-full bg-emerald-light border border-emerald-border px-2 py-0.5 text-[10px] font-bold text-emerald-brand">
                    ~{s.etaMin} min ETA
                  </span>
                </div>
                <h2 className="text-sm font-extrabold text-navy">{s.label}</h2>
                <div className="text-lg font-extrabold text-emerald-brand">{formatInr(s.feeInr)}</div>
                <ul className="space-y-1 text-[11px] text-slate-600 list-disc pl-4">
                  {s.equipment.map((eq) => <li key={eq}>{eq}</li>)}
                </ul>
              </div>
              <button
                onClick={() => setForm((f) => ({ ...f, specialty: s.key }))}
                className="btn-secondary py-1.5 text-[11px] w-full"
              >
                Select for Booking
              </button>
            </div>
          ))}
        </div>

        {/* Booking Form + Live Visit Queue */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={book} className="lg:col-span-5 glass-3d p-6 space-y-3">
            <h2 className="text-base font-extrabold text-navy">Schedule Doorstep Suitcase Visit</h2>
            {msg && <div className="rounded-lg bg-emerald-light border border-emerald-border p-2.5 text-xs font-bold text-emerald-brand">{msg}</div>}
            <div>
              <label className="label">Specialty</label>
              <select className="input text-xs" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })}>
                {specialties.map((s) => <option key={s.key} value={s.key}>{s.label} ({formatInr(s.feeInr)})</option>)}
              </select>
            </div>
            <div><label className="label">Patient Name</label><input className="input text-xs" value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} required /></div>
            <div><label className="label">City</label><input className="input text-xs" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required /></div>
            <div><label className="label">Address Landmark</label><input className="input text-xs" value={form.addressSummary} onChange={(e) => setForm({ ...form, addressSummary: e.target.value })} required /></div>
            <div><label className="label">Preferred Window</label><input className="input text-xs" value={form.visitWindow} onChange={(e) => setForm({ ...form, visitWindow: e.target.value })} required /></div>
            <button type="submit" className="btn-primary w-full text-xs">Request Mobile Team</button>
          </form>

          <div className="lg:col-span-7 glass-3d p-6 space-y-3">
            <h2 className="text-base font-extrabold text-navy flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-brand" /> Scheduled Doorstep Visits ({visits.length})
            </h2>
            <div className="space-y-3">
              {visits.map((v) => (
                <div key={v.id} className="rounded-xl border border-slate-200 bg-white/90 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-navy">{v.visitCode}</span>
                      <StatusBadge status={v.status} />
                    </div>
                    <div className="font-bold text-navy mt-1">{v.specialty.replace(/_/g, " ")} — {v.patientName}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3" /> {v.city}: {v.addressSummary} • {v.visitWindow}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-emerald-brand">{formatInr(v.feeInr)}</div>
                    <div className="text-[10px] text-slate-400">{v.assignedTeam}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
