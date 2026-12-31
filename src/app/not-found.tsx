import Link from "next/link";
import { ArrowLeft, Compass, ShoppingCart, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader subtitle="Page Not Found" />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="glass-3d max-w-xl w-full p-8 sm:p-10 text-center space-y-5">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-light border border-emerald-border flex items-center justify-center text-emerald-brand shadow-sm">
            <Compass className="h-7 w-7" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-brand">Error 404</div>
            <h1 className="mt-1 text-3xl font-extrabold text-navy">Page Not Found</h1>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
              This route does not exist yet on the current running build. If you just added new pages like{" "}
              <code className="bg-emerald-light text-emerald-brand px-1.5 py-0.5 rounded font-bold">/brand-studio</code>,
              rebuild and restart the server with{" "}
              <code className="bg-slate-100 text-navy px-1.5 py-0.5 rounded font-bold">npm run build</code> followed by{" "}
              <code className="bg-slate-100 text-navy px-1.5 py-0.5 rounded font-bold">npm run start</code>.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <Link href="/" className="btn-secondary py-2 px-4 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
            <Link href="/store/makkah-pharmacy" className="btn-primary py-2 px-4 text-xs">
              <ShoppingCart className="h-3.5 w-3.5" /> Storefront
            </Link>
            <Link href="/brand-studio" className="btn-gold py-2 px-4 text-xs">
              <Sparkles className="h-3.5 w-3.5" /> Brand Studio
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
