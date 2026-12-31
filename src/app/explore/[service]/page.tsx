import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

interface ExploreConfig {
  slug: string;
  badge: string;
  title: string;
  subtitle: string;
  banner: string;
  dashboardHref: string;
  dashboardLabel: string;
  highlights: Array<{ title: string; desc: string }>;
  safetyNote: string;
}

const EXPLORE_PAGES: Record<string, ExploreConfig> = {
  robotics: {
    slug: "robotics",
    badge: "AUREVIA Nexus Robotics OS",
    title: "Hospital, Clinic & Pharmacy Robotics Automation",
    subtitle: "AS/RS medicine dispensing arms, 2–8°C cold-chain vault bots, hospital AMRs, UV-C sterilizers, clinic triage kiosks & dark-store tote pickers.",
    banner: "/images/hero-aurevia-robotics.jpg",
    dashboardHref: "/robotics",
    dashboardLabel: "Sign In to Launch Robotics Console",
    highlights: [
      { title: "AS/RS Pharmacy Dispensing", desc: "Automated barcode-verified bin picking with mandatory R.Ph Dual-Key Unlock for Schedule H/H1/X." },
      { title: "Hospital AMR & UV-C Sterilization", desc: "Autonomous ward runners and LumenShield UV-C room disinfection tracked per bed discharge." },
      { title: "Global & Unit E-STOP Safety", desc: "Hardware telemetry webhooks (HMAC-SHA256), thermal interlocks, and instant motor halt." },
    ],
    safetyNote: "Digital twin active in pilot; physical robotics require MQTT/ROS2 commissioning and ISO safety certification.",
  },
  "hms-suite": {
    slug: "hms-suite",
    badge: "Global HMS / EMR / ABDM / AYUSH Suite",
    title: "34-Platform Enterprise HMS Synthesis & NHCX 2.0",
    subtitle: "Benchmarked across 34 Indian & global HMS suites — ABDM M1–M3, NHCX async claims, Ambient Voice Draft, RIS/PACS, OT/Blood Bank & AYUSH.",
    banner: "/images/banner-abdm-ai-hms.jpg",
    dashboardHref: "/hms-suite",
    dashboardLabel: "Sign In to Open Global HMS Suite",
    highlights: [
      { title: "ABDM M1–M3 & NHCX 2.0", desc: "Async FHIR R4 ClaimBundle pre-auth & cashless claims with JWE-encrypted callback architecture." },
      { title: "RIS / PACS, OT & Blood Bank", desc: "HL7/ASTM/DICOM worklists, modular OT checklists & Schedule F Part XIIB 8-hr cold-chain logs." },
      { title: "AYUSH / NCISM / NAMASTE", desc: "Prakriti & Dosha intake, Panchakarma scheduler & integrative herb–drug reminder banner." },
    ],
    safetyNote: "Clinicians retain 100% control over diagnosis, signing & lab result release; ABDM live exchange requires sandbox conformance.",
  },
  clinic: {
    slug: "clinic",
    badge: "Smart Clinic & Reception OS",
    title: "Zero-Wait OPD Token TV, Digital Parchi & 7 Clinic AI Agents",
    subtitle: "24/7 WhatsApp booking, live waiting-room token display, 15-min no-show recovery, Kharcha P&L, and NMC Clause 6.4 compliant chamber rentals.",
    banner: "/images/banner-smart-clinic.jpg",
    dashboardHref: "/clinic",
    dashboardLabel: "Sign In to Open Clinic OS",
    highlights: [
      { title: "24/7 WhatsApp & Waitlist Recovery", desc: "7 Clinic AI Agents automate slot booking, T-24h/T-2h reminders, 15-min no-show recovery & waitlist fill." },
      { title: "Digital Parchi & 7-Day Follow-Up", desc: "Structured 1-0-1 prescriptions signed by verified RMPs with automated post-visit follow-up & review collection." },
      { title: "Zero Forced Pharmacy Routing", desc: "Patients freely choose any pharmacy; fixed-rent chambers strictly follow NMC Clause 6.4." },
    ],
    safetyNote: "AI agents only draft administrative summaries; verified doctors retain 100% clinical authority.",
  },
  hospital: {
    slug: "hospital",
    badge: "Enterprise Hospital OS (OPD / IPD / ADT)",
    title: "ICU, Ward, OT & Nursing Command Center",
    subtitle: "Live bed occupancy matrix, UV-C cleaning turnaround, barcode lab custody, AMR runner integration & multi-department billing.",
    banner: "/images/hospital-flagship-exterior.jpg",
    dashboardHref: "/hospital",
    dashboardLabel: "Sign In to Open Hospital OS",
    highlights: [
      { title: "Real-Time Bed & OT Matrix", desc: "ICU, HDU, General, Private, and Modular OT occupancy with UV-C turnaround tracking." },
      { title: "Discharge-to-UV-C Automation", desc: "Automatic housekeeping & UV-C robot sterilization cycle triggered upon patient discharge." },
      { title: "Doctor & Nursing Handover", desc: "Scoped clinical notes, vitals, allergy alerts & immutable audit logs." },
    ],
    safetyNote: "Facility operations require verified Clinical Establishment registration and qualified clinical leadership.",
  },
  pharmacy: {
    slug: "pharmacy",
    badge: "Pharmacy Pro, Wholesale & A–Z Storefront",
    title: "FEFO GST Billing, Party Rates A/B/C/W, 10+1 Schemes & Salt Matcher",
    subtitle: "Complete retail & wholesale medical store OS with Khata ageing, 30/60/90/180 expiry alerts, GSTR-1/3B JSON & duplicate-salt guard.",
    banner: "/images/banner-cinematic-marketing.jpg",
    dashboardHref: "/pharmacy-pro",
    dashboardLabel: "Sign In to Open Pharmacy Pro",
    highlights: [
      { title: "Registered Pharmacist Safety Gate", desc: "Schedule H/H1/X items require verified State Pharmacy Council R.Ph sign-off before packing." },
      { title: "B2B Wholesale & GST Exports", desc: "Strip/Tab toggle, Party Rate slabs, 10+1 schemes, Khata ageing & CA-ready GSTR-1/3B JSON." },
      { title: "Salt Composition & Generic Transparency", desc: "Side-by-side generic comparison with duplicate-salt cart guard before checkout." },
    ],
    safetyNote: "Software is not a drug licence; premises Form 20/21 licences are verified per outlet.",
  },
  diagnostics: {
    slug: "diagnostics",
    badge: "Diagnostics LIS & 60-Min Home Phlebotomy",
    title: "Smart Test Booking, Cold-Chain Sample Custody & Signed PDF Reports",
    subtitle: "4-stage barcoded sample lifecycle from doorstep collection to auto-analyzer QC and authorised pathologist release.",
    banner: "/images/banner-diagnostics-lab-care.jpg",
    dashboardHref: "/lab",
    dashboardLabel: "Sign In to Open Diagnostics Lab",
    highlights: [
      { title: "60-Min Home Collection", desc: "Test search with fasting & TAT guidance, pincode checks, and sterile barcoded kits." },
      { title: "4-Stage Cold-Chain Tracking", desc: "Collected → Cold-Chain Lab Transit → Auto-Analyzer QC → Signed PDF & WhatsApp Alert." },
      { title: "Authorised Signatory Release", desc: "AI/technicians never release final reports without authorised pathologist sign-off." },
    ],
    safetyNote: "Lab reporting requires qualified pathologist verification and NABL/state compliance.",
  },
  darkstore: {
    slug: "darkstore",
    badge: "10-Min Dark-Store & Quick-Commerce",
    title: "Geofenced 2 km Hubs, Dynamic ML ETA & OTP Sealed Dispatch",
    subtitle: "Soft stock reservation, <2 min pick-pack SLA, duplicate-label guard, rider OTP proof-of-delivery & anti-counterfeit batch QR.",
    banner: "/images/banner-delivery.jpg",
    dashboardHref: "/darkstore",
    dashboardLabel: "Sign In to Open Dark-Store Dispatch",
    highlights: [
      { title: "Dynamic ML ETA Estimator", desc: "Real-time delivery window calculation factoring distance, pickers, idle riders & weather." },
      { title: "Duplicate-Label & Soft Stock Lock", desc: "Prevents double-picking and overselling during high-volume quick-commerce waves." },
      { title: "OTP Proof-of-Delivery & COD Handover", desc: "Timing-safe OTP verification and immutable COD ledger reconciliation." },
    ],
    safetyNote: "Prescription orders remain strictly gated by R.Ph approval before dark-store picking.",
  },
  suitcase: {
    slug: "suitcase",
    badge: "Suitcase & Doorstep Homecare",
    title: "8 Scheduled Specialties Delivered to Patient Doorsteps",
    subtitle: "Pediatrics, Gynaecology, Pregnancy Care, ECG at Home, Heart, Diabetes, Physiotherapy & Dental with equipment checklists.",
    banner: "/images/doctor-patient-home-visit.jpg",
    dashboardHref: "/suitcase",
    dashboardLabel: "Sign In to Open Suitcase Care",
    highlights: [
      { title: "Portable Diagnostic Suitcase", desc: "Verified clinicians & nurses carry calibrated ECG, vitals, and point-of-care kits." },
      { title: "Credentialed Staff & Consent", desc: "Patient consent, service-area verification, and visit check-in/out logs." },
      { title: "Clear Emergency Boundary", desc: "Scheduled non-emergency care only; acute emergencies route to 108/112." },
    ],
    safetyNote: "Homecare visits are scheduled non-emergency services only.",
  },
  "documents-studio": {
    slug: "documents-studio",
    badge: "Dual-Logo 16-Template Document & ID Studio",
    title: "Co-Branded Letters, Gold Certificates, ID Cards & Visiting Cards",
    subtitle: "Upload your partner logo once — automatically co-brand every header, dashboard, offer letter, certificate, front/back ID badge & visiting card.",
    banner: "/images/banner-franchise-cobrand.jpg",
    dashboardHref: "/documents-studio",
    dashboardLabel: "Sign In to Open Document Studio",
    highlights: [
      { title: "16 Bilingual EN/HI Templates", desc: "Offer, Appointment, Experience, Relieving, Franchise LOI, Training Certs, IDs & Visiting Cards." },
      { title: "Global Dual-Logo Lockup", desc: "Master AUREVIA HEALTH crest paired with your authorized partner logo across every document." },
      { title: "Opaque QR Verification", desc: "Every issued certificate & ID carries a tamper-evident /verify/[token] QR code." },
    ],
    safetyNote: "Company-issued organizational IDs & certificates only — never government seals or statutory licences.",
  },
  "marketing-hub": {
    slug: "marketing-hub",
    badge: "Cinematic Brand Marketing & Ad Copy Hub",
    title: "Doctor, Patient & Pharmacy Promo Banners with Dual-Logo Watermark",
    subtitle: "Ready-to-launch bilingual EN/HI ad copy and photorealistic banners for WhatsApp, Instagram, LinkedIn & Print — NMC policy screened.",
    banner: "/images/banner-cinematic-marketing.jpg",
    dashboardHref: "/marketing-hub",
    dashboardLabel: "Sign In to Open Marketing Hub",
    highlights: [
      { title: "Live Dual-Logo Watermark", desc: "Every promo banner automatically embeds both AUREVIA HEALTH and your partner logo." },
      { title: "NMC & Advertising Guardrails", desc: "Zero miracle cure claims, zero Schedule H/H1/X promotions, zero fake doctor endorsements." },
      { title: "6-Agent AI Growth Engine", desc: "Research, Content, Analytics, Outreach, Automation & Support squads with human approval." },
    ],
    safetyNote: "All paid medical/healthcare promotions require legal & compliance review before publishing.",
  },
  commissions: {
    slug: "commissions",
    badge: "Employee & Rider Commission Slab Engine",
    title: "Progressive Tiered Incentives with Hard NMC Clause 6.4 Firewall",
    subtitle: "Configure transparent delivery rider, counter staff, sales executive & city partner slabs — while strictly blocking doctor referral kickbacks.",
    banner: "/images/banner-ayush-wellness.jpg",
    dashboardHref: "/commissions",
    dashboardLabel: "Sign In to Open Commission Slabs",
    highlights: [
      { title: "Non-Clinical Tiered Slabs", desc: "Fair volume/SLA bonuses for Delivery Riders, Sales Execs, Counter Staff & City Partners." },
      { title: "NMC Clause 6.4 Firewall", desc: "Automatically blocks any doctor referral commission, Rx-linked payout, or specimen kickback." },
      { title: "Immutable Ledger Integration", desc: "All approved payouts post with full audit trails and GST/TDS visibility." },
    ],
    safetyNote: "Strictly zero doctor referral commissions or prescription-linked incentives permitted.",
  },
  "whatsapp-bot": {
    slug: "whatsapp-bot",
    badge: "Per-Franchise WhatsApp Cloud API & Care Bot",
    title: "Dedicated WhatsApp Number & AI Care Chatbot for Every Franchise",
    subtitle: "Each franchise partner connects its own WhatsApp number & Meta Cloud API to automate bookings, nearby doctor discovery & safe Rx timing help.",
    banner: "/images/banner-franchise-cobrand.jpg",
    dashboardHref: "/platform/whatsapp",
    dashboardLabel: "Sign In to Configure Franchise WhatsApp API",
    highlights: [
      { title: "Per-Franchise WhatsApp Number", desc: "Isolated WhatsApp Cloud API Phone ID, WABA ID & encrypted/masked token per franchise code." },
      { title: "Patient Care & Rx Timing Bot", desc: "Bilingual EN/HI assistant guiding patients to nearby verified doctors & Digital Parchi schedules." },
      { title: "Zero Unsolicited Spam (DPDP Ready)", desc: "Consent-gated templates with instant opt-out & emergency 108/112 escalation." },
    ],
    safetyNote: "Live WhatsApp messaging requires Meta WhatsApp Business API approval & verified templates.",
  },
  franchise: {
    slug: "franchise",
    badge: "Franchise Plans v3.0 & Compliance",
    title: "8 Co-Branded Healthcare Franchise Tiers (₹49K → Enterprise)",
    subtitle: "Transparent fixed fees, 12 agreement specifications, jurisdiction-aware compliance rules & live NMC Clause 6.4 validator.",
    banner: "/images/banner-franchise-cobrand.jpg",
    dashboardHref: "/franchise-plans",
    dashboardLabel: "Sign In to View Franchise Portal",
    highlights: [
      { title: "8 Structured Partner Formats", desc: "Digital Associate, Care Point, Clinic, Diagnostics, Pharmacy Network, Suitcase, City Master & Hospital." },
      { title: "15-Stage Compliance Gate", desc: "Payment alone never activates a facility — Drug/CEA/BMW/Fire licences are verified first." },
      { title: "Official Govt Portal Links", desc: "Direct links to MoHFW, NMC, CDSCO, ABDM & MeitY — zero fake government seals." },
    ],
    safetyNote: "Franchise projections are illustrative only; zero guaranteed income or return promises.",
  },
  "mobile-pwa": {
    slug: "mobile-pwa",
    badge: "Dedicated Mobile Patient PWA",
    title: "Installable 5-Tab Mobile App Experience (320px–480px)",
    subtitle: "Thumb-friendly bottom navigation (Home, Doctors, My Bookings, Lab & Rx, Profile), 30-sec booking, live OPD token & 1-tap Red SOS.",
    banner: "/images/doctor-patient-home-visit.jpg",
    dashboardHref: "/mobile",
    dashboardLabel: "Sign In to Open Mobile Patient App",
    highlights: [
      { title: "30-Second 3-Step Booking", desc: "Choose specialty, pick a verified doctor, confirm slot — zero double-booking." },
      { title: "Live OPD Token & 60m Lab", desc: "Real-time queue tracker plus home phlebotomy booking and barcoded sample status." },
      { title: "Always-Accessible Emergency SOS", desc: "1-tap 108/112 emergency dial with clear non-emergency-response disclaimer." },
    ],
    safetyNote: "Clinical approvals and Rx dispensing remain online and human-verified.",
  },
  "super-care": {
    slug: "super-care",
    badge: "All-in-One Connected Healthcare Super-App",
    title: "Doctors, Generic Salt Savings, Home Lab & Suitcase Care in One Hub",
    subtitle: "Original unified workflows inspired by leading global apps — 30s doctor booking, same-salt generic savings matcher, 60m home diagnostics & portable suitcase doorstep visits.",
    banner: "/images/banner-cinematic-marketing.jpg",
    dashboardHref: "/super-care",
    dashboardLabel: "Sign In to Open Super-Care Hub",
    highlights: [
      { title: "30s Doctor & Live OPD Queue", desc: "Specialty search, verified RMP credentials, instant booking & live waiting-room token." },
      { title: "Same-Salt Generic Savings Finder", desc: "Compare exact active ingredients & ₹ savings; Rx substitutions always require R.Ph/Doctor sign-off." },
      { title: "Home Lab & Doorstep Suitcase", desc: "60-min barcoded phlebotomy + 8 portable suitcase specialties (ECG, Pediatrics, Physio, Dental)." },
    ],
    safetyNote: "Original AUREVIA UX; zero third-party trademarks or screens copied. All Rx substitutions & clinical care remain human-verified.",
  },
  compliance: {
    slug: "compliance",
    badge: "Pan-India 28+8 Legal, SOC & Document Vault",
    title: "Zero-Trust Security Operations Centre & Jurisdiction Rules Engine",
    subtitle: "All 36 Indian jurisdictions, DPDP Act 2023/2025 consent vault, magic-byte private DMS, 90/60/30/15/7d expiry alerts & SOC incident desk.",
    banner: "/images/banner-abdm-ai-hms.jpg",
    dashboardHref: "/compliance",
    dashboardLabel: "Sign In to Open Compliance & SOC",
    highlights: [
      { title: "36-Jurisdiction Rules Register", desc: "State-wise Drug Control, Pharmacy Council, CEA & Labour rules with review dates." },
      { title: "Private Document Intelligence Vault", desc: "Magic-byte verified uploads outside public/, short-lived signed URLs & human verification." },
      { title: "SOC & Prompt-Injection Defence", desc: "Incident lifecycle (OPEN → RESOLVED), HSTS, RBAC & AI security guardrails." },
    ],
    safetyNote: "Regulatory checklists support governance but do not replace qualified legal counsel review.",
  },
  "training-kit": {
    slug: "training-kit",
    badge: "Position-Wise Training & Uniform Kit",
    title: "12-Role SOP Training, Brand Color Kit & Dress Code Standard",
    subtitle: "Interactive role-specific SOP checklists (EN/हिन्दी), Dual-Logo uniform & delivery bag rules, and instant Training Completion Certificates.",
    banner: "/images/banner-franchise-cobrand.jpg",
    dashboardHref: "/training-kit",
    dashboardLabel: "Sign In to Open Training & Dress Code Kit",
    highlights: [
      { title: "12-Role SOP Training Kit", desc: "Pharmacist, Delivery Rider, Suitcase Clinician, Outlet Manager, Cashier, Doctor & Lab SOPs." },
      { title: "Employee & Rider Dress Code", desc: "White R.Ph coat, Teal Suitcase scrubs, Reflective 2–8°C Rider jacket & Dual-Logo placement." },
      { title: "Synchronized Brand Color Kit", desc: "Apply official AUREVIA Navy/Teal/Gold presets across portals, shopfront posters & certificates." },
    ],
    safetyNote: "Internal training certificates record SOP completion and never replace statutory Council or CEA registrations.",
  },
  merchandise: {
    slug: "merchandise",
    badge: "Brand Merchandise, Uniforms & Supplier Portal",
    title: "SKU Launch Kits, Doctor Flex Studio & Supplier Production Portal",
    subtitle: "Configurable Clinic/Doctor/Patient/Rider kits, exact-dimension Flex & Standee proofs with bleed/safe-zone, and end-to-end Supplier QC & Dispatch.",
    banner: "/images/banner-franchise-cobrand.jpg",
    dashboardHref: "/merchandise",
    dashboardLabel: "Sign In to Open Merchandise & Flex Studio",
    highlights: [
      { title: "8-Category Merchandise & Suitcase SKUs", desc: "Material, dimensions, embroidery/print method, and GST-computed POs." },
      { title: "Doctor Flex & Clinic Signage Studio", desc: "Presets + custom dimensions (in/mm), 5mm bleed preflight, and verified NMC details." },
      { title: "Supplier QC & Milestone Portal", desc: "Proof locking, production/reject/dispatch reconciliation, and vendor NDA scorecards." },
    ],
    safetyNote: "Visual mockups are previews; physical samples & authorized proof sign-off are required before bulk production.",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ service: string }> }): Promise<Metadata> {
  const { service } = await params;
  const cfg = EXPLORE_PAGES[service];
  if (!cfg) return { title: "Explore Healthcare Services" };
  return {
    title: `${cfg.badge} | AUREVIA HEALTH`,
    description: cfg.subtitle.slice(0, 160),
    openGraph: {
      title: `${cfg.title} | AUREVIA HEALTH`,
      description: cfg.subtitle.slice(0, 160),
      images: [cfg.banner],
    },
  };
}

export default async function ExploreServicePage({ params }: { params: Promise<{ service: string }> }) {
  const { service } = await params;
  const cfg = EXPLORE_PAGES[service];
  if (!cfg) notFound();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader subtitle={cfg.badge} />

      <section className="relative overflow-hidden min-h-[380px] flex items-center border-b border-white/90">
        <img src={cfg.banner} alt={cfg.title} className="absolute inset-0 w-full h-full object-cover opacity-75" />
        <div className="absolute inset-0 glass-hero-overlay" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-amber-200 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold-dark shadow-sm">
            <Sparkles className="h-3.5 w-3.5" /> {cfg.badge}
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-navy max-w-3xl leading-tight">{cfg.title}</h1>
          <p className="text-sm sm:text-base text-slate-700 max-w-2xl leading-relaxed">{cfg.subtitle}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href={`/login?next=${encodeURIComponent(cfg.dashboardHref)}`} className="btn-primary py-3 px-6 text-xs">
              <Lock className="h-4 w-4" /> {cfg.dashboardLabel} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/register" className="btn-gold py-3 px-5 text-xs">
              Register New Account
            </Link>
            <Link href="/pricing" className="btn-secondary py-3 px-5 text-xs">
              View Plans &amp; Annual UPI
            </Link>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 perspective-stage">
          {cfg.highlights.map((h) => (
            <div key={h.title} className="glass-3d p-6 space-y-2">
              <CheckCircle2 className="h-5 w-5 text-[#0D9488]" />
              <h2 className="text-base font-extrabold text-navy">{h.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{h.desc}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-emerald-border bg-emerald-light/50 p-4 text-xs text-teal-brand flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
          <span><strong>Governance &amp; Security Boundary:</strong> {cfg.safetyNote} Operational dashboards require authenticated sign-in, Admin approval (for business partners), and an active Annual Subscription.</span>
        </div>

        {/* AEO Answer-First & E-E-A-T Topic Cluster Block */}
        <section className="glass-3d p-6 space-y-3">
          <h2 className="text-lg font-extrabold text-navy">
            How does {cfg.badge} work on AUREVIA HEALTH?
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            {cfg.subtitle} Built by Akul Dravin Digitify Solutions with verified clinical safety gates, Dual-Logo co-branding, and DPDP-compliant audit trails across 28 Indian states and 8 UTs.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
            <Link href="/directory" className="text-emerald-brand hover:underline">Find Nearest Hospitals &amp; Stores →</Link>
            <Link href="/pricing" className="text-navy hover:underline">Compare Monthly, Annual &amp; One-Time Plans →</Link>
            <Link href="/compliance-public" className="text-slate-600 hover:underline">Official Govt Rules &amp; E-E-A-T →</Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
