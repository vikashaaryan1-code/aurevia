"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  Bot,
  Building2,
  CheckCircle2,
  FileText,
  FlaskConical,
  HeartPulse,
  Leaf,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import {
  ABDM_MILESTONES,
  AYUSH_CARE_MODULES,
  HMS_34_BENCHMARKS,
  OT_AND_BLOOD_BANK,
  RIS_PACS_QUEUE,
} from "@/lib/hms-benchmarks";
import { formatInr } from "@/lib/constants";

export default function HmsSuitePage() {
  const [tab, setTab] = useState<"compare" | "abdm" | "ris" | "ot" | "ayush" | "ambient">("compare");
  const [query, setQuery] = useState("");
  const [indiaOnly, setIndiaOnly] = useState(true);
  const [trialOnly, setTrialOnly] = useState(false);

  const [voiceDraft, setVoiceDraft] = useState(
    "Chief Complaint: Intermittent fever & body ache (3 days)\nVitals: Temp 100.4°F | BP 122/78 | SpO2 98%\nDraft Rx (Clinician Review Required): Tab Paracetamol 650mg SOS (max 3/day), ORS hydration\nInvestigations: CBC + Dengue NS1 (if persists >48h)\nFollow-up: Review in 72 hours or earlier if red flags."
  );
  const [signedNotice, setSignedNotice] = useState("");

  const filtered = useMemo(() => {
    return HMS_34_BENCHMARKS.filter((b) => {
      if (indiaOnly && !b.indiaAvailable) return false;
      if (trialOnly && b.trialLabel === "No trial") return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          b.name.toLowerCase().includes(q) ||
          b.vendor.toLowerCase().includes(q) ||
          b.focusTag.toLowerCase().includes(q) ||
          b.standoutPattern.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [query, indiaOnly, trialOnly]);

  return (
    <AppShell
      title="Global HMS / EMR / ABDM / RIS-PACS / AYUSH Suite"
      subtitle="Best-in-class original enterprise modules inspired by 34 Indian & global platforms (MocDoc, TatvaCare, KareXpert, CliniqWise, Sanjeevani, PathoGold & more)"
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href="/marketing-hub" className="btn-gold py-2 text-xs">
            Marketing Hub
          </Link>
          <Link href="/robotics" className="btn-primary py-2 text-xs">
            <Bot className="h-3.5 w-3.5" /> Robotics OS
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Cinematic AI HMS Hero */}
        <div className="relative overflow-hidden glass-banner-light">
          <img
            src="/images/banner-abdm-ai-hms.jpg"
            alt="AUREVIA AI Hospital Command Center"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="relative z-10 glass-hero-overlay p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-emerald-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-brand">
                <Sparkles className="h-3.5 w-3.5 text-gold-dark" /> Unified 34-Platform Synthesis • 100% Original Architecture
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy">
                Every Enterprise HMS, EMR, LIS, RIS/PACS &amp; AYUSH Workflow — One OS
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Uniting ABDM M1–M3 readiness, NHCX 2.0 async cashless claim workflows, Ambient Voice Draft &amp; Handwriting Capture (clinician-reviewed), OT/Blood Bank tracking, AYUSH Prakriti/NAMASTE care, and Dual-Logo multi-branch billing — starting at <strong>₹999/mo</strong> (pilot proposal).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/pricing" className="btn-primary py-2 px-4 text-xs">Compare Monthly Plans</Link>
              <Link href="/hospital" className="btn-navy py-2 px-4 text-xs">Open Live ADT Beds</Link>
            </div>
          </div>
        </div>

        {/* KPIs */}
        <div className="perspective-stage grid grid-cols-2 lg:grid-cols-6 gap-3.5">
          <KpiCard title="Benchmarked" value="34" sub="India + Global HMS" tone="navy" icon={<Building2 className="h-4 w-4" />} />
          <KpiCard title="ABDM / NHCX" value="4 Gates" sub="Sandbox ready" tone="emerald" icon={<ShieldCheck className="h-4 w-4" />} />
          <KpiCard title="RIS / PACS" value={RIS_PACS_QUEUE.length} sub="Active studies" tone="amber" icon={<Activity className="h-4 w-4" />} />
          <KpiCard title="OT & Blood" value={OT_AND_BLOOD_BANK.length} sub="Live unit alerts" tone="rose" icon={<HeartPulse className="h-4 w-4" />} />
          <KpiCard title="AYUSH Mode" value="4" sub="NCISM / NAMASTE" tone="emerald" icon={<Leaf className="h-4 w-4" />} />
          <KpiCard title="Starts At" value="₹999" sub="/mo draft SaaS" tone="emerald" icon={<Award className="h-4 w-4" />} />
        </div>

        {/* Module Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "compare", label: "34-Platform Benchmark Matrix" },
            { id: "abdm", label: "ABDM M1–M3 & NHCX 2.0" },
            { id: "ambient", label: "Ambient Voice & Capture Draft" },
            { id: "ris", label: "RIS / PACS Radiology" },
            { id: "ot", label: "OT & Blood Bank" },
            { id: "ayush", label: "AYUSH / Ayurveda Mode" },
          ].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id as typeof tab)} className={tab === t.id ? "btn-navy py-2 text-xs" : "btn-secondary py-2 text-xs"}>
              {t.label}
            </button>
          ))}
        </div>

        {tab === "compare" && (
          <div className="glass-3d p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  className="input pl-9 text-xs"
                  placeholder="Search MocDoc, TatvaCare, KareXpert, ABDM, AYUSH..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-navy">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={indiaOnly} onChange={(e) => setIndiaOnly(e.target.checked)} className="accent-emerald-brand" />
                  India-Available Only
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={trialOnly} onChange={(e) => setTrialOnly(e.target.checked)} className="accent-emerald-brand" />
                  Free Trial / Demo Only
                </label>
              </div>
            </div>

            <div className="text-[11px] text-slate-500">
              Indicative user-supplied benchmark data (verify live vendor pricing directly). Showing <strong>{filtered.length}</strong> of {HMS_34_BENCHMARKS.length} platforms. Zero competitor trademarks or UI assets copied.
            </div>

            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">#</th>
                    <th className="th">Platform / Vendor</th>
                    <th className="th">Primary Focus</th>
                    <th className="th">Standout Workflow Pattern</th>
                    <th className="th text-right">Ref. Price</th>
                    <th className="th">Trial</th>
                    <th className="th">Rating / India</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const isUs = item.name.startsWith("AUREVIA");
                    return (
                      <tr key={item.name} className={isUs ? "bg-emerald-light/60" : ""}>
                        <td className="td font-mono text-xs font-bold">{item.rank}</td>
                        <td className="td text-xs">
                          <div className={`font-extrabold ${isUs ? "text-emerald-brand" : "text-navy"}`}>{item.name}</div>
                          <div className="text-[10px] text-slate-500">{item.vendor}</div>
                        </td>
                        <td className="td text-xs font-semibold text-navy">{item.focusTag}</td>
                        <td className="td text-xs text-slate-600 max-w-xs">{item.standoutPattern}</td>
                        <td className="td text-right text-xs font-extrabold text-navy">{item.startingPriceLabel || formatInr(item.startingPriceInr)}</td>
                        <td className="td text-xs">{item.trialLabel}</td>
                        <td className="td text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold">{item.ratingLabel}</span>
                            <StatusBadge status={item.indiaAvailable ? "ACTIVE" : "NO_SHOW"} label={item.indiaAvailable ? "India" : "Non-India"} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "abdm" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ABDM_MILESTONES.map((m) => (
                <div key={m.id} className="glass-3d p-5 text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-extrabold text-emerald-brand">{m.id}</span>
                    <StatusBadge status="SANDBOX_GATED" label={m.status.replace(/_/g, " ")} />
                  </div>
                  <h3 className="text-sm font-extrabold text-navy">{m.title}</h3>
                  <p className="text-slate-600 leading-relaxed">{m.desc}</p>
                </div>
              ))}
            </div>
            <div className="glass-3d p-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-navy">NHCX 2.0 Async Protocol:</strong>{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">POST /v1/claim/submit</code> →{" "}
                <span className="font-bold text-emerald-brand">202 Accepted</span> → Callback{" "}
                <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">POST /v1/claim/on_submit</code> (JWE-encrypted FHIR R4 ClaimBundle).
              </span>
              <StatusBadge status="SANDBOX_GATED" label="SANDBOX ADAPTER SPEC" />
            </div>
          </div>
        )}

        {tab === "ambient" && (
          <div className="glass-3d p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-navy flex items-center gap-2">
                <Mic className="h-4 w-4 text-emerald-brand" /> Ambient Voice Draft &amp; Handwriting Capture Workbench
              </h3>
              <StatusBadge status="PENDING_REVIEW" label="DRAFT — CLINICIAN SIGN-OFF MANDATORY" />
            </div>
            <textarea className="input font-mono text-xs" rows={7} value={voiceDraft} onChange={(e) => setVoiceDraft(e.target.value)} />
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setSignedNotice("Draft locked for Verified RMP signature & patient-choice pharmacy handoff (never auto-dispensed by AI).")}
                className="btn-primary text-xs"
              >
                <FileText className="h-3.5 w-3.5" /> Queue for Clinician Sign-Off
              </button>
              {signedNotice && <span className="text-xs font-bold text-emerald-brand">{signedNotice}</span>}
            </div>
          </div>
        )}

        {tab === "ris" && (
          <div className="glass-3d p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-navy">RIS / PACS Radiology Worklist (Synthetic Demo)</h3>
                <p className="text-[11px] text-slate-500">Interop Spec: HL7 v2 / FHIR R4 orders • ASTM lab analyzers • DICOM modality worklist</p>
              </div>
              <Link href="/lab" className="text-xs font-bold text-emerald-brand hover:underline flex items-center gap-1">
                <FlaskConical className="h-3.5 w-3.5" /> Open LIS Lab →
              </Link>
            </div>
            <div className="table-wrap">
              <table className="w-full text-xs">
                <thead><tr><th className="th">Study ID</th><th className="th">Modality</th><th className="th">Patient (Masked)</th><th className="th">Ward</th><th className="th">Priority</th><th className="th">Status</th></tr></thead>
                <tbody>
                  {RIS_PACS_QUEUE.map((r) => (
                    <tr key={r.studyId}>
                      <td className="td font-mono font-bold text-navy">{r.studyId}</td>
                      <td className="td font-bold text-emerald-brand">{r.modality}</td>
                      <td className="td">{r.patientMask}</td>
                      <td className="td">{r.ward}</td>
                      <td className="td"><StatusBadge status={r.priority === "STAT" ? "CRITICAL" : r.priority === "HIGH" ? "HIGH" : "LOW"} label={r.priority} /></td>
                      <td className="td"><StatusBadge status={r.status === "SIGNED_OFF" ? "VERIFIED" : "PENDING"} label={r.status.replace(/_/g, " ")} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "ot" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {OT_AND_BLOOD_BANK.map((item) => (
                <div key={item.code} className="glass-3d p-4 text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-navy">{item.code}</span>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="text-sm font-extrabold text-navy">{item.name}</div>
                  <p className="text-slate-600">{item.note}</p>
                </div>
              ))}
            </div>
            <div className="glass-3d p-4 text-xs text-slate-600">
              <strong className="text-navy">Blood Bank &amp; OT Safety Spec:</strong> Schedule F Part XIIB requires continuous 8-hour refrigerator cold-chain logs (2–6°C) and <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">e-RaktKosh</code> stock reconciliation alongside NABH OT/ICU surgical safety checklists.
            </div>
          </div>
        )}

        {tab === "ayush" && (
          <div className="space-y-4">
            <div className="relative overflow-hidden glass-banner-light">
              <img src="/images/banner-ayush-wellness.jpg" alt="AYUSH Integrative Lounge" className="absolute inset-0 h-full w-full object-cover opacity-40" />
              <div className="relative z-10 glass-hero-overlay p-6">
                <h3 className="text-xl font-extrabold text-navy flex items-center gap-2">
                  <Leaf className="h-5 w-5 text-emerald-brand" /> AYUSH &amp; Ayurvedic Care Suite (NCISM / NAMASTE Aligned)
                </h3>
                <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                  Inspired by leading Indian Ayurvedic HMS workflows — combining Prakriti intake, NAMASTE / ICD-11 morbidity coding, Panchakarma therapy scheduling, and classical formulation batch tracking (NCISM, formerly CCIM).
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {AYUSH_CARE_MODULES.map((a) => (
                <div key={a.title} className="glass-3d p-5 text-xs space-y-1.5">
                  <div className="font-extrabold text-sm text-navy flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-brand" /> {a.title}
                  </div>
                  <p className="text-slate-600">{a.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
