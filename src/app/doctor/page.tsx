"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileText, ShieldCheck, Stethoscope, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface Doctor {
  id: string;
  doctorCode: string;
  name: string;
  qualification: string;
  specialty: string;
  nmcRegNo: string;
  verificationStatus: string;
  chamberName: string;
  consultationFeeInr: number;
  cabinLabel: string;
  status: string;
}

interface Appt {
  id: string;
  tokenNumber: string;
  patientName: string;
  doctorName: string;
  slotTime: string;
  status: string;
  parchiSummary: string | null;
  chosenPharmacyName: string | null;
}

export default function DoctorPortalPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appt[]>([]);
  const [draftNote, setDraftNote] = useState("Tab Paracetamol 650mg (1-0-1 · 3 days)\nORS Sachet (2x daily)\nAdvice: Rest, hydration, review if fever persists >3 days.");
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/v1/clinic");
    const j = await res.json();
    if (j.ok) {
      setDoctors(j.data.doctors || []);
      setAppointments(j.data.appointments || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function signParchi(apptId: string) {
    const res = await fetch("/api/v1/clinic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "UPDATE_STATUS", id: apptId, status: "COMPLETED", parchiSummary: draftNote }),
    });
    const j = await res.json();
    setMsg(j.ok ? "Clinical note signed & sent to patient WhatsApp preview (patient chooses pharmacy)." : j.message || "Sign in required to sign clinical notes.");
    if (j.ok) load();
  }

  return (
    <AppShell
      title="Doctor Workspace & Clinical Copilot"
      subtitle="NMC Verified Credentials • Patient Queue • Draft Parchi Sign-Off (Clinician Retains 100% Authority)"
      actions={<Link href="/clinic" className="btn-secondary py-2 text-xs">Reception Token TV</Link>}
    >
      {msg && <div className="mb-4 rounded-xl border border-emerald-border bg-emerald-light px-4 py-2.5 text-xs font-bold text-emerald-brand">{msg}</div>}

      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-border bg-emerald-light/70 p-4 text-xs text-navy flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-emerald-brand shrink-0 mt-0.5" />
          <span>
            <strong>Clinical Independence &amp; NMC Clause 6.4:</strong> AI only drafts structured note text for clinician review. Only the verified Registered Medical Practitioner (RMP) may issue prescriptions. Patient chooses their preferred nearby licensed pharmacy — zero referral commission.
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="Verified Doctors" value={doctors.filter((d) => d.verificationStatus === "VERIFIED").length} tone="emerald" icon={<Stethoscope className="h-4 w-4" />} />
          <KpiCard title="Queue Today" value={appointments.length} tone="navy" icon={<Users className="h-4 w-4" />} />
          <KpiCard title="In Cabin" value={appointments.filter((a) => a.status === "IN_CABIN").length} tone="amber" />
          <KpiCard title="Completed" value={appointments.filter((a) => a.status === "COMPLETED").length} tone="emerald" icon={<CheckCircle2 className="h-4 w-4" />} />
        </div>

        {/* Verified Doctor Roster */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {doctors.map((d) => (
            <div key={d.id} className="glass-3d p-4 text-xs space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="font-mono text-[10px] font-bold text-emerald-brand">{d.cabinLabel}</span>
                <StatusBadge status={d.verificationStatus} />
              </div>
              <div className="text-sm font-extrabold text-navy">{d.name}</div>
              <div className="text-slate-600">{d.qualification} • {d.specialty}</div>
              <div className="font-mono text-[10px] text-slate-500">NMC: {d.nmcRegNo}</div>
              <div className="font-bold text-navy pt-1">{formatInr(d.consultationFeeInr)} consult</div>
            </div>
          ))}
        </div>

        {/* AI Draft Parchi Builder + Queue */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 glass-3d p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
              <FileText className="h-4 w-4 text-emerald-brand" /> Voice-to-Parchi Draft (Clinician Sign-Off Required)
            </h2>
            <textarea className="input text-xs font-mono" rows={6} value={draftNote} onChange={(e) => setDraftNote(e.target.value)} />
            <p className="text-[11px] text-slate-500">
              Review dosage, allergies &amp; validity carefully before clicking Sign &amp; Issue on any patient row.
            </p>
          </div>
          <div className="lg:col-span-7 glass-3d p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-navy">Patient Consultation Queue</h2>
            <div className="space-y-2.5">
              {appointments.map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200 bg-white/90 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-emerald-brand">{a.tokenNumber}</span>
                      <StatusBadge status={a.status} />
                    </div>
                    <div className="font-bold text-navy mt-0.5">{a.patientName} — {a.doctorName} ({a.slotTime})</div>
                    <div className="text-[10px] text-slate-500">{a.parchiSummary || "No note signed yet"}</div>
                  </div>
                  {a.status !== "COMPLETED" && (
                    <button onClick={() => signParchi(a.id)} className="btn-primary py-1.5 px-3 text-[11px]">
                      Clinician Sign &amp; Send
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
