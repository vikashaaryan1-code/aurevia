"use client";

import React, { useEffect, useState } from "react";
import { Bot, CheckCircle2, Play, Power, ShieldAlert, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { AUTONOMY_TIERS, formatDateTime, formatInr } from "@/lib/constants";

interface AiControlData {
  tenant: { name: string; aiKillSwitch: boolean; aiMonthlyBudgetInr: number };
  spentInr: number;
  agents: Array<{ agentKey: string; name: string; autonomyTier: string; promptVersion: string; killSwitch: boolean; allowedToolsJson: string; forbiddenRules: string }>;
  jobs: Array<{ id: string; agentKey: string; purpose: string; riskLevel: string; status: string; traceId: string; outputJson: string; createdAt: string }>;
  approvals: Array<{ id: string; requestType: string; title: string; status: string; beforeDiffJson: string; afterDiffJson: string; createdAt: string }>;
  automationRules: Array<{ id: string; triggerEvent: string; name: string; actionSummary: string; fallbackPolicy: string; isEnabled: boolean }>;
}

export default function AiControlPage() {
  const [data, setData] = useState<AiControlData | null>(null);
  const [agentKey, setAgentKey] = useState("INVENTORY_ANALYST");
  const [prompt, setPrompt] = useState("Analyze expiring stock batches and recommend supplier return actions.");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [lastOutput, setLastOutput] = useState<string>("");

  async function load() {
    const res = await fetch("/api/v1/ai/control");
    const json = await res.json();
    if (json.ok) setData(json.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function runAgent(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/v1/ai/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "RUN_AGENT", agentKey, purpose: prompt.slice(0, 60), prompt }),
    });
    const json = await res.json();
    setLastOutput(JSON.stringify(json.data?.response ?? json, null, 2));
    setMsg({
      text: json.ok ? `Executed via Policy Gateway (trace: ${json.request_id}).` : json.data?.reason || json.message,
      ok: json.ok,
    });
    load();
  }

  async function toggleKill(key: string, current: boolean) {
    const res = await fetch("/api/v1/ai/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TOGGLE_AGENT_KILL", agentKey: key, killSwitch: !current }),
    });
    const json = await res.json();
    setMsg({ text: json.ok ? `Kill switch toggled for ${key}.` : json.message, ok: json.ok });
    if (json.ok) load();
  }

  async function decideApproval(approvalId: string, decision: "APPROVED" | "REJECTED") {
    const reason = window.prompt(`Decision reason for ${decision}:`) || "Reviewed by authorised human";
    const res = await fetch("/api/v1/ai/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "APPROVAL_DECISION", approvalId, decision, reason }),
    });
    const json = await res.json();
    setMsg({ text: json.ok ? `Approval ${decision}.` : json.message, ok: json.ok });
    if (json.ok) load();
  }

  return (
    <AppShell
      title="AI Control Room & Governance"
      subtitle="10 Governed Agents (Tier 0–4) • Kill switches • Policy gateway • Maker-checker Approval Queue"
    >
      {msg && (
        <div className={`mb-4 rounded-lg border px-4 py-2.5 text-xs font-semibold ${msg.ok ? "bg-emerald-light border-emerald-border text-emerald-brand" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {msg.text}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="Registered Agents" value={data.agents.length} tone="navy" icon={<Bot className="h-5 w-5" />} />
            <KpiCard title="AI Spend vs Budget" value={`${formatInr(data.spentInr)}`} sub={`Cap: ${formatInr(data.tenant.aiMonthlyBudgetInr)}/mo`} tone="emerald" />
            <KpiCard title="Pending Approvals" value={data.approvals.filter((a) => a.status === "PENDING").length} tone="amber" />
            <KpiCard title="Active Kill Switches" value={data.agents.filter((a) => a.killSwitch).length} tone={data.agents.some((a) => a.killSwitch) ? "rose" : "emerald"} />
          </div>

          {/* Live Governed Agent Runner */}
          <div className="glass-3d p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
              <Play className="h-4 w-4 text-emerald-brand" /> Run Policy-Guarded AI Agent (Grounded on Real DB)
            </h2>
            <form onSubmit={runAgent} className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-3">
                <label className="label">Agent</label>
                <select className="input text-xs" value={agentKey} onChange={(e) => setAgentKey(e.target.value)}>
                  {data.agents.map((a) => <option key={a.agentKey} value={a.agentKey}>{a.name}</option>)}
                </select>
              </div>
              <div className="lg:col-span-7">
                <label className="label">Task Prompt (Try &ldquo;approve prescription&rdquo; to verify Tier PROHIBITED block!)</label>
                <input className="input text-xs" value={prompt} onChange={(e) => setPrompt(e.target.value)} required />
              </div>
              <button type="submit" className="lg:col-span-2 btn-primary text-xs py-2.5">Execute</button>
            </form>
            {lastOutput && (
              <pre className="rounded-xl border border-emerald-border bg-emerald-light/60 text-navy p-3.5 text-[11px] overflow-x-auto max-h-56 font-mono shadow-inner">
                {lastOutput}
              </pre>
            )}
          </div>

          {/* Approval Queue */}
          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy flex items-center gap-2 mb-3">
              <ShieldAlert className="h-4 w-4 text-gold-dark" /> Human-in-the-Loop Approval Queue (Maker-Checker)
            </h2>
            <div className="space-y-3">
              {data.approvals.map((ap) => (
                <div key={ap.id} className="rounded-lg border p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded">{ap.requestType}</span>
                      <StatusBadge status={ap.status} />
                    </div>
                    <div className="font-bold text-navy mt-1">{ap.title}</div>
                    <div className="text-[10px] text-slate-400">{formatDateTime(ap.createdAt)}</div>
                  </div>
                  {ap.status === "PENDING" && (
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => decideApproval(ap.id, "APPROVED")} className="btn-primary py-1.5 px-3 text-[11px]"><CheckCircle2 className="h-3.5 w-3.5" />Approve</button>
                      <button onClick={() => decideApproval(ap.id, "REJECTED")} className="btn-danger py-1.5 px-3 text-[11px]"><XCircle className="h-3.5 w-3.5" />Reject</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Agent Registry & Kill Switches */}
          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3">AI Agent Roster & Autonomy Tiers</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.agents.map((a) => {
                const tier = AUTONOMY_TIERS[a.autonomyTier as keyof typeof AUTONOMY_TIERS];
                return (
                  <div key={a.agentKey} className={`rounded-xl border p-4 text-xs shadow-sm ${a.killSwitch ? "bg-rose-50/80 border-rose-200" : "bg-white/80 border-slate-200/80"}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-navy">{a.name}</div>
                        <div className="text-[10px] font-bold text-emerald-brand mt-0.5">{tier?.label ?? a.autonomyTier} • {a.promptVersion}</div>
                      </div>
                      <button
                        onClick={() => toggleKill(a.agentKey, a.killSwitch)}
                        className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold ${a.killSwitch ? "bg-rose-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-rose-100"}`}
                      >
                        <Power className="h-3 w-3" /> {a.killSwitch ? "KILLED" : "Active"}
                      </button>
                    </div>
                    <p className="mt-2 text-[11px] text-rose-800 bg-rose-50 border border-rose-100 rounded p-2">
                      <strong>Hard Boundary:</strong> {a.forbiddenRules}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
