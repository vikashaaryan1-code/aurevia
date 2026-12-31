import Link from "next/link";
import { Lock, QrCode, Scale, ShieldCheck, WifiOff } from "lucide-react";
import { BrandLogo } from "./ui";

export function SiteFooter() {
  return (
    <footer className="no-print mt-auto border-t border-white/90 bg-white/80 backdrop-blur-2xl text-slate-600 shadow-[0_-10px_36px_-18px_rgba(15,37,48,0.10)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        {/* Trust Badges Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: ShieldCheck, title: "R.Ph Safety Gate", sub: "Schedule H/H1/X Verified" },
            { icon: Lock, title: "DPDP Privacy Ready", sub: "Consent & Vault Encryption" },
            { icon: Scale, title: "36 Jurisdictions", sub: "28 States + 8 UTs Registry" },
            { icon: WifiOff, title: "Offline-Ready PWA", sub: "Resilient Storefront Cache" },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="rounded-2xl border border-white/90 bg-gradient-to-br from-white/90 to-emerald-light/40 p-3.5 flex items-center gap-3 shadow-sm"
              >
                <div className="h-9 w-9 shrink-0 rounded-xl bg-emerald-light border border-emerald-border flex items-center justify-center text-emerald-brand">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-navy truncate">{b.title}</div>
                  <div className="text-[10px] text-slate-500 truncate">{b.sub}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Multi-Column Navigation */}
        <div className="grid grid-cols-2 md:grid-cols-12 gap-8 text-xs">
          <div className="col-span-2 md:col-span-4 space-y-3">
            <BrandLogo subtitle="Care Beyond Boundaries." />
            <p className="text-slate-500 leading-relaxed max-w-sm">
              <strong>AUREVIA HEALTH</strong> — <em>Care Beyond Boundaries.</em> Powered by <strong>Akul Dravin Pvt Ltd</strong> • F1-01, Sector 15, Noida, Uttar Pradesh 201301. Pharmacy • Healthcare • Wellness • Home Delivery • Trusted &amp; Secure.
            </p>
            <Link
              href="/verify/qr-valid-makkah-ph-456"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-light border border-emerald-border px-3 py-1 text-[11px] font-extrabold text-emerald-brand hover:bg-emerald-brand hover:text-white transition-colors"
            >
              <QrCode className="h-3.5 w-3.5" />
              Verify Official Document QR
            </Link>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-navy">Care &amp; Robotics</div>
            <ul className="space-y-1.5 text-slate-500 font-medium">
              <li><Link href="/explore/robotics" className="text-emerald-brand font-extrabold hover:underline">Nexus Robotics OS</Link></li>
              <li><Link href="/explore/hms-suite" className="text-emerald-brand font-extrabold hover:underline">HMS / ABDM (34 Bench)</Link></li>
              <li><Link href="/explore/clinic" className="hover:text-emerald-brand">Clinic &amp; Token TV</Link></li>
              <li><Link href="/explore/hospital" className="hover:text-emerald-brand">Hospital OS (ADT)</Link></li>
              <li><Link href="/explore/marketing-hub" className="hover:text-emerald-brand">Brand Marketing Hub</Link></li>
              <li><Link href="/explore/diagnostics" className="hover:text-emerald-brand">Diagnostics &amp; LIS</Link></li>
              <li><Link href="/explore/suitcase" className="hover:text-emerald-brand">Suitcase Homecare</Link></li>
              <li><Link href="/patient" className="text-navy font-extrabold hover:underline">Family Health &amp; Routine</Link></li>
              <li><Link href="/patient#careshield" className="text-gold-dark font-extrabold hover:underline">CareShield 50%+ Aid</Link></li>
              <li><Link href="/knowledge" className="text-emerald-brand font-extrabold hover:underline">700-Article Library</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-navy">Pharmacy &amp; Delivery</div>
            <ul className="space-y-1.5 text-slate-500 font-medium">
              <li><Link href="/explore/mobile-pwa" className="hover:text-emerald-brand">Mobile Patient PWA</Link></li>
              <li><Link href="/directory" className="text-emerald-brand font-extrabold hover:underline">Nearest Hospitals &amp; Stores</Link></li>
              <li><Link href="/explore/pharmacy" className="hover:text-emerald-brand">Pharmacy Pro &amp; GST</Link></li>
              <li><Link href="/explore/darkstore" className="hover:text-emerald-brand">10-Min Dark-Store</Link></li>
              <li><Link href="/explore/whatsapp-bot" className="hover:text-emerald-brand">Franchise WhatsApp Bot</Link></li>
              <li><Link href="/verify-batch" className="hover:text-emerald-brand">Verify Batch QR</Link></li>
              <li><Link href="/register" className="hover:text-emerald-brand">Register Account</Link></li>
              <li><Link href="/subscribe" className="hover:text-emerald-brand">Annual UPI / PG</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-navy">Enterprise &amp; Legal</div>
            <ul className="space-y-1.5 text-slate-500 font-medium">
              <li><Link href="/pricing" className="text-emerald-brand font-extrabold hover:underline">Monthly Pricing Plans</Link></li>
              <li><Link href="/explore/franchise" className="hover:text-emerald-brand">Franchise Plans v3.0</Link></li>
              <li><Link href="/explore/documents-studio" className="text-emerald-brand font-extrabold hover:underline">21-Doc, Slips &amp; Poster Studio</Link></li>
              <li><Link href="/brand-studio" className="hover:text-emerald-brand">Brand Studio (T-Shirts &amp; Banners)</Link></li>
              <li><Link href="/explore/merchandise" className="hover:text-emerald-brand">Merchandise &amp; Flex Studio</Link></li>
              <li><Link href="/explore/training-kit" className="hover:text-emerald-brand">Training Kit &amp; 8-Slide PPT</Link></li>
              <li><Link href="/explore/commissions" className="hover:text-emerald-brand">Commission Slab Engine</Link></li>
              <li><Link href="/explore/compliance" className="hover:text-emerald-brand">Compliance &amp; SOC</Link></li>
              <li><Link href="/compliance-public" className="hover:text-emerald-brand">Official Govt Rules</Link></li>
              <li><Link href="/login" className="hover:text-emerald-brand">Dashboard Sign In</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-navy">Company &amp; Trust</div>
            <ul className="space-y-1.5 text-slate-500 font-medium">
              <li><Link href="/about" className="hover:text-emerald-brand">About Platform</Link></li>
              <li><Link href="/founder" className="text-emerald-brand font-extrabold hover:underline">Founder &amp; CEO (Vikash Kumar)</Link></li>
              <li><Link href="/leadership" className="hover:text-emerald-brand">Corporate Leadership</Link></li>
              <li><Link href="/contact" className="hover:text-emerald-brand">Contact &amp; Inquiry</Link></li>
              <li><a href="mailto:info@aurevia.akuldravin.com" className="hover:text-emerald-brand font-semibold">info@aurevia.akuldravin.com</a></li>
              <li><a href="mailto:contact@aurevia.akuldravin.com" className="hover:text-emerald-brand font-semibold">contact@aurevia.akuldravin.com</a></li>
              <li><Link href="/privacy" className="hover:text-emerald-brand">DPDP Privacy Notice</Link></li>
              <li><Link href="/terms" className="hover:text-emerald-brand">Terms &amp; Rx Policy</Link></li>
              <li><Link href="/login" className="font-extrabold text-emerald-brand hover:underline">Staff Sign In →</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Disclaimer */}
        <div className="pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-slate-500">
          <p className="max-w-3xl">
            <strong className="text-navy">Compliance Disclaimer:</strong> Seeded with synthetic pilot demonstration data &amp; reference pricing. This software is <strong>not</strong> a government drug licence, State Pharmacy Council registration, medical advice, or legal certification. Industry benchmarks inspire original UX — zero third-party trademarks or screens are copied.
          </p>
          <span className="font-bold text-navy shrink-0">© 2026 AUREVIA HEALTH • v7.0</span>
        </div>
      </div>
    </footer>
  );
}
