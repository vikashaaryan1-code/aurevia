import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Building2,
  ChevronRight,
  Compass,
  ExternalLink,
  Globe,
  Landmark,
  Layers,
  Quote,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FounderShareBar } from "@/components/FounderShareBar";
import {
  DEFAULT_FOUNDER_PROFILE,
  DEFAULT_LEADERSHIP_ROLES,
  type JourneyMilestone,
} from "@/lib/leadership-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vikash Kumar — Founder, Director & CEO | AUREVIA HEALTH",
  description:
    "Official executive profile of Vikash Kumar, Founder, Director and Chief Executive Officer (CEO) of AUREVIA HEALTH (Akul Dravin Digitify Solutions) — AI-driven healthcare, pharmacy, digital transformation and automation.",
  keywords: [
    "Vikash Kumar Founder",
    "AUREVIA HEALTH Founder",
    "AUREVIA HEALTH CEO",
    "AUREVIA HEALTH Leadership",
    "Akul Dravin Digitify Solutions",
    "AI Digital Transformation Healthcare",
  ],
  openGraph: {
    title: "Vikash Kumar — Founder, Director & CEO | AUREVIA HEALTH",
    description:
      "Building a Smarter Digital World with AI & Innovation. Official leadership profile of Vikash Kumar.",
    type: "profile",
    images: ["/images/founder-vikash-kumar.jpg"],
  },
};

export default async function FounderPage() {
  const [dbFounder, dbRoles] = await Promise.all([
    prisma.founderProfile.findUnique({ where: { slug: "vikash-kumar" } }).catch(() => null),
    prisma.leadershipRole.findMany({ orderBy: { displayOrder: "asc" } }).catch(() => []),
  ]);

  const founder = dbFounder ?? {
    ...DEFAULT_FOUNDER_PROFILE,
    journeyMilestonesJson: JSON.stringify(DEFAULT_FOUNDER_PROFILE.journeyMilestones),
  };

  let milestones: JourneyMilestone[] = DEFAULT_FOUNDER_PROFILE.journeyMilestones;
  try {
    const parsed = JSON.parse(founder.journeyMilestonesJson);
    if (Array.isArray(parsed) && parsed.length > 0) milestones = parsed;
  } catch {
    // keep default
  }

  const roles = dbRoles.length > 0 ? dbRoles : DEFAULT_LEADERSHIP_ROLES;
  const visibleRoles = roles.filter((r) => r.status !== "HIDDEN");

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://aureviahealth.demo").replace(/\/$/, "");
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: founder.fullName,
    jobTitle: founder.designation,
    image: `${baseUrl}${founder.portraitUrl}`,
    url: `${baseUrl}/founder`,
    ...(founder.linkedinUrl ? { sameAs: [founder.linkedinUrl] } : {}),
    worksFor: {
      "@type": "Organization",
      name: founder.companyName,
      parentOrganization: {
        "@type": "Organization",
        name: founder.parentTechBrand,
      },
      url: baseUrl,
    },
  };

  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <SiteHeader active="about" subtitle="Founder & Chief Executive Officer" />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="border-b border-slate-200/70 bg-white/75 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Link href="/" className="hover:text-navy">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/about" className="hover:text-navy">About</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-navy font-extrabold">Founder &amp; CEO — {founder.fullName}</span>
        </div>
      </nav>

      {/* 1. Founder Introduction Hero */}
      <section className="relative overflow-hidden border-b border-white/90 bg-gradient-to-br from-white via-[#F4F8FF] to-[#FFFDF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#D49B27]/50 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#03265A] shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#D49B27]" /> Executive Leadership Profile • {founder.companyName}
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#03265A] leading-[1.12]">
              {founder.fullName}
            </h1>
            <div className="text-sm sm:text-base font-extrabold text-[#B88619] uppercase tracking-wide">
              {founder.designation}
            </div>
            <div className="text-xs font-bold text-slate-500">
              {founder.companyName} • Technology by {founder.parentTechBrand}
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
              {founder.introCopy}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/leadership" className="btn-navy py-2.5 px-5 text-xs">
                <Users className="h-3.5 w-3.5" /> Corporate Leadership
              </Link>
              <Link href="/contact" className="btn-primary py-2.5 px-5 text-xs">
                Connect with Leadership <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <FounderShareBar title={`${founder.fullName} — ${founder.designation} | ${founder.companyName}`} />
              {founder.linkedinUrl && (
                <a
                  href={founder.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-gold py-2.5 px-4 text-xs"
                >
                  LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Clean Executive Portrait — zero overlaid logos or text over the face */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-md rounded-3xl border-2 border-[#D49B27]/50 bg-white p-2.5 shadow-[0_24px_60px_-20px_rgba(3,38,90,0.28)]">
              <img
                src={founder.portraitUrl}
                alt={`${founder.fullName} — ${founder.designation}`}
                className="w-full aspect-[4/3] object-cover object-top rounded-2xl"
              />
            </div>
            <div className="mt-3 text-center">
              <div className="text-sm font-extrabold text-[#03265A]">{founder.fullName}</div>
              <div className="text-xs font-semibold text-slate-500">{founder.designation}</div>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 space-y-12">
        {/* 2. About the Founder & 3. Founder's Vision */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 glass-3d p-7 space-y-4">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
              2. About the Founder
            </div>
            <h2 className="text-2xl font-extrabold text-[#03265A]">
              Bridging AI Technology, Healthcare Safety &amp; Digital Transformation
            </h2>
            <div className="space-y-3 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {founder.aboutCopy}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl border-2 border-[#D49B27]/50 bg-gradient-to-br from-[#03265A] to-[#083B7A] text-white p-7 flex flex-col justify-between space-y-4 shadow-xl">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F2C96B]">
                <Compass className="h-3.5 w-3.5" /> 3. Founder&apos;s Vision
              </div>
              <h2 className="text-2xl font-extrabold leading-snug">
                &ldquo;{founder.visionHeadline}&rdquo;
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">
                {founder.visionCopy}
              </p>
            </div>
            <div className="pt-3 border-t border-white/15 text-[11px] font-semibold text-[#F2C96B]">
              {founder.companyName} • {founder.parentTechBrand}
            </div>
          </div>
        </section>

        {/* 4. Mission & Leadership Philosophy */}
        <section className="glass-3d p-7 space-y-5">
          <div className="max-w-3xl space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
              4. Mission &amp; Leadership Philosophy
            </div>
            <h2 className="text-2xl font-extrabold text-[#03265A]">Purpose-Driven Execution &amp; Trust</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{founder.missionCopy}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { title: "Innovation", desc: "Practical technology designed for real-world clinical & business workflows." },
              { title: "Intelligent Automation", desc: "Bounded AI that reduces manual friction while preserving human sign-off." },
              { title: "Customer Success", desc: "Measurable reliability for patients, doctors, pharmacies & partners." },
              { title: "Transparency", desc: "Honest pricing, verifiable credentials & immutable audit trails." },
              { title: "Long-Term Partnerships", desc: "Sustainable franchise, vendor & client relationships built on trust." },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-white/90 p-4 space-y-1.5">
                <div className="text-xs font-extrabold text-[#03265A]">{item.title}</div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Message from the Founder (Editorial Letter) */}
        <section className="glass-banner-light p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 flex justify-center">
            <div className="w-full max-w-xs rounded-2xl border border-[#D49B27]/50 bg-white p-2 shadow-lg">
              <img
                src={founder.portraitUrl}
                alt={founder.fullName}
                className="w-full aspect-square object-cover object-top rounded-xl"
              />
            </div>
          </div>
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#B88619]">
              <Quote className="h-3.5 w-3.5" /> 5. Message from the Founder
            </div>
            <h2 className="text-2xl font-extrabold text-[#03265A]">Executive Letter</h2>
            <blockquote className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line border-l-4 border-[#D49B27] pl-4">
              {founder.founderMessage}
            </blockquote>
            <div className="pt-2">
              <div className="text-sm font-extrabold text-[#03265A]">{founder.fullName}</div>
              <div className="text-xs font-bold text-slate-500">{founder.designation} — {founder.companyName}</div>
            </div>
          </div>
        </section>

        {/* 6. Business Strategy, 7. AI & Automation Vision, 8. International Expansion */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 perspective-stage">
          <div className="glass-3d p-6 space-y-2.5">
            <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-[#03265A]">
              <Target className="h-5 w-5" />
            </div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-brand">6. Business Strategy &amp; Innovation</div>
            <h3 className="text-base font-extrabold text-[#03265A]">Unified Operating Ecosystem</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{founder.businessStrategy}</p>
          </div>

          <div className="glass-3d p-6 space-y-2.5">
            <div className="h-10 w-10 rounded-xl bg-emerald-light border border-emerald-border flex items-center justify-center text-emerald-brand">
              <Bot className="h-5 w-5" />
            </div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-brand">7. AI &amp; Automation Vision</div>
            <h3 className="text-base font-extrabold text-[#03265A]">Governed, Human-Verified AI</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{founder.aiAutomationVision}</p>
          </div>

          <div className="glass-3d p-6 space-y-2.5">
            <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-[#B88619]">
              <Globe className="h-5 w-5" />
            </div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-brand">8. International Business Expansion</div>
            <h3 className="text-base font-extrabold text-[#03265A]">Pan-India to Global Readiness</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{founder.internationalExpansion}</p>
          </div>
        </section>

        {/* 9. Corporate Leadership Preview */}
        <section className="glass-3d p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
                9. Corporate Leadership
              </div>
              <h2 className="text-xl font-extrabold text-[#03265A]">Executive Structure &amp; Governance</h2>
            </div>
            <Link href="/leadership" className="btn-navy py-2 px-4 text-xs">
              <Building2 className="h-3.5 w-3.5" /> View Full Leadership &amp; CMS →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            {visibleRoles.slice(0, 5).map((r) => (
              <div key={r.roleCode} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-slate-400">{r.department}</div>
                <div className="font-extrabold text-[#03265A]">{r.roleTitle}</div>
                {r.status === "APPOINTED" && r.holderName ? (
                  <div className="text-xs font-extrabold text-emerald-brand inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> {r.holderName}
                  </div>
                ) : (
                  <div className="text-[11px] font-semibold text-amber-700">Position Open / Pending Appointment</div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 10. Company Journey & Milestones */}
        <section className="glass-3d p-7 space-y-5">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
              10. Company Journey &amp; Milestones
            </div>
            <h2 className="text-xl font-extrabold text-[#03265A]">Platform Evolution Roadmap</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {milestones.map((m) => (
              <div key={m.phase} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-light border border-emerald-border px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-brand">
                  <Layers className="h-3 w-3" /> {m.phase}
                </span>
                <h3 className="text-sm font-extrabold text-[#03265A]">{m.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{m.summary}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
