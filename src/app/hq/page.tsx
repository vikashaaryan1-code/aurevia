"use client";

import React, { useEffect, useState } from "react";
import { Award, Building2, CheckCircle2, Palette, Plus, Store } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface HqData {
  franchises: Array<{
    id: string;
    franchiseCode: string;
    ownerName: string;
    ownerEmail: string;
    territoryName: string;
    territoryPincodes: string;
    operatingFormat: string;
    status: string;
    royaltyPercent: number;
    outlets: Array<{ outletCode: string; status: string; drugLicenceStatus: string }>;
  }>;
  outlets: Array<{
    id: string;
    outletCode: string;
    name: string;
    city: string;
    jurisdictionCode: string;
    status: string;
    drugLicenceStatus: string;
  }>;
  brandAssets?: Array<{
    id: string;
    assetCode: string;
    category: string;
    title: string;
    version: string;
    status: string;
    description?: string;
    usageRules?: string;
    _count?: { acknowledgements: number };
  }>;
  salesByOutlet: Record<string, number>;
}

export default function HqPage() {
  const [data, setData] = useState<HqData | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [form, setForm] = useState({
    ownerName: "",
    ownerEmail: "",
    ownerPhone: "",
    territoryName: "",
    pincodes: "",
    operatingFormat: "FOFO",
    royaltyPercent: 6,
  });
  const [assetForm, setAssetForm] = useState({
    category: "DOCUMENT_TEMPLATE",
    title: "",
    version: "1.0",
    description: "",
    usageRules: "Mandatory Akul Dravin brand colours (#071A24, #087F68, #D5B45A) and disclaimer footer.",
    publish: true,
  });
  const [msg, setMsg] = useState("");
  const [isErr, setIsErr] = useState(false);

  async function load() {
    const res = await fetch("/api/v1/franchise");
    const json = await res.json();
    if (json.ok) setData(json.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function submitApp(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/franchise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "NEW_APPLICATION", ...form }),
    });
    const json = await res.json();
    setIsErr(!json.ok);
    setMsg(json.ok ? `Created franchise application ${json.data.franchiseCode}` : json.message);
    if (json.ok) {
      setShowNew(false);
      load();
    }
  }

  async function submitAsset(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/franchise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "CREATE_BRAND_ASSET", ...assetForm }),
    });
    const json = await res.json();
    setIsErr(!json.ok);
    setMsg(json.ok ? `Brand asset ${json.data.assetCode} created (${json.data.status})!` : json.message);
    if (json.ok) {
      setShowAssetForm(false);
      setAssetForm((prev) => ({ ...prev, title: "", description: "" }));
      load();
    }
  }

  async function generateRoyalty(franchiseId: string) {
    const res = await fetch("/api/v1/franchise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "GENERATE_ROYALTY", franchiseId, periodMonth: new Date().toISOString().slice(0, 7) }),
    });
    const json = await res.json();
    setIsErr(!json.ok);
    setMsg(json.ok ? `Generated draft royalty statement: ${formatInr(json.data.netPayableInr)}` : json.message);
  }

  async function activateFranchise(franchiseId: string) {
    const res = await fetch("/api/v1/franchise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "ACTIVATE_FRANCHISE", franchiseId }),
    });
    const json = await res.json();
    setIsErr(!json.ok);
    setMsg(json.ok ? "Franchise agreement activated!" : json.message);
    if (json.ok) load();
  }

  const totalSales = data ? Object.values(data.salesByOutlet).reduce((a, b) => a + b, 0) : 0;

  return (
    <AppShell
      title="Brand / HQ Franchise Command"
      subtitle="Franchise lifecycle • Territory conflict checks • Brand asset kit • Royalty ledger"
      actions={
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setShowAssetForm(!showAssetForm)} className="btn-secondary py-2 text-xs">
            <Palette className="h-3.5 w-3.5" /> Add Brand Asset
          </button>
          <button onClick={() => setShowNew(!showNew)} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" /> New Franchise Application
          </button>
        </div>
      }
    >
      {msg && (
        <div
          className={`mb-4 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            isErr ? "bg-rose-50 border-rose-200 text-rose-800" : "bg-emerald-light border-emerald-border text-emerald-brand"
          }`}
        >
          {msg}
        </div>
      )}

      {showNew && (
        <form onSubmit={submitApp} className="glass-3d p-5 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div><label className="label">Owner Name</label><input className="input text-xs" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} required /></div>
          <div><label className="label">Email</label><input type="email" className="input text-xs" value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} required /></div>
          <div><label className="label">Phone</label><input className="input text-xs" value={form.ownerPhone} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} required /></div>
          <div><label className="label">Territory</label><input className="input text-xs" value={form.territoryName} onChange={(e) => setForm({ ...form, territoryName: e.target.value })} required placeholder="Gaya Town" /></div>
          <div><label className="label">Pincodes (comma sep)</label><input className="input text-xs" value={form.pincodes} onChange={(e) => setForm({ ...form, pincodes: e.target.value })} placeholder="823001, 823002" /></div>
          <div>
            <label className="label">Format</label>
            <select className="input text-xs" value={form.operatingFormat} onChange={(e) => setForm({ ...form, operatingFormat: e.target.value })}>
              {["COCO", "FOFO", "FOCO", "COFO"].map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div><label className="label">Royalty %</label><input type="number" step="0.5" className="input text-xs" value={form.royaltyPercent} onChange={(e) => setForm({ ...form, royaltyPercent: Number(e.target.value) })} /></div>
          <button type="submit" className="btn-primary text-xs py-2.5">Create Application</button>
        </form>
      )}

      {showAssetForm && (
        <form onSubmit={submitAsset} className="glass-3d p-5 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="label">Category</label>
            <select className="input text-xs" value={assetForm.category} onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value })}>
              {["LOGO", "PACKAGING", "SIGNAGE", "UNIFORM", "SOCIAL_TEMPLATE", "DOCUMENT_TEMPLATE"].map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
            </select>
          </div>
          <div><label className="label">Asset Title</label><input className="input text-xs" value={assetForm.title} onChange={(e) => setAssetForm({ ...assetForm, title: e.target.value })} placeholder="Q1 Storefront Fascia Banner" required /></div>
          <div><label className="label">Version</label><input className="input text-xs font-mono" value={assetForm.version} onChange={(e) => setAssetForm({ ...assetForm, version: e.target.value })} required /></div>
          <button type="submit" className="btn-gold text-xs py-2.5">Save Brand Asset</button>
          <div className="sm:col-span-2"><label className="label">Description</label><input className="input text-xs" value={assetForm.description} onChange={(e) => setAssetForm({ ...assetForm, description: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Usage Rules</label><input className="input text-xs" value={assetForm.usageRules} onChange={(e) => setAssetForm({ ...assetForm, usageRules: e.target.value })} /></div>
        </form>
      )}

      {data && (
        <div className="space-y-6">
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="Franchise Agreements" value={data.franchises.length} sub={`${data.franchises.filter((f) => f.status === "ACTIVE").length} active`} tone="navy" icon={<Award className="h-5 w-5" />} />
            <KpiCard title="Network Outlets" value={data.outlets.length} sub={`${data.outlets.filter((o) => o.drugLicenceStatus === "VERIFIED").length} licence verified`} tone="emerald" icon={<Store className="h-5 w-5" />} />
            <KpiCard title="Brand Assets" value={data.brandAssets?.length ?? 0} sub="Version-controlled HQ library" tone="amber" icon={<Palette className="h-5 w-5" />} />
            <KpiCard title="Persisted Network Sales" value={formatInr(totalSales)} sub="Live ledger credits" tone="emerald" icon={<CheckCircle2 className="h-5 w-5" />} />
          </div>

          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3 flex items-center gap-2"><Building2 className="h-4 w-4 text-emerald-brand" /> Franchise Agreements & Applications</h2>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Code / Owner</th>
                    <th className="th">Territory / Format</th>
                    <th className="th">Royalty</th>
                    <th className="th">Status</th>
                    <th className="th">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.franchises.map((fr) => (
                    <tr key={fr.id}>
                      <td className="td text-xs">
                        <div className="font-mono font-bold text-navy">{fr.franchiseCode}</div>
                        <div>{fr.ownerName}</div>
                      </td>
                      <td className="td text-xs">{fr.territoryName}<div className="text-[10px] text-slate-400">{fr.operatingFormat} • {fr.territoryPincodes}</div></td>
                      <td className="td text-xs font-bold">{fr.royaltyPercent}%</td>
                      <td className="td"><StatusBadge status={fr.status} /></td>
                      <td className="td">
                        <div className="flex flex-wrap gap-1.5">
                          {fr.status !== "ACTIVE" && (
                            <button onClick={() => activateFranchise(fr.id)} className="btn-primary py-1 px-2.5 text-[10px]">Activate</button>
                          )}
                          {fr.outlets.length > 0 && (
                            <button onClick={() => generateRoyalty(fr.id)} className="btn-secondary py-1 px-2.5 text-[10px]">Gen Royalty</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-3d p-5">
              <h2 className="text-sm font-extrabold text-navy mb-3">Outlet Network Directory & Live Sales</h2>
              <div className="table-wrap">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">Outlet</th>
                      <th className="th">State</th>
                      <th className="th">Licence</th>
                      <th className="th text-right">Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.outlets.map((o) => (
                      <tr key={o.id}>
                        <td className="td text-xs font-bold text-navy">{o.name}<div className="font-mono text-[10px] text-slate-500">{o.outletCode}</div></td>
                        <td className="td text-xs">{o.jurisdictionCode} • {o.city}</td>
                        <td className="td"><StatusBadge status={o.drugLicenceStatus} /></td>
                        <td className="td text-right text-xs font-bold text-emerald-brand">{formatInr(data.salesByOutlet[o.id] ?? 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="glass-3d p-5">
              <h2 className="text-sm font-extrabold text-navy mb-3 flex items-center gap-2"><Palette className="h-4 w-4 text-gold-dark" /> Brand Asset Kit</h2>
              <div className="space-y-2.5">
                {(data.brandAssets ?? []).map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-200 bg-white/80 p-3 text-xs flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-navy">{a.assetCode}</span>
                        <span className="text-[10px] font-bold uppercase text-emerald-brand">{a.category.replace(/_/g, " ")}</span>
                        <span className="text-[10px] text-slate-500">v{a.version}</span>
                      </div>
                      <div className="font-bold text-navy mt-0.5">{a.title}</div>
                      {a.usageRules && <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{a.usageRules}</p>}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <StatusBadge status={a.status} />
                      <span className="text-[10px] text-slate-400">{a._count?.acknowledgements ?? 0} ack(s)</span>
                    </div>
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
