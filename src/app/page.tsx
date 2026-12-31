import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bike,
  Bot,
  BriefcaseMedical,
  Building2,
  CheckCircle2,
  FlaskConical,
  HeartPulse,
  Layers,
  PhoneCall,
  Pill,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Stethoscope,
  Store,
  Zap,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DynamicBannerStrip } from "@/components/DynamicBannerStrip";

const BRANDS = [
  "Cipla",
  "Sun Pharma",
  "Dr. Reddy's",
  "Lupin",
  "Alkem",
  "Mankind",
  "Abbott",
  "GSK / Haleon",
  "Torrent",
  "Glenmark",
  "Zydus",
  "Intas",
  "Micro Labs",
  "Macleods",
  "Aristo",
  "FDC",
  "Himalaya",
  "Dabur",
  "Sanofi",
  "Pfizer",
  "Galderma",
  "Novo Nordisk",
  "Omron",
  "Accu-Chek",
];

const FEATURED_CARE_GALLERY = [
  {
    badge: "Doctor + Medical Suitcase",
    title: "Doctor Carrying Portable Diagnostic Suitcase",
    sub: "Credential-verified clinicians equipped with calibrated ECG, vitals & point-of-care medical suitcases ready for scheduled doorstep dispatch.",
    img: "/images/doctor-suitcase-care.jpg",
    href: "/explore/suitcase",
    cta: "Explore Suitcase Care",
    icon: BriefcaseMedical,
  },
  {
    badge: "Doorstep Patient Visit",
    title: "Doctor Visiting Patient's Home with Suitcase",
    sub: "Compassionate, scheduled homecare across 8 specialties (Pediatrics, ECG, Heart, Diabetes, Physio, Dental, Gynaecology & Senior Care).",
    img: "/images/doctor-patient-home-visit.jpg",
    href: "/explore/suitcase",
    cta: "Book Homecare Visit",
    icon: HeartPulse,
  },
  {
    badge: "Flagship Multi-Specialty Hospital",
    title: "Enterprise Hospital OS (OPD / IPD / ADT)",
    sub: "Live ICU, HDU, General & OT bed matrix, automated UV-C room sterilization, barcode lab custody & AMR medicine transport.",
    img: "/images/hospital-flagship-exterior.jpg",
    href: "/explore/hospital",
    cta: "Explore Hospital OS",
    icon: Building2,
  },
  {
    badge: "Verified Doctor Consultation",
    title: "30-Second Doctor Booking & Smart Clinic TV",
    sub: "NMC-verified doctors, live waiting-room token display, Digital Parchi (1-0-1) on WhatsApp & 15-minute no-show recovery.",
    img: "/images/hero-doctor-patient-care.jpg",
    href: "/explore/clinic",
    cta: "Explore Clinic OS",
    icon: Stethoscope,
  },
];

const SHOWCASE_BANNERS = [
  {
    title: "Smart Clinic & Reception AI",
    sub: "Luxury OPD lounge with touchscreen triage kiosk robot, live TV token queue, 7 AI agents & WhatsApp booking.",
    img: "/images/banner-smart-clinic.jpg",
    href: "/explore/clinic",
    tag: "Explore Clinic OS",
  },
  {
    title: "Hospital AMR & UV-C Robotics",
    sub: "Autonomous medicine transport robots, ICU/OT bed ADT matrix, UV-C sterilization & barcode lab custody.",
    img: "/images/banner-hospital-amr.jpg",
    href: "/explore/hospital",
    tag: "Explore Hospital OS",
  },
  {
    title: "Per-Franchise WhatsApp & Dual-Logo",
    sub: "Dedicated WhatsApp number & Cloud API chatbot per franchise + Dual-Logo certificates, IDs & visiting cards.",
    img: "/images/banner-franchise-cobrand.jpg",
    href: "/explore/whatsapp-bot",
    tag: "WhatsApp API + Co-Brand",
  },
  {
    title: "Monthly & Annual Plans (UPI QR)",
    sub: "Transparent SaaS & franchise pricing with Razorpay, Soupay, Dynamic UPI QR & automated T-30/T-15/T-7 renewals.",
    img: "/images/banner-delivery.jpg",
    href: "/pricing",
    tag: "Annual Unlock",
  },
];

const GLOBAL_CAPABILITIES = [
  {
    title: "Salt Composition & Generic Matcher",
    desc: "Side-by-side active-ingredient comparison with real savings % calculation & pharmacist-confirmation safety note.",
    tag: "Information-First UX",
  },
  {
    title: "Duplicate-Salt Cart Safety Guard",
    desc: "Real-time cart scan flags overlapping active salts and Schedule H/H1/X items before checkout.",
    tag: "Clinical Safety",
  },
  {
    title: "Click-and-Mortar Hyperlocal Stock",
    desc: "Switch fulfilling outlet live to see FEFO sellable stock, delivery/pickup promise & drug licence metadata.",
    tag: "Omnichannel",
  },
  {
    title: "Human-in-the-Loop Rx Vault",
    desc: "Encrypted prescription upload outside public/, signed 5m URLs, sandboxed viewer & R.Ph-only sign-off.",
    tag: "Zero AI Approval",
  },
  {
    title: "Governed AI Sales & Ops Autopilot",
    desc: "Tier 0–3 automated lead briefs, low-stock draft POs, 60d expiry tasks & policy-screened OTC campaigns.",
    tag: "Bounded Autonomy",
  },
  {
    title: "Pan-India 28+8 Legal & QR Studio",
    desc: "All 36 jurisdictions, separated credentials, maker-checker Document Studio, CSV import/export & printable PDF certificates.",
    tag: "v4.5 Compliance",
  },
];

const PORTALS = [
  { title: "AUREVIA Nexus Robotics OS", desc: "AS/RS dispensing arms, 2–8°C cold-chain bots, Hospital AMRs, UV-C sterilizers, Clinic kiosks & Dark-Store tote pickers with E-STOP & R.Ph dual-key lock.", href: "/explore/robotics", badge: "Explore • v7.0", icon: Bot },
  { title: "Global HMS / ABDM (34-Bench)", desc: "Compare MocDoc & 33 top HMS platforms + ABDM M1–M3, NHCX 2.0 async claims, Ambient Voice Draft, RIS/PACS, OT/Blood Bank & AYUSH Care Mode.", href: "/explore/hms-suite", badge: "HMS + ABDM", icon: Building2 },
  { title: "Brand Marketing & Ad Copy Hub", desc: "Cinematic doctor & patient promo banners with live Dual-Logo watermark & copy-paste EN/HI NMC-compliant ads.", href: "/explore/marketing-hub", badge: "Brand Promo", icon: Sparkles },
  { title: "Smart Clinic OS & Token TV", desc: "24/7 WhatsApp booking, live waiting-room token display, digital parchi, no-show recovery, Kharcha P&L, 7 AI agents & Doctor↔Pharmacy chambers.", href: "/explore/clinic", badge: "Clinic OS", icon: HeartPulse },
  { title: "Hospital OS (OPD / IPD / ADT)", desc: "Live ICU/General/Private/OT bed matrix, UV-C robot cleaning status, barcode lab orders & AMR medicine runner integration.", href: "/explore/hospital", badge: "Enterprise", icon: Building2 },
  { title: "Pharmacy Pro & Wholesale", desc: "Strip/Tab toggle, Party Rates A/B/C/W, 10+1 schemes, 30/60/90/180 expiry buckets, Chronic Refill Card, Khata ageing, GSTR-1/3B JSON & 63 distributor AI agents.", href: "/explore/pharmacy", badge: "B2B + GST", icon: Pill },
  { title: "16-Doc Dual-Logo Studio", desc: "Upload partner logo once to co-brand every header, offer/appointment letter, certificate, ID badge & visiting card.", href: "/explore/documents-studio", badge: "Dual-Logo", icon: Layers },
  { title: "Monthly & Annual Plans (UPI QR)", desc: "Monthly/Annual SaaS & 8 Franchise tiers with Razorpay, Soupay, Dynamic UPI QR & automated T-30/T-15/T-7 expiry reminders.", href: "/pricing", badge: "Auto-Renew", icon: Award },
  { title: "Commission Slab Engine", desc: "Progressive tiered slabs for Delivery Riders, Sales Execs & Territory Partners with hard NMC Clause 6.4 firewall.", href: "/explore/commissions", badge: "NMC 6.4", icon: Scale },
  { title: "10-Min Dark-Store & Dispatch", desc: "Geofenced 2 km zones, soft stock lock, Dynamic ML ETA estimator, <2 min pick-pack SLA, duplicate-label guard & anti-counterfeit batch QR.", href: "/explore/darkstore", badge: "Quick-Com", icon: Zap },
  { title: "Per-Franchise WhatsApp API", desc: "Dedicated WhatsApp Business number, Meta Cloud API & bilingual patient-care chatbot builder for every franchise model.", href: "/explore/whatsapp-bot", badge: "WhatsApp Bot", icon: ShoppingCart },
  { title: "Compliance, SOC & DMS Vault", desc: "Pan-India 28+8 rules, Security Operations Centre, private magic-byte Document Vault & single-use onboarding links.", href: "/explore/compliance", badge: "Zero-Trust", icon: Store },
];

const LOGO_PILLARS = [
  { label: "Pharmacy", sub: "Rx & OTC Medicines", icon: Pill, href: "/explore/pharmacy" },
  { label: "Healthcare", sub: "Verified R.Ph Review", icon: HeartPulse, href: "/explore/clinic" },
  { label: "Wellness", sub: "Suitcase & AYUSH", icon: FlaskConical, href: "/explore/suitcase" },
  { label: "Home Delivery", sub: "OTP Sealed Dispatch", icon: Bike, href: "/explore/darkstore" },
  { label: "Trusted & Secure", sub: "DPDP & 28+8 Legal", icon: ShieldCheck, href: "/explore/compliance" },
];

const PRD_V6_DEPARTMENTS = [
  { name: "Prescription Medicines", sub: "Tablets, capsules, syrups, drops, inhalers", q: "Paracetamol" },
  { name: "OTC & First Aid", sub: "Antiseptics, dressings, fever & pain relief", q: "OTC" },
  { name: "Skin & Dermatology", sub: "Creams, lotions, sunscreen, acne care", q: "Cream" },
  { name: "Hair Care", sub: "Shampoo, conditioner, serum, oils", q: "Shampoo" },
  { name: "Personal Hygiene", sub: "Soap, wash, oral care, sanitary care", q: "Wash" },
  { name: "Baby & Mother", sub: "Diapers, wipes, maternal wellness", q: "Baby" },
  { name: "Nutrition & Wellness", sub: "Vitamins, minerals, protein, hydration", q: "Vitamin" },
  { name: "Ayurveda / Traditional", sub: "Approved herbal & botanical ranges", q: "Himalaya" },
  { name: "Devices & Diagnostics", sub: "BP monitor, glucometer, oximeter", q: "Omron" },
  { name: "Fragrance & Lifestyle", sub: "Everyday personal & lifestyle care", q: "Care" },
];

const AUTOMATION_6_AGENTS = [
  { name: "Research Agent", desc: "Competitor & SEO/AEO/GEO topic gap analysis (human-reviewed)." },
  { name: "Content Agent", desc: "Clinician-reviewed EN/HI patient education, FAQs & ad drafts." },
  { name: "Analytics Agent", desc: "OPD wait-time, funnel conversion, ROAS & SKU margin insights." },
  { name: "Outreach Agent", desc: "Consented WhatsApp/SMS booking & 7-day follow-up reminders." },
  { name: "Automation Agent", desc: "FEFO low-stock PO drafts, T-30/T-15/T-7 plan renewal alerts." },
  { name: "Support Agent", desc: "24/7 bilingual navigation, order tracking & emergency escalation." },
];

const AEO_FAQS = [
  {
    q: "How fast can a patient book a doctor or diagnostic test on AUREVIA HEALTH?",
    a: "Patients can complete a 3-step appointment booking (specialty, verified doctor, and server-confirmed slot) or schedule 60-minute home sample collection in under 30 seconds via our mobile-first Patient PWA, with live OPD token tracking and WhatsApp reminders.",
  },
  {
    q: "How is the Mobile Patient App different from the Desktop Hospital & Pharmacy OS?",
    a: "The Mobile Patient PWA (/mobile) features a thumb-friendly 5-tab bottom navigation bar (Home, Doctors, Bookings, Lab/Rx, Profile) and 1-tap Emergency SOS, while the Desktop OS gives doctors, labs, pharmacists, and robotics operators full multi-column command workspaces.",
  },
  {
    q: "Can AI or robots prescribe medicines or release diagnostic lab reports autonomously?",
    a: "No. Clinical diagnosis, prescribing, lab result sign-off, and Schedule H/H1/X dispensing always remain under verified human clinicians and Registered Pharmacists with mandatory dual-key unlock and Global E-STOP safety controls.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Emergency SOS Strip */}
      <div className="bg-navy text-white border-b border-[#D49B27]/40 px-4 py-1.5 text-[11px] flex flex-wrap items-center justify-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-extrabold text-[#F3D37A]">
          <AlertTriangle className="h-3.5 w-3.5 text-rose-400" /> 24×7 Medical Emergency?
        </span>
        <span className="text-slate-200">This app is not an emergency response guarantee. Call official services immediately:</span>
        <a href="tel:108" className="inline-flex items-center gap-1 rounded-full bg-[#EF4444] text-white px-2.5 py-0.5 font-extrabold hover:opacity-90">
          <PhoneCall className="h-3 w-3" /> 108 Ambulance
        </a>
        <a href="tel:112" className="inline-flex items-center gap-1 rounded-full bg-[#D49B27] text-navy px-2.5 py-0.5 font-extrabold hover:brightness-105">
          <PhoneCall className="h-3 w-3" /> 112 Helpline
        </a>
      </div>

      <SiteHeader subtitle="Care Beyond Boundaries." />

      {/* Bold Royal Navy & Metallic Gold Hero */}
      <section className="relative overflow-hidden min-h-[580px] flex items-center border-b border-[#D49B27]/25">
        <img
          src="/images/hero-doctor-patient-care.jpg"
          alt="Verified Indian doctor consulting smiling patient and family in modern hospital atrium"
          className="absolute inset-0 w-full h-full object-cover scale-105 opacity-85"
        />
        <div className="absolute inset-0 glass-hero-overlay" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 text-navy animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-border bg-white/95 backdrop-blur-md px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-navy shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold-brand" /> AUREVIA HEALTH v7.0 • Care Beyond Boundaries
            </div>
            <h1 className="mt-5 text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] text-navy">
              India&apos;s Boldest{" "}
              <span className="bg-gradient-to-r from-[#041E42] via-[#127A4B] to-[#C48C19] bg-clip-text text-transparent">
                Healthcare, Hospital &amp; Robotics OS
              </span>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
              One sovereign connected-care ecosystem uniting <strong>Doorstep Suitcase Doctors</strong>, <strong>Flagship Hospital ADT</strong>, <strong>Smart Clinic Token TV</strong>, <strong>Pharmacy Pro GST</strong>, <strong>10-Min Dark-Store</strong>, and <strong>AUREVIA Nexus Robotics</strong>.
            </p>

            {/* Primary Action Bar */}
            <div className="mt-6 rounded-2xl border border-gold-border/60 bg-white/95 backdrop-blur-xl p-3 shadow-lg flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-navy px-2">
                Start Now:
              </span>
              <Link href="/explore/super-care" className="btn-navy py-2.5 px-4 text-xs">
                <Sparkles className="h-4 w-4 text-[#F3D37A]" /> Explore Super-Care
              </Link>
              <Link href="/explore/suitcase" className="btn-primary py-2.5 px-4 text-xs">
                <BriefcaseMedical className="h-4 w-4" /> Suitcase Homecare
              </Link>
              <Link href="/register" className="btn-gold py-2.5 px-4 text-xs">
                Register Partner / Client
              </Link>
              <Link href="/login" className="btn-secondary py-2.5 px-4 text-xs">
                Sign In
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-bold text-navy">
              <span className="rounded-full bg-white/95 border border-gold-border/60 px-3 py-1">✓ Verified RMP &amp; R.Ph Safety Gates</span>
              <span className="rounded-full bg-white/95 border border-emerald-border px-3 py-1 text-emerald-brand">✓ Dual-Logo Co-Branding</span>
              <span className="rounded-full bg-white/95 border border-slate-200 px-3 py-1">✓ NMC Clause 6.4 &amp; DPDP Ready</span>
            </div>
          </div>

          {/* Floating Royal Navy & Gold 3D Command Card */}
          <div className="lg:col-span-5 perspective-stage">
            <div className="glass-dark p-6 space-y-4 animate-float-slow border-gold-border/70">
              <div className="flex items-center justify-between border-b border-gold-border/40 pb-3">
                <span className="text-xs font-extrabold uppercase tracking-widest text-navy">AUREVIA Command Architecture</span>
                <span className="rounded-full bg-navy text-[#F3D37A] border border-[#D49B27]/60 px-2.5 py-0.5 text-[10px] font-extrabold">
                  v7.0 LIVE
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { k: "Robotics", v: "AS/RS, AMR & UV-C", tone: "text-emerald-brand" },
                  { k: "Hospital OS", v: "OPD, IPD, ADT & Lab", tone: "text-navy" },
                  { k: "Suitcase Care", v: "8 Doorstep Specialties", tone: "text-gold-dark" },
                  { k: "28+8 Legal", v: "NMC 6.4 & QR Studio", tone: "text-navy" },
                ].map((m) => (
                  <div key={m.k} className="rounded-xl border border-white bg-white/90 p-3.5 shadow-sm">
                    <div className={`text-lg font-extrabold ${m.tone}`}>{m.k}</div>
                    <div className="text-[11px] font-medium text-slate-600">{m.v}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-emerald-border bg-emerald-light/80 p-3 text-[11px] text-navy leading-relaxed">
                <strong>Clinical &amp; Offline Guarantee:</strong> Resilient PWA browsing with strict human-verified R.Ph &amp; RMP gates for all prescriptions, dispensing &amp; payments.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic CMS Announcements & Active Sponsored Banners */}
      <DynamicBannerStrip />

      {/* 5 Brand Service Pillars Strip (matching AUREVIA HEALTH Logo) */}
      <section className="bg-white/85 backdrop-blur-xl border-b border-gold-border/40 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {LOGO_PILLARS.map((pl) => {
            const Icon = pl.icon;
            return (
              <Link
                key={pl.label}
                href={pl.href}
                className="group rounded-2xl border border-slate-200/90 bg-white hover:border-[#D49B27] hover:shadow-md p-3 flex items-center gap-3 transition-all"
              >
                <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-[#041E42] to-[#0A2E66] text-[#F3D37A] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-navy truncate">{pl.label}</div>
                  <div className="text-[10px] text-slate-500 truncate">{pl.sub}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Cinematic Marketing Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 w-full">
        <div className="relative overflow-hidden rounded-3xl border border-[#D49B27]/50 bg-[#041E42] text-white shadow-[0_24px_60px_-20px_rgba(4,30,66,0.55)]">
          <img
            src="/images/banner-cinematic-marketing.jpg"
            alt="AUREVIA HEALTH Cinematic Healthcare Marketing Banner"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#041E42]/95 via-[#041E42]/80 to-[#041E42]/45" />
          <div className="relative z-10 p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D49B27]/70 bg-[#041E42]/80 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#F3D37A]">
                <Sparkles className="h-3.5 w-3.5" /> Cinematic Enterprise Launch • Pan-India 28+8 Ready
              </div>
              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
                One Sovereign Platform for{" "}
                <span className="text-[#F3D37A]">Hospitals, Clinics, Pharmacies &amp; Doorstep Care</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 max-w-2xl leading-relaxed">
                Launch your co-branded healthcare network in days — complete with Dual-Logo branding, 30-second doctor booking, 10-minute dark-store dispatch, GSTR-1/3B wholesale billing, and Nexus Robotics OS.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/register" className="btn-gold py-3 px-6 text-xs">
                  Launch Your Partner Network <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/explore/marketing-hub" className="rounded-xl border border-white/40 bg-white/10 backdrop-blur-md px-5 py-3 text-xs font-bold text-white hover:bg-white/20 transition-all">
                  Open Marketing &amp; Ad Hub
                </Link>
                <Link href="/pricing" className="rounded-xl border border-[#D49B27]/60 bg-[#0A2E66]/80 px-5 py-3 text-xs font-bold text-[#F3D37A] hover:bg-[#0A2E66] transition-all">
                  View Monthly &amp; Annual Plans
                </Link>
              </div>
            </div>
            <div className="lg:col-span-4 grid grid-cols-2 gap-3 text-center">
              {[
                { val: "36", lbl: "States & UTs" },
                { val: "8 Tiers", lbl: "Franchise Models" },
                { val: "<10 min", lbl: "Dark-Store SLA" },
                { val: "NMC 6.4", lbl: "Zero-Kickback Guard" },
              ].map((s) => (
                <div key={s.lbl} className="rounded-2xl border border-[#D49B27]/40 bg-white/10 backdrop-blur-md p-4">
                  <div className="text-xl sm:text-2xl font-extrabold text-[#F3D37A]">{s.val}</div>
                  <div className="text-[11px] font-semibold text-slate-200 mt-0.5">{s.lbl}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Photography Showcase: Doctor with Suitcase, Home Visit, Flagship Hospital & Doctor */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 w-full">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand">
              Real-World Clinical Presence
            </div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy">
              Suitcase Doctors, Patient Home Visits &amp; Flagship Hospitals
            </h2>
          </div>
          <Link href="/explore/suitcase" className="text-xs font-extrabold text-navy hover:text-gold-dark flex items-center gap-1">
            Explore Doorstep Suitcase Care <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 perspective-stage">
          {FEATURED_CARE_GALLERY.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.title} href={item.href} className="group glass-3d overflow-hidden flex flex-col border-gold-border/40">
                <div className="relative h-64 overflow-hidden bg-slate-100">
                  <img
                    src={item.img}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#041E42]/80 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 rounded-full bg-navy/90 border border-[#D49B27]/70 text-[#F3D37A] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider shadow">
                    {item.badge}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-extrabold text-navy group-hover:text-emerald-brand transition-colors flex items-center gap-2">
                      <Icon className="h-4 w-4 text-gold-dark shrink-0" />
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.sub}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs font-extrabold text-navy">
                    <span>{item.cta}</span>
                    <ArrowRight className="h-4 w-4 text-gold-dark group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Luminous Manufacturer Quick-Jump Strip */}
      <section className="bg-white/70 backdrop-blur-xl border-y border-gold-border/30 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center text-[10px] font-extrabold uppercase tracking-[0.2em] text-navy mb-3">
            Curated A–Z Catalogue Featuring Trusted Pharmaceutical Manufacturers
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {BRANDS.map((b) => (
              <Link
                key={b}
                href="/explore/pharmacy"
                className="rounded-full border border-slate-200/90 bg-white hover:bg-gold-soft hover:border-[#D49B27] hover:text-navy px-3 py-1 text-[11px] font-bold text-slate-700 shadow-sm transition-all"
              >
                {b}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 10 Master Catalogue Departments */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 w-full">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand">AUREVIA v7.0 Taxonomy</div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy">10 Healthcare &amp; Wellness Departments</h2>
          </div>
          <Link href="/explore/pharmacy" className="text-xs font-extrabold text-emerald-brand hover:underline flex items-center gap-1">
            Explore Pharmacy &amp; A–Z Catalogue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 perspective-stage">
          {PRD_V6_DEPARTMENTS.map((dept) => (
            <Link
              key={dept.name}
              href="/explore/pharmacy"
              className="glass-3d p-4 flex flex-col justify-between gap-1.5"
            >
              <div className="text-xs font-extrabold text-navy">{dept.name}</div>
              <p className="text-[10px] text-slate-500 leading-snug">{dept.sub}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Global Benchmark Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-4 w-full">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" /> Unified World-Class Pharmacy Patterns
            </div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy">
              Clinical Trust Meets Autonomous Retail Intelligence
            </h2>
          </div>
          <span className="text-[11px] font-bold text-navy bg-gold-soft border border-gold-border px-3 py-1 rounded-full self-start sm:self-auto shadow-sm">
            Original UX • Zero Competitor Copying
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 perspective-stage">
          {GLOBAL_CAPABILITIES.map((cap) => (
            <div key={cap.title} className="glass-3d p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-light border border-emerald-border px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-brand">
                  {cap.tag}
                </span>
                <CheckCircle2 className="h-4 w-4 text-emerald-brand shrink-0" />
              </div>
              <h3 className="text-sm font-extrabold text-navy">{cap.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{cap.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Studio Visual Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand">Studio Visual Collections</div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy">Connected Healthcare Ecosystem</h2>
          </div>
          <Link href="/explore/pharmacy" className="text-xs font-extrabold text-emerald-brand hover:underline flex items-center gap-1">
            Explore Full A–Z Pharmacy Suite <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 perspective-stage">
          {SHOWCASE_BANNERS.map((b) => (
            <Link key={b.title} href={b.href} className="group glass-3d overflow-hidden h-64 relative block">
              <img
                src={b.img}
                alt={b.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-white/92 backdrop-blur-xl border border-gold-border/50 p-4 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block rounded-full bg-navy text-[#F3D37A] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                    {b.tag}
                  </span>
                  <ArrowRight className="h-4 w-4 text-navy group-hover:translate-x-1 transition-transform" />
                </div>
                <h3 className="mt-1.5 text-lg font-extrabold text-navy">{b.title}</h3>
                <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{b.sub}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Distinct Mobile Patient PWA vs Desktop Enterprise Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 perspective-stage">
          <Link href="/explore/mobile-pwa" className="group glass-3d overflow-hidden flex flex-col">
            <div className="relative h-56 overflow-hidden">
              <img src="/images/banner-mobile-pwa-patient.jpg" alt="Patient Mobile PWA App" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <span className="absolute top-3 left-3 rounded-full bg-emerald-brand text-white px-3 py-1 text-[10px] font-extrabold uppercase shadow">
                Mobile App PWA • 320px–480px
              </span>
            </div>
            <div className="p-5 space-y-2">
              <h2 className="text-lg font-extrabold text-navy flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-emerald-brand" /> Dedicated Mobile Patient App Experience
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Installable PWA with fixed 5-tab bottom navigation (Home, Doctors, Bookings, Lab &amp; Rx, Profile), 30-second 3-step booking, live OPD token tracker, and 1-tap Red Emergency SOS.
              </p>
            </div>
          </Link>

          <Link href="/explore/diagnostics" className="group glass-3d overflow-hidden flex flex-col">
            <div className="relative h-56 overflow-hidden">
              <img src="/images/banner-diagnostics-lab-care.jpg" alt="Diagnostics Lab Home Collection" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <span className="absolute top-3 left-3 rounded-full bg-navy text-[#F3D37A] px-3 py-1 text-[10px] font-extrabold uppercase shadow">
                4-Stage Diagnostic Lab &amp; LIS
              </span>
            </div>
            <div className="p-5 space-y-2">
              <h2 className="text-lg font-extrabold text-navy flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-navy" /> Smart Test Booking &amp; Cold-Chain Sample Tracking
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Search packages with fasting &amp; TAT metadata, book 60-min home phlebotomy slots, track barcoded samples through 4 stages, and download authorised-signatory PDF reports.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* THE AUTOMATION SYSTEM (6-Agent AI Team + 4-Agent AI Sales Team) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 w-full space-y-6">
        <div className="glass-banner-light p-6 sm:p-8 space-y-6 border-gold-border/50">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand">
                4-Agent AI Sales Team + 6-Agent Growth Engine
              </div>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy">
                Automated Lead Discovery, AI Calling, Email &amp; CRM Pipeline
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/login?next=/app/dialer" className="btn-gold text-xs">
                Open AI Calling &amp; Dialer <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/explore/marketing-hub" className="btn-navy text-xs">
                Explore Brand Marketing Hub <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* 4-Agent AI Sales Automation Pipeline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { step: "01", name: "Lead Finder Agent", desc: "Discovers & deduplicates verified Clinic, Hospital, Pharmacy & Franchise leads by city/pincode." },
              { step: "02", name: "AI Calling Agent", desc: "Bilingual EN/HI Smart Dialer & consented AI Voice scripts with call recording & outcome logs." },
              { step: "03", name: "Email & WhatsApp Agent", desc: "Sends Dual-Logo franchise proposals, payment slips, UPI QR links & WhatsApp follow-ups." },
              { step: "04", name: "CRM & Autopilot Agent", desc: "Scores 8-stage pipeline conversions, schedules follow-ups & guards NMC Clause 6.4 compliance." },
            ].map((s) => (
              <div key={s.step} className="rounded-2xl border border-[#D49B27]/50 bg-gradient-to-br from-[#041E42] to-[#0A2E66] text-white p-4 shadow-md space-y-1.5">
                <span className="inline-block rounded-full bg-[#D49B27] text-navy px-2.5 py-0.5 text-[10px] font-extrabold">
                  AGENT {s.step}
                </span>
                <div className="text-sm font-extrabold text-[#F3D37A]">{s.name}</div>
                <p className="text-xs text-slate-200 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {AUTOMATION_6_AGENTS.map((ag) => (
              <div key={ag.name} className="rounded-2xl border border-gold-border/40 bg-white/95 p-4 shadow-sm space-y-1">
                <div className="text-xs font-extrabold text-navy">{ag.name}</div>
                <p className="text-xs text-slate-600">{ag.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CareShield 50%+ Financial Aid & Family Health Companion Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 w-full">
        <div className="glass-banner-light p-6 sm:p-8 border-[#D49B27]/60 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-navy text-[#F3D37A] px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest">
              <HeartPulse className="h-3.5 w-3.5" /> AUREVIA CareShield 50%+ Aid &amp; Family Daily Routine
            </div>
            <h2 className="text-xl sm:text-3xl font-extrabold text-navy">
              Whole-Family Daily Health Memory &amp; 50%+ Company-Sponsored Treatment Aid
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              Sign in to save personal health profiles for <strong>Men, Women, Children &amp; Seniors</strong> (vegetables, fruits, hydration, Ayurvedic wellness &amp; Doctor&apos;s Parchi medicine timings) — or apply for <strong>50%–100% CareShield Financial Aid</strong> in any area across India.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/patient" className="btn-navy text-xs py-3 px-5">
              Open Family Health Hub <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/patient#careshield" className="btn-gold text-xs py-3 px-5">
              Apply 50%+ CareShield Aid
            </Link>
            <Link href="/knowledge" className="btn-primary text-xs py-3 px-5">
              Read 700+ Health Articles
            </Link>
          </div>
        </div>
      </section>

      {/* Answer-First AEO FAQ Block */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 w-full">
        <h2 className="text-xl sm:text-2xl font-extrabold text-navy mb-4">Frequently Asked Questions (Clinician &amp; Compliance Reviewed)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {AEO_FAQS.map((f) => (
            <div key={f.q} className="glass-3d p-5 space-y-2">
              <h3 className="text-sm font-extrabold text-navy">{f.q}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Light 3D Glass Portal Architecture Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-16 w-full">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand">Complete Multi-Tenant Suite</div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy">Every Portal, Role &amp; Automated Workflow</h2>
          </div>
          <span className="text-[11px] font-bold text-gold-dark bg-gold-soft border border-gold-border px-3 py-1 rounded-full self-start sm:self-auto shadow-sm">
            Synthetic Pilot Demo Data Only
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 perspective-stage">
          {PORTALS.map((p) => {
            const Icon = p.icon;
            return (
              <Link key={p.href} href={p.href} className="group glass-3d p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#041E42] to-[#0A2E66] text-[#F3D37A] border border-[#D49B27]/40 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-gold-soft border border-gold-border px-2.5 py-0.5 text-[10px] font-bold text-gold-dark shadow-sm">
                      {p.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-navy group-hover:text-emerald-brand transition-colors">
                    {p.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{p.desc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs font-extrabold text-navy">
                  <span>Explore Service Details</span>
                  <ArrowRight className="h-3.5 w-3.5 text-gold-dark group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
