"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Palette,
  Presentation,
  Printer,
  ShieldCheck,
  Shirt,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PartnerLogoBadge, useCoBrand } from "@/components/CoBrandProvider";
import { BrandLogo } from "@/components/ui";
import {
  BRAND_COLOR_KITS,
  POSITION_TRAINING_KITS,
  UNIFORM_DRESS_CODES,
} from "@/lib/brand-training-kit";

const PROGRESS_STORAGE_KEY = "aurevia_training_progress_v7";

const PPT_SLIDES = [
  {
    num: 1,
    tag: "Executive Overview",
    title: "AUREVIA HEALTH v7.0 — Care Beyond Boundaries",
    titleHi: "AUREVIA HEALTH v7.0 — केयर बियॉन्ड बाउंड्रीज़",
    bullets: [
      "Unified AI + Robotics Connected-Care Super-Platform for Hospitals, Clinics, Pharmacies, Labs & Doorstep Care",
      "Dual-Logo Co-Branding: Every portal, certificate, ID badge, letter & payment slip carries BOTH Company + Partner Logos",
      "Built for Pan-India (28 States + 8 UTs) with zero-trust RBAC, R.Ph safety gates & NMC Clause 6.4 compliance",
    ],
  },
  {
    num: 2,
    tag: "Dual-Logo Architecture",
    title: "Franchise Owner, Doctor, Clinic & Hospital Co-Branding",
    titleHi: "फ़्रेंचाइज़ी, डॉक्टर, क्लिनिक और हॉस्पिटल ड्यूल-लोगो सिस्टम",
    bullets: [
      "Company Logo (AUREVIA HEALTH) + Independent Partner / Doctor / Hospital Logo displayed side-by-side",
      "21 Print-Ready Templates: Offer Letters, Franchise LOI, Gold Certificates, Front/Back IDs, Visiting Cards & Payment Slips",
      "Synchronized 3D Royal Navy (#041E42), Metallic Gold (#D49B27) & Botanical Emerald (#127A4B) Brand Color Kits",
    ],
  },
  {
    num: 3,
    tag: "Clinical & Pharmacy OS",
    title: "Smart Clinic Token TV, Hospital ADT & Pharmacy Pro GST",
    titleHi: "स्मार्ट क्लिनिक टोकन टीवी, हॉस्पिटल ADT और फार्मेसी प्रो GST",
    bullets: [
      "30-Second Doctor Booking, Live Waiting-Room Token TV & Digital Parchi (1-0-1) via WhatsApp",
      "FEFO GST Billing, Party Rates A/B/C/W, 10+1 Schemes, Khata Ageing & CA-Ready GSTR-1/3B JSON",
      "Mandatory Registered Pharmacist (R.Ph) Dual-Key Unlock for Schedule H, H1 & X Medicines",
    ],
  },
  {
    num: 4,
    tag: "Suitcase Homecare & Lab",
    title: "Doorstep Diagnostic Suitcase & 60-Min Home Phlebotomy",
    titleHi: "डोरस्टेप डायग्नोस्टिक सूटकेस और 60-मिनट होम लैब",
    bullets: [
      "8 Scheduled Doorstep Specialties: Pediatrics, Gynaecology, ECG at Home, Heart, Diabetes, Physio, Dental & Senior Care",
      "4-Stage Barcoded Lab Custody: Doorstep Pickup → Cold-Chain Transit → Analyzer QC → Authorised Pathologist PDF",
      "Strict Emergency Boundary: Always-visible 108 / 112 SOS dialer for acute emergencies",
    ],
  },
  {
    num: 5,
    tag: "Nexus Robotics & 10-Min",
    title: "AUREVIA Nexus Robotics OS & 10-Min Dark-Store Dispatch",
    titleHi: "नेक्सस रोबोटिक्स OS और 10-मिनट डार्क-स्टोर डिलीवरी",
    bullets: [
      "AS/RS Dispensing Arms, 2–8°C Cold-Chain Bots, Hospital AMRs & UV-C Sterilizers with Global E-STOP",
      "2 km Geofenced Dark-Stores with Soft Stock Lock, Dynamic ML ETA & OTP Proof-of-Delivery",
      "Anti-Counterfeit Batch QR verification & automated 30/60/90/180-day expiry alerts",
    ],
  },
  {
    num: 6,
    tag: "AI Care & CareShield 50%",
    title: "Family Daily Routine Companion & CareShield 50%+ Aid",
    titleHi: "फैमिली डेली रूटीन और CareShield 50%+ आर्थिक सहायता",
    bullets: [
      "After-login Family Health Memory for Man, Woman, Child & Senior (Vegetables, Fruits, Hydration & Rx Timing)",
      "AUREVIA CareShield 50%–100% Company-Sponsored Financial Aid for patients facing hardship in any area",
      "Zero autonomous AI prescribing — doctors and pharmacists retain 100% clinical authority",
    ],
  },
  {
    num: 7,
    tag: "Branding & Uniform Kit",
    title: "Complete Merchandise, Flex Signage & Staff Dress Code",
    titleHi: "कम्प्लीट ब्रांडिंग मटेरियल, फ्लेक्स साइनेज और ड्रेस कोड",
    bullets: [
      "Role-Specific Uniforms: R.Ph White Coat, Suitcase Teal Scrubs, Reflective Cold-Chain Rider Jacket & Navy Polo",
      "Doctor Flex & Shopfront Signage Studio with 5mm bleed preflight & verified NMC credentials",
      "Vendor QC & Production Milestone Portal (Proof Locked → QC Passed → Dispatched)",
    ],
  },
  {
    num: 8,
    tag: "Franchise & Compliance",
    title: "8 Franchise Tiers, Payments & Pan-India 28+8 Legal Guard",
    titleHi: "8 फ्रेंचाइज़ी प्लान, UPI QR पेमेंट और 28+8 कानूनी सुरक्षा",
    bullets: [
      "Monthly, Annual & One-Time Plans across 8 Healthcare Categories with Razorpay, Soupay & Dynamic UPI QR",
      "T-30 / T-15 / T-7 Auto-Renewal Alerts, SOC Incident Desk & Magic-Byte Private Document Vault",
      "NMC Clause 6.4 Firewall: Zero doctor referral commissions or prescription kickbacks",
    ],
  },
];

export default function TrainingKitPage() {
  const { config, updateConfig } = useCoBrand();
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [selectedRole, setSelectedRole] = useState<string>(POSITION_TRAINING_KITS[0].roleKey);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (saved) setCheckedSteps(JSON.parse(saved) as Record<string, boolean>);
    } catch {
      // ignore
    }
  }, []);

  function toggleStep(roleKey: string, idx: number) {
    const key = `${roleKey}:${idx}`;
    setCheckedSteps((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const activeModule = useMemo(
    () => POSITION_TRAINING_KITS.find((m) => m.roleKey === selectedRole) ?? POSITION_TRAINING_KITS[0],
    [selectedRole]
  );

  const completedCount = activeModule.sopSteps.filter((_, i) => checkedSteps[`${activeModule.roleKey}:${i}`]).length;
  const pct = Math.round((completedCount / activeModule.sopSteps.length) * 100);

  return (
    <AppShell
      title="Position-Wise Training Kit, Brand Color Kit & Dress Code"
      subtitle="Role-specific SOP certification, Dual-Logo branding standards, shopfront signage & uniform specifications"
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            className="btn-secondary py-2 text-xs"
          >
            {lang === "en" ? "हिन्दी में देखें" : "View in English"}
          </button>
          <Link href="/documents-studio?tpl=training-cert" className="btn-gold py-2 text-xs">
            <Award className="h-3.5 w-3.5" /> Issue Training Certificate
          </Link>
          <button type="button" onClick={() => window.print()} className="btn-primary py-2 text-xs">
            <Printer className="h-3.5 w-3.5" /> Print Training &amp; Uniform Kit
          </button>
        </div>
      }
    >
      <div className="space-y-8">
        {/* 1. Dual-Logo Brand Color Kit */}
        <section className="glass-3d p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
                <Palette className="h-3.5 w-3.5 text-gold-dark" /> Dual-Logo Brand Color Kit
              </div>
              <h2 className="mt-1 text-xl font-extrabold text-navy">
                Master Co-Brand Identity &amp; Active Color Palette
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Every portal, letter, certificate, ID card, uniform, and shopfront poster uses your selected Brand Color Kit alongside both logos.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-white px-4 py-2.5 shadow-sm">
              <BrandLogo subtitle="Master Brand" />
              <span className="text-slate-300 font-bold">×</span>
              <PartnerLogoBadge config={config} size="sm" />
              <div className="text-left">
                <div className="text-xs font-extrabold text-navy">{config.partnerName}</div>
                <div className="text-[10px] text-emerald-brand font-bold">{config.brandKitPreset}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {BRAND_COLOR_KITS.map((kit) => {
              const active = config.brandKitPreset === kit.preset;
              return (
                <div
                  key={kit.preset}
                  className={`rounded-2xl border p-4 bg-white/90 space-y-3 transition-all ${
                    active ? "border-emerald-brand ring-2 ring-emerald-brand/20 shadow-md" : "border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-navy">{kit.name}</span>
                    {active && (
                      <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {[
                      { label: "Primary", hex: kit.primary },
                      { label: "Navy", hex: kit.dark },
                      { label: "Gold", hex: kit.gold },
                    ].map((swatch) => (
                      <div key={swatch.label} className="flex-1 text-center">
                        <div
                          className="h-8 rounded-lg border border-slate-200 shadow-inner"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <div className="mt-1 text-[9px] font-mono font-bold text-slate-600">{swatch.hex}</div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{kit.usage}</p>
                  <button
                    type="button"
                    onClick={() =>
                      updateConfig({
                        brandKitPreset: kit.preset,
                        partnerColor: kit.primary,
                        partnerDarkColor: kit.dark,
                        partnerGoldColor: kit.gold,
                      })
                    }
                    className={active ? "btn-primary w-full py-1.5 text-xs" : "btn-secondary w-full py-1.5 text-xs"}
                  >
                    <Sparkles className="h-3.5 w-3.5" /> {active ? "Applied Globally" : "Apply Brand Kit"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. Position-Wise Training Kit */}
        <section className="glass-3d p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
                <GraduationCap className="h-3.5 w-3.5 text-gold-dark" /> Role-Based Certification &amp; SOPs
              </div>
              <h2 className="mt-1 text-xl font-extrabold text-navy">
                Position-Wise Staff &amp; Partner Training Kit (12 Roles)
              </h2>
            </div>
            <Link href="/documents-studio?tpl=shopfront-hero-poster" className="btn-secondary py-2 text-xs">
              Open Shopfront Posters Studio
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {POSITION_TRAINING_KITS.map((mod) => {
                const done = mod.sopSteps.filter((_, i) => checkedSteps[`${mod.roleKey}:${i}`]).length;
                const isSelected = mod.roleKey === selectedRole;
                return (
                  <button
                    key={mod.roleKey}
                    type="button"
                    onClick={() => setSelectedRole(mod.roleKey)}
                    className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 transition-all ${
                      isSelected
                        ? "bg-navy text-white border-navy shadow-md font-bold"
                        : "bg-white text-navy border-slate-200 hover:border-emerald-brand"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{lang === "hi" ? mod.titleHi : mod.title}</div>
                      <div className={`text-[10px] ${isSelected ? "text-emerald-200" : "text-slate-500"}`}>
                        {mod.badge} • {done}/{mod.sopSteps.length} SOPs
                      </div>
                    </div>
                    {done === mod.sopSteps.length && (
                      <CheckCircle2 className={`h-4 w-4 shrink-0 ${isSelected ? "text-gold-brand" : "text-emerald-brand"}`} />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-block rounded-full bg-emerald-light border border-emerald-border px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-brand uppercase">
                    {activeModule.badge}
                  </span>
                  <h3 className="mt-2 text-2xl font-extrabold text-navy">
                    {lang === "hi" ? activeModule.titleHi : activeModule.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {lang === "hi" ? activeModule.summaryHi : activeModule.summaryEn}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-emerald-brand">{pct}%</div>
                  <div className="text-[10px] font-bold text-slate-500">SOP Readiness</div>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#062447] to-[#0D9488] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-navy flex items-center gap-1.5">
                  <ClipboardCheck className="h-4 w-4 text-emerald-brand" /> Mandatory Daily SOP Checklist
                </div>
                {activeModule.sopSteps.map((step, idx) => {
                  const isDone = Boolean(checkedSteps[`${activeModule.roleKey}:${idx}`]);
                  return (
                    <label
                      key={idx}
                      className={`flex items-start gap-3 rounded-xl border p-3 text-xs cursor-pointer transition ${
                        isDone
                          ? "border-emerald-300 bg-emerald-50/70 text-navy"
                          : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-white"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggleStep(activeModule.roleKey, idx)}
                        className="mt-0.5 accent-emerald-brand h-4 w-4"
                      />
                      <span className={isDone ? "font-semibold" : ""}>{step}</span>
                    </label>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
                  <div className="font-extrabold text-amber-950 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-amber-700" /> Safety &amp; Compliance Gate
                  </div>
                  <p className="mt-1 text-amber-900">{activeModule.safetyGate}</p>
                </div>
                <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-3.5">
                  <div className="font-extrabold text-navy">Target Operational KPIs</div>
                  <p className="mt-1 text-slate-700 font-medium">{activeModule.kpiTarget}</p>
                </div>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
                <Link href={activeModule.portalHref} className="btn-navy py-2 px-4 text-xs">
                  {activeModule.portalLabel}
                </Link>
                <Link href="/documents-studio?tpl=training-cert" className="btn-gold py-2 px-4 text-xs">
                  <Award className="h-3.5 w-3.5" /> Print Dual-Logo Training Certificate
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Uniform & Dress Code Kit */}
        <section className="glass-3d p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
                <Shirt className="h-3.5 w-3.5 text-gold-dark" /> Field, Store &amp; Delivery Dress Code
              </div>
              <h2 className="mt-1 text-xl font-extrabold text-navy">
                Employee, Delivery Rider &amp; Homecare Uniform Standard
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/brand-studio" className="btn-secondary py-2 text-xs">
                Customize T-Shirt &amp; Jersey SVG
              </Link>
              <Link href="/documents-studio?tpl=uniform-poster" className="btn-primary py-2 text-xs">
                Print Back-Office Uniform Poster
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {UNIFORM_DRESS_CODES.map((u) => (
              <div key={u.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-navy">
                      {lang === "hi" ? u.roleTitleHi : u.roleTitle}
                    </h3>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: u.primaryColorHex }} title={u.primaryColorHex} />
                      <span className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: u.accentColorHex }} title={u.accentColorHex} />
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs font-semibold text-navy">
                    {u.garment}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong className="text-emerald-brand">Dual-Logo Placement:</strong> {u.logoPlacement}
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-700">
                    {u.mandatoryGear.map((g) => (
                      <li key={g} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-brand shrink-0" />
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl bg-emerald-light/60 border border-emerald-border p-2.5 text-[10px] font-semibold text-emerald-950">
                  <strong>Hygiene &amp; Safety:</strong> {u.hygieneRule}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Interactive 3D Dual-Logo Executive PPT & Pitch Deck */}
        <section className="glass-3d p-6 space-y-5 border-2 border-[#D49B27]/50">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-navy">
                <Presentation className="h-3.5 w-3.5 text-gold-dark" /> Interactive 8-Slide Dual-Logo PPT Deck
              </div>
              <h2 className="mt-1 text-xl font-extrabold text-navy">
                Executive Partner Pitch, Onboarding &amp; Training Presentation
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                disabled={slideIdx === 0}
                className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <span className="font-mono text-xs font-extrabold text-navy px-2">
                Slide {slideIdx + 1} / {PPT_SLIDES.length}
              </span>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => Math.min(PPT_SLIDES.length - 1, i + 1))}
                disabled={slideIdx === PPT_SLIDES.length - 1}
                className="btn-navy py-1.5 px-3 text-xs disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Active 3D Slide Stage */}
          {(() => {
            const slide = PPT_SLIDES[slideIdx];
            return (
              <div className="rounded-3xl overflow-hidden border-2 border-[#D49B27]/70 bg-gradient-to-br from-[#041E42] via-[#0A2E66] to-[#041E42] text-white p-6 sm:p-10 shadow-[0_24px_60px_-20px_rgba(4,30,66,0.55)] space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D49B27]/40 pb-4">
                  <BrandLogo dark subtitle="AUREVIA HEALTH" />
                  <div className="flex items-center gap-2.5 rounded-2xl bg-white/10 border border-[#D49B27]/40 px-3.5 py-1.5">
                    <div className="text-right">
                      <div className="text-xs font-extrabold text-[#F3D37A]">{config.partnerName}</div>
                      <div className="text-[10px] text-slate-200">{config.partnerCity} • {config.partnerCode}</div>
                    </div>
                    <PartnerLogoBadge config={config} size="sm" />
                  </div>
                </div>

                <div className="space-y-3">
                  <span className="inline-block rounded-full bg-[#D49B27] text-navy px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-widest">
                    Slide 0{slide.num} • {slide.tag}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                    {lang === "hi" ? slide.titleHi : slide.title}
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {slide.bullets.map((b) => (
                    <div key={b} className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-100">
                      <CheckCircle2 className="h-4 w-4 text-[#F3D37A] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-300 border-t border-white/15">
                  <span>AUREVIA HEALTH v7.0 • Dual-Logo Partner Presentation</span>
                  <span>Click &quot;Print Training &amp; Uniform Kit&quot; above to export PDF</span>
                </div>
              </div>
            );
          })()}

          {/* Slide Thumbnails */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {PPT_SLIDES.map((s, idx) => (
              <button
                key={s.num}
                type="button"
                onClick={() => setSlideIdx(idx)}
                className={`rounded-xl border p-2 text-left text-[10px] transition-all ${
                  slideIdx === idx
                    ? "bg-navy text-[#F3D37A] border-[#D49B27] font-extrabold shadow"
                    : "bg-white text-navy border-slate-200 hover:border-gold-brand font-semibold"
                }`}
              >
                <div className="font-mono text-[9px] opacity-75">0{s.num}</div>
                <div className="truncate">{s.tag}</div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
