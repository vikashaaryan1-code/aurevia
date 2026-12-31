"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Clock, Play, Search, ShieldCheck, Sparkles, X } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import type { KnowledgeArticle } from "@/lib/articles-700";

export default function KnowledgeHubPage() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("ALL");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<KnowledgeArticle[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [totalCatalog, setTotalCatalog] = useState(700);
  const [totalFiltered, setTotalFiltered] = useState(700);
  const [totalPages, setTotalPages] = useState(1);
  const [activeArticle, setActiveArticle] = useState<KnowledgeArticle | null>(null);

  // 8-Step SEO Blog & SOP Automation Pipeline state
  const [pipeKeyword, setPipeKeyword] = useState("Cold-Chain Insulin Storage");
  const [pipeCategory, setPipeCategory] = useState("Pharmacy & Rx Safety");
  const [pipeMode, setPipeMode] = useState<"SEO_ARTICLE" | "CLINICAL_SOP">("SEO_ARTICLE");
  const [pipeBusy, setPipeBusy] = useState(false);
  const [pipeResult, setPipeResult] = useState<{
    title: string;
    metaTitle: string;
    metaDescription: string;
    seoScore: number;
    clearanceStatus: string;
    sopChecklist: string[];
    steps: Array<{ step: number; name: string; detail: string }>;
  } | null>(null);

  async function runSeoPipeline(e: React.FormEvent) {
    e.preventDefault();
    if (!pipeKeyword.trim() || pipeBusy) return;
    setPipeBusy(true);
    try {
      const res = await fetch("/api/v1/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "RUN_SEO_PIPELINE",
          keyword: pipeKeyword.trim(),
          category: pipeCategory,
          mode: pipeMode,
        }),
      });
      const j = await res.json();
      if (j.ok && j.data?.generated) {
        setPipeResult(j.data.generated);
      }
    } finally {
      setPipeBusy(false);
    }
  }

  async function load(targetPage = page) {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category !== "ALL") params.set("category", category);
    params.set("page", String(targetPage));
    params.set("limit", "24");
    const res = await fetch(`/api/v1/knowledge?${params.toString()}`);
    const j = await res.json();
    if (j.ok) {
      setItems(j.data.items || []);
      setCategories(j.data.categories || []);
      setTotalCatalog(j.data.totalCatalog || 700);
      setTotalFiltered(j.data.totalFiltered || 0);
      setTotalPages(j.data.totalPages || 1);
      setPage(j.data.page || 1);
    }
  }

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader subtitle="700-Article Healthcare & Pharmacy Knowledge Hub" />

      <section className="glass-banner-light border-b border-gold-border/40 rounded-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-navy text-[#F3D37A] px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-widest">
            <Sparkles className="h-3.5 w-3.5" /> {totalCatalog} Clinician &amp; R.Ph Reviewed Articles • SEO / AEO / GEO Ready
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy max-w-4xl">
            700-Article Healthcare, Pharmacy, Nutrition &amp; Compliance Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-700 max-w-3xl">
            Explore 10 structured clinical &amp; operational pillars — from Schedule H/H1/X prescription safety, daily vegetables/fruits, women&apos;s &amp; child health, and Ayurveda to ABDM/NHCX, Robotics, and NMC Clause 6.4 governance.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load(1);
            }}
            className="flex flex-col sm:flex-row gap-2 max-w-2xl pt-1"
          >
            <input
              className="input text-xs flex-1"
              placeholder="Search 700 articles (e.g. HbA1c, Cold-Chain, PCOS, Vegetables, NMC 6.4)..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button type="submit" className="btn-navy text-xs px-5 py-2.5 justify-center">
              <Search className="h-4 w-4" /> Search Articles
            </button>
          </form>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* 8-Step SEO Blog & Automatic SOP Pipeline */}
        <section className="glass-3d p-6 space-y-4 border-2 border-[#D49B27]/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand">
                8-Step SEO Blog &amp; Automatic SOP Pipeline • API v7
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-navy">
                From Keyword → Topic Cluster → Outline → SEO Content → Auto SOP &amp; Clearance
              </h2>
            </div>
            <span className="rounded-full bg-navy text-[#F3D37A] px-3 py-1 text-[10px] font-extrabold">
              NMC 6.4 &amp; R.Ph Cleared
            </span>
          </div>

          <form onSubmit={runSeoPipeline} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-4">
              <label className="label">Target Keyword / SOP Topic</label>
              <input className="input text-xs" value={pipeKeyword} onChange={(e) => setPipeKeyword(e.target.value)} required />
            </div>
            <div className="sm:col-span-3">
              <label className="label">Pillar Category</label>
              <select className="input text-xs" value={pipeCategory} onChange={(e) => setPipeCategory(e.target.value)}>
                {(categories.length > 0 ? categories : ["Pharmacy & Rx Safety"]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="label">Output Type</label>
              <select className="input text-xs" value={pipeMode} onChange={(e) => setPipeMode(e.target.value as "SEO_ARTICLE" | "CLINICAL_SOP")}>
                <option value="SEO_ARTICLE">SEO / AEO Blog + SOP</option>
                <option value="CLINICAL_SOP">Automatic Role SOP</option>
              </select>
            </div>
            <button type="submit" disabled={pipeBusy} className="btn-gold py-2.5 text-xs sm:col-span-2 justify-center">
              <Play className="h-3.5 w-3.5" /> {pipeBusy ? "Running..." : "Run 8-Step"}
            </button>
          </form>

          {pipeResult && (
            <div className="space-y-4 pt-2 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-navy">{pipeResult.title}</div>
                  <div className="text-[11px] text-slate-600">Meta: {pipeResult.metaTitle} — {pipeResult.metaDescription}</div>
                </div>
                <span className="rounded-full bg-emerald-light border border-emerald-border px-3 py-1 text-xs font-extrabold text-emerald-brand">
                  SEO Score: {pipeResult.seoScore}/100 • {pipeResult.clearanceStatus.replace(/_/g, " ")}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {pipeResult.steps.map((s) => (
                  <div key={s.step} className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1">
                    <div className="font-mono text-[10px] font-extrabold text-navy bg-gold-soft px-2 py-0.5 rounded w-fit">
                      STEP 0{s.step} • {s.name}
                    </div>
                    <div className="text-[11px] text-slate-600">{s.detail}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-emerald-light/60 border border-emerald-border p-3.5 text-xs space-y-1">
                <div className="font-extrabold text-navy">Auto-Generated Compliance &amp; SOP Clearance Checklist:</div>
                <ul className="list-disc pl-5 text-[11px] text-slate-700 space-y-0.5">
                  {pipeResult.sopChecklist.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("ALL")}
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold border transition-all ${
              category === "ALL" ? "bg-navy text-[#F3D37A] border-[#D49B27]" : "bg-white text-navy border-slate-200 hover:border-gold-brand"
            }`}
          >
            All Categories ({totalCatalog})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold border transition-all ${
                category === cat ? "bg-navy text-[#F3D37A] border-[#D49B27]" : "bg-white text-navy border-slate-200 hover:border-gold-brand"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing <strong>{items.length}</strong> of <strong>{totalFiltered}</strong> matching articles (Page {page} of {totalPages})
          </span>
          <Link href="/patient" className="font-extrabold text-emerald-brand hover:underline">
            Apply Insights in Family Health Hub →
          </Link>
        </div>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 perspective-stage">
          {items.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => setActiveArticle(art)}
              className="text-left glass-3d p-5 flex flex-col justify-between gap-3 border-gold-border/40 hover:border-[#D49B27]"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-mono font-extrabold text-navy bg-gold-soft border border-gold-border px-2 py-0.5 rounded">
                    {art.id}
                  </span>
                  <span className="text-slate-500 font-semibold flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {art.readingTimeMin} min read
                  </span>
                </div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-brand">
                  {art.category}
                </div>
                <h2 className="text-sm font-extrabold text-navy leading-snug">{art.title}</h2>
                <p className="text-xs text-slate-600 line-clamp-2">{art.summary}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                {art.tags.map((t) => (
                  <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {t}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => load(page - 1)}
            className="btn-secondary py-2 px-4 text-xs disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="font-mono text-xs font-extrabold text-navy">
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => load(page + 1)}
            className="btn-navy py-2 px-4 text-xs disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </main>

      {/* Full Article Reader Modal */}
      {activeArticle && (
        <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-[#D49B27] max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="rounded-full bg-navy text-[#F3D37A] px-2.5 py-0.5 text-[10px] font-extrabold">
                  {activeArticle.id} • {activeArticle.category}
                </span>
                <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-navy">{activeArticle.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="rounded-xl border border-slate-200 p-2 text-navy hover:bg-slate-100"
                aria-label="Close article"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{activeArticle.summary}</p>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2">
              <div className="text-xs font-extrabold text-navy flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-emerald-brand" /> Key Clinical &amp; Operational Takeaways
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                {activeArticle.keyTakeaways.map((k) => (
                  <li key={k} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-brand shrink-0 mt-0.5" />
                    <span>{k}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <span>{activeArticle.safetyNote}</span>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
              <Link href="/patient" className="btn-primary text-xs py-2 px-4">
                Open Family Routine &amp; CareShield
              </Link>
              <Link href="/directory" className="btn-navy text-xs py-2 px-4">
                Find Verified Doctor / Store
              </Link>
            </div>
          </div>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}
