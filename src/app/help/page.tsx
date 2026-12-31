"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, HelpCircle, Search, Zap } from "lucide-react";
import { BrandLogo, StatusBadge } from "@/components/ui";
import { SiteFooter } from "@/components/SiteFooter";

const FAQS = [
  { q: "Why is my prescription order marked PENDING_REVIEW?", a: "Schedule H, H1, X, and Rx medicines cannot be packed or dispatched until a Verified Registered Pharmacist (holding an active State Pharmacy Council registration) approves your uploaded prescription." },
  { q: "Can the AI Concierge recommend medicines or dosages?", a: "No. By design, AI may only help you browse approved products, track order status, or guide prescription uploads. Clinical questions are routed to a qualified pharmacist or urgent care." },
  { q: "How do I verify a company-issued ID or certificate?", a: "Scan the QR code on the document to open /verify/[token], which displays minimal status (ISSUED, SUPERSEDED, or REVOKED) alongside the mandatory non-government disclaimer." },
];

export default function HelpPage() {
  const [form, setForm] = useState({ category: "GENERAL", urgency: "HIGH", orderRef: "", subject: "", description: "" });
  const [ticketCode, setTicketCode] = useState("");
  const [instantReply, setInstantReply] = useState("");
  const [error, setError] = useState("");
  const [lookupCode, setLookupCode] = useState("");
  const [lookupResult, setLookupResult] = useState<{
    ticketCode: string;
    status: string;
    category: string;
    urgency: string;
    subject: string;
    resolutionNotes?: string | null;
  } | null>(null);
  const [staffTickets, setStaffTickets] = useState<Array<{
    id: string;
    ticketCode: string;
    category: string;
    urgency: string;
    status: string;
    subject: string;
    resolutionNotes?: string | null;
  }>>([]);

  async function loadStaffTickets() {
    const res = await fetch("/api/v1/support/tickets");
    const json = await res.json();
    if (json.ok && Array.isArray(json.data)) {
      setStaffTickets(json.data);
    }
  }

  useEffect(() => {
    loadStaffTickets().catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/v1/support/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const j = await res.json();
    if (!j.ok) setError(j.error?.message || j.message || "Could not submit ticket.");
    else {
      setTicketCode(j.data.ticketCode);
      setInstantReply(j.data.instantReply || "Immediate triage logged.");
      loadStaffTickets().catch(() => {});
    }
  }

  async function checkTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    const res = await fetch(`/api/v1/support/tickets?ticketCode=${encodeURIComponent(lookupCode.trim())}`);
    const j = await res.json();
    setLookupResult(j.ok ? j.data.lookup : null);
  }

  async function resolveTicket(id: string) {
    const note = window.prompt("Resolution note:", "Issue resolved immediately and confirmed.");
    if (!note) return;
    const res = await fetch("/api/v1/support/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "RESOLVED", resolutionNotes: note }),
    });
    if ((await res.json()).ok) loadStaffTickets().catch(() => {});
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white/80 backdrop-blur-2xl text-navy px-4 py-3.5 border-b border-white/90 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/store/makkah-pharmacy"><BrandLogo subtitle="Help Centre & Grievance" /></Link>
          <Link href="/store/makkah-pharmacy" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-emerald-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Storefront
          </Link>
        </div>
      </header>
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h1 className="text-xl font-extrabold text-navy flex items-center gap-2"><HelpCircle className="h-5 w-5 text-emerald-brand" /> Frequently Asked Questions</h1>
          {FAQS.map((f) => (
            <div key={f.q} className="glass-3d p-4 text-xs space-y-1">
              <div className="font-extrabold text-navy">{f.q}</div>
              <p className="text-slate-600 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
        <div className="glass-3d p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-navy">Raise Client / Employee Ticket</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-light border border-emerald-border px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-brand">
              <Zap className="h-3 w-3" /> Immediate Triage
            </span>
          </div>
          {ticketCode ? (
            <div className="text-center py-5 space-y-3">
              <CheckCircle2 className="h-10 w-10 text-emerald-brand mx-auto" />
              <div className="font-extrabold text-navy">Ticket Created: {ticketCode}</div>
              <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-left">
                {instantReply}
              </p>
              <button
                type="button"
                onClick={() => {
                  setTicketCode("");
                  setForm({ category: "GENERAL", urgency: "HIGH", orderRef: "", subject: "", description: "" });
                }}
                className="btn-secondary text-xs py-1.5 px-4"
              >
                Raise Another Ticket
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              {error && <div className="rounded bg-rose-50 border border-rose-200 p-2 text-xs text-rose-800">{error}</div>}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label">Category</label>
                  <select className="input text-xs" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {["GENERAL", "LATE_DELIVERY", "MISSING_ITEM", "DAMAGED", "WRONG_ITEM", "PAYMENT", "PRESCRIPTION", "EMPLOYEE_OPS", "IT_SYSTEM", "PAYOUT_ISSUE"].map((c) => (
                      <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select className="input text-xs" value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}>
                    <option value="HIGH">HIGH (Immediate)</option>
                    <option value="CRITICAL">CRITICAL (Urgent)</option>
                    <option value="NORMAL">NORMAL</option>
                  </select>
                </div>
              </div>
              <div><label className="label">Order / Staff Ref (optional)</label><input className="input text-xs font-mono" value={form.orderRef} onChange={(e) => setForm({ ...form, orderRef: e.target.value })} placeholder="ORD-2026-... or EMP-..." /></div>
              <div><label className="label">Subject</label><input className="input text-xs" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required /></div>
              <div><label className="label">Description</label><textarea className="input text-xs" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></div>
              <button type="submit" className="btn-primary w-full text-xs">Submit for Immediate Response</button>
            </form>
          )}
        </div>

        {/* Live Ticket Status Tracker */}
        <div className="md:col-span-2 glass-3d p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-navy flex items-center gap-1.5">
            <Search className="h-4 w-4 text-emerald-brand" /> Track Ticket Status &amp; Resolution
          </h2>
          <form onSubmit={checkTicket} className="flex flex-wrap gap-2">
            <input
              className="input text-xs font-mono flex-1 min-w-[200px]"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="Enter TKT-2026-..."
            />
            <button type="submit" className="btn-navy py-2 px-4 text-xs">Track Ticket</button>
          </form>
          {lookupResult && (
            <div className="rounded-xl border border-emerald-border bg-emerald-light/40 p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono font-extrabold text-navy">{lookupResult.ticketCode} — {lookupResult.subject}</span>
                <StatusBadge status={lookupResult.status} />
              </div>
              {lookupResult.resolutionNotes && (
                <div className="text-slate-700"><strong>Response / Resolution:</strong> {lookupResult.resolutionNotes}</div>
              )}
            </div>
          )}

          {staffTickets.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-xs font-extrabold text-navy">Active Staff Resolution Queue ({staffTickets.length})</div>
              {staffTickets.slice(0, 8).map((t) => (
                <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-navy">{t.ticketCode} • {t.subject}</div>
                    <div className="text-[11px] text-slate-500">{t.category} • {t.urgency}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={t.status} />
                    {t.status !== "RESOLVED" && t.status !== "CLOSED" && (
                      <button type="button" onClick={() => resolveTicket(t.id)} className="btn-primary py-1 px-2.5 text-[10px]">
                        Resolve Now
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
