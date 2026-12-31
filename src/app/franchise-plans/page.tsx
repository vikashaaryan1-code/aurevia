"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, ExternalLink, FileText, Scale, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusBadge } from "@/components/ui";

interface PlanSpec {
  code: string;
  name: string;
  setupFeeLabel: string;
  monthlyFeeLabel: string;
  scope: string;
  includes: string[];
  exclusions: string[];
  badge: string;
}

interface RuleItem {
  authority: string;
  domain: string;
  summary: string;
  url: string;
  status: string;
}

interface AgreementSpec {
  name: string;
  clauses: string;
}

export default function FranchisePlansPage() {
  const [plans, setPlans] = useState<PlanSpec[]>([]);
  const [agreements, setAgreements] = useState<AgreementSpec[]>([]);
  const [rules, setRules] = useState<RuleItem[]>([]);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  // NMC Clause 6.4 Live Checker
  const [checkModel, setCheckModel] = useState("Doctor referral commission");
  const [checkResult, setCheckResult] = useState<{ allowed: boolean; reason: string } | null>(null);

  const [applyForm, setApplyForm] = useState({
    applicantName: "",
    phone: "",
    email: "",
    city: "",
    stateCode: "IN-BR",
    planCode: "CLINIC_PARTNER",
    notes: "",
  });

  useEffect(() => {
    fetch("/api/v1/franchise-network")
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) {
          setPlans(j.data.plans || []);
          setAgreements(j.data.agreements || []);
          setRules(j.data.rulesLibrary || []);
        }
      })
      .catch(() => {});
  }, []);

  async function runNmcCheck(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/franchise-network", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "CHECK_COMMISSION_MODEL", modelName: checkModel, description: "" }),
    });
    const j = await res.json();
    if (j.ok) setCheckResult(j.data);
  }

  async function submitApplication(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/v1/franchise-network", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "APPLY_FRANCHISE", ...applyForm }),
    });
    const j = await res.json();
    setMsg({
      text: j.ok
        ? `Application submitted: ${j.data.application.appCode} (Stage: LEAD — pending KYC & legal review).`
        : j.message || "Submission blocked.",
      ok: j.ok,
    });
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="franchise" subtitle="PRD v3.0 Franchise, Legal & NMC 6.4" />

      <section className="relative overflow-hidden glass-banner-light border-b border-white/90 rounded-none">
        <img
          src="/images/banner-franchise-cobrand.jpg"
          alt="Dual-Logo Franchise Flagship Lounge"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="relative z-10 glass-hero-overlay">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-amber-200 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-gold-dark shadow-sm">
            <Sparkles className="h-3.5 w-3.5" /> AUREVIA HEALTH Master PRD v3.0 • Transparent Disclosures
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy max-w-3xl">
            Franchise Plans, Legal Suite &amp; Compliance Rules Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-3xl">
            Illustrative India pricing proposals for validation — <strong>zero guaranteed income, patient volume, or payback claims</strong>. Separate legal entity identity &amp; statutory licensing apply to every partner.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/pricing" className="btn-primary py-2 px-4 text-xs">Monthly SaaS &amp; Auto-Renewals</Link>
            <Link href="/documents-studio" className="btn-gold py-2 px-4 text-xs">Dual-Logo 16-Doc Studio</Link>
            <Link href="/commissions" className="btn-secondary py-2 px-4 text-xs">Commission Slab Engine</Link>
          </div>
        </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-12">
        {/* 8 Franchise Plans */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold text-navy">8 Proposed Franchise &amp; Partner Tiers</h2>
            <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
              Draft Pricing • Excludes GST, Rent, Stock &amp; Permits
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 perspective-stage">
            {plans.map((p) => (
              <div key={p.code} className="glass-3d p-5 text-xs flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-emerald-light border border-emerald-border px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-brand">
                      {p.badge}
                    </span>
                    <Award className="h-4 w-4 text-gold-dark" />
                  </div>
                  <h3 className="text-base font-extrabold text-navy">{p.name}</h3>
                  <div className="space-y-0.5">
                    <div className="text-xl font-extrabold text-emerald-brand">{p.setupFeeLabel}</div>
                    <div className="text-[11px] font-bold text-slate-500">Setup + {p.monthlyFeeLabel} platform fee</div>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{p.scope}</p>
                  <ul className="space-y-1 text-[11px] text-navy">
                    {p.includes.map((i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-brand shrink-0 mt-0.5" /> {i}
                      </li>
                    ))}
                  </ul>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 text-[10px] text-slate-500">
                    <strong>Not Included:</strong> {p.exclusions.join(", ")}
                  </div>
                </div>
                <button
                  onClick={() => setApplyForm((f) => ({ ...f, planCode: p.code }))}
                  className="btn-secondary py-1.5 text-[11px] w-full"
                >
                  Apply for {p.name}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Application Form + Live NMC 6.4 Guard */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={submitApplication} className="lg:col-span-7 glass-3d p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-navy">Stage 1 Franchise Onboarding Application</h2>
            {msg && (
              <div className={`rounded-xl border p-3 text-xs font-bold ${msg.ok ? "bg-emerald-light border-emerald-border text-emerald-brand" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
                {msg.text}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="label">Full Name</label><input className="input text-xs" value={applyForm.applicantName} onChange={(e) => setApplyForm({ ...applyForm, applicantName: e.target.value })} required /></div>
              <div><label className="label">Phone</label><input className="input text-xs" value={applyForm.phone} onChange={(e) => setApplyForm({ ...applyForm, phone: e.target.value })} required /></div>
              <div><label className="label">Email</label><input type="email" className="input text-xs" value={applyForm.email} onChange={(e) => setApplyForm({ ...applyForm, email: e.target.value })} required /></div>
              <div><label className="label">City</label><input className="input text-xs" value={applyForm.city} onChange={(e) => setApplyForm({ ...applyForm, city: e.target.value })} required /></div>
              <div>
                <label className="label">Plan</label>
                <select className="input text-xs" value={applyForm.planCode} onChange={(e) => setApplyForm({ ...applyForm, planCode: e.target.value })}>
                  {plans.map((p) => <option key={p.code} value={p.code}>{p.name} ({p.setupFeeLabel})</option>)}
                </select>
              </div>
              <div><label className="label">State Code</label><input className="input text-xs font-mono" value={applyForm.stateCode} onChange={(e) => setApplyForm({ ...applyForm, stateCode: e.target.value })} /></div>
            </div>
            <div><label className="label">Site / Notes</label><textarea className="input text-xs" rows={2} value={applyForm.notes} onChange={(e) => setApplyForm({ ...applyForm, notes: e.target.value })} /></div>
            <button type="submit" className="btn-primary text-xs">Submit Onboarding Inquiry</button>
          </form>

          {/* Live NMC Clause 6.4 Anti-Kickback Tester */}
          <form onSubmit={runNmcCheck} className="lg:col-span-5 glass-3d p-6 space-y-4 border-rose-200/70">
            <div className="flex items-center gap-2 text-rose-700 text-xs font-extrabold uppercase tracking-wider">
              <ShieldAlert className="h-4 w-4" /> NMC Clause 6.4 Safeguard
            </div>
            <h2 className="text-base font-extrabold text-navy">Live Commission Compliance Validator</h2>
            <p className="text-xs text-slate-600">
              Test any commercial fee model. Doctor referral commissions, prescription-linked kickbacks, specimen referral payouts, and guaranteed-return claims are <strong>automatically blocked</strong>.
            </p>
            <input className="input text-xs" value={checkModel} onChange={(e) => setCheckModel(e.target.value)} placeholder="e.g. Fixed Clinic SaaS Fee" required />
            <button type="submit" className="btn-navy w-full text-xs">Validate Commercial Model</button>
            {checkResult && (
              <div className={`rounded-xl border p-3.5 text-xs ${checkResult.allowed ? "bg-emerald-light border-emerald-border text-emerald-brand" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
                <div className="font-extrabold flex items-center gap-1.5">
                  {checkResult.allowed ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
                  {checkResult.allowed ? "PERMITTED MODEL" : "BLOCKED BY POLICY"}
                </div>
                <p className="mt-1">{checkResult.reason}</p>
              </div>
            )}
          </form>
        </section>

        {/* 12 Agreement Drafting Specs */}
        <section className="space-y-4">
          <h2 className="text-2xl font-extrabold text-navy flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-brand" /> 12 Legal Agreement Drafting Specs (For Counsel Review)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {agreements.map((ag) => (
              <div key={ag.name} className="glass-3d p-4 text-xs space-y-1">
                <div className="font-extrabold text-navy">{ag.name}</div>
                <p className="text-slate-600 leading-relaxed">{ag.clauses}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Official Government Rules Assistant (ZERO fake govt seals!) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold text-navy flex items-center gap-2">
              <Scale className="h-5 w-5 text-emerald-brand" /> Government Rules &amp; Official Portal Links
            </h2>
            <span className="text-[11px] font-bold text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-full">
              Official External Portals Only — Zero Replica Seals
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rules.map((r) => (
              <div key={r.domain} className="glass-3d p-4 text-xs flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-emerald-brand text-[10px] uppercase">{r.authority}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="font-extrabold text-sm text-navy">{r.domain}</div>
                  <p className="text-slate-600">{r.summary}</p>
                </div>
                <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-brand hover:underline">
                  Open Official Portal <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Link href="/compliance" className="btn-primary text-xs">Open Document &amp; QR Studio</Link>
            <Link href="/hq" className="btn-secondary text-xs">Open HQ Franchise Portal</Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
