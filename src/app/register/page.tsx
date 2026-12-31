"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Building2, CheckCircle2, ShieldCheck, UserCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui";
import { CATEGORY_FRANCHISE_PLANS, getPriceForMode, type BillingMode } from "@/lib/pricing-catalog";
import { formatInr } from "@/lib/constants";

export default function RegisterPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"CLIENT" | "BUSINESS">("CLIENT");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [city, setCity] = useState("");
  const [gstOrLicenceNo, setGstOrLicenceNo] = useState("");
  const [franchiseCategory, setFranchiseCategory] = useState("MEDICAL_STORE");
  const [preferredBillingCycle, setPreferredBillingCycle] = useState<BillingMode>("MONTHLY");
  const [requestedRole, setRequestedRole] = useState<"OUTLET_MANAGER" | "FRANCHISE_OWNER">("OUTLET_MANAGER");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType,
          name,
          email,
          phone,
          password,
          ...(accountType === "BUSINESS"
            ? { businessName, city, gstOrLicenceNo, franchiseCategory, preferredBillingCycle, requestedRole }
            : { city }),
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.message || "Registration failed.");
      } else if (data.data?.autoLoggedIn) {
        router.push(data.data.redirectTo || "/store/makkah-pharmacy");
        router.refresh();
      } else {
        setSuccessMsg(data.data?.message || "Business registration submitted for Admin approval.");
      }
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden">
      <img src="/images/banner-franchise-cobrand.jpg" alt="" className="fixed inset-0 h-full w-full object-cover opacity-30" />
      <div className="fixed inset-0 glass-hero-overlay" />

      <div className="relative z-10 flex flex-col min-h-screen">
        <header className="bg-white/80 backdrop-blur-2xl text-navy px-4 py-3.5 border-b border-white/90 shadow-sm">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <Link href="/"><BrandLogo subtitle="Account Registration" /></Link>
            <div className="flex items-center gap-3">
              <Link href="/login" className="text-xs font-extrabold text-emerald-brand hover:underline">Sign In</Link>
              <Link href="/" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-navy">
                <ArrowLeft className="h-3.5 w-3.5" /> Home
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
          <div className="glass-3d p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-brand">
                <ShieldCheck className="h-4 w-4" /> Verified Onboarding &amp; Access Control
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-navy">Create Your AUREVIA HEALTH Account</h1>
              <p className="text-xs text-slate-600">
                Clients can sign in directly after registering. Business, Clinic, Pharmacy &amp; Franchise partners require Admin approval followed by Annual UPI / Gateway activation.
              </p>
            </div>

            {/* Account Type Tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => { setAccountType("CLIENT"); setError(""); setSuccessMsg(""); }}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  accountType === "CLIENT" ? "border-emerald-brand bg-emerald-light/80 shadow-sm" : "border-slate-200 bg-white/80"
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
                  <UserCheck className="h-4 w-4 text-emerald-brand" /> Client / Patient Account
                </div>
                <p className="text-[11px] text-slate-600 mt-1">Instant login after registration • Order medicines, upload Rx &amp; track deliveries.</p>
              </button>

              <button
                type="button"
                onClick={() => { setAccountType("BUSINESS"); setError(""); setSuccessMsg(""); }}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  accountType === "BUSINESS" ? "border-emerald-brand bg-emerald-light/80 shadow-sm" : "border-slate-200 bg-white/80"
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
                  <Building2 className="h-4 w-4 text-gold-dark" /> Business / Clinic / Pharmacy
                </div>
                <p className="text-[11px] text-slate-600 mt-1">Admin approval required + Annual UPI / Razorpay / Soupay plan to unlock all portals.</p>
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> <span>{error}</span>
              </div>
            )}

            {successMsg ? (
              <div className="rounded-2xl border border-emerald-border bg-emerald-light/90 p-5 space-y-3 text-xs text-navy">
                <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-brand">
                  <CheckCircle2 className="h-5 w-5" /> Registration Submitted!
                </div>
                <p>{successMsg}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link href="/login" className="btn-primary text-xs">Go to Sign In</Link>
                  <Link href="/pricing" className="btn-secondary text-xs">View Annual Plans</Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="label">Full Name *</label>
                    <input className="input text-xs" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr. Ananya Verma" />
                  </div>
                  <div>
                    <label className="label">Email Address *</label>
                    <input type="email" className="input text-xs" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@domain.com" />
                  </div>
                  <div>
                    <label className="label">Mobile / WhatsApp *</label>
                    <input className="input text-xs" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98XXXXXXXX" />
                  </div>
                  <div>
                    <label className="label">Password (min 8 chars) *</label>
                    <input type="password" minLength={8} className="input text-xs" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Strong password" />
                  </div>
                </div>

                {accountType === "BUSINESS" && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                    <div className="text-xs font-extrabold text-navy">Single-Franchise / Facility Category &amp; Plan Selection</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="label">Franchise / Service Category *</label>
                        <select className="input text-xs" value={franchiseCategory} onChange={(e) => setFranchiseCategory(e.target.value)}>
                          {CATEGORY_FRANCHISE_PLANS.map((cp) => (
                            <option key={cp.code} value={cp.code}>{cp.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="label">Preferred Plan Mode *</label>
                        <select className="input text-xs" value={preferredBillingCycle} onChange={(e) => setPreferredBillingCycle(e.target.value as BillingMode)}>
                          <option value="MONTHLY">Monthly Plan</option>
                          <option value="ANNUAL">Annual Plan (15% Off)</option>
                          <option value="ONE_TIME">One-Time Setup / Licence</option>
                        </select>
                      </div>
                      <div>
                        <label className="label">Pharmacy / Clinic / Lab / Hospital Name *</label>
                        <input className="input text-xs" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. CarePlus Medicos" />
                      </div>
                      <div>
                        <label className="label">City &amp; State</label>
                        <input className="input text-xs" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Patna, Bihar" />
                      </div>
                      <div>
                        <label className="label">Drug Licence / CEA / Blood Bank / GST No.</label>
                        <input className="input text-xs" value={gstOrLicenceNo} onChange={(e) => setGstOrLicenceNo(e.target.value)} placeholder="e.g. 10AABCM1234F1Z5" />
                      </div>
                      <div>
                        <label className="label">Partner Role</label>
                        <select className="input text-xs" value={requestedRole} onChange={(e) => setRequestedRole(e.target.value as "OUTLET_MANAGER" | "FRANCHISE_OWNER")}>
                          <option value="OUTLET_MANAGER">Single Outlet / Clinic / Lab / Physio</option>
                          <option value="FRANCHISE_OWNER">Franchise Owner / Multi-Branch</option>
                        </select>
                      </div>
                    </div>
                    {(() => {
                      const activePlan = CATEGORY_FRANCHISE_PLANS.find((c) => c.code === franchiseCategory);
                      if (!activePlan) return null;
                      return (
                        <div className="rounded-xl bg-white/90 border border-emerald-border px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-navy">{activePlan.categoryLabel} • {preferredBillingCycle.replace("_", " ")}</span>
                          <span className="font-extrabold text-emerald-brand">
                            {formatInr(getPriceForMode(activePlan, preferredBillingCycle))} + GST
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                )}

                <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-sm">
                  {loading
                    ? "Creating Account..."
                    : accountType === "CLIENT"
                    ? "Register & Sign In Directly"
                    : "Submit Business Registration for Admin Approval"}
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
