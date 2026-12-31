import Link from "next/link";
import { Scale, ShieldAlert } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="terms" subtitle="Terms & Rx Policy" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="glass-banner-light p-6 sm:p-8">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-emerald-brand">
            <Scale className="h-4 w-4" /> Terms &amp; Regulatory Boundaries
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-navy">Terms of Service &amp; Prescription Safety Policy</h1>
          <p className="mt-1 text-xs text-slate-500">Applies to Pilot Platform &amp; Storefront • Version 4.5</p>
        </div>

        <div className="glass-3d p-6 sm:p-8 space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-navy">1. Pilot Demonstration Notice</h2>
            <p>
              This environment uses synthetic demonstration products, accounts, licences, and reference pricing. Software availability does <strong>not</strong> constitute a drug licence, State Pharmacy Council registration, FSSAI approval, GST registration, or medical service authorization.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-navy">2. Schedule H, H1 &amp; X Prescription Gate</h2>
            <p>
              Prescription-required medicines cannot be packed, dispatched, or billed unless reviewed and approved by a human Registered Pharmacist holding a verified active State Pharmacy Council registration for the fulfilling premises.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-navy">3. AI Safety &amp; Zero Autonomous Clinical Decisions</h2>
            <p>
              AI Concierge and AI Autopilot tools are strictly bounded to information discovery, operational drafts, and policy-screened OTC preparation. AI never diagnoses illness, prescribes dosages, approves prescriptions, mutates posted financial ledgers, or issues statutory licences.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-navy">4. Same-Salt Information Disclaimer</h2>
            <p>
              Side-by-side salt composition cards are informational only. Never switch a prescribed medication without confirmation from a Registered Pharmacist or your prescribing physician.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-navy">5. Company-Issued Documents &amp; QR Verification</h2>
            <p>
              Documents issued through the Document Studio are internal company records carrying a mandatory non-government disclaimer and revocable QR verification tokens (<Link href="/verify/qr-valid-makkah-ph-456" className="font-bold text-emerald-brand hover:underline">sample</Link>).
            </p>
          </section>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>Emergencies:</strong> This platform is not an emergency medical service. In case of chest pain, breathing difficulty, overdose, or urgent medical crisis, contact local emergency care immediately.
            </span>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
