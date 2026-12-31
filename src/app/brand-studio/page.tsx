"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Download,
  FileCode2,
  IdCard,
  Image as ImageIcon,
  Palette,
  Printer,
  ShieldAlert,
  Shirt,
  Sparkles,
  Store,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  type BrandConfig,
  type BrandPalette,
  TSHIRT_SIZE_CHART,
  generateBannerSvg,
  generateCertificateSvg,
  generateIdCardSvg,
  generateLogoSvg,
  generateTshirtSvg,
  generateVisitingCardSvg,
} from "@/lib/brand-svg";

const PRESETS: Array<{ label: string; badge: string; patch: Partial<BrandConfig> }> = [
  {
    label: "AUREVIA HEALTH",
    badge: "Master Brand",
    patch: {
      brandName: "AUREVIA HEALTH",
      subLabel: "PHARMACY • HEALTHCARE • WELLNESS",
      tagline: "Care Beyond Boundaries.",
      partnerName: "Aurevia Partner Pharmacy",
      website: "aurevia.akuldravin.com",
    },
  },
  {
    label: "Doctor & Clinic Co-Brand",
    badge: "Dual-Logo",
    patch: {
      brandName: "AUREVIA HEALTH",
      subLabel: "DOCTOR & CLINIC NETWORK",
      tagline: "Care Beyond Boundaries. • 30s OPD & Digital Parchi",
      partnerName: "Dr. Sharma Smart Clinic — Patna",
      website: "clinic.aurevia.akuldravin.com",
    },
  },
  {
    label: "Hospital & Franchise Co-Brand",
    badge: "Enterprise",
    patch: {
      brandName: "AUREVIA HEALTH",
      subLabel: "HOSPITAL & PHARMACY OS",
      tagline: "Care Beyond Boundaries. • Express OTP Delivery",
      partnerName: "Makkah Flagship Hospital & Pharmacy",
      website: "partner.aurevia.akuldravin.com",
    },
  },
];

const FRONT_BANNER_SIZES = [
  { id: "fascia-10x3", label: "10 × 3 ft Main Shop Front Fascia", w: 2400, h: 720, headline: "TRUSTED PHARMACY & WELLNESS" },
  { id: "side-6x3", label: "6 × 3 ft Side / Road Banner", w: 2000, h: 1000, headline: "MEDICINES • OTC • DIAGNOSTICS" },
  { id: "hoarding-8x4", label: "8 × 4 ft Grand Opening Hoarding", w: 2000, h: 1000, headline: "NOW OPEN — EXPRESS DELIVERY" },
  { id: "counter-4x2", label: "4 × 2 ft Express Pickup / Rx Strip", w: 1800, h: 900, headline: "VERIFIED Rx & OTP PICKUP" },
  { id: "door-2x2", label: "2 × 2 ft Door / Window Square", w: 1200, h: 1200, headline: "LICENSED PARTNER PHARMACY" },
];

const STANDEE_SIZES = [
  { id: "slim-2x5", label: "2 × 5 ft Slim Entrance Standee", w: 960, h: 2400, headline: "ORDER ONLINE & SAVE" },
  { id: "flagship-3x6", label: "3 × 6 ft Flagship Roll-Up Standee", w: 1200, h: 2400, headline: "YOUR TRUSTED PHARMACY" },
  { id: "rx-2.5x6", label: "2.5 × 6 ft Rx & Diagnostics Standee", w: 1000, h: 2400, headline: "VERIFIED R.Ph CARE" },
  { id: "counter-a-stand", label: "1.5 × 2 ft Countertop A-Stand", w: 1200, h: 1600, headline: "WHATSAPP & QR ORDER" },
];

const SOCIAL_SIZES = [
  { id: "ig-post", label: "Instagram / Square Post (1080×1080)", w: 1080, h: 1080, headline: "WELLNESS DELIVERED" },
  { id: "ig-story", label: "IG Story / WA Status (1080×1920)", w: 1080, h: 1920, headline: "FAST SAFE DELIVERY" },
  { id: "web-hero", label: "Website Hero Banner (1920×640)", w: 1920, h: 640, headline: "CONNECTED BY INTELLIGENCE" },
  { id: "social-cover", label: "FB / LinkedIn Cover (1640×624)", w: 1640, h: 624, headline: "PAN-INDIA PHARMACY AI OS" },
];

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadSvg(svg: string, filename: string) {
  downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), filename);
}

function downloadPngFromSvg(svg: string, width: number, height: number, filename: string) {
  const img = new Image();
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, filename);
        URL.revokeObjectURL(svgUrl);
      }, "image/png");
    } else {
      URL.revokeObjectURL(svgUrl);
    }
  };
  img.onerror = () => URL.revokeObjectURL(svgUrl);
  img.src = svgUrl;
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export default function BrandStudioPage() {
  const [tab, setTab] = useState<"tshirts" | "banners" | "standees" | "social" | "certs" | "identity">("tshirts");
  const [cfg, setCfg] = useState<BrandConfig>({
    brandName: "AUREVIA HEALTH",
    subLabel: "PHARMACY • HEALTHCARE • WELLNESS",
    tagline: "Care Beyond Boundaries.",
    partnerName: "Aurevia Partner Pharmacy",
    phone: "+91-98000-00000",
    website: "aureviahealth.demo",
    address: "F1-01 Noida Sec 15, Noida, Uttar Pradesh 201301",
    recipientName: "Dr. A. K. Verma",
    roleTitle: "Registered Pharmacist",
    docCode: "AUR-2026-00456",
    issueDate: "23 Dec 2026",
    palette: "light",
    garmentSize: "L",
  });

  const slug = cfg.brandName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "aurevia-health";

  const tshirtCards = useMemo(
    () => [
      { id: "POLO_STAFF" as const, title: "Store Staff Polo Uniform", desc: "Executive collar polo with left-chest crest & bold back identity." },
      { id: "PHARMACIST_COAT" as const, title: "Pharmacist Clinical Coat / Scrub", desc: "Clean pearl-white coat with R.Ph badge & crest print spec." },
      { id: "RIDER_JERSEY" as const, title: "Delivery Rider High-Vis Tee", desc: "Navy high-contrast jersey with reflective gold/yellow safety bands." },
      { id: "EVENT_CREW" as const, title: "Franchise & Wellness Crew Tee", desc: "Emerald clinical tee ideal for launch camps & health drives." },
    ].map((t) => ({ ...t, svg: generateTshirtSvg(cfg, t.id) })),
    [cfg]
  );

  const certCards = useMemo(
    () => [
      { id: "FRANCHISE_CERT" as const, title: "Franchise Onboarding Certificate" },
      { id: "TRAINING_CERT" as const, title: "Training & SOP Completion Certificate" },
      { id: "READINESS_CERT" as const, title: "Outlet Readiness Assessment Report" },
      { id: "ROLE_LETTER" as const, title: "Pharmacist / Staff Engagement Letter" },
    ].map((c) => ({ ...c, svg: generateCertificateSvg(cfg, c.id) })),
    [cfg]
  );

  const logoCards = useMemo(
    () => [
      { id: "icon" as const, title: "App Icon / Square Crest", size: "1024×1024 px", w: 1024, h: 1024, svg: generateLogoSvg(cfg, "icon") },
      { id: "horizontal" as const, title: "Master Horizontal Wordmark", size: "2000×720 px", w: 2000, h: 720, svg: generateLogoSvg(cfg, "horizontal") },
      { id: "mono" as const, title: "Monochrome Stamp / Emboss", size: "2000×720 px", w: 2000, h: 720, svg: generateLogoSvg(cfg, "mono") },
    ],
    [cfg]
  );

  const idCardSvg = useMemo(() => generateIdCardSvg(cfg), [cfg]);
  const visitingCardSvg = useMemo(() => generateVisitingCardSvg(cfg), [cfg]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="templates" subtitle="Brand Kit & Size-by-Size Print Studio" />

      {/* Luminous Hero */}
      <section className="relative overflow-hidden border-b border-gold-border/40">
        <img src="/images/banner-cinematic-marketing.jpg" alt="AUREVIA HEALTH Brand Studio" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="relative glass-hero-overlay">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-gold-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-navy shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-gold-dark" /> AUREVIA HEALTH v7.0 • Live Dual-Logo Generator
              </div>
              <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-navy">
                Size-by-Size Brand Kit, T-Shirts, Banners &amp; Certificates Studio
              </h1>
              <p className="mt-2 text-sm text-slate-700 max-w-2xl">
                Customize your master brand or partner outlet once — instantly preview and download print-ready <strong>SVG Vector</strong> &amp; <strong>High-Res PNG</strong> for every T-shirt size (S–3XL), front fascia banner, standee, social post, certificate, ID card, and visiting card.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link href="/documents-studio" className="btn-gold py-2.5 px-4 text-xs">
                21-Doc &amp; Payment Slip Studio
              </Link>
              <Link href="/training-kit" className="btn-navy py-2.5 px-4 text-xs">
                Training Kit &amp; PPT
              </Link>
              <Link href="/compliance" className="btn-primary py-2.5 px-4 text-xs">
                Issue QR Docs →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Mandatory Concept & Compliance Notice */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-900 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <span>
            <strong>Brand &amp; Legal Notice:</strong> Brand concept artwork should undergo trademark/domain clearance before filing or mass printing. Generated ID cards, LOIs, and certificates are <strong>company-issued internal assets</strong> — never government drug licences or State Pharmacy Council registrations.
          </span>
        </div>

        {/* Global Live Customizer */}
        <div className="glass-3d p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
              <Palette className="h-4 w-4 text-emerald-brand" /> Live Brand &amp; Co-Brand Customizer (Updates All Downloads Instantly)
            </h2>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((pr) => (
                <button
                  key={pr.label}
                  onClick={() => setCfg((prev) => ({ ...prev, ...pr.patch }))}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold border transition-all ${
                    cfg.brandName === pr.patch.brandName && cfg.subLabel === pr.patch.subLabel
                      ? "bg-emerald-brand text-white border-emerald-brand shadow-sm"
                      : "bg-white text-navy border-slate-200 hover:border-emerald-brand"
                  }`}
                >
                  {pr.label} <span className="opacity-75 font-semibold">({pr.badge})</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div><label className="label">Master Brand</label><input className="input text-xs" value={cfg.brandName} onChange={(e) => setCfg({ ...cfg, brandName: e.target.value })} /></div>
            <div><label className="label">Partner / Outlet</label><input className="input text-xs" value={cfg.partnerName} onChange={(e) => setCfg({ ...cfg, partnerName: e.target.value })} /></div>
            <div><label className="label">Tagline</label><input className="input text-xs" value={cfg.tagline} onChange={(e) => setCfg({ ...cfg, tagline: e.target.value })} /></div>
            <div><label className="label">Phone / WhatsApp</label><input className="input text-xs" value={cfg.phone} onChange={(e) => setCfg({ ...cfg, phone: e.target.value })} /></div>
            <div>
              <label className="label">Color Theme</label>
              <select className="input text-xs" value={cfg.palette} onChange={(e) => setCfg({ ...cfg, palette: e.target.value as BrandPalette })}>
                <option value="light">AUREVIA Royal Light (Default)</option>
                <option value="navy">Executive Royal Navy + Gold</option>
                <option value="teal">Botanical Emerald Teal</option>
                <option value="mono">Monochrome Stamp</option>
              </select>
            </div>
            <div><label className="label">Recipient / Card Name</label><input className="input text-xs" value={cfg.recipientName} onChange={(e) => setCfg({ ...cfg, recipientName: e.target.value })} /></div>
            <div><label className="label">Role / Designation</label><input className="input text-xs" value={cfg.roleTitle} onChange={(e) => setCfg({ ...cfg, roleTitle: e.target.value })} /></div>
            <div><label className="label">ID / Doc Code</label><input className="input text-xs font-mono" value={cfg.docCode} onChange={(e) => setCfg({ ...cfg, docCode: e.target.value })} /></div>
            <div><label className="label">Website</label><input className="input text-xs" value={cfg.website} onChange={(e) => setCfg({ ...cfg, website: e.target.value })} /></div>
            <div><label className="label">Address</label><input className="input text-xs" value={cfg.address} onChange={(e) => setCfg({ ...cfg, address: e.target.value })} /></div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "tshirts", label: "T-Shirts (S–3XL)", icon: Shirt },
            { id: "banners", label: "Front Shop Banners", icon: Store },
            { id: "standees", label: "Roll-Up Standees", icon: Printer },
            { id: "social", label: "Digital & Social", icon: ImageIcon },
            { id: "certs", label: "Certificates & Letters", icon: Award },
            { id: "identity", label: "Logos, ID & Visiting Card", icon: IdCard },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={tab === t.id ? "btn-primary py-2 text-xs" : "btn-secondary py-2 text-xs"}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: T-SHIRTS & UNIFORMS (SIZE BY SIZE) */}
        {tab === "tshirts" && (
          <div className="space-y-5">
            <div className="glass-3d p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-navy mr-1">Select Garment Size:</span>
                {(["S", "M", "L", "XL", "XXL", "3XL"] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setCfg({ ...cfg, garmentSize: sz })}
                    className={`h-9 min-w-[44px] px-3 rounded-xl text-xs font-extrabold border transition-all ${
                      cfg.garmentSize === sz
                        ? "bg-emerald-brand text-white border-emerald-brand shadow-sm"
                        : "bg-white text-navy border-slate-200 hover:border-emerald-brand"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <div className="text-xs text-slate-600 font-semibold">
                Chest: <strong className="text-navy">{TSHIRT_SIZE_CHART[cfg.garmentSize].chest}</strong> •
                Length: <strong className="text-navy">{TSHIRT_SIZE_CHART[cfg.garmentSize].length}</strong> •
                Front Crest: <strong className="text-emerald-brand">{TSHIRT_SIZE_CHART[cfg.garmentSize].printFront}</strong> •
                Back: <strong className="text-emerald-brand">{TSHIRT_SIZE_CHART[cfg.garmentSize].printBack}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 perspective-stage">
              {tshirtCards.map((t) => (
                <div key={t.id} className="glass-3d overflow-hidden flex flex-col">
                  <div className="bg-slate-50 border-b border-slate-100 p-3">
                    <img src={svgToDataUrl(t.svg)} alt={t.title} className="w-full h-auto rounded-xl border border-white shadow-sm" />
                  </div>
                  <div className="p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-navy">{t.title} — Size {cfg.garmentSize}</h3>
                      <p className="text-[11px] text-slate-500">{t.desc}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => downloadSvg(t.svg, `${slug}-${t.id.toLowerCase()}-${cfg.garmentSize}.svg`)} className="btn-secondary py-1.5 px-3 text-[11px]">
                        <FileCode2 className="h-3.5 w-3.5" /> SVG
                      </button>
                      <button onClick={() => downloadPngFromSvg(t.svg, 1800, 1050, `${slug}-${t.id.toLowerCase()}-${cfg.garmentSize}.png`)} className="btn-primary py-1.5 px-3 text-[11px]">
                        <Download className="h-3.5 w-3.5" /> PNG ({cfg.garmentSize})
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: FRONT SHOP BANNERS */}
        {tab === "banners" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 perspective-stage">
            {FRONT_BANNER_SIZES.map((b) => {
              const svg = generateBannerSvg(cfg, b.label, b.w, b.h, b.headline);
              return (
                <div key={b.id} className="glass-3d overflow-hidden flex flex-col">
                  <div className="bg-slate-50 p-3 border-b border-slate-100 flex items-center justify-center min-h-[200px]">
                    <img src={svgToDataUrl(svg)} alt={b.label} className="max-h-60 w-auto rounded-xl border border-white shadow-sm" />
                  </div>
                  <div className="p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-navy">{b.label}</h3>
                      <p className="text-[11px] text-slate-500 font-mono">Export: {b.w} × {b.h} px (scalable SVG master)</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => downloadSvg(svg, `${slug}-banner-${b.id}.svg`)} className="btn-secondary py-1.5 px-3 text-[11px]"><FileCode2 className="h-3.5 w-3.5" /> SVG</button>
                      <button onClick={() => downloadPngFromSvg(svg, b.w, b.h, `${slug}-banner-${b.id}.png`)} className="btn-primary py-1.5 px-3 text-[11px]"><Download className="h-3.5 w-3.5" /> PNG</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: STANDEES */}
        {tab === "standees" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 perspective-stage">
            {STANDEE_SIZES.map((s) => {
              const svg = generateBannerSvg(cfg, s.label, s.w, s.h, s.headline);
              return (
                <div key={s.id} className="glass-3d overflow-hidden flex flex-col">
                  <div className="bg-slate-50 p-3 border-b border-slate-100 flex items-center justify-center h-80">
                    <img src={svgToDataUrl(svg)} alt={s.label} className="max-h-full w-auto rounded-xl border border-white shadow-md" />
                  </div>
                  <div className="p-4 space-y-2.5">
                    <div>
                      <h3 className="text-xs font-extrabold text-navy">{s.label}</h3>
                      <p className="text-[10px] text-slate-500 font-mono">{s.w} × {s.h} px</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => downloadSvg(svg, `${slug}-standee-${s.id}.svg`)} className="btn-secondary flex-1 py-1.5 text-[11px]">SVG</button>
                      <button onClick={() => downloadPngFromSvg(svg, s.w, s.h, `${slug}-standee-${s.id}.png`)} className="btn-primary flex-1 py-1.5 text-[11px]">PNG</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: DIGITAL & SOCIAL */}
        {tab === "social" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 perspective-stage">
            {SOCIAL_SIZES.map((s) => {
              const svg = generateBannerSvg(cfg, s.label, s.w, s.h, s.headline);
              return (
                <div key={s.id} className="glass-3d overflow-hidden flex flex-col">
                  <div className="bg-slate-50 p-3 border-b border-slate-100 flex items-center justify-center h-64">
                    <img src={svgToDataUrl(svg)} alt={s.label} className="max-h-full w-auto rounded-xl border border-white shadow-sm" />
                  </div>
                  <div className="p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-navy">{s.label}</h3>
                      <p className="text-[11px] text-slate-500 font-mono">{s.w} × {s.h} px</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => downloadSvg(svg, `${slug}-social-${s.id}.svg`)} className="btn-secondary py-1.5 px-3 text-[11px]">SVG</button>
                      <button onClick={() => downloadPngFromSvg(svg, s.w, s.h, `${slug}-social-${s.id}.png`)} className="btn-primary py-1.5 px-3 text-[11px]">PNG</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 5: MULTIPLE CERTIFICATES */}
        {tab === "certs" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 perspective-stage">
            {certCards.map((c) => (
              <div key={c.id} className="glass-3d overflow-hidden flex flex-col">
                <div className="bg-slate-50 p-3 border-b border-slate-100">
                  <img src={svgToDataUrl(c.svg)} alt={c.title} className="w-full h-auto rounded-xl border border-white shadow-sm" />
                </div>
                <div className="p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-navy">{c.title}</h3>
                    <p className="text-[11px] text-slate-500">A4 Landscape (1754 × 1240 px) • Mandatory Non-Govt Disclaimer</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => downloadSvg(c.svg, `${slug}-${c.id.toLowerCase()}.svg`)} className="btn-secondary py-1.5 px-3 text-[11px]">SVG</button>
                    <button onClick={() => downloadPngFromSvg(c.svg, 1754, 1240, `${slug}-${c.id.toLowerCase()}.png`)} className="btn-primary py-1.5 px-3 text-[11px]">PNG</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 6: LOGOS, ID CARD & VISITING CARD */}
        {tab === "identity" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 perspective-stage">
              {logoCards.map((l) => (
                <div key={l.id} className="glass-3d overflow-hidden flex flex-col">
                  <div className="bg-slate-50 p-4 border-b border-slate-100 h-52 flex items-center justify-center">
                    <img src={svgToDataUrl(l.svg)} alt={l.title} className="max-h-full w-auto rounded-xl shadow-sm" />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-extrabold text-navy">{l.title}</h3>
                      <p className="text-[10px] text-slate-500 font-mono">{l.size}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => downloadSvg(l.svg, `${slug}-logo-${l.id}.svg`)} className="btn-secondary py-1 px-2.5 text-[10px]">SVG</button>
                      <button onClick={() => downloadPngFromSvg(l.svg, l.w, l.h, `${slug}-logo-${l.id}.png`)} className="btn-primary py-1 px-2.5 text-[10px]">PNG</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 perspective-stage">
              <div className="glass-3d p-5 flex flex-col items-center gap-4">
                <img src={svgToDataUrl(idCardSvg)} alt="Staff ID Card" className="h-80 w-auto rounded-2xl shadow-lg border border-white" />
                <div className="w-full flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-navy">Employee / Rider / Pharmacist ID Card</h3>
                    <p className="text-[11px] text-slate-500 font-mono">CR80 Portrait • 2.13 × 3.38 in (640×1012 px)</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => downloadSvg(idCardSvg, `${slug}-id-card.svg`)} className="btn-secondary py-1.5 px-3 text-[11px]">SVG</button>
                    <button onClick={() => downloadPngFromSvg(idCardSvg, 640, 1012, `${slug}-id-card.png`)} className="btn-primary py-1.5 px-3 text-[11px]">PNG</button>
                  </div>
                </div>
              </div>

              <div className="glass-3d p-5 flex flex-col items-center justify-center gap-4">
                <img src={svgToDataUrl(visitingCardSvg)} alt="Executive Visiting Card" className="w-full max-w-md h-auto rounded-2xl shadow-lg border border-white" />
                <div className="w-full flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-navy">Executive Visiting Card</h3>
                    <p className="text-[11px] text-slate-500 font-mono">Standard Print • 3.5 × 2 in (1050×600 px)</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => downloadSvg(visitingCardSvg, `${slug}-visiting-card.svg`)} className="btn-secondary py-1.5 px-3 text-[11px]">SVG</button>
                    <button onClick={() => downloadPngFromSvg(visitingCardSvg, 1050, 600, `${slug}-visiting-card.png`)} className="btn-primary py-1.5 px-3 text-[11px]">PNG</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
