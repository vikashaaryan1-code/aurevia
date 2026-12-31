"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Megaphone, Plus, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface Campaign {
  id: string;
  name: string;
  channel: string;
  audienceSegment: string;
  eligibleCount: number;
  suppressedCount: number;
  draftCopyEn: string;
  budgetCapInr: number;
  policyCheckPassed: boolean;
  policyWarningsJson: string;
  status: string;
}

export default function GrowthPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState({ totalCustomers: 0, optedInWa: 0, suppressed: 0 });
  const [showNew, setShowNew] = useState(false);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    name: "",
    channel: "WHATSAPP",
    objective: "Promote approved OTC wellness range",
    audienceSegment: "Opted-in Customers",
    draftCopyEn: "",
    budgetCapInr: 3000,
  });

  async function load() {
    const res = await fetch("/api/v1/campaigns");
    const json = await res.json();
    if (json.ok) {
      setCampaigns(json.data.campaigns);
      setStats(json.data.audienceStats);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createCampaign(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, budgetCapInr: Number(form.budgetCapInr) }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg(
        json.data.policy.passed
          ? "Policy check PASSED — submitted to Approval Queue."
          : `Policy check BLOCKED: ${json.data.policy.warnings.join(" | ")}`
      );
      setShowNew(false);
      load();
    } else {
      setMsg(json.message);
    }
  }

  async function actionCampaign(id: string, action: string) {
    const res = await fetch("/api/v1/campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    const json = await res.json();
    setMsg(json.ok ? `Campaign ${action}.` : json.message);
    if (json.ok) load();
  }

  return (
    <AppShell
      title="Marketing & Policy-Checked Campaigns"
      subtitle="Consent & suppression enforced • Blocks unsupported medical claims & Schedule H/H1/X promotion"
      actions={
        <button onClick={() => setShowNew(!showNew)} className="btn-primary py-2 text-xs">
          <Plus className="h-4 w-4" /> Draft Campaign
        </button>
      }
    >
      {msg && <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">{msg}</div>}

      <div className="perspective-stage grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <KpiCard title="Total Customers" value={stats.totalCustomers} tone="navy" />
        <KpiCard title="WhatsApp Opted-In" value={stats.optedInWa} tone="emerald" />
        <KpiCard title="Suppressed / Opted Out" value={stats.suppressed} tone="rose" sub="Auto-excluded from sends" />
      </div>

      {showNew && (
        <form onSubmit={createCampaign} className="glass-3d p-5 mb-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label className="label">Campaign Name</label><input className="input text-xs" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Monsoon Wellness OTC" /></div>
            <div>
              <label className="label">Channel</label>
              <select className="input text-xs" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
                <option value="WHATSAPP">WhatsApp Business</option>
                <option value="SMS">SMS</option>
                <option value="EMAIL">Email</option>
                <option value="SOCIAL_BANNER">Social Banner</option>
              </select>
            </div>
            <div><label className="label">Budget Cap (₹)</label><input type="number" className="input text-xs" value={form.budgetCapInr} onChange={(e) => setForm({ ...form, budgetCapInr: Number(e.target.value) })} /></div>
          </div>
          <div>
            <label className="label">Draft Copy (try typing &ldquo;miracle cure&rdquo; or &ldquo;Schedule H&rdquo; to test policy gate!)</label>
            <textarea className="input text-xs" rows={2} value={form.draftCopyEn} onChange={(e) => setForm({ ...form, draftCopyEn: e.target.value })} required placeholder="Discover approved OTC vitamins at our store. Subject to availability; T&C apply." />
          </div>
          <button type="submit" className="btn-primary text-xs">Run Policy Check & Submit</button>
        </form>
      )}

      <div className="space-y-3">
        {campaigns.map((c) => {
          const warnings: string[] = JSON.parse(c.policyWarningsJson || "[]");
          return (
            <div key={c.id} className="glass-3d p-5 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-emerald-brand" />
                    <h3 className="text-sm font-extrabold text-navy">{c.name}</h3>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {c.channel} • Eligible: <strong>{c.eligibleCount}</strong> • Suppressed: <strong>{c.suppressedCount}</strong> • Cap: {formatInr(c.budgetCapInr)}
                  </div>
                </div>
                <div className="flex gap-2">
                  {c.status === "PENDING_APPROVAL" && c.policyCheckPassed && (
                    <button onClick={() => actionCampaign(c.id, "PUBLISH")} className="btn-primary py-1.5 px-3 text-xs">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-ink bg-slate-50 border rounded-lg p-3">{c.draftCopyEn}</p>
              {warnings.length > 0 && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-[11px] text-rose-800 flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>{warnings.join(" • ")}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
