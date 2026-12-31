import Link from "next/link";
import { ArrowRight, Bot, ClipboardCheck, FlaskConical, ShieldCheck, Snowflake, Sparkles, Truck, Zap } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const SERVICES = [
  {
    title: "AUREVIA Nexus Robotics OS",
    sub: "Control AS/RS pharmacy dispensing arms, 2–8°C cold-chain bots, Hospital AMRs, UV-C sterilizers, Clinic kiosks & Dark-Store pickers with E-STOP & R.Ph dual-key lock.",
    img: "/images/hero-aurevia-robotics.jpg",
    tag: "NEW • v7.4 Robotics",
    href: "/robotics",
    cta: "Open Robotics Command",
    icon: Bot,
  },
  {
    title: "Smart Clinic OS & Token TV",
    sub: "24/7 WhatsApp booking bot, live waiting-room token display, Digital Parchi (1-0-1), no-show recovery, Kharcha P&L & Doctor↔Pharmacy Chamber Marketplace.",
    img: "/images/banner-smart-clinic.jpg",
    tag: "Clinic + 7 AI Agents",
    href: "/clinic",
    cta: "Open Clinic OS",
    icon: ClipboardCheck,
  },
  {
    title: "Hospital OS (OPD / IPD / ADT)",
    sub: "Live ICU/Ward/OT bed matrix, UV-C cleaning status, barcode lab orders, authorised signatory release & AMR medicine transport.",
    img: "/images/hospital-flagship-exterior.jpg",
    tag: "Enterprise ADT",
    href: "/hospital",
    cta: "Open Hospital OS",
    icon: FlaskConical,
  },
  {
    title: "Suitcase & Doorstep Homecare",
    sub: "Credential-verified doctors & nurses carrying calibrated diagnostic suitcases to patient homes across 8 scheduled specialties.",
    img: "/images/doctor-suitcase-care.jpg",
    tag: "Doorstep Care",
    href: "/suitcase",
    cta: "Open Suitcase Care",
    icon: Truck,
  },
  {
    title: "Pharmacy Pro & Wholesale GST",
    sub: "Strip/Tab toggle, Party Rates A/B/C/W, 10+1 trade schemes, Khata ageing, 30/60/90/180 expiry buckets, Chronic Refill Card & GSTR-1/3B JSON exports.",
    img: "/images/cat-tablets.jpg",
    tag: "B2B + 63 AI Agents",
    href: "/pharmacy-pro",
    cta: "Open Pharmacy Pro",
    icon: Zap,
  },
  {
    title: "10-Min Dark-Store & Dispatch",
    sub: "Geofenced 2 km hubs, soft stock lock, Dynamic ML ETA estimator, <2 min pick-pack SLA, duplicate-label guard & anti-counterfeit batch QR.",
    img: "/images/banner-delivery.jpg",
    tag: "Quick-Commerce",
    href: "/darkstore",
    cta: "Open Dark-Store",
    icon: Snowflake,
  },
  {
    title: "OTC Wellness & Herbal Care",
    sub: "Curated daily vitamins, derma essentials, Himalaya & Dabur botanicals with duplicate-salt cart safety checks.",
    img: "/images/banner-ayurveda.jpg",
    tag: "Direct Add-to-Cart",
    href: "/store/makkah-pharmacy?category=ayurvedic-herbal",
    cta: "Shop Wellness",
    icon: Sparkles,
  },
  {
    title: "Public Compliance & Batch QR",
    sub: "Self-disclosed pharmacy licence, weekly stock (PTR/PTC-indicative) QR microsite & anti-counterfeit batch recall checker.",
    img: "/images/cat-derma.jpg",
    tag: "Transparency",
    href: "/compliance-public",
    cta: "View Compliance QR",
    icon: ShieldCheck,
  },
];

export default function ServicesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="services" subtitle="Healthcare & Digital Services" />

      <section className="relative overflow-hidden border-b border-gold-border/40">
        <img src="/images/banner-cinematic-marketing.jpg" alt="AUREVIA HEALTH Services" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="relative glass-hero-overlay">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 text-navy">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-emerald-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold-dark" /> Integrated Care &amp; Operations
            </div>
            <h1 className="mt-3 text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl">
              End-to-End Pharmacy, Safety &amp; Digital Health Services
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-2xl">
              Every service connects seamlessly across storefront customers, registered pharmacists, POS counters, cold-chain dispatch riders, franchise partners, and Pan-India compliance reviewers.
            </p>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 perspective-stage">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="group glass-3d overflow-hidden flex flex-col">
                <div className="relative h-52 overflow-hidden">
                  <img src={s.img} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 rounded-full bg-white/90 backdrop-blur border border-emerald-border px-3 py-1 text-[10px] font-extrabold text-emerald-brand shadow-sm">
                    {s.tag}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-xl bg-emerald-light border border-emerald-border flex items-center justify-center text-emerald-brand">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h2 className="text-lg font-extrabold text-navy">{s.title}</h2>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{s.sub}</p>
                  </div>
                  <Link href={s.href} className="btn-primary py-2 text-xs w-fit">
                    {s.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
