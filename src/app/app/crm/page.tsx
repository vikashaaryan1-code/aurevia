"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { PhoneCall, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";

interface Lead {
  id: string;
  leadCode: string;
  leadType: string;
  name: string;
  phone: string;
  city?: string;
  stage: string;
  priority: string;
  notes?: string;
  aiSummaryDraft?: string;
}

interface Cust {
  id: string;
  customerRef: string;
  name: string;
  phone: string;
  loyaltyPoints: number;
  marketingWaOptIn: boolean;
  suppressed: boolean;
  _count: { orders: number };
}

export default function CrmPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [customers, setCustomers] = useState<Cust[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", city: "", leadType: "CUSTOMER", priority: "MEDIUM", notes: "" });

  async function load() {
    const res = await fetch("/api/v1/crm");
    const json = await res.json();
    if (json.ok) {
      setLeads(json.data.leads);
      setCustomers(json.data.customers);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addLead(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/crm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if ((await res.json()).ok) {
      setShowAdd(false);
      setForm({ name: "", phone: "", city: "", leadType: "CUSTOMER", priority: "MEDIUM", notes: "" });
      load();
    }
  }

  async function advanceStage(id: string, stage: string) {
    await fetch("/api/v1/crm", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, stage }),
    });
    load();
  }

  return (
    <AppShell
      title="Customers, DPDP Consents & CRM Lead Pipeline"
      subtitle="Consent-tracked customer directory • Customer & Franchise lead qualification"
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href="/app/dialer" className="btn-navy py-2 text-xs">
            <PhoneCall className="h-3.5 w-3.5" /> Smart Dialer &amp; AI Outreach
          </Link>
          <button onClick={() => setShowAdd(!showAdd)} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" /> New Lead
          </button>
        </div>
      }
    >
      {showAdd && (
        <form onSubmit={addLead} className="glass-3d p-5 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div><label className="label">Name</label><input className="input text-xs" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="label">Phone</label><input className="input text-xs" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
          <div><label className="label">City</label><input className="input text-xs" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div>
            <label className="label">Type</label>
            <select className="input text-xs" value={form.leadType} onChange={(e) => setForm({ ...form, leadType: e.target.value })}>
              <option value="CUSTOMER">Customer</option>
              <option value="FRANCHISE">Franchise Enquiry</option>
            </select>
          </div>
          <button type="submit" className="btn-primary text-xs py-2.5">Save Lead</button>
        </form>
      )}

      <div className="space-y-6">
        <div className="glass-3d p-5">
          <h2 className="text-sm font-extrabold text-navy mb-3">Lead Pipeline</h2>
          <div className="table-wrap">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Lead</th>
                  <th className="th">Type</th>
                  <th className="th">Stage</th>
                  <th className="th">AI Summary Draft</th>
                  <th className="th">Move Stage</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id}>
                    <td className="td text-xs">
                      <div className="font-bold text-navy">{l.name}</div>
                      <div className="text-[10px] text-slate-500">{l.leadCode} • {l.city || "—"} • {l.phone}</div>
                    </td>
                    <td className="td text-xs font-semibold">{l.leadType}</td>
                    <td className="td"><StatusBadge status={l.stage} /></td>
                    <td className="td text-[11px] text-slate-600 max-w-xs">{l.aiSummaryDraft || l.notes}</td>
                    <td className="td">
                      <select className="input py-1 text-xs w-36" value={l.stage} onChange={(e) => advanceStage(l.id, e.target.value)}>
                        {["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-3d p-5">
          <h2 className="text-sm font-extrabold text-navy mb-3">Customers & Marketing Consent Status</h2>
          <div className="table-wrap">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Customer Ref</th>
                  <th className="th">Name</th>
                  <th className="th">Orders</th>
                  <th className="th">Loyalty</th>
                  <th className="th">WA Consent</th>
                  <th className="th">Suppression</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="td font-mono text-xs">{c.customerRef}</td>
                    <td className="td text-xs font-bold">{c.name}</td>
                    <td className="td text-xs">{c._count.orders}</td>
                    <td className="td text-xs font-semibold text-gold-dark">{c.loyaltyPoints} pts</td>
                    <td className="td"><StatusBadge status={c.marketingWaOptIn ? "ACTIVE" : "DRAFT"} label={c.marketingWaOptIn ? "OPTED IN" : "NO"} /></td>
                    <td className="td"><StatusBadge status={c.suppressed ? "BLOCKED" : "ACTIVE"} label={c.suppressed ? "SUPPRESSED" : "ELIGIBLE"} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
