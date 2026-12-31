"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Calendar, CheckCircle2, Mail, MessageSquare, RefreshCw, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDate, formatInr } from "@/lib/constants";

interface SubItem {
  id: string;
  tenantName: string;
  brandCode: string;
  planName: string;
  billingCycle: string;
  amountInr: number;
  status: string;
  currentPeriodEnd: string;
  daysLeft: number;
  bucket: string;
}

interface LicItem {
  id: string;
  licenceType: string;
  licenceNumber: string;
  outletName: string;
  outletCode: string;
  status: string;
  expiresAt: string;
  daysLeft: number;
  bucket: string;
}

interface AgrItem {
  id: string;
  franchiseCode: string;
  ownerName: string;
  territoryName: string;
  status: string;
  expiresAt: string;
  daysLeft: number;
  bucket: string;
}

interface RenewalsData {
  subscriptions: SubItem[];
  licences: LicItem[];
  agreements: AgrItem[];
  summary: { expired: number; critical7d: number; warning15d: number; upcoming30d: number; healthy: number };
}

export default function RenewalsPage() {
  const [data, setData] = useState<RenewalsData | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [noticePreview, setNoticePreview] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/v1/renewals");
    const j = await res.json();
    if (j.ok) setData(j.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function sendNotice(channel: "WHATSAPP" | "EMAIL" | "SMS", targetLabel: string, subscriptionId?: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/v1/renewals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "SEND_RENEWAL_NOTICE", channel, targetLabel, subscriptionId }),
      });
      const j = await res.json();
      if (j.ok) {
        setNoticePreview(j.data.messagePreview);
        setMsg({ text: `Automated ${channel} renewal reminder dispatched & audit-logged.`, ok: true });
      } else {
        setMsg({ text: j.message || "Sign in with authorised role to dispatch renewal alerts.", ok: false });
      }
    } finally {
      setBusy(false);
    }
  }

  async function renewPlan(subscriptionId: string, billingCycle: "MONTHLY" | "ANNUAL") {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/v1/renewals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "RENEW_PLAN", subscriptionId, billingCycle }),
      });
      const j = await res.json();
      if (j.ok) {
        setMsg({
          text: `Plan renewed (${billingCycle})! GST Invoice ${j.data.invoice.invoiceNumber} generated for ${formatInr(j.data.invoice.totalInr)}.`,
          ok: true,
        });
        load();
      } else {
        setMsg({ text: j.message || "Sign in as Admin/Finance/Owner to renew plans.", ok: false });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="Automated Plan, Licence & Franchise Renewal Center"
      subtitle="Live expiry countdowns • T-30/T-15/T-7 auto-notifications • 1-Click Monthly/Annual Renewal + GST Invoice"
      actions={
        <Link href="/pricing" className="btn-secondary py-2 text-xs">
          View All Monthly Plans
        </Link>
      }
    >
      {msg && (
        <div className={`mb-4 rounded-xl border px-4 py-3 text-xs font-bold ${msg.ok ? "bg-emerald-light border-emerald-border text-emerald-brand" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {msg.text}
        </div>
      )}
      {noticePreview && (
        <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900 flex items-start gap-2">
          <MessageSquare className="h-4 w-4 text-sky-700 shrink-0 mt-0.5" />
          <span><strong>Sent Reminder Preview:</strong> {noticePreview}</span>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <KpiCard title="Expired / Overdue" value={data.summary.expired} tone={data.summary.expired > 0 ? "rose" : "emerald"} icon={<ShieldAlert className="h-4 w-4" />} />
            <KpiCard title="Due ≤ 7 Days" value={data.summary.critical7d} tone={data.summary.critical7d > 0 ? "rose" : "emerald"} icon={<Bell className="h-4 w-4" />} />
            <KpiCard title="Due ≤ 15 Days" value={data.summary.warning15d} tone="amber" icon={<Calendar className="h-4 w-4" />} />
            <KpiCard title="Due ≤ 30 Days" value={data.summary.upcoming30d} tone="navy" icon={<RefreshCw className="h-4 w-4" />} />
            <KpiCard title="Healthy (>30d)" value={data.summary.healthy} tone="emerald" icon={<CheckCircle2 className="h-4 w-4" />} />
          </div>

          {/* SaaS Subscriptions */}
          <div className="glass-3d p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-emerald-brand" /> Monthly / Annual SaaS Subscriptions ({data.subscriptions.length})
            </h2>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Tenant / Plan</th>
                    <th className="th">Expiry &amp; Days Left</th>
                    <th className="th">Amount</th>
                    <th className="th">Status</th>
                    <th className="th">Auto-Reminder</th>
                    <th className="th">Renew Now</th>
                  </tr>
                </thead>
                <tbody>
                  {data.subscriptions.map((s) => (
                    <tr key={s.id}>
                      <td className="td text-xs font-bold text-navy">
                        {s.tenantName}
                        <div className="text-[10px] text-emerald-brand font-mono">{s.brandCode} • {s.planName} ({s.billingCycle})</div>
                      </td>
                      <td className="td text-xs">
                        {formatDate(s.currentPeriodEnd)}
                        <div className={`text-[10px] font-extrabold ${s.daysLeft <= 7 ? "text-rose-600" : s.daysLeft <= 30 ? "text-amber-700" : "text-emerald-brand"}`}>
                          {s.daysLeft <= 0 ? `EXPIRED (${Math.abs(s.daysLeft)}d ago)` : `${s.daysLeft} day(s) left`}
                        </div>
                      </td>
                      <td className="td text-xs font-bold">{formatInr(s.amountInr)}</td>
                      <td className="td"><StatusBadge status={s.daysLeft <= 0 ? "EXPIRED" : s.daysLeft <= 7 ? "HIGH" : s.status} label={s.bucket.replace(/_/g, " ")} /></td>
                      <td className="td">
                        <div className="flex flex-wrap gap-1.5">
                          <button disabled={busy} onClick={() => sendNotice("WHATSAPP", `${s.tenantName} — ${s.planName}`, s.id)} className="btn-secondary py-1 px-2 text-[10px]">
                            <MessageSquare className="h-3 w-3" /> WA Alert
                          </button>
                          <button disabled={busy} onClick={() => sendNotice("EMAIL", `${s.tenantName} — ${s.planName}`, s.id)} className="btn-secondary py-1 px-2 text-[10px]">
                            <Mail className="h-3 w-3" /> Email
                          </button>
                        </div>
                      </td>
                      <td className="td">
                        <div className="flex flex-wrap gap-1.5">
                          <button disabled={busy} onClick={() => renewPlan(s.id, "MONTHLY")} className="btn-primary py-1 px-2.5 text-[10px]">
                            +30 Days
                          </button>
                          <button disabled={busy} onClick={() => renewPlan(s.id, "ANNUAL")} className="btn-gold py-1 px-2.5 text-[10px]">
                            +1 Yr (-15%)
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Drug Licences & Franchise Agreements */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-3d p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-navy">Premises Drug Licence Renewals ({data.licences.length})</h2>
              <div className="space-y-2">
                {data.licences.map((l) => (
                  <div key={l.id} className="rounded-xl border border-slate-200 bg-white/90 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-navy">{l.outletName} — {l.licenceType}</div>
                      <div className="font-mono text-[10px] text-slate-500">{l.licenceNumber} • Exp {formatDate(l.expiresAt)} ({l.daysLeft}d)</div>
                    </div>
                    <button disabled={busy} onClick={() => sendNotice("WHATSAPP", `${l.outletName} ${l.licenceType} (${l.licenceNumber})`)} className="btn-secondary py-1 px-2 text-[10px]">
                      Send Alert
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-3d p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-navy">Franchise Agreement Renewals ({data.agreements.length})</h2>
              <div className="space-y-2">
                {data.agreements.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-200 bg-white/90 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-navy">{a.ownerName} — {a.territoryName}</div>
                      <div className="font-mono text-[10px] text-slate-500">{a.franchiseCode} • Exp {formatDate(a.expiresAt)} ({a.daysLeft}d)</div>
                    </div>
                    <button disabled={busy} onClick={() => sendNotice("EMAIL", `${a.franchiseCode} Franchise Agreement`)} className="btn-secondary py-1 px-2 text-[10px]">
                      Send Alert
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
