import Link from "next/link";
import { ArrowRight, Award, Bot, Lock, Scale, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="about" subtitle="About the Platform" />

      <section className="relative overflow-hidden border-b border-white/90">
        <img src="/images/hero-pharmacy-banner.jpg" alt="Akul Dravin Flagship" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="relative glass-hero-overlay">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 text-navy">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-emerald-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand shadow-sm">
              <Award className="h-3.5 w-3.5 text-gold-dark" /> Akul Dravin Digitify Solutions
            </div>
            <h1 className="mt-3 text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl">
              Building India&apos;s Most Trusted &amp; Auditable Pharmacy AI OS
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              Designed across 4 enterprise PRDs (v1.0 Technical Blueprint through v4.0 Pan-India Master PRD) to unify retail storefront, pharmacy safety gates, franchise governance, cold-chain dispatch, and bounded AI automation in one light-theme 3D glass platform.
            </p>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 perspective-stage">
          {[
            { icon: ShieldCheck, title: "Clinical Safety First", desc: "Zero AI prescription approval. Only verified Registered Pharmacists may sign off Schedule H/H1/X orders." },
            { icon: Lock, title: "Multi-Tenant Isolation", desc: "Strict tenantId & outletId RBAC checks, scrypt hashing, TOTP MFA, encrypted Rx storage & audit trails." },
            { icon: Scale, title: "Pan-India Compliance", desc: "All 28 States + 8 Union Territories modeled separately with maker-checker QR Document Studio." },
            { icon: Bot, title: "Governed AI Workforce", desc: "10 specialized agents (Tier 0–4) with kill switches, policy screening & human approval queues." },
          ].map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="glass-3d p-5 space-y-2.5">
                <div className="h-10 w-10 rounded-xl bg-emerald-light border border-emerald-border flex items-center justify-center text-emerald-brand">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-sm font-extrabold text-navy">{p.title}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>

        <section className="glass-banner-light p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-2">
            <h2 className="text-2xl font-extrabold text-navy">Original Architecture, Benchmarked Against Global Leaders</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              We study industry-leading workflows — transparent salt compositions, duplicate-salt safety checks, hyperlocal click-and-mortar inventory, frictionless Rx vaults, and light-theme liquid glass ergonomics — to deliver a completely original software system without copying any third-party code, screens, or trademarks.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap gap-3 lg:justify-end">
            <Link href="/founder" className="btn-gold text-xs">
              Founder &amp; CEO Profile
            </Link>
            <Link href="/leadership" className="btn-navy text-xs">
              Corporate Leadership
            </Link>
            <Link href="/store/makkah-pharmacy" className="btn-primary text-xs">
              Explore Storefront <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/contact" className="btn-secondary text-xs">Contact Team</Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
