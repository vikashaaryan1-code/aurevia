import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="privacy" subtitle="DPDP Privacy Notice" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="glass-banner-light p-6 sm:p-8">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-emerald-brand">
            <Lock className="h-4 w-4" /> DPDP Act 2023 Aligned Notice
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-navy">Privacy Policy &amp; Data Protection Charter</h1>
          <p className="mt-1 text-xs text-slate-500">Notice Version: v1.0 (Pilot) • Last Updated: December 2026</p>
        </div>

        <div className="glass-3d p-6 sm:p-8 space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-navy">1. Purpose Limitation &amp; Minimal Collection</h2>
            <p>
              We collect only the information required to process pharmacy orders, verify prescriptions through authorised Registered Pharmacists, execute OTP-verified delivery, maintain statutory stock/financial ledgers, and send communications only where separate channel-specific consent is granted.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-navy">2. Private Prescription Vault</h2>
            <p>
              Uploaded prescription files are stored strictly outside public web folders with SHA-256 integrity hashing, magic-byte validation, untrusted SVG rejection, and short-lived HMAC-signed URLs served with <code className="bg-slate-100 px-1.5 py-0.5 rounded">Content-Security-Policy: sandbox</code>. Delivery riders never receive prescription files.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-navy">3. Public QR Minimal Disclosure</h2>
            <p>
              Public verification pages (<code className="bg-slate-100 px-1.5 py-0.5 rounded">/verify/[token]</code>) expose only document status, reference code, recipient display name, issuing brand, SHA-256 digest, and legal disclaimer — never Aadhaar numbers, mobile numbers, residential addresses, or scanned statutory files.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-navy">4. Your Consent &amp; Erasure Rights</h2>
            <p>
              Manage promotional WhatsApp/SMS consent or submit data export and erasure requests (subject to mandatory statutory pharmacy record retention) from your{" "}
              <Link href="/account" className="font-bold text-emerald-brand hover:underline">Account &amp; DPDP Centre</Link>.
            </p>
          </section>
          <div className="rounded-xl bg-emerald-light/70 border border-emerald-border p-4 text-xs text-navy flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-brand shrink-0 mt-0.5" />
            <span>
              <strong>Grievance Desk:</strong> Raise privacy concerns anytime via <Link href="/contact" className="font-bold underline">Contact Support</Link> or <Link href="/help" className="font-bold underline">Help &amp; Grievance</Link>.
            </span>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
