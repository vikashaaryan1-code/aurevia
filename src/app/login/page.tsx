"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, KeyRound, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui";

const DEMO_PERSONAS = [
  { label: "Platform Super Admin", email: "superadmin@akuldravin.demo", tenant: "Global + Makkah", mfa: true, home: "/platform" },
  { label: "Platform Finance", email: "finance@akuldravin.demo", tenant: "Global Billing", mfa: true, home: "/platform/finance" },
  { label: "Brand / HQ Admin", email: "hq@makkah.demo", tenant: "Makkah Pharmacy", mfa: true, home: "/hq" },
  { label: "Franchise Owner", email: "franchise@makkah.demo", tenant: "ADPH-FR-000123", mfa: false, home: "/franchise" },
  { label: "Outlet Manager", email: "manager@makkah.demo", tenant: "Patna Flagship", mfa: false, home: "/app/dashboard" },
  { label: "Registered Pharmacist", email: "pharmacist@makkah.demo", tenant: "BSPC/2021/48921 ✓", mfa: false, home: "/app/prescriptions" },
  { label: "Cashier / POS", email: "cashier@makkah.demo", tenant: "Patna Flagship", mfa: false, home: "/app/pos" },
  { label: "Inventory Manager", email: "inventory@makkah.demo", tenant: "Patna Flagship", mfa: false, home: "/app/inventory" },
  { label: "Marketing Manager", email: "marketing@makkah.demo", tenant: "Patna Flagship", mfa: false, home: "/app/growth" },
  { label: "HR / Supervisor", email: "hr@makkah.demo", tenant: "Patna Flagship", mfa: false, home: "/app/workforce" },
  { label: "Delivery Rider", email: "rider@makkah.demo", tenant: "ADPH-RD-000456", mfa: false, home: "/rider" },
  { label: "Customer", email: "customer@makkah.demo", tenant: "Storefront", mfa: false, home: "/store/makkah-pharmacy" },
  { label: "Legal & Compliance", email: "compliance@akuldravin.demo", tenant: "Pan-India v4.5", mfa: true, home: "/compliance" },
  { label: "Auditor (Read-Only)", email: "auditor@makkah.demo", tenant: "Immutable Logs", mfa: true, home: "/audit" },
  { label: "Tenant B (CarePlus)", email: "owner@careplus.demo", tenant: "Isolated Tenant B", mfa: false, home: "/app/dashboard" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("manager@makkah.demo");
  const [password, setPassword] = useState("Demo@12345");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, ...(mfaRequired ? { mfaCode } : {}) }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.message || "Sign in failed.");
      } else if (data.data?.mfaRequired) {
        setMfaRequired(true);
        setMfaCode("123456");
        setNotice(data.data.message);
      } else {
        const sp = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
        const nextUrl = sp?.get("next") || "";
        const safeNext = nextUrl.startsWith("/") && !nextUrl.startsWith("//") ? nextUrl : "";
        const dest = data.data.redirectTo === "/subscribe" ? "/subscribe" : safeNext || data.data.redirectTo || "/app/dashboard";
        router.push(dest);
        router.refresh();
      }
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  function pickDemo(p: (typeof DEMO_PERSONAS)[number]) {
    setEmail(p.email);
    setPassword("Demo@12345");
    setMfaRequired(p.mfa);
    setMfaCode(p.mfa ? "123456" : "");
    setError("");
    setNotice(p.mfa ? `MFA enabled for ${p.label} — synthetic demo OTP prefilled (123456).` : `Ready to sign in as ${p.label}.`);
  }

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden">
      {/* Sunlit Studio Backdrop under Light Frosted Overlay */}
      <img
        src="/images/hero-pharmacy-banner.jpg"
        alt=""
        className="fixed inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="fixed inset-0 glass-hero-overlay" />

      <div className="relative z-10 flex flex-col min-h-screen">
        <header className="bg-white/80 backdrop-blur-2xl text-navy px-4 py-3.5 border-b border-white/90 shadow-sm">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <BrandLogo />
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/explore/pharmacy" className="hidden sm:inline text-xs font-extrabold text-emerald-brand hover:underline">
                Explore Services
              </Link>
              <Link href="/" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-navy">
                <ArrowLeft className="h-3.5 w-3.5" />
                Home
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Crystal Light 3D Glass Login Card */}
          <div className="lg:col-span-5 glass-3d p-6 sm:p-8 border-white">
            <div className="flex items-center gap-2 text-emerald-brand text-xs font-extrabold uppercase tracking-wider">
              <Lock className="h-4 w-4" />
              Zero-Trust Session Authentication
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-navy">Sign in to Portal</h1>
            <p className="mt-1 text-xs text-slate-500">
              Role, tenant scope, and outlet permissions are resolved strictly server-side from your verified membership.
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div className="mt-4 rounded-xl border border-emerald-border bg-emerald-light px-3 py-2.5 text-xs text-emerald-brand flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="label" htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {mfaRequired && (
                <div>
                  <label className="label flex items-center gap-1 text-gold-dark" htmlFor="mfa">
                    <KeyRound className="h-3 w-3" /> MFA Verification Code (Privileged Role)
                  </label>
                  <input
                    id="mfa"
                    type="text"
                    className="input font-mono tracking-widest"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="123456"
                    required
                  />
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                {loading ? "Verifying session..." : mfaRequired ? "Verify MFA & Sign In" : "Sign In Securely"}
              </button>
            </form>

            <div className="mt-4 pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <Link href="/register" className="font-extrabold text-emerald-brand hover:underline">
                New User? Register Client / Business →
              </Link>
              <Link href="/subscribe" className="font-bold text-gold-dark hover:underline">
                Annual UPI / Razorpay / Soupay →
              </Link>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              All synthetic pilot demo accounts share password: <code className="bg-emerald-light px-1.5 py-0.5 rounded font-bold text-emerald-brand">Demo@12345</code>
            </p>
          </div>

          {/* Demo Personas Light Glass Grid */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-extrabold text-navy flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-brand" />
                Synthetic Pilot Demo Personas (All 15 Roles)
              </h2>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-gold-dark bg-gold-soft border border-gold-border px-2.5 py-0.5 rounded-full shadow-sm">
                Click to autofill
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {DEMO_PERSONAS.map((p) => (
                <button
                  key={p.email}
                  type="button"
                  onClick={() => pickDemo(p)}
                  className={`text-left rounded-2xl border p-3.5 backdrop-blur-xl transition-all duration-200 ${
                    email === p.email
                      ? "border-emerald-brand bg-emerald-light/95 shadow-[0_10px_24px_-10px_rgba(8,127,104,0.35)] scale-[1.02]"
                      : "border-white/90 bg-white/80 hover:bg-white hover:border-emerald-brand/40 shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-navy truncate">{p.label}</span>
                    {p.mfa && (
                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-gold-soft text-gold-dark border border-gold-border">
                        MFA
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10px] text-emerald-brand font-bold truncate">{p.tenant}</div>
                  <div className="mt-1 text-[10px] text-slate-500 truncate">{p.email}</div>
                </button>
              ))}
            </div>
          </div>
        </main>

        <footer className="bg-white/75 backdrop-blur-xl border-t border-white/90 px-4 py-3 text-center text-[11px] font-medium text-slate-500">
          AUREVIA HEALTH AI + Robotics OS v7.0 • RFC 6238 TOTP MFA • scrypt Password Hashing • Strict Tenant Isolation
        </footer>
      </div>
    </div>
  );
}
