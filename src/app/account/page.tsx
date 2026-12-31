"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandLogo, StatusBadge } from "@/components/ui";
import { SiteFooter } from "@/components/SiteFooter";
import { formatInr } from "@/lib/constants";

export default function AccountPage() {
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);
  const [orders, setOrders] = useState<Array<{ id: string; reference: string; status: string; paymentStatus: string; totalAmount: number }>>([]);
  const [waConsent, setWaConsent] = useState(false);
  const [smsConsent, setSmsConsent] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/v1/auth/me").then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setUser(j.data));
    fetch("/api/v1/orders").then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setOrders(j.data));
    fetch("/api/v1/account/consents")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.ok) {
          setWaConsent(Boolean(j.data.marketingWaOptIn));
          setSmsConsent(Boolean(j.data.marketingSmsOptIn));
          setEmailConsent(Boolean(j.data.marketingEmailOptIn));
        }
      });
  }, []);

  async function toggleConsent(channel: "WHATSAPP" | "SMS" | "EMAIL", granted: boolean) {
    const res = await fetch("/api/v1/account/consents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, granted }),
    });
    const j = await res.json();
    if (j.ok) {
      setWaConsent(Boolean(j.data.marketingWaOptIn));
      setSmsConsent(Boolean(j.data.marketingSmsOptIn));
      setEmailConsent(Boolean(j.data.marketingEmailOptIn));
      setMsg(`DPDP ${channel} consent ${granted ? "granted" : "withdrawn"} and logged in audit trail.`);
    } else {
      setMsg(j.message || "Could not update consent preference.");
    }
  }

  async function requestPrivacy(subject: string) {
    const res = await fetch("/api/v1/support/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: "GENERAL", urgency: "NORMAL", subject, description: `DPDP data-rights request submitted by ${user?.email || "customer"}.` }),
    });
    const j = await res.json();
    setMsg(j.ok ? `Privacy request logged as ticket ${j.data.ticketCode}.` : j.message);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white/80 backdrop-blur-2xl text-navy px-4 py-3.5 border-b border-white/90 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/store/makkah-pharmacy"><BrandLogo subtitle="Customer Account & DPDP" /></Link>
          <Link href="/store/makkah-pharmacy" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-emerald-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Storefront
          </Link>
        </div>
      </header>
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-5">
        {msg && <div className="rounded-lg bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-semibold text-emerald-brand">{msg}</div>}
        {!user ? (
          <div className="card p-8 text-center">
            <h1 className="text-lg font-extrabold text-navy">Sign in to manage your account</h1>
            <p className="text-xs text-slate-500 mt-1">Demo customer: <code>customer@makkah.demo</code> / <code>Demo@12345</code></p>
            <Link href="/login" className="btn-primary mt-4 text-xs">Sign In</Link>
          </div>
        ) : (
          <>
            <div className="glass-3d p-5">
              <h1 className="text-xl font-extrabold text-navy">{user.name}</h1>
              <p className="text-xs text-slate-500">{user.email} • {user.role}</p>
            </div>
            <div className="glass-3d p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-navy flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-brand" /> DPDP Privacy & Consent Centre</h2>
              <label className="flex items-center justify-between text-xs border-b pb-2">
                <span>WhatsApp Promotional Updates (separate from transactional order notices)</span>
                <input type="checkbox" checked={waConsent} onChange={(e) => toggleConsent("WHATSAPP", e.target.checked)} className="h-4 w-4 accent-emerald-brand" />
              </label>
              <label className="flex items-center justify-between text-xs border-b pb-2">
                <span>SMS Offers & Wellness Tips</span>
                <input type="checkbox" checked={smsConsent} onChange={(e) => toggleConsent("SMS", e.target.checked)} className="h-4 w-4 accent-emerald-brand" />
              </label>
              <label className="flex items-center justify-between text-xs border-b pb-2">
                <span>Email Wellness Digest &amp; Announcements</span>
                <input type="checkbox" checked={emailConsent} onChange={(e) => toggleConsent("EMAIL", e.target.checked)} className="h-4 w-4 accent-emerald-brand" />
              </label>
              <div className="flex flex-wrap gap-2 pt-2">
                <button onClick={() => requestPrivacy("DPDP Data Access / Export Request")} className="btn-secondary text-xs py-1.5">Request My Data Export</button>
                <button onClick={() => requestPrivacy("DPDP Consent Withdrawal / Erasure Request")} className="btn-danger text-xs py-1.5">Request Erasure (Subject to Statutory Hold)</button>
              </div>
            </div>
            <div className="glass-3d p-5">
              <h2 className="text-sm font-extrabold text-navy mb-3">My Orders</h2>
              <div className="space-y-2">
                {orders.map((o) => (
                  <Link key={o.id} href={`/orders/${o.reference}`} className="flex items-center justify-between rounded-lg border p-3 text-xs hover:border-emerald-brand">
                    <div>
                      <span className="font-mono font-bold text-emerald-brand">{o.reference}</span>
                      <div className="mt-1 flex gap-1.5"><StatusBadge status={o.status} /><StatusBadge status={o.paymentStatus} /></div>
                    </div>
                    <span className="font-extrabold text-navy">{formatInr(o.totalAmount)}</span>
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
