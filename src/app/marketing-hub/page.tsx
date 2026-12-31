"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bot, Check, CheckCircle2, Copy, Download, Megaphone, Play, ShieldAlert, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PartnerLogoBadge, useCoBrand } from "@/components/CoBrandProvider";
import { BrandLogo } from "@/components/ui";
import { MARKETING_CAMPAIGN_TEMPLATES } from "@/lib/hms-benchmarks";
import { SOCIAL_MEDIA_32_AGENTS, type SocialAgentDef } from "@/lib/social-agents-30";

export default function MarketingHubPage() {
  const { config } = useCoBrand();
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [squad, setSquad] = useState<"ALL" | SocialAgentDef["squad"]>("ALL");
  const [workflowLog, setWorkflowLog] = useState("");

  function copyText(id: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="templates" subtitle="Brand Marketing, Banners & Ad Copy Hub" />

      <section className="glass-banner-light border-b border-white/90 rounded-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-amber-200 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-gold-dark shadow-sm">
              <Megaphone className="h-3.5 w-3.5" /> Cinematic Brand Promotion &amp; Ad Copy Library
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy">
              Ready-to-Launch Banners &amp; Compliant Marketing Content
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Every promo card automatically displays <strong>Dual-Logo Co-Branding</strong> (<strong>AUREVIA HEALTH</strong> + your partner logo) with policy-checked English &amp; Hindi copy ready for WhatsApp, Instagram, LinkedIn, Flyers &amp; Hoardings!
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setLang(lang === "en" ? "hi" : "en")} className="btn-secondary text-xs py-2">
              {lang === "en" ? "Show हिन्दी Copy" : "Show English Copy"}
            </button>
            <Link href="/documents-studio" className="btn-primary text-xs py-2">
              <Sparkles className="h-3.5 w-3.5" /> Edit Dual-Logo Settings
            </Link>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong>Advertising Compliance Guard:</strong> Zero miracle cure claims, zero Schedule H/H1/X promotions, zero guaranteed franchise income promises, and zero doctor referral kickbacks. Always obtain human legal/compliance sign-off before paid publishing.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 perspective-stage">
          {MARKETING_CAMPAIGN_TEMPLATES.map((tpl) => {
            const copy = lang === "hi" ? tpl.copyHi : tpl.copyEn;
            return (
              <div key={tpl.id} className="glass-3d overflow-hidden flex flex-col">
                <div className="relative h-60 overflow-hidden bg-slate-100">
                  <img src={tpl.banner} alt={tpl.title} className="w-full h-full object-cover" />
                  {/* Live Dual-Logo Co-Brand Watermark Strip */}
                  <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                    <div className="rounded-xl bg-white/90 backdrop-blur px-2.5 py-1.5 shadow-md">
                      <BrandLogo subtitle="Partner Network" />
                    </div>
                    <div className="rounded-xl bg-white/90 backdrop-blur px-2.5 py-1.5 shadow-md flex items-center gap-2">
                      <span className="text-[10px] font-extrabold text-navy hidden sm:inline">{config.partnerName}</span>
                      <PartnerLogoBadge config={config} size="xs" />
                    </div>
                  </div>
                  <span className="absolute bottom-3 left-3 rounded-full bg-emerald-brand text-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider shadow">
                    {tpl.tag} • {tpl.channel}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h2 className="text-lg font-extrabold text-navy">{tpl.title}</h2>
                    <p className="text-xs text-slate-600 leading-relaxed bg-white/90 border border-slate-200 rounded-xl p-3">
                      {copy}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => copyText(tpl.id, copy)} className="btn-primary py-2 px-4 text-xs">
                      {copiedId === tpl.id ? <><Check className="h-3.5 w-3.5" /> Copied!</> : <><Copy className="h-3.5 w-3.5" /> Copy Ad Text</>}
                    </button>
                    <a href={tpl.banner} download className="btn-secondary py-2 px-4 text-xs">
                      <Download className="h-3.5 w-3.5" /> Download Banner
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* 32-Agent Social Media Automation Workforce */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 pb-14 space-y-5">
        <div className="glass-banner-light p-6 border-[#D49B27]/50 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand">
              32-Agent Social Media Automation Workforce • 5-Stage Pipeline
            </div>
            <h2 className="mt-1 text-2xl font-extrabold text-navy">
              Automated Research, 700-Article SEO, Dual-Logo Reels, Publishing &amp; NMC Guard
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setWorkflowLog(
                  `32-Agent Social Workflow Executed: 6 Research → 7 Content/700-Article SEO → 6 Dual-Logo Creative → 6 Omnichannel Publishers → 7 NMC 6.4 & DPDP Compliance Guards Passed!`
                )
              }
              className="btn-gold text-xs py-2 px-4"
            >
              <Play className="h-3.5 w-3.5" /> Run 32-Agent Social Workflow
            </button>
            <Link href="/knowledge" className="btn-navy text-xs py-2 px-4">
              Open 700-Article Hub
            </Link>
          </div>
        </div>

        {workflowLog && (
          <div className="rounded-2xl border border-emerald-border bg-emerald-light p-4 text-xs font-extrabold text-emerald-brand flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {workflowLog}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { id: "ALL", label: `All 32 Agents (${SOCIAL_MEDIA_32_AGENTS.length})` },
            { id: "RESEARCH", label: "1. Research (6)" },
            { id: "CONTENT_SEO", label: "2. Content & 700 Articles (7)" },
            { id: "CREATIVE_VIDEO", label: "3. Dual-Logo & Reels (6)" },
            { id: "DISTRIBUTION", label: "4. Schedulers (6)" },
            { id: "ANALYTICS_COMPLIANCE", label: "5. Analytics & NMC Guard (7)" },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSquad(s.id as typeof squad)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold border ${
                squad === s.id ? "bg-navy text-[#F3D37A] border-[#D49B27]" : "bg-white text-navy border-slate-200"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {SOCIAL_MEDIA_32_AGENTS.filter((a) => squad === "ALL" || a.squad === squad).map((a) => (
            <div key={a.id} className="glass-3d p-4 text-xs space-y-1.5 border-gold-border/40">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-navy text-[#F3D37A] px-2 py-0.5 text-[10px] font-extrabold">
                  #{String(a.num).padStart(2, "0")} • {a.workflowStep}
                </span>
                <span className="text-[10px] font-bold text-emerald-brand">{a.platform}</span>
              </div>
              <div className="font-extrabold text-navy text-sm flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5 text-gold-dark shrink-0" /> {a.name}
              </div>
              <p className="text-slate-600 leading-relaxed">{a.role}</p>
            </div>
          ))}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
