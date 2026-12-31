"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Award,
  BarChart3,
  Bike,
  Bot,
  Boxes,
  Building2,
  ClipboardCheck,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Pill,
  Receipt,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Truck,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "./ui";
import { DualBrandLockup } from "./CoBrandProvider";
import { ROLE_LABELS, isRoleAllowedOnPath } from "@/lib/constants";

export interface SessionUser {
  userId: string;
  name: string;
  email: string;
  role: string;
  tenantName: string;
  tenantSlug: string;
  outletId: string | null;
  annualSubActive?: boolean;
}

const OUTLET_NAV = [
  { href: "/app/dashboard", label: "Dashboard", hi: "डैशबोर्ड", icon: LayoutDashboard },
  { href: "/app/autopilot", label: "AI Autopilot", hi: "AI ऑटोपायलट", icon: Bot },
  { href: "/app/pos", label: "POS Billing", hi: "POS बिलिंग", icon: Receipt },
  { href: "/app/orders", label: "Orders", hi: "ऑर्डर", icon: ShoppingBag },
  { href: "/app/prescriptions", label: "Rx Review Queue", hi: "Rx समीक्षा", icon: ClipboardCheck },
  { href: "/app/catalogue", label: "Catalogue", hi: "कैटलॉग", icon: Pill },
  { href: "/app/inventory", label: "Batch & Stock", hi: "बैच और स्टॉक", icon: Boxes },
  { href: "/app/purchases", label: "Purchases (GRN)", hi: "खरीद (GRN)", icon: Truck },
  { href: "/app/customers", label: "Customers", hi: "ग्राहक", icon: Users },
  { href: "/app/crm", label: "CRM Leads", hi: "CRM लीड्स", icon: FileText },
  { href: "/app/dialer", label: "Smart Dialer & AI", hi: "डायलर व AI", icon: Activity },
  { href: "/app/growth", label: "Campaigns", hi: "अभियान", icon: Megaphone },
  { href: "/app/workforce", label: "Workforce & HR", hi: "कर्मचारी व HR", icon: Activity },
  { href: "/app/reviews", label: "Reviews & Recovery", hi: "समीक्षाएँ", icon: Star },
  { href: "/app/reports", label: "Reports & Export", hi: "रिपोर्ट्स", icon: BarChart3 },
  { href: "/app/settings", label: "Outlet Settings", hi: "सेटिंग्स", icon: Settings },
];

const PLATFORM_NAV = [
  { href: "/platform", label: "Control Tower", hi: "कंट्रोल टॉवर", icon: Globe },
  { href: "/platform/security", label: "Security Ops (SOC)", hi: "सुरक्षा SOC", icon: ShieldCheck },
  { href: "/dms", label: "Document Vault", hi: "दस्तावेज़ वॉल्ट", icon: FileText },
  { href: "/platform/gateways", label: "Payment Gateways & Approvals", hi: "गेटवे व अनुमोदन", icon: Receipt },
  { href: "/platform/whatsapp", label: "Franchise WhatsApp API", hi: "व्हाट्सऐप बॉट", icon: Megaphone },
  { href: "/platform/integrations", label: "API Integration Centre", hi: "API केंद्र", icon: Globe },
  { href: "/platform/ads", label: "Sponsored Ads Manager", hi: "विज्ञापन प्रबंधक", icon: Megaphone },
  { href: "/platform/finance", label: "SaaS Finance", hi: "वित्तीय लेजर", icon: Receipt },
  { href: "/platform/ai-control", label: "AI Control Room", hi: "AI कंट्रोल", icon: Bot },
  { href: "/compliance", label: "Pan-India Legal", hi: "अनुपालन", icon: Scale },
  { href: "/audit", label: "Audit Trail", hi: "ऑडिट ट्रेल", icon: ShieldCheck },
];

const HQ_NAV = [
  { href: "/hq", label: "Brand Command", hi: "HQ कमांड", icon: Building2 },
  { href: "/franchise", label: "Franchise View", hi: "फ़्रेंचाइज़ी", icon: Award },
  { href: "/app/catalogue", label: "Master Catalogue", hi: "कैटलॉग", icon: Pill },
  { href: "/app/growth", label: "Brand Campaigns", hi: "अभियान", icon: Megaphone },
  { href: "/compliance", label: "Licences & Docs", hi: "दस्तावेज़", icon: Scale },
  { href: "/platform/ai-control", label: "AI Approvals", hi: "AI अनुमोदन", icon: Bot },
];

const FRANCHISE_NAV = [
  { href: "/franchise", label: "My Franchise", hi: "मेरी फ़्रेंचाइज़ी", icon: Award },
  { href: "/app/dashboard", label: "Outlet KPIs", hi: "आउटलेट KPI", icon: LayoutDashboard },
  { href: "/app/inventory", label: "Outlet Stock", hi: "स्टॉक", icon: Boxes },
  { href: "/app/orders", label: "Orders", hi: "ऑर्डर", icon: ShoppingBag },
  { href: "/app/reports", label: "Reports", hi: "रिपोर्ट्स", icon: BarChart3 },
];

const COMPLIANCE_NAV = [
  { href: "/compliance", label: "Compliance Tower", hi: "अनुपालन टॉवर", icon: Scale },
  { href: "/audit", label: "Audit Trail", hi: "ऑडिट ट्रेल", icon: ShieldCheck },
  { href: "/app/prescriptions", label: "Rx Queue Audit", hi: "Rx ऑडिट", icon: ClipboardCheck },
  { href: "/platform/ai-control", label: "AI Policy Gates", hi: "AI नीति", icon: Bot },
];

const RIDER_NAV = [
  { href: "/rider", label: "My Deliveries", hi: "मेरी डिलीवरी", icon: Bike },
  { href: "/help", label: "Dispatch Help", hi: "सहायता", icon: ShieldCheck },
];

function inferNavByPath(pathname: string) {
  if (pathname.startsWith("/platform")) return PLATFORM_NAV;
  if (pathname.startsWith("/hq")) return HQ_NAV;
  if (pathname.startsWith("/franchise")) return FRANCHISE_NAV;
  if (pathname.startsWith("/compliance")) return COMPLIANCE_NAV;
  if (pathname.startsWith("/audit")) return COMPLIANCE_NAV;
  if (pathname.startsWith("/rider")) return RIDER_NAV;
  return OUTLET_NAV;
}

const PORTAL_SWITCHER = [
  { href: "/mobile", label: "Mobile Patient PWA", icon: Activity },
  { href: "/super-care", label: "AUREVIA Super-Care Hub", icon: Sparkles },
  { href: "/robotics", label: "Nexus Robotics OS", icon: Bot },
  { href: "/hms-suite", label: "HMS / ABDM / 34-Bench", icon: Building2 },
  { href: "/marketing-hub", label: "Brand Marketing Hub", icon: Megaphone },
  { href: "/clinic", label: "Clinic & Token TV", icon: Activity },
  { href: "/hospital", label: "Hospital OS", icon: Building2 },
  { href: "/doctor", label: "Doctor Desk", icon: Users },
  { href: "/lab", label: "Diagnostics Lab", icon: ClipboardCheck },
  { href: "/suitcase", label: "Suitcase Homecare", icon: Truck },
  { href: "/pharmacy-pro", label: "Pharmacy Pro & GST", icon: Pill },
  { href: "/darkstore", label: "10-Min Dark-Store", icon: Boxes },
  { href: "/documents-studio", label: "20-Doc & Poster Studio", icon: FileText },
  { href: "/merchandise", label: "Merchandise & Flex", icon: Package },
  { href: "/supplier-portal", label: "Supplier & QC Portal", icon: Truck },
  { href: "/training-kit", label: "Training & Dress Code", icon: Award },
  { href: "/directory", label: "Nearest Directory", icon: Globe },
  { href: "/commissions", label: "Commission & Referrals", icon: Receipt },
  { href: "/renewals", label: "Auto-Renewals", icon: ShieldCheck },
  { href: "/pricing", label: "Monthly Plans", icon: Award },
  { href: "/patient", label: "Patient Hub", icon: Users },
  { href: "/franchise-plans", label: "Franchise Plans v3", icon: Award },
  { href: "/app/dashboard", label: "Outlet Ops", icon: Store },
  { href: "/app/autopilot", label: "AI Autopilot", icon: Bot },
  { href: "/rider", label: "Rider App", icon: Bike },
  { href: "/franchise", label: "Franchise", icon: Award },
  { href: "/hq", label: "Brand HQ", icon: Building2 },
  { href: "/platform", label: "Control Tower", icon: Globe },
  { href: "/platform/security", label: "Security Ops (SOC)", icon: ShieldCheck },
  { href: "/dms", label: "Document Vault", icon: FileText },
  { href: "/platform/gateways", label: "Gateways & Approvals", icon: Receipt },
  { href: "/platform/whatsapp", label: "Franchise WhatsApp API", icon: Megaphone },
  { href: "/platform/integrations", label: "API Integration Centre", icon: Globe },
  { href: "/platform/ads", label: "Sponsored Ads", icon: Megaphone },
  { href: "/subscribe", label: "Annual UPI / PG", icon: Award },
  { href: "/platform/ai-control", label: "AI Control", icon: Bot },
  { href: "/compliance", label: "Pan-India Legal", icon: Scale },
  { href: "/audit", label: "Audit Trail", icon: ShieldCheck },
  { href: "/store/makkah-pharmacy", label: "Storefront", icon: ShoppingCart },
];

export function AppShell({
  title,
  subtitle,
  children,
  navItems,
  actions,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  navItems?: typeof OUTLET_NAV;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");

  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then(async (r) => {
        if (r.status === 401) {
          router.replace(`/login?next=${encodeURIComponent(pathname)}`);
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((res) => {
        if (res?.ok && res.data) {
          setUser(res.data);
          if (res.data.annualSubActive === false && pathname !== "/subscribe") {
            router.replace("/subscribe");
            return;
          }
          if (!isRoleAllowedOnPath(res.data.role, pathname)) {
            router.replace(res.data.redirectTo || "/");
          }
        }
      })
      .catch(() => {});
  }, [pathname, router]);

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const rawItems = navItems ?? inferNavByPath(pathname);
  const items = user ? rawItems.filter((item) => isRoleAllowedOnPath(user.role, item.href)) : rawItems;
  const visiblePortals = user ? PORTAL_SWITCHER.filter((p) => isRoleAllowedOnPath(user.role, p.href)) : [];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Light Pearl Pilot Demo Banner (Blueprint §10.1 Gate A) */}
      <div className="no-print bg-gradient-to-r from-emerald-50/95 via-amber-50/95 to-sky-50/95 backdrop-blur-xl text-navy px-4 py-1.5 text-[11px] font-semibold flex flex-wrap items-center justify-between gap-2 border-b border-emerald-border/60 shadow-sm">
        <span className="truncate flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-brand animate-pulse shrink-0" />
          {lang === "hi"
            ? "पायलट डेमो मोड — कृत्रिम प्रदर्शन डेटा। यह सॉफ़्टवेयर वास्तविक दवा वितरण या सरकारी अनुमति जारी नहीं करता।"
            : "SYNTHETIC PILOT DEMO — Real persisted database workflows. Software is not a pharmacy licence or statutory approval."}
        </span>
        <div className="flex items-center gap-3 shrink-0">
          <Link href="/renewals" className="hidden md:inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900 hover:bg-amber-200 transition-colors">
            Auto-Renewal Alerts
          </Link>
          <button
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            className="rounded-lg border border-emerald-border bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-brand hover:bg-emerald-light transition-colors shadow-sm"
          >
            {lang === "en" ? "हिन्दी" : "EN"}
          </button>
          <Link href="/verify/qr-valid-makkah-ph-456" className="text-teal-brand font-bold underline hover:text-emerald-brand transition-colors">
            QR Verify Demo
          </Link>
        </div>
      </div>

      <div className="flex flex-1 min-w-0">
        {/* Crystal Light Frosted Desktop Sidebar */}
        <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col bg-white/75 backdrop-blur-2xl text-navy border-r border-white/90 shrink-0 shadow-[8px_0_32px_-16px_rgba(15,37,48,0.12)]">
          <div className="p-4 border-b border-slate-200/70 bg-white/60 space-y-2.5">
            <Link href="/">
              <BrandLogo />
            </Link>
            <DualBrandLockup />
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            <div className="px-2 pb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand/80">
              {lang === "hi" ? "कार्यक्षेत्र" : "Workspace"}
            </div>
            {items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? "bg-gradient-to-r from-[#10a888] to-[#087F68] text-white shadow-[0_8px_20px_-6px_rgba(8,127,104,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] border border-emerald-400/40"
                      : "text-slate-600 hover:bg-white hover:text-navy hover:shadow-sm border border-transparent"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{lang === "hi" ? item.hi : item.label}</span>
                </Link>
              );
            })}

            {visiblePortals.length > 0 && (
              <div className="pt-5 px-2 pb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                {lang === "hi" ? "अनुमत पोर्टल" : "Permitted Portals"}
              </div>
            )}
            {visiblePortals.map((p) => {
              const active = pathname === p.href;
              const Icon = p.icon;
              return (
                <Link
                  key={p.href}
                  href={p.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-emerald-light text-emerald-brand border border-emerald-border shadow-sm"
                      : "text-slate-500 hover:bg-white/90 hover:text-navy border border-transparent"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{p.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User footer */}
          <div className="p-3 border-t border-slate-200/70 bg-white/60 backdrop-blur-md">
            {user ? (
              <div className="space-y-2">
                <div className="px-2.5 py-2 rounded-xl bg-gradient-to-br from-emerald-light/90 to-white border border-emerald-border/70 shadow-sm">
                  <div className="text-xs font-extrabold text-navy truncate">{user.name}</div>
                  <div className="text-[10px] text-emerald-brand font-bold truncate">{ROLE_LABELS[user.role] ?? user.role}</div>
                  <div className="text-[10px] text-slate-500 truncate">{user.tenantName}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors shadow-sm"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {lang === "hi" ? "लॉग आउट" : "Sign Out"}
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="w-full btn-primary text-xs py-2"
              >
                {lang === "hi" ? "लॉग इन करें" : "Sign In"}
              </Link>
            )}
          </div>
        </aside>

        {/* Mobile Light Frosted Drawer */}
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-900/25 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white/95 backdrop-blur-2xl text-navy h-full shadow-2xl border-r border-white">
              <div className="flex items-center justify-between p-4 border-b border-slate-200/80">
                <BrandLogo />
                <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                  <X className="h-5 w-5 text-navy" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold ${
                        pathname === item.href ? "bg-emerald-brand text-white shadow-sm" : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {lang === "hi" ? item.hi : item.label}
                    </Link>
                  );
                })}
                <div className="pt-4 px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Portals
                </div>
                {PORTAL_SWITCHER.map((p) => {
                  const Icon = p.icon;
                  return (
                    <Link
                      key={p.href}
                      href={p.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {p.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="p-3 border-t border-slate-200/80">
                {user ? (
                  <button onClick={handleLogout} className="w-full btn-secondary text-xs py-2">
                    Sign Out ({user.role.split("_")[0]})
                  </button>
                ) : (
                  <Link href="/login" className="w-full btn-primary text-xs py-2">
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="no-print sticky top-0 z-30 bg-white/80 backdrop-blur-2xl border-b border-white/90 shadow-[0_8px_28px_-14px_rgba(15,37,48,0.12)] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-xl text-navy hover:bg-slate-100"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-extrabold text-navy truncate">{title}</h1>
                {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {actions}
              <div className="hidden xl:block">
                <DualBrandLockup compact />
              </div>
              <Link
                href="/app/settings/security"
                className="hidden md:inline-flex items-center gap-1 rounded-full bg-white/90 border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:border-emerald-brand hover:text-emerald-brand transition-colors shadow-sm"
                title="Sessions & MFA Security"
              >
                <ShieldCheck className="h-3 w-3" />
                Security
              </Link>
              {user && (
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-light border border-emerald-border px-3 py-1 text-[11px] font-extrabold text-emerald-brand shadow-sm">
                  <Package className="h-3 w-3" />
                  {ROLE_LABELS[user.role] ?? user.role}
                </span>
              )}
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto min-w-0">
            {children}
          </main>

          {/* Crystal Light Frosted Glass Footer */}
          <footer className="no-print mt-auto border-t border-white/90 bg-white/75 backdrop-blur-xl text-slate-600 px-4 sm:px-6 py-4 shadow-[0_-6px_24px_-16px_rgba(15,37,48,0.08)]">
            <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-extrabold text-navy">AUREVIA <span className="text-[#B88619]">HEALTH</span> <span className="text-emerald-brand font-bold">• AI + Robotics OS v7.0</span></span>
                <span className="text-slate-500">Multi-tenant RBAC • Immutable Ledger • Rx Safety Gate • Light 3D Glass</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold">
                {(!user || isRoleAllowedOnPath(user.role, "/documents-studio")) && (
                  <Link href="/documents-studio" className="hover:text-emerald-brand transition-colors">Dual-Logo Studio</Link>
                )}
                <Link href="/verify/qr-valid-makkah-ph-456" className="hover:text-emerald-brand transition-colors">QR Verify</Link>
                {user && isRoleAllowedOnPath(user.role, "/audit") && (
                  <Link href="/audit" className="hover:text-emerald-brand transition-colors">Audit Trail</Link>
                )}
                <Link href="/help" className="hover:text-emerald-brand transition-colors">Help &amp; Grievance</Link>
                {user && isRoleAllowedOnPath(user.role, "/store/makkah-pharmacy") && (
                  <Link href="/store/makkah-pharmacy" className="text-emerald-brand hover:underline font-extrabold">Storefront</Link>
                )}
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
