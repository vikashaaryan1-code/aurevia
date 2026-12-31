"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";

interface Cust {
  id: string;
  customerRef: string;
  name: string;
  phone: string;
  email?: string;
  loyaltyPoints: number;
  marketingWaOptIn: boolean;
  marketingSmsOptIn: boolean;
  marketingEmailOptIn: boolean;
  suppressed: boolean;
  _count: { orders: number };
  consents: Array<{ purpose: string; channel: string; granted: boolean; noticeVersion: string }>;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Cust[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/v1/crm")
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) setCustomers(j.data.customers);
      });
  }, []);

  const filtered = customers.filter(
    (c) =>
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.customerRef.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
  );

  return (
    <AppShell
      title="Customer Directory & DPDP Consent Ledger"
      subtitle="Purpose-limited CRM • Channel-specific opt-in/suppression enforcement"
    >
      <div className="space-y-5">
        <div className="perspective-stage grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard title="Total Customers" value={customers.length} tone="navy" icon={<Users className="h-5 w-5" />} />
          <KpiCard
            title="WhatsApp Opted-In"
            value={customers.filter((c) => c.marketingWaOptIn && !c.suppressed).length}
            tone="emerald"
            icon={<ShieldCheck className="h-5 w-5" />}
          />
          <KpiCard
            title="Suppressed / Opted Out"
            value={customers.filter((c) => c.suppressed).length}
            tone="rose"
            sub="Excluded from marketing sends"
          />
        </div>

        <input
          className="input max-w-sm text-xs"
          placeholder="Search by customer ref, name, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Customer Ref</th>
                <th className="th">Name / Contact</th>
                <th className="th">Orders</th>
                <th className="th">Loyalty</th>
                <th className="th">Channel Consents</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="td font-mono text-xs font-bold text-navy">{c.customerRef}</td>
                  <td className="td text-xs">
                    <div className="font-bold text-navy">{c.name}</div>
                    <div className="text-[11px] text-slate-500">{c.phone}{c.email ? ` • ${c.email}` : ""}</div>
                  </td>
                  <td className="td text-xs font-bold">{c._count.orders}</td>
                  <td className="td text-xs font-bold text-gold-dark">{c.loyaltyPoints} pts</td>
                  <td className="td text-[10px]">
                    <div className="flex flex-wrap gap-1">
                      <span className={`px-1.5 py-0.5 rounded font-bold ${c.marketingWaOptIn ? "bg-emerald-light text-emerald-brand" : "bg-slate-100 text-slate-400"}`}>WA</span>
                      <span className={`px-1.5 py-0.5 rounded font-bold ${c.marketingSmsOptIn ? "bg-emerald-light text-emerald-brand" : "bg-slate-100 text-slate-400"}`}>SMS</span>
                      <span className={`px-1.5 py-0.5 rounded font-bold ${c.marketingEmailOptIn ? "bg-emerald-light text-emerald-brand" : "bg-slate-100 text-slate-400"}`}>EMAIL</span>
                    </div>
                  </td>
                  <td className="td">
                    <StatusBadge status={c.suppressed ? "BLOCKED" : "ACTIVE"} label={c.suppressed ? "SUPPRESSED" : "ELIGIBLE"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
