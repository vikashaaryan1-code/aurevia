"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Menu, ShoppingCart, Sparkles, X } from "lucide-react";
import { BrandLogo } from "./ui";
import { DualBrandLockup } from "./CoBrandProvider";

export function SiteHeader({
  subtitle = "Care Beyond Boundaries.",
  backHref,
  backLabel = "Home",
  active,
}: {
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  active?: "robotics" | "clinic" | "hospital" | "franchise" | "pricing" | "medicines" | "services" | "templates" | "about" | "contact" | "privacy" | "terms" | "help";
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = [
    { id: "robotics", href: "/explore/robotics", label: "Robotics" },
    { id: "clinic", href: "/explore/clinic", label: "Clinic" },
    { id: "hospital", href: "/explore/hospital", label: "Hospital" },
    { id: "services", href: "/explore/pharmacy", label: "Pharmacy" },
    { id: "templates", href: "/explore/suitcase", label: "Suitcase" },
    { id: "pricing", href: "/pricing", label: "Pricing" },
    { id: "about", href: "/founder", label: "Founder" },
  ];

  return (
    <header className="no-print sticky top-0 z-40 bg-white/92 backdrop-blur-2xl text-navy border-b border-[#D49B27]/30 shadow-[0_8px_30px_-14px_rgba(4,30,66,0.14)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Link href="/" className="shrink-0">
            <BrandLogo />
          </Link>
          <div className="hidden xl:block shrink-0 max-w-[190px] truncate">
            <DualBrandLockup compact />
          </div>
          <nav className="hidden lg:flex items-center gap-1 ml-1 min-w-0">
            {nav.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className={`whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all ${
                  active === item.id
                    ? "bg-navy text-white border border-[#D49B27]/60 shadow-sm"
                    : "text-navy/80 hover:bg-gold-soft hover:text-navy border border-transparent"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {backHref && (
            <Link href={backHref} className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-navy mr-1 whitespace-nowrap">
              <ArrowLeft className="h-3.5 w-3.5" />
              {backLabel}
            </Link>
          )}
          <Link href="/explore/pharmacy" className="btn-primary py-2 px-3 text-xs hidden sm:inline-flex whitespace-nowrap">
            <ShoppingCart className="h-3.5 w-3.5" />
            Services
          </Link>
          <Link href="/register" className="btn-gold py-2 px-3 text-xs hidden sm:inline-flex whitespace-nowrap">
            Register
          </Link>
          <Link href="/login" className="btn-navy py-2 px-3.5 text-xs whitespace-nowrap">
            Sign In
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-navy hover:border-gold-brand"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-gold-border/40 bg-white/95 backdrop-blur-xl px-4 py-3 space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {nav.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-xl px-3 py-2 text-xs font-bold text-center border ${
                  active === item.id
                    ? "bg-navy text-white border-gold-brand"
                    : "bg-slate-50 text-navy border-slate-200 hover:border-gold-brand"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/knowledge" onClick={() => setMobileOpen(false)} className="btn-secondary py-1.5 px-3 text-xs flex-1">
              700 Articles
            </Link>
            <Link href="/explore/marketing-hub" onClick={() => setMobileOpen(false)} className="btn-secondary py-1.5 px-3 text-xs flex-1">
              Marketing Hub
            </Link>
            <Link href="/register" onClick={() => setMobileOpen(false)} className="btn-gold py-1.5 px-3 text-xs flex-1">
              Register
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
