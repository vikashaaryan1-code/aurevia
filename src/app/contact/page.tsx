"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, CheckCircle2, Mail, MapPin, Phone, Send } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function ContactPage() {
  const [form, setForm] = useState({
    category: "GENERAL",
    subject: "",
    description: "",
    orderRef: "",
  });
  const [busy, setBusy] = useState(false);
  const [ticketCode, setTicketCode] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/v1/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, urgency: "NORMAL" }),
      });
      const j = await res.json();
      if (!j.ok) setError(j.message || "Could not submit inquiry.");
      else setTicketCode(j.data.ticketCode);
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="contact" subtitle="Contact & Franchise Desk" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand">Reach Our Desk</div>
            <h1 className="mt-1 text-3xl font-extrabold text-navy">Contact, Franchise &amp; Compliance Support</h1>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Submit a customer inquiry, franchise territory request, or compliance question. Every message is logged in the persistent support ticket queue with a 24-hour SLA.
            </p>
          </div>

          <div className="glass-3d p-5 space-y-3 text-xs">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-emerald-light border border-emerald-border flex items-center justify-center text-emerald-brand shrink-0">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <div className="font-extrabold text-navy">Akul Dravin Pvt Ltd</div>
                <div className="text-slate-500">Powered by Akul Dravin Pvt Ltd • AUREVIA HEALTH OS</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
                <Mail className="h-4 w-4" />
              </div>
              <div className="space-y-0.5">
                <div className="font-bold text-navy">
                  <a href="mailto:info@aurevia.akuldravin.com" className="hover:text-emerald-brand underline-offset-2 hover:underline">info@aurevia.akuldravin.com</a>
                </div>
                <div className="font-bold text-navy">
                  <a href="mailto:contact@aurevia.akuldravin.com" className="hover:text-emerald-brand underline-offset-2 hover:underline">contact@aurevia.akuldravin.com</a>
                </div>
                <div className="text-[11px] text-slate-500">Official Information, Franchise &amp; Enterprise Grievance Desk</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-gold-soft border border-gold-border flex items-center justify-center text-gold-dark shrink-0">
                <Phone className="h-4 w-4" />
              </div>
              <div>
                <div className="font-bold text-navy">+91-00000-00000 (Pilot Line)</div>
                <div className="text-[11px] text-slate-500">Mon–Sat • 09:00–20:00 IST</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-emerald-light border border-emerald-border flex items-center justify-center text-emerald-brand shrink-0">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <div className="font-bold text-navy">F1-01 Noida Sec 15, Noida, Uttar Pradesh 201301</div>
                <div className="text-[11px] text-slate-500">Headquarters • Serving Pan-India (28 States + 8 UTs)</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/hq" className="btn-secondary text-xs py-2">Franchise HQ Portal</Link>
            <Link href="/help" className="btn-secondary text-xs py-2">FAQs &amp; Grievance</Link>
          </div>
        </div>

        <div className="lg:col-span-7 glass-3d p-6 sm:p-8">
          <h2 className="text-lg font-extrabold text-navy mb-1">Send Inquiry / Raise Ticket</h2>
          <p className="text-xs text-slate-500 mb-5">Saved directly to the live `SupportTicket` database table.</p>

          {ticketCode ? (
            <div className="text-center py-10 space-y-3">
              <CheckCircle2 className="h-12 w-12 text-emerald-brand mx-auto" />
              <div className="text-xl font-extrabold text-navy">Ticket Logged: {ticketCode}</div>
              <p className="text-xs text-slate-600">Our operations &amp; compliance desk will respond within the 24-hour SLA.</p>
              <button onClick={() => { setTicketCode(""); setForm({ category: "GENERAL", subject: "", description: "", orderRef: "" }); }} className="btn-secondary text-xs mt-2">
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {error && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">{error}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Inquiry Category</label>
                  <select className="input text-xs" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {["GENERAL", "PAYMENT", "PRESCRIPTION", "LATE_DELIVERY", "WRONG_ITEM", "DAMAGED", "MISSING_ITEM"].map((c) => (
                      <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Order Ref (Optional)</label>
                  <input className="input text-xs font-mono" value={form.orderRef} onChange={(e) => setForm({ ...form, orderRef: e.target.value })} placeholder="ORD-2026-..." />
                </div>
              </div>
              <div>
                <label className="label">Subject</label>
                <input className="input text-xs" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Franchise enquiry for Ranchi / Order help" required />
              </div>
              <div>
                <label className="label">Message</label>
                <textarea className="input text-xs" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe your query (never paste Aadhaar or sensitive medical records here)..." required />
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 text-xs">
                <Send className="h-3.5 w-3.5" />
                {busy ? "Submitting..." : "Submit Inquiry"}
              </button>
            </form>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
