"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bot, CheckCircle2, Play, ShieldAlert, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

interface AutopilotState {
  tenant: { name: string; aiKillSwitch: boolean; aiMonthlyBudgetInr: number };
  metrics: { pendingApprovals: number; openTasks: number; draftPos: number; activeLeads: number; pendingRx: number; openTickets: number };
  recentJobs: Array<{ id: string; agentKey: string; purpose: string; status: string; traceId: string; createdAt: string }>;
}

export default function AutopilotPage() {
  const [data, setData] = useState<AutopilotState | null>(null);
  const [running, setRunning] = useState(false);
  const [autoMode, setAutoMode] = useState(false);
  const [lastRun, setLastRun] = useState<Array<{ domain: string; summary: string; tier: string }>>([]);
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/v1/ai/autopilot");
    const j = await res.json();
    if (j.ok) setData(j.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function runCycle() {
    setRunning(true);
    setMsg("");
    try {
      const res = await fetch("/api/v1/ai/autopilot", { method: "POST" });
      const j = await res.json();
      if (!j.ok) setMsg(j.message || "Autopilot paused.");
      else {
        setLastRun(j.data.actionsTaken || []);
        setMsg(`Autopilot cycle completed — ${j.data.actionCount} grounded action(s) executed (trace: ${j.data.traceId}).`);
        load();
      }
    } finally {
      setRunning(false);
    }
  }

  // Optional in-session interval runner (only runs when user explicitly enables it)
  useEffect(() => {
    if (!autoMode) return;
    const t = setInterval(runCycle, 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoMode]);

  return (
    <AppShell
      title="AI Sales & Operations Autopilot"
      subtitle="Bounded autonomous automation (Tier 0–3) with strict human safety gates (PRD v3.0 & v4.0)"
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setAutoMode(!autoMode)}
            className={autoMode ? "btn-gold py-2 text-xs" : "btn-secondary py-2 text-xs"}
          >
            <Zap className="h-3.5 w-3.5" />
            {autoMode ? "Auto-Cycle ON (60s)" : "Enable Auto-Cycle"}
          </button>
          <button disabled={running} onClick={runCycle} className="btn-primary py-2 text-xs">
            <Play className="h-3.5 w-3.5" />
            {running ? "Running Cycle..." : "Run Autopilot Now"}
          </button>
        </div>
      }
    >
      {msg && (
        <div className="mb-4 rounded-xl border border-emerald-border bg-emerald-light/90 px-4 py-3 text-xs font-bold text-emerald-brand shadow-sm">
          {msg}
        </div>
      )}

      {/* Luminous Light 3D Glass Hero */}
      <div className="glass-banner-light mb-6">
        <img src="/images/banner-cold-chain.jpg" alt="AI Operations Command" className="w-full h-48 sm:h-56 object-cover opacity-40" />
        <div className="absolute inset-0 glass-hero-overlay flex flex-col justify-center p-6 sm:p-8 text-navy">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-border bg-white/90 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand w-fit shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-gold-dark" /> Governed Autonomous Operating Engine
          </div>
          <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
            Let AI Run Repetitive Sales, Stock &amp; Expiry Prep
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 max-w-2xl">
            Autopilot automatically scores leads, prepares low-stock PO drafts, flags near-expiry FEFO batches,
            drafts DPDP-compliant OTC campaigns, and monitors licence renewals — while pharmacists and owners retain 100% control over clinical, legal, and financial decisions.
          </p>
        </div>
      </div>

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
            <KpiCard title="Active Leads" value={data.metrics.activeLeads} tone="navy" />
            <KpiCard title="Draft POs" value={data.metrics.draftPos} tone="amber" />
            <KpiCard title="Open Tasks" value={data.metrics.openTasks} tone="emerald" />
            <KpiCard title="Approvals" value={data.metrics.pendingApprovals} tone="amber" />
            <KpiCard title="Rx Held (Safe)" value={data.metrics.pendingRx} tone="rose" />
            <KpiCard title="Open Tickets" value={data.metrics.openTickets} tone="navy" />
          </div>

          {lastRun.length > 0 && (
            <div className="glass-3d p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-navy flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-brand" /> Latest Autopilot Cycle Actions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {lastRun.map((a, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-white/90 p-3.5 text-xs flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-navy">{a.domain.replace(/_/g, " ")}</div>
                      <div className="text-slate-600 mt-0.5">{a.summary}</div>
                    </div>
                    <span className="shrink-0 rounded-full bg-teal-soft text-teal-brand border border-emerald-border px-2 py-0.5 text-[9px] font-bold">
                      {a.tier}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hard Safety Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="card p-5 space-y-2.5">
              <h3 className="text-sm font-extrabold text-emerald-brand flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" /> AI Handles Automatically (Tier 0–3)
              </h3>
              <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-5">
                <li>Lead qualification summaries & DPDP consent verification reminders</li>
                <li>Low-stock detection & Draft Purchase Order preparation</li>
                <li>60-day near-expiry FEFO batch alerts & review tasks</li>
                <li>Bilingual OTC-only campaign copy drafting + policy screening</li>
                <li>Outlet licence expiry alerts & verified review sentiment tagging</li>
              </ul>
            </div>
            <div className="card p-5 space-y-2.5 border-rose-200/80">
              <h3 className="text-sm font-extrabold text-rose-700 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4" /> Strictly Human-Gated (Cannot Bypass)
              </h3>
              <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-5">
                <li>Schedule H/H1/X prescription approval (Verified Registered Pharmacist only)</li>
                <li>Medical diagnosis, dosage advice & therapeutic substitution</li>
                <li>Issuing government drug licences or pharmacy registrations</li>
                <li>Financial refunds, payouts, ledger edits & supplier payments</li>
                <li>Public campaign publishing, franchise activation & hiring/firing</li>
              </ul>
              <div className="pt-2 flex gap-2">
                <Link href="/platform/ai-control" className="btn-navy py-1.5 px-3 text-xs">Open Approval Queue</Link>
                <Link href="/app/prescriptions" className="btn-secondary py-1.5 px-3 text-xs">Pharmacist Queue</Link>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-extrabold text-navy flex items-center gap-2 mb-3">
              <Bot className="h-4 w-4 text-emerald-brand" /> Recent Governed AI Trace Log
            </h3>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Time</th>
                    <th className="th">Agent</th>
                    <th className="th">Purpose</th>
                    <th className="th">Status</th>
                    <th className="th">Trace ID</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentJobs.map((j) => (
                    <tr key={j.id}>
                      <td className="td text-[11px] whitespace-nowrap">{formatDateTime(j.createdAt)}</td>
                      <td className="td text-xs font-bold text-navy">{j.agentKey}</td>
                      <td className="td text-xs">{j.purpose}</td>
                      <td className="td"><StatusBadge status={j.status} /></td>
                      <td className="td font-mono text-[10px] text-slate-500">{j.traceId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
