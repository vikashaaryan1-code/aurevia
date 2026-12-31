"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Database, ShieldAlert, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

interface SocData {
  summary: {
    open: number;
    investigating: number;
    escalated: number;
    resolved: number;
    authFailures: number;
    aiBlocks: number;
    crossTenantAttempts: number;
    activeSessions: number;
    totalExports: number;
    quarantinedDocs: number;
  };
  events: Array<{
    id: string;
    severity: string;
    category: string;
    message: string;
    status: string;
    assignedTo?: string;
    remediationNote?: string;
    createdAt: string;
  }>;
  latestBackup: { fileName: string; sizeBytes: number; verifiedManifest: boolean; createdAt: string } | null;
  runbook: Array<{ step: number; title: string; detail: string }>;
}

export default function SocPage() {
  const [data, setData] = useState<SocData | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function load() {
    const res = await fetch("/api/v1/soc");
    const json = await res.json();
    if (json.ok) setData(json.data);
    else setErr(json.message || "Admin/Compliance role required.");
  }

  useEffect(() => {
    load();
  }, []);

  async function updateIncident(id: string, status: "INVESTIGATING" | "ESCALATED" | "RESOLVED") {
    const remediationNote =
      status === "RESOLVED"
        ? window.prompt("Enter remediation & verification note:") || "Verified and closed by SOC."
        : `Transitioned to ${status}`;
    const res = await fetch("/api/v1/soc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, remediationNote }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg(`Incident updated to ${status} & audit-logged.`);
      load();
    } else {
      setErr(json.message || "Failed to update incident.");
    }
  }

  return (
    <AppShell
      title="Security Operations Centre (SOC)"
      subtitle="Zero-trust monitoring, AI prompt-injection blocks, backup verification & incident response"
      actions={
        <div className="flex gap-2">
          <Link href="/dms" className="btn-secondary py-2 text-xs">Document Vault</Link>
          <Link href="/audit" className="btn-navy py-2 text-xs">Immutable Audit</Link>
        </div>
      }
    >
      <div className="space-y-6">
        {msg && <div className="rounded-xl bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-bold text-emerald-brand">{msg}</div>}
        {err && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2 text-xs text-rose-800">{err}</div>}

        {data && (
          <>
            <div className="perspective-stage grid grid-cols-2 lg:grid-cols-5 gap-3.5">
              <KpiCard title="Open Incidents" value={data.summary.open} tone={data.summary.open > 0 ? "rose" : "emerald"} icon={<ShieldAlert className="h-4 w-4" />} />
              <KpiCard title="Investigating" value={data.summary.investigating + data.summary.escalated} tone="amber" icon={<AlertTriangle className="h-4 w-4" />} />
              <KpiCard title="Auth Failures" value={data.summary.authFailures} tone="navy" />
              <KpiCard title="AI / Injection Blocks" value={data.summary.aiBlocks} tone="navy" />
              <KpiCard title="Active Sessions" value={data.summary.activeSessions} sub={`${data.summary.totalExports} exports logged`} tone="emerald" icon={<ShieldCheck className="h-4 w-4" />} />
            </div>

            {/* Backup & Continuity Card */}
            <div className="glass-3d p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <Database className="h-6 w-6 text-emerald-brand" />
                <div>
                  <div className="font-extrabold text-navy text-sm">Backup &amp; Disaster Recovery Verification</div>
                  {data.latestBackup ? (
                    <div className="text-slate-600">
                      Latest: <code className="font-mono font-bold">{data.latestBackup.fileName}</code> ({Math.round(data.latestBackup.sizeBytes / 1024)} KB) • {formatDateTime(data.latestBackup.createdAt)}
                    </div>
                  ) : (
                    <div className="text-amber-800">No local backup file found yet. Run <code className="font-mono">npm run backup</code> to generate SHA-256 verified snapshot.</div>
                  )}
                </div>
              </div>
              <StatusBadge status={data.latestBackup?.verifiedManifest ? "VERIFIED" : "PENDING"} label={data.latestBackup?.verifiedManifest ? "SHA-256 MANIFEST OK" : "RUN BACKUP CHECK"} />
            </div>

            {/* Incident Response Table */}
            <div className="glass-3d p-5">
              <h2 className="text-sm font-extrabold text-navy mb-3">Security Incidents &amp; Investigation Queue</h2>
              <div className="table-wrap">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <th className="th">Time &amp; Severity</th>
                      <th className="th">Category &amp; Message</th>
                      <th className="th">Status</th>
                      <th className="th">Assigned / Note</th>
                      <th className="th">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.events.length === 0 ? (
                      <tr><td colSpan={5} className="td text-center text-slate-500 py-6">Zero security incidents recorded.</td></tr>
                    ) : (
                      data.events.map((ev) => (
                        <tr key={ev.id}>
                          <td className="td whitespace-nowrap">
                            <StatusBadge status={ev.severity} />
                            <div className="text-[10px] text-slate-400 mt-1">{formatDateTime(ev.createdAt)}</div>
                          </td>
                          <td className="td max-w-md">
                            <div className="font-mono font-bold text-navy">{ev.category}</div>
                            <div className="text-slate-600">{ev.message}</div>
                          </td>
                          <td className="td"><StatusBadge status={ev.status} /></td>
                          <td className="td text-[11px] text-slate-600">
                            <div>{ev.assignedTo || "Unassigned"}</div>
                            {ev.remediationNote && <div className="text-slate-400">{ev.remediationNote}</div>}
                          </td>
                          <td className="td">
                            <div className="flex flex-wrap gap-1.5">
                              {ev.status !== "INVESTIGATING" && ev.status !== "RESOLVED" && (
                                <button onClick={() => updateIncident(ev.id, "INVESTIGATING")} className="btn-secondary py-1 px-2 text-[10px]">Investigate</button>
                              )}
                              {ev.status !== "RESOLVED" && (
                                <button onClick={() => updateIncident(ev.id, "RESOLVED")} className="btn-primary py-1 px-2 text-[10px]">
                                  <CheckCircle2 className="h-3 w-3" /> Resolve
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Incident Response Runbook */}
            <div className="glass-3d p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-navy">Documented Incident Response &amp; Breach Procedure</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {data.runbook.map((r) => (
                  <div key={r.step} className="rounded-xl border border-slate-200 bg-white/80 p-3.5 space-y-1">
                    <div className="font-extrabold text-emerald-brand">Step {r.step}: {r.title}</div>
                    <p className="text-slate-600 leading-relaxed">{r.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
