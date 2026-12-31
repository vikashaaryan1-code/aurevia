"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, Lock, QrCode, ShieldCheck, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface PlanItem {
  code: string;
  name: string;
  categoryLabel: string;
  monthlyBaseInr: number;
  annualBaseInr: number;
  oneTimeBaseInr: number;
}

interface GatewayItem {
  id: string;
  provider: string;
  displayName: string;
  upiVpa?: string;
  mode: string;
  isDefault: boolean;
}

interface CheckoutData {
  user: {
    name: string;
    email: string;
    role: string;
    annualSubActive: boolean;
    tenantName: string;
  };
  plans: PlanItem[];
  gateways: GatewayItem[];
  transactions: Array<{ id: string; gatewayProvider: string; planCode?: string; totalInr: number; status: string; gatewayOrderRef: string; utrNumber?: string; createdAt: string }>;
}

export default function SubscribePage() {
  const router = useRouter();
  const [data, setData] = useState<CheckoutData | null>(null);
  const [unauth, setUnauth] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("MEDICAL_STORE");
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "ANNUAL" | "ONE_TIME">("MONTHLY");
  const [selectedGateway, setSelectedGateway] = useState("RAZORPAY");
  const [activeTx, setActiveTx] = useState<{
    id: string;
    gatewayOrderRef: string;
    totalInr: number;
    qrPayload: string;
    qrDataUrl: string;
    upiVpa: string;
    provider: string;
  } | null>(null);
  const [utr, setUtr] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/v1/payments/checkout");
    if (res.status === 401) {
      setUnauth(true);
      return;
    }
    const json = await res.json();
    if (json.ok) {
      setData(json.data);
      const defGw = json.data.gateways.find((g: GatewayItem) => g.isDefault) || json.data.gateways[0];
      if (defGw) setSelectedGateway(defGw.provider);
    }
  }

  useEffect(() => {
    const sp = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const planFromUrl = sp?.get("plan")?.toUpperCase();
    const cycleFromUrl = sp?.get("cycle")?.toUpperCase();
    if (planFromUrl) setSelectedPlan(planFromUrl);
    if (cycleFromUrl === "MONTHLY" || cycleFromUrl === "ANNUAL" || cycleFromUrl === "ONE_TIME") {
      setBillingCycle(cycleFromUrl);
    }
    load();
  }, []);

  async function initiatePayment() {
    setBusy(true);
    setErr("");
    setMsg("");
    const res = await fetch("/api/v1/payments/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "INITIATE",
        planCode: selectedPlan,
        gatewayProvider: selectedGateway,
        billingCycle,
      }),
    });
    const json = await res.json();
    if (!json.ok) {
      setErr(json.message || "Failed to initiate payment.");
    } else {
      setActiveTx({
        id: json.data.transaction.id,
        gatewayOrderRef: json.data.transaction.gatewayOrderRef,
        totalInr: json.data.transaction.totalInr,
        qrPayload: json.data.transaction.qrPayload,
        qrDataUrl: json.data.qrDataUrl,
        upiVpa: json.data.gateway.upiVpa,
        provider: json.data.gateway.provider,
      });
      setUtr(`UTR${Date.now().toString().slice(-8)}`);
      setMsg(`Dynamic UPI QR & ${json.data.gateway.displayName} order created. Scan QR or confirm payment below.`);
    }
    setBusy(false);
  }

  async function confirmPayment() {
    if (!activeTx) return;
    setBusy(true);
    setErr("");
    const res = await fetch("/api/v1/payments/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "VERIFY_AND_ACTIVATE",
        transactionId: activeTx.id,
        utrOrPaymentRef: utr,
      }),
    });
    const json = await res.json();
    if (!json.ok) {
      setErr(json.message || "Payment verification failed.");
    } else {
      setMsg("Annual Subscription PAID & Activated! Unlocking all AUREVIA portals...");
      setActiveTx(null);
      await load();
      setTimeout(() => {
        router.push("/app/dashboard");
        router.refresh();
      }, 1200);
    }
    setBusy(false);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="pricing" subtitle="Annual UPI QR, Razorpay & Soupay Checkout" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="glass-banner-light p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-amber-200 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-gold-dark">
              <Sparkles className="h-3.5 w-3.5" /> Annual Service Unlock • Razorpay • Soupay • UPI Dynamic QR
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-navy">
              Activate Your Annual Healthcare OS Plan
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              To access operational portals (Robotics, Clinic, Hospital, Pharmacy Pro, HMS Suite &amp; Dark-Store) via UPI, an <strong>Annual Subscription</strong> is mandatory. Visitors without login &amp; active annual plan can only browse the landing page.
            </p>
          </div>
          {data && (
            <div className="rounded-2xl bg-white/90 border border-slate-200 p-4 text-xs space-y-1">
              <div className="font-extrabold text-navy">{data.user.tenantName}</div>
              <div className="text-slate-500">{data.user.email}</div>
              <StatusBadge status={data.user.annualSubActive ? "ACTIVE" : "PENDING"} label={data.user.annualSubActive ? "ANNUAL PLAN ACTIVE" : "PAYMENT REQUIRED"} />
            </div>
          )}
        </div>

        {unauth ? (
          <div className="glass-3d p-8 text-center space-y-4">
            <Lock className="h-10 w-10 text-emerald-brand mx-auto" />
            <h2 className="text-xl font-extrabold text-navy">Sign In or Register First</h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Please sign in with your approved account (or register a new Client/Business account) before completing Annual UPI / Gateway payment.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/login?next=/subscribe" className="btn-primary text-xs">Sign In to Pay</Link>
              <Link href="/register" className="btn-secondary text-xs">Register Account</Link>
            </div>
          </div>
        ) : data && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Step 1 & 2: Plan + Gateway */}
            <div className="lg:col-span-7 space-y-5">
              <div className="glass-3d p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-navy">1. Select Category / Plan &amp; Billing Mode</h2>
                  <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 gap-1">
                    {(["MONTHLY", "ANNUAL", "ONE_TIME"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBillingCycle(m)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold ${
                          billingCycle === m ? "bg-emerald-brand text-white" : "text-slate-600"
                        }`}
                      >
                        {m.replace("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
                  {data.plans.map((p) => {
                    const base =
                      billingCycle === "ONE_TIME"
                        ? p.oneTimeBaseInr
                        : billingCycle === "ANNUAL"
                        ? p.annualBaseInr
                        : p.monthlyBaseInr;
                    const gst = Number((base * 0.18).toFixed(2));
                    const total = Number((base + gst).toFixed(2));
                    return (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => setSelectedPlan(p.code)}
                        className={`rounded-2xl border p-3.5 text-left transition-all ${
                          selectedPlan === p.code ? "border-emerald-brand bg-emerald-light/80 shadow-sm" : "border-slate-200 bg-white/85"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-navy">{p.name}</span>
                          <span className="text-[9px] font-bold text-emerald-brand">{p.categoryLabel}</span>
                        </div>
                        <div className="text-lg font-extrabold text-emerald-brand mt-1">{formatInr(total)}</div>
                        <div className="text-[10px] text-slate-500">Base {formatInr(base)} + 18% GST ({formatInr(gst)})</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="glass-3d p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-navy">2. Choose Payment Gateway (Razorpay, Soupay, UPI QR &amp; More)</h2>
                  <Link href="/platform/gateways" className="text-[11px] font-bold text-emerald-brand hover:underline">
                    Configure Gateway APIs →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {data.gateways.map((gw) => (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => setSelectedGateway(gw.provider)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        selectedGateway === gw.provider ? "border-navy bg-navy text-white" : "border-slate-200 bg-white text-navy"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold">{gw.provider}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${selectedGateway === gw.provider ? "bg-gold-brand text-navy" : "bg-slate-100 text-slate-600"}`}>
                          {gw.mode}
                        </span>
                      </div>
                      <div className={`text-[11px] mt-1 ${selectedGateway === gw.provider ? "text-slate-200" : "text-slate-500"}`}>
                        {gw.displayName}
                      </div>
                    </button>
                  ))}
                </div>

                {err && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">{err}</div>}
                {msg && <div className="rounded-xl bg-emerald-light border border-emerald-border p-3 text-xs text-emerald-brand font-semibold">{msg}</div>}

                <button disabled={busy} onClick={initiatePayment} className="btn-primary w-full py-3 text-sm">
                  <CreditCard className="h-4 w-4" />
                  {busy ? "Generating Order & UPI QR..." : `Pay ${billingCycle.replace("_", " ")} Plan via ${selectedGateway} + Dynamic QR`}
                </button>
              </div>
            </div>

            {/* Step 3: Live Scannable UPI QR & Auto-Verify */}
            <div className="lg:col-span-5 space-y-5">
              <div className="glass-3d p-6 space-y-4">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-emerald-brand" /> Dynamic UPI QR &amp; Gateway Verification
                </h2>

                {activeTx ? (
                  <div className="space-y-4 text-center">
                    <div className="inline-block rounded-2xl border-2 border-emerald-brand bg-white p-3 shadow-md">
                      <img src={activeTx.qrDataUrl} alt="UPI Payment QR" className="h-48 w-48 mx-auto" />
                    </div>
                    <div className="text-xs space-y-1">
                      <div className="font-extrabold text-navy text-base">{formatInr(activeTx.totalInr)} (incl. GST)</div>
                      <div className="text-emerald-brand font-extrabold">Vikash Kumar • Powered by Akul Dravin Pvt Ltd</div>
                      <div className="text-slate-500">UPI VPA: <code className="font-mono font-bold text-navy">{activeTx.upiVpa}</code></div>
                      <div className="text-slate-500">Ref: <code className="font-mono">{activeTx.gatewayOrderRef}</code></div>
                    </div>
                    <a href={activeTx.qrPayload} className="btn-secondary w-full py-2 text-xs">
                      Open in UPI App (GPay / PhonePe / Paytm)
                    </a>

                    <div className="text-left space-y-2 pt-3 border-t border-slate-200">
                      <label className="label">UTR / Gateway Payment Reference</label>
                      <input className="input font-mono text-xs" value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="Enter 12-digit UTR or Payment ID" />
                      <button disabled={busy} onClick={confirmPayment} className="btn-gold w-full py-2.5 text-xs">
                        <CheckCircle2 className="h-4 w-4" /> Verify QR / Gateway Payment &amp; Unlock Services
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center text-xs text-slate-500 space-y-2">
                    <QrCode className="h-10 w-10 text-slate-400 mx-auto" />
                    <p className="font-bold text-navy">Vikash Kumar • UPI: <code className="font-mono text-emerald-brand">vikashaaryan@ptaxis</code></p>
                    <p className="text-[11px] text-slate-500">Powered by Akul Dravin Pvt Ltd • F1-01 Noida Sec 15, Noida, Uttar Pradesh 201301</p>
                    <p>Select your Plan &amp; Gateway on the left, then click <strong>Pay Plan</strong> to generate a live scannable UPI QR Code and Gateway Order.</p>
                  </div>
                )}

                <div className="rounded-xl bg-teal-soft/50 border border-emerald-border p-3 text-[11px] text-teal-brand flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Once verified (or settled via Razorpay/Soupay webhook), your GST invoice is posted to the immutable Financial Ledger and all portals unlock automatically.</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
