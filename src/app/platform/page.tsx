"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bot, Globe, Plus, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface PlatformData {
  stats: { totalTenants: number; activeOutlets: number; pendingLicences: number; openApprovals: number; openSecurityEvents: number; totalCreditsInr: number; totalDebitsInr: number };
  tenants: Array<{ id: string; brandCode: string; name: string; slug: string; status: string; licenseVerified: boolean; plan: { name: string; monthlyPriceInr: number }; _count: { outlets: number; orders: number; products: number } }>;
  plans: Array<{ id: string; code: string; name: string; monthlyPriceInr: number; maxOutlets: number; maxUsers: number; aiMonthlyCredits: number }>;
  securityEvents: Array<{ id: string; severity: string; category: string; message: string }>;
}

interface ReadinessData {
  appMode: string;
  readyForProduction: boolean;
  integrations: Array<{ name: string; configured: boolean; mode: string }>;
  gates: Array<{ id: string; label: string; passed: boolean }>;
  masterMatrix?: Array<{ area: string; status: string; note: string }>;
}

export default function PlatformPage() {
  const [data, setData] = useState<PlatformData | null>(null);
  const [readiness, setReadiness] = useState<ReadinessData | null>(null);
  const [msg, setMsg] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name: "", legalName: "", planId: "" });

  async function load() {
    const res = await fetch("/api/v1/platform");
    const json = await res.json();
    if (json.ok) {
      setData(json.data);
      if (!form.planId && json.data.plans[0]) setForm((f) => ({ ...f, planId: json.data.plans[0].id }));
      fetch("/api/v1/platform/readiness").then((r) => (r.ok ? r.json() : null)).then((rj) => rj?.ok && setReadiness(rj.data)).catch(() => {});
    } else {
      setMsg(json.message || "Sign in as Platform Super Admin or Finance.");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createTenant(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/platform", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "CREATE_TENANT", ...form }),
    });
    const json = await res.json();
    setMsg(json.ok ? `Created tenant ${json.data.brandCode} in restricted SETUP state.` : json.message);
    if (json.ok) {
      setShowNew(false);
      load();
    }
  }

  async function toggleStatus(tenantId: string, status: string) {
    const res = await fetch("/api/v1/platform", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "UPDATE_TENANT_STATUS", tenantId, status }),
    });
    const json = await res.json();
    setMsg(json.ok ? `Tenant status set to ${status}.` : json.message);
    if (json.ok) load();
  }

  return (
    <AppShell
      title="Platform Master Control Tower"
      subtitle="Global multi-tenant SaaS monitoring, entitlements, finance & security alerts"
      actions={
        <div className="flex gap-2">
          <Link href="/platform/ai-control" className="btn-navy py-2 text-xs"><Bot className="h-3.5 w-3.5" /> AI Control</Link>
          <button onClick={() => setShowNew(!showNew)} className="btn-primary py-2 text-xs"><Plus className="h-4 w-4" /> New Tenant</button>
        </div>
      }
    >
      {msg && <div className="mb-4 rounded-lg bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-semibold text-emerald-brand">{msg}</div>}

      {showNew && data && (
        <form onSubmit={createTenant} className="card p-5 mb-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div><label className="label">Brand Name</label><input className="input text-xs" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="label">Legal Entity</label><input className="input text-xs" value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} required /></div>
          <div>
            <label className="label">SaaS Plan</label>
            <select className="input text-xs" value={form.planId} onChange={(e) => setForm({ ...form, planId: e.target.value })}>
              {data.plans.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatInr(p.monthlyPriceInr)}/mo)</option>)}
            </select>
          </div>
          <button type="submit" className="btn-primary text-xs py-2.5">Create in SETUP</button>
        </form>
      )}

      {data && (
        <div className="space-y-6">
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="Total Tenants" value={data.stats.totalTenants} tone="navy" icon={<Globe className="h-5 w-5" />} />
            <KpiCard title="Active Outlets" value={data.stats.activeOutlets} sub={`${data.stats.pendingLicences} pending licence`} tone="emerald" />
            <KpiCard title="Global Ledger Credits" value={formatInr(data.stats.totalCreditsInr)} tone="emerald" />
            <KpiCard title="Approvals / Security" value={`${data.stats.openApprovals} / ${data.stats.openSecurityEvents}`} tone={data.stats.openSecurityEvents > 0 ? "rose" : "amber"} icon={<ShieldAlert className="h-5 w-5" />} />
          </div>

          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3">Tenant Directory (Multi-Tenant Isolation)</h2>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Brand Code / Tenant</th>
                    <th className="th">Plan</th>
                    <th className="th">Outlets / Orders / SKUs</th>
                    <th className="th">Status</th>
                    <th className="th">Lifecycle</th>
                  </tr>
                </thead>
                <tbody>
                  {data.tenants.map((t) => (
                    <tr key={t.id}>
                      <td className="td text-xs">
                        <div className="font-mono font-bold text-emerald-brand">{t.brandCode}</div>
                        <div className="font-extrabold text-navy">{t.name}</div>
                      </td>
                      <td className="td text-xs">{t.plan.name}<div className="text-[10px] text-slate-400">{formatInr(t.plan.monthlyPriceInr)}/mo</div></td>
                      <td className="td text-xs">{t._count.outlets} / {t._count.orders} / {t._count.products}</td>
                      <td className="td"><StatusBadge status={t.status} /></td>
                      <td className="td">
                        <div className="flex gap-1.5">
                          {t.status !== "ACTIVE" && <button onClick={() => toggleStatus(t.id, "ACTIVE")} className="text-[10px] font-bold px-2 py-1 rounded bg-emerald-light text-emerald-brand">Activate</button>}
                          {t.status === "ACTIVE" && <button onClick={() => toggleStatus(t.id, "SUSPENDED")} className="text-[10px] font-bold px-2 py-1 rounded bg-rose-50 text-rose-700">Suspend</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {readiness && (
            <div className="glass-3d p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-navy">Production Readiness & Integration Status ({readiness.appMode})</h2>
                <StatusBadge
                  status={readiness.readyForProduction ? "ACTIVE" : "PENDING"}
                  label={readiness.readyForProduction ? "PROD READY" : "PILOT / ACTION NEEDED"}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1.5">
                  <div className="label">Release Gates</div>
                  {readiness.gates.map((g) => (
                    <div key={g.id} className="flex items-center justify-between rounded border px-3 py-1.5 bg-slate-50">
                      <span>{g.label}</span>
                      <StatusBadge status={g.passed ? "VERIFIED" : "REVIEW_REQUIRED"} label={g.passed ? "PASS" : "CHECK"} />
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="label">External Integrations (Secrets Hidden)</div>
                  {readiness.integrations.map((i) => (
                    <div key={i.name} className="flex items-center justify-between rounded border px-3 py-1.5 bg-slate-50">
                      <span><strong>{i.name}</strong> <span className="text-slate-400">({i.mode})</span></span>
                      <StatusBadge status={i.configured ? "ACTIVE" : "DRAFT"} label={i.configured ? "CONFIGURED" : "OPTIONAL"} />
                    </div>
                  ))}
                </div>
              </div>
              {readiness.masterMatrix && (
                <div className="pt-2 space-y-2">
                  <div className="label">Master Production Readiness Matrix</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                    {readiness.masterMatrix.map((m) => (
                      <div key={m.area} className="rounded-xl border border-slate-200 bg-white/85 p-3 flex items-start justify-between gap-2">
                        <div>
                          <div className="font-extrabold text-navy">{m.area}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{m.note}</div>
                        </div>
                        <StatusBadge
                          status={m.status === "READY" ? "VERIFIED" : m.status === "BLOCKED" || m.status === "EXPIRED" ? "CRITICAL" : "PENDING"}
                          label={m.status.replace(/_/g, " ")}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3">SaaS Commercial Plans & Entitlements (Indicative Blueprint §13)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.plans.map((p) => (
                <div key={p.id} className="rounded-xl border border-slate-200/80 p-4 bg-white/80 shadow-sm">
                  <div className="text-xs font-extrabold text-navy">{p.name}</div>
                  <div className="text-xl font-extrabold text-emerald-brand mt-1">{formatInr(p.monthlyPriceInr)}<span className="text-xs font-normal text-slate-500">/mo</span></div>
                  <div className="text-[11px] text-slate-600 mt-1.5">Up to {p.maxOutlets} outlets • {p.maxUsers} users • {p.aiMonthlyCredits.toLocaleString()} AI credits</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
