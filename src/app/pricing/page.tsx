"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, Bell, CheckCircle2, RefreshCw, ShieldCheck, Sparkles, XCircle } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AUREVIA_FRANCHISE_PLANS } from "@/lib/aurevia-data";
import { CATEGORY_FRANCHISE_PLANS, getPriceForMode, type BillingMode } from "@/lib/pricing-catalog";
import { formatInr } from "@/lib/constants";

const SAAS_PLANS = [
  {
    code: "STARTER",
    name: "Starter",
    monthly: 999,
    desc: "Single local pharmacy or solo clinic getting online with GST billing & QR.",
    features: ["Public storefront & QR card", "Basic FEFO POS & GST bills", "Up to 2 staff users & 1 rider", "250 AI credits/mo", "Auto expiry & renewal alerts"],
    popular: false,
  },
  {
    code: "GROWTH",
    name: "Growth",
    monthly: 2499,
    desc: "Growing pharmacy/clinic adding CRM, WhatsApp drafts & chronic refill reminders.",
    features: ["Everything in Starter", "CRM & DPDP consent tracking", "RefillDesk reminder cards", "Up to 5 users & 3 riders", "1,000 AI credits/mo"],
    popular: false,
  },
  {
    code: "PROFESSIONAL",
    name: "Professional",
    monthly: 4999,
    desc: "Multi-module healthcare store with GRN, wholesale slabs & delivery OTP.",
    features: ["Everything in Growth", "Purchase/GRN + 30/60/90/180 expiry", "Party Rates A/B/C/W & 10+1", "GSTR-1 / 3B JSON exports", "2,500 AI credits/mo"],
    popular: true,
  },
  {
    code: "BUSINESS",
    name: "Business",
    monthly: 8999,
    desc: "Multi-branch chain (up to 5 outlets) with clinic token TV & central stock.",
    features: ["Up to 5 branches & 25 users", "Clinic Token TV & 7 AI agents", "Dual-Logo Co-Branding", "16-Template Doc & ID Studio", "6,000 AI credits/mo"],
    popular: false,
  },
  {
    code: "FRANCHISE_NETWORK",
    name: "Franchise Network",
    monthly: 19999,
    desc: "Pan-India franchise HQ with royalty ledger, territory checks & robotics twin.",
    features: ["Up to 50 outlets & 200 users", "Dual-Logo headers on every portal", "Commission Slab Engine (NMC 6.4)", "AUREVIA Nexus Robotics OS twin", "25,000 AI credits/mo"],
    popular: false,
  },
  {
    code: "ENTERPRISE",
    name: "Hospital / Enterprise",
    monthly: 49999,
    desc: "Multi-site hospital OPD/IPD/ADT, LIS lab & dedicated robotics integration SLA.",
    features: ["Up to 500 outlets & SSO/RLS", "Hospital ADT + AMR/UV-C gateway", "Custom ERP/ABDM connectors", "Dedicated SRE & compliance pack", "1,00,000 AI credits/mo"],
    popular: false,
  },
];

export default function PricingPage() {
  const [mode, setMode] = useState<BillingMode>("MONTHLY");
  const annual = mode === "ANNUAL";

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="pricing" subtitle="Monthly & Annual Pricing + Auto-Renewal" />

      {/* Bright Luxury Hero */}
      <section className="glass-banner-light border-b border-white/90 rounded-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-amber-200 px-4 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-gold-dark shadow-sm">
            <Sparkles className="h-3.5 w-3.5" /> Transparent SaaS &amp; Franchise Pricing • Auto-Renewal Shield
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy max-w-3xl mx-auto leading-tight">
            Simple Monthly Plans Built to Scale Your Pharmacy, Clinic &amp; Hospital
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto">
            Fixed software subscriptions &amp; disclosed platform fees — <strong>zero hidden renewal traps, zero doctor referral commissions (NMC Clause 6.4)</strong>. Automated reminders trigger at <strong>30, 15, 7, and 1 day</strong> before expiry.
          </p>

          {/* 3-Way Billing Mode Switcher: Monthly | Annual | One-Time */}
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-white/90 border border-slate-200 p-1.5 shadow-sm">
            <button
              onClick={() => setMode("MONTHLY")}
              className={mode === "MONTHLY" ? "btn-primary py-2 px-5 text-xs" : "px-5 py-2 text-xs font-bold text-slate-600 rounded-xl"}
            >
              Monthly Plans
            </button>
            <button
              onClick={() => setMode("ANNUAL")}
              className={mode === "ANNUAL" ? "btn-gold py-2 px-5 text-xs" : "px-5 py-2 text-xs font-bold text-slate-600 rounded-xl"}
            >
              Annual Plans <span className="ml-1 text-[10px] uppercase">Save 15%</span>
            </button>
            <button
              onClick={() => setMode("ONE_TIME")}
              className={mode === "ONE_TIME" ? "btn-navy py-2 px-5 text-xs" : "px-5 py-2 text-xs font-bold text-slate-600 rounded-xl"}
            >
              One-Time Setup / Licence
            </button>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 space-y-14">
        {/* Category-Specific Single-Franchise & Hospital Plans */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand">Single-Franchise &amp; Facility Plans</div>
              <h2 className="text-2xl font-extrabold text-navy">Medical Store, Clinic, Physio, Lab, Blood Bank &amp; Hospital Plans</h2>
            </div>
            <span className="text-xs font-bold text-slate-500">Showing <strong>{mode.replace("_", " ")}</strong> pricing (+18% GST)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 perspective-stage">
            {CATEGORY_FRANCHISE_PLANS.map((cp) => {
              const price = getPriceForMode(cp, mode);
              return (
                <div key={cp.code} className={`glass-3d p-5 flex flex-col justify-between gap-4 ${cp.popular ? "ring-2 ring-emerald-brand" : ""}`}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="rounded-full bg-emerald-light border border-emerald-border px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-brand">
                        {cp.categoryLabel}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">{mode.replace("_", " ")}</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-navy">{cp.name}</h3>
                    <div className="text-2xl font-extrabold text-emerald-brand">
                      {formatInr(price)}
                      <span className="text-[11px] font-semibold text-slate-500">
                        {mode === "MONTHLY" ? "/mo" : mode === "ANNUAL" ? "/yr" : " one-time"}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">{cp.tagline}</p>
                    <ul className="space-y-1 text-[11px] text-navy pt-2 border-t border-slate-200/70">
                      {cp.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-brand shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link href={`/subscribe?plan=${cp.code}&cycle=${mode}`} className="btn-primary text-xs w-full py-2">
                    Select {cp.categoryLabel} Plan <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6 SaaS Plans */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 perspective-stage">
          {SAAS_PLANS.map((p) => {
            const displayPrice = mode === "ONE_TIME" ? p.monthly * 18 : annual ? Math.round(p.monthly * 0.85) : p.monthly;
            return (
              <div
                key={p.code}
                className={`glass-3d p-6 flex flex-col justify-between gap-5 ${
                  p.popular ? "ring-2 ring-emerald-brand border-emerald-border shadow-xl" : ""
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-extrabold text-navy">{p.name}</h2>
                    {p.popular && (
                      <span className="rounded-full bg-emerald-brand text-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{p.desc}</p>
                  <div className="pt-1">
                    <span className="text-3xl font-extrabold text-emerald-brand">{formatInr(displayPrice)}</span>
                    <span className="text-xs font-bold text-slate-500"> / month + GST</span>
                    {annual && (
                      <div className="text-[11px] font-bold text-gold-dark mt-0.5">
                        Billed {formatInr(displayPrice * 12)} / year (15% savings)
                      </div>
                    )}
                  </div>
                  <ul className="space-y-2 text-xs text-navy pt-2 border-t border-slate-200/70">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-brand shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-col gap-2">
                  <Link href={`/subscribe?plan=${p.code}&cycle=${mode}`} className={p.popular ? "btn-primary text-xs w-full" : "btn-navy text-xs w-full"}>
                    Pay {mode.replace("_", " ")} via UPI QR / Razorpay / Soupay <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link href="/renewals" className="btn-secondary text-xs w-full">
                    Manage Auto-Renewal
                  </Link>
                </div>
              </div>
            );
          })}
        </section>

        {/* Automated Expiry & Renewal Lifecycle Banner */}
        <section className="glass-banner-light p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-brand">
              <Bell className="h-4 w-4" /> Zero-Surprise Automated Renewal Engine
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy">
              Automatic Notifications Before Any Plan or Drug Licence Expires
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              The system continuously monitors <strong>Monthly SaaS Plans</strong>, <strong>Form 20/21 Drug Licences</strong>, and <strong>Franchise Agreements</strong>. Automated WhatsApp, Email, and in-dashboard alerts fire at <strong>T-30, T-15, T-7, and T-1 days</strong> with 1-click GST renewal invoices.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link href="/renewals" className="btn-primary text-xs">
                <RefreshCw className="h-3.5 w-3.5" /> Open Renewal Command Center
              </Link>
              <Link href="/documents-studio" className="btn-gold text-xs">
                Dual-Logo Co-Brand Studio
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-xs">
            {[
              { day: "T-30 Days", text: "Friendly Email + Dashboard Digest", cls: "bg-sky-50 border-sky-200 text-sky-900" },
              { day: "T-15 Days", text: "Draft GST Renewal Invoice Ready", cls: "bg-amber-50 border-amber-200 text-amber-900" },
              { day: "T-7 Days", text: "Urgent WhatsApp + Header Banner", cls: "bg-orange-50 border-orange-200 text-orange-900" },
              { day: "Grace Period", text: "Read-only safety lock — zero data loss", cls: "bg-rose-50 border-rose-200 text-rose-900" },
            ].map((step) => (
              <div key={step.day} className={`rounded-2xl border p-3.5 shadow-sm ${step.cls}`}>
                <div className="font-extrabold text-sm">{step.day}</div>
                <div className="mt-1 text-[11px] opacity-90">{step.text}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Franchise One-Time Setup + Monthly Plans Comparison */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand">PRD v3.0 Partner Network</div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy">8 Franchise Plans (Includes Dual-Logo Co-Branding)</h2>
            </div>
            <Link href="/franchise-plans" className="btn-secondary text-xs">Full Disclosures &amp; Legal Suite →</Link>
          </div>
          <div className="table-wrap">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Franchise Tier</th>
                  <th className="th">One-Time Setup</th>
                  <th className="th">Monthly Platform Fee</th>
                  <th className="th">Scope</th>
                  <th className="th">Exclusions</th>
                </tr>
              </thead>
              <tbody>
                {AUREVIA_FRANCHISE_PLANS.map((fp) => (
                  <tr key={fp.code}>
                    <td className="td text-xs font-extrabold text-navy">
                      <div className="flex items-center gap-1.5">
                        <Award className="h-3.5 w-3.5 text-gold-dark shrink-0" />
                        {fp.name}
                      </div>
                    </td>
                    <td className="td text-xs font-bold text-emerald-brand">{fp.setupFeeLabel}</td>
                    <td className="td text-xs font-bold text-navy">{fp.monthlyFeeLabel}</td>
                    <td className="td text-xs text-slate-600 max-w-xs">{fp.scope}</td>
                    <td className="td text-[11px] text-slate-500 max-w-xs">
                      <span className="inline-flex items-start gap-1">
                        <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
                        {fp.exclusions.join(", ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Compliance Note */}
        <div className="rounded-2xl border border-emerald-border bg-emerald-light/70 p-4 text-xs text-navy flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-emerald-brand shrink-0 mt-0.5" />
          <span>
            <strong>Illustrative Pricing Disclosure:</strong> All prices shown are draft commercial proposals excluding applicable GST, physical rent, fit-out, drug stock, lab analysers, robot hardware, salaries, and local regulatory fees. Zero guaranteed earnings or payback claims.
          </span>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
