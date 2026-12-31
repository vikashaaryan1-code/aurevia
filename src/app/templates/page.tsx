"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Download, FileText, Image as ImageIcon, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const BANNERS = [
  {
    id: "hero",
    title: "Flagship Smart Pharmacy Hero",
    category: "HERO",
    img: "/images/hero-pharmacy-banner.jpg",
    copyEn: "Trusted Pharmacy Care Delivered — Browse approved medicines, transparent salts & OTC wellness online.",
    copyHi: "विश्वसनीय फ़ार्मेसी सेवा आपके द्वार — स्वीकृत दवाइयाँ, साल्ट जानकारी और OTC वेलनेस ऑनलाइन।",
  },
  {
    id: "otc",
    title: "OTC Vitamins & Daily Wellness",
    category: "WELLNESS",
    img: "/images/banner-otc-wellness.jpg",
    copyEn: "Support everyday immunity with approved OTC vitamins & hydration packs. Subject to availability; T&C apply.",
    copyHi: "रोज़ाना इम्युनिटी और पोषण के लिए स्वीकृत OTC विटामिन व हाइड्रेशन रेंज। उपलब्धता के अधीन।",
  },
  {
    id: "diag",
    title: "Smart Diagnostics & Devices",
    category: "DEVICES",
    img: "/images/banner-diagnostics.jpg",
    copyEn: "Monitor health at home with genuine BP monitors, glucometer strips & digital thermometers.",
    copyHi: "घर पर स्वास्थ्य निगरानी के लिए BP मॉनिटर, ग्लूकोमीटर स्ट्रिप्स और डिजिटल थर्मामीटर।",
  },
  {
    id: "ayur",
    title: "Ayurvedic & Herbal Care",
    category: "AYURVEDA",
    img: "/images/banner-ayurveda.jpg",
    copyEn: "Explore trusted Himalaya & Dabur botanical wellness essentials curated for everyday balance.",
    copyHi: "दैनिक स्वास्थ्य के लिए हिमालया और डाबर की विश्वसनीय आयुर्वेदिक व हर्बल रेंज।",
  },
  {
    id: "deliv",
    title: "Express OTP-Verified Delivery",
    category: "DELIVERY",
    img: "/images/banner-delivery.jpg",
    copyEn: "Sealed tamper-evident pharmacy delivery with masked rider contact & one-time OTP confirmation.",
    copyHi: "सीलबंद सुरक्षित फ़ार्मेसी डिलीवरी — मास्क्ड कॉन्टैक्ट और वन-टाइम OTP सत्यापन के साथ।",
  },
  {
    id: "cold",
    title: "Cold-Chain (2–8°C) Operations",
    category: "COLD_CHAIN",
    img: "/images/banner-cold-chain.jpg",
    copyEn: "Temperature-aware insulated logistics and FEFO batch tracking for sensitive healthcare supplies.",
    copyHi: "संवेदनशील दवाइयों के लिए तापमान-नियंत्रित इंसुलेटेड लॉजिस्टिक्स और FEFO बैच ट्रैकिंग।",
  },
  {
    id: "tab",
    title: "Clinical Tablets & Essentials",
    category: "PHARMA",
    img: "/images/cat-tablets.jpg",
    copyEn: "Transparent salt compositions & batch expiry checks across our curated A–Z tablet directory.",
    copyHi: "A–Z टैबलेट डायरेक्टरी में स्पष्ट साल्ट जानकारी और बैच एक्सपायरी जांच।",
  },
  {
    id: "derma",
    title: "Dermatology & Personal Care",
    category: "DERMA",
    img: "/images/cat-derma.jpg",
    copyEn: "Gentle clinical skincare, cleansers, moisturizers & sunscreens from leading dermatology brands.",
    copyHi: "प्रमुख डर्मेटोलॉजी ब्रांड्स की सौम्य स्किनकेयर, क्लींज़र और सनस्क्रीन रेंज।",
  },
];

const DOC_TEMPLATES = [
  { code: "TRAINING_CERT", name: "Training Completion Certificate", desc: "Internal SOP, GDP & cold-chain completion badge with QR verification." },
  { code: "FRANCHISE_LOI", name: "Franchise Letter of Intent (LOI)", desc: "Territory evaluation & onboarding intent draft (non-statutory)." },
  { code: "APPOINTMENT_LETTER", name: "Staff Appointment Letter", desc: "Bilingual EN/HI internal appointment template for outlet personnel." },
  { code: "PHARMACIST_ENGAGEMENT", name: "Pharmacist Engagement Letter", desc: "Internal role engagement letter (separate from State Council Reg)." },
  { code: "RIDER_ID", name: "Company Rider Identity Card", desc: "Printable QR-linked delivery partner badge with masked disclosure." },
  { code: "OUTLET_READINESS", name: "Outlet Readiness Certificate", desc: "Internal launch-gate readiness checklist summary." },
  { code: "WELCOME_KIT", name: "Franchise Welcome Kit Letter", desc: "Brand orientation & SOP handbook acknowledgement letter." },
  { code: "OFFER_LETTER", name: "Conditional Offer Letter", desc: "HR maker-checker offer draft with mandatory disclaimer footer." },
];

export default function TemplatesPage() {
  const [filter, setFilter] = useState("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visible = filter === "ALL" ? BANNERS : BANNERS.filter((b) => b.category === filter);

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked in some non-HTTPS previews
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="templates" subtitle="Banners & Document Templates" />

      <section className="relative overflow-hidden border-b border-white/90">
        <img src="/images/banner-otc-wellness.jpg" alt="Creative Templates" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="relative glass-hero-overlay">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-emerald-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-gold-dark" /> Studio Asset &amp; Template Gallery
              </div>
              <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-navy">
                Cinematic Medicine Banners &amp; Official Templates
              </h1>
              <p className="mt-2 text-sm text-slate-600 max-w-2xl">
                Ready-to-use photorealistic healthcare banners, policy-checked bilingual (EN/HI) OTC promo copy, and all 8 internal Document Studio letter &amp; certificate template families.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link href="/brand-studio" className="btn-gold py-3 px-5 text-xs">
                <Sparkles className="h-4 w-4" /> Launch Size-by-Size Studio (T-Shirts / Banners / Standees)
              </Link>
              <Link href="/compliance" className="btn-primary py-3 px-5 text-xs">
                Open Document Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-12">
        {/* Studio Banner Gallery */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-navy flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-emerald-brand" /> Realistic Medicine &amp; Service Banners ({visible.length})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {["ALL", "HERO", "WELLNESS", "DEVICES", "AYURVEDA", "DELIVERY", "COLD_CHAIN", "PHARMA", "DERMA"].map((c) => (
                <button
                  key={c}
                  onClick={() => setFilter(c)}
                  className={`rounded-full px-3 py-1 text-[10px] font-extrabold border transition-all ${
                    filter === c
                      ? "bg-emerald-brand text-white border-emerald-brand shadow-sm"
                      : "bg-white/85 text-slate-600 border-slate-200 hover:border-emerald-brand"
                  }`}
                >
                  {c.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 perspective-stage">
            {visible.map((b) => (
              <div key={b.id} className="glass-3d overflow-hidden flex flex-col">
                <div className="relative h-56 overflow-hidden">
                  <img src={b.img} alt={b.title} className="w-full h-full object-cover" />
                  <span className="absolute top-3 left-3 rounded-full bg-white/90 border border-emerald-border px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-brand shadow-sm">
                    {b.category.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="p-5 space-y-3 text-xs flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h3 className="text-base font-extrabold text-navy">{b.title}</h3>
                    <div className="rounded-xl bg-white/90 border border-slate-200/80 p-3 space-y-1">
                      <div className="text-[10px] font-extrabold uppercase text-emerald-brand">EN Policy-Safe Copy</div>
                      <p className="text-slate-700">{b.copyEn}</p>
                    </div>
                    <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3 space-y-1">
                      <div className="text-[10px] font-extrabold uppercase text-gold-dark">HI हिन्दी कॉपी</div>
                      <p className="text-slate-700">{b.copyHi}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button onClick={() => copyText(`${b.id}-en`, b.copyEn)} className="btn-secondary py-1.5 px-3 text-[11px]">
                      {copiedId === `${b.id}-en` ? <Check className="h-3.5 w-3.5 text-emerald-brand" /> : <Copy className="h-3.5 w-3.5" />}
                      Copy EN
                    </button>
                    <button onClick={() => copyText(`${b.id}-hi`, b.copyHi)} className="btn-secondary py-1.5 px-3 text-[11px]">
                      {copiedId === `${b.id}-hi` ? <Check className="h-3.5 w-3.5 text-emerald-brand" /> : <Copy className="h-3.5 w-3.5" />}
                      Copy HI
                    </button>
                    <a href={b.img} download className="btn-primary py-1.5 px-3 text-[11px] ml-auto">
                      <Download className="h-3.5 w-3.5" /> Download JPG
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 8 Document Studio Template Families */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-navy flex items-center gap-2">
                <FileText className="h-5 w-5 text-emerald-brand" /> 8 Internal Letter &amp; Certificate Templates
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Every issued document carries an opaque QR token, SHA-256 digest, maker-checker lifecycle &amp; mandatory non-government disclaimer.
              </p>
            </div>
            <Link href="/compliance" className="btn-gold py-2 px-4 text-xs">
              Add / Import / Export CSV in Studio →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 perspective-stage">
            {DOC_TEMPLATES.map((t) => (
              <Link key={t.code} href="/compliance" className="group glass-3d p-5 flex flex-col justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] font-extrabold text-emerald-brand bg-emerald-light border border-emerald-border px-2 py-0.5 rounded-full">
                    {t.code}
                  </span>
                  <h3 className="mt-2.5 text-sm font-extrabold text-navy group-hover:text-emerald-brand transition-colors">
                    {t.name}
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">{t.desc}</p>
                </div>
                <div className="text-[11px] font-extrabold text-emerald-brand flex items-center gap-1 pt-2 border-t border-slate-100">
                  Issue in Studio <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
