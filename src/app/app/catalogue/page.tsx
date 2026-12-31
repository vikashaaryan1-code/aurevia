"use client";

import React, { useEffect, useState } from "react";
import { Plus, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface Prod {
  id: string;
  sku: string;
  name: string;
  genericComposition: string;
  manufacturer: string;
  mrp: number;
  sellingPrice: number;
  gstPercent: number;
  drugSchedule: string;
  prescriptionReq: boolean;
  approvalStatus: string;
  availableQty: number;
  category: { name: string };
}

export default function CataloguePage() {
  const [products, setProducts] = useState<Prod[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [showForm, setShowForm] = useState(false);
  const [showCsv, setShowCsv] = useState(false);
  const [csvText, setCsvText] = useState("sku,name,genericComposition,manufacturer,categorySlug,packSize,mrp,sellingPrice,gstPercent,drugSchedule\nMK-CSV-001,Zincovit Tablet,Multivitamin + Zinc,Apex Labs,vitamins-wellness,Strip of 15,110,98,12,OTC");
  const [csvPreview, setCsvPreview] = useState<{ total: number; validCount: number; invalidCount: number; rows: Array<{ rowNum: number; sku: string; name: string; valid: boolean; errors: string[] }> } | null>(null);
  const [form, setForm] = useState({ sku: "", name: "", genericComposition: "", manufacturer: "", categoryId: "", packSize: "Strip of 10", mrp: 100, sellingPrice: 90, drugSchedule: "OTC", gstPercent: 12 });
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/v1/catalogue/products");
    const data = await res.json();
    if (data.ok) {
      setProducts(data.data.products);
      setCategories(data.data.categories);
      if (!form.categoryId && data.data.categories[0]) {
        setForm((f) => ({ ...f, categoryId: data.data.categories[0].id }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/catalogue/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        mrp: Number(form.mrp),
        sellingPrice: Number(form.sellingPrice),
        gstPercent: Number(form.gstPercent),
        prescriptionReq: ["RX", "H", "H1", "X"].includes(form.drugSchedule),
      }),
    });
    const data = await res.json();
    if (!data.ok) setMsg(data.message);
    else {
      setMsg(`Product ${data.data.sku} saved (status: ${data.data.approvalStatus}).`);
      setShowForm(false);
      load();
    }
  }

  async function setStatus(id: string, approvalStatus: string) {
    const reason = window.prompt(`Reason for setting status to ${approvalStatus}:`) || "Admin review";
    const res = await fetch(`/api/v1/catalogue/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvalStatus, reason }),
    });
    const data = await res.json();
    if (!data.ok) setMsg(data.message);
    else load();
  }

  return (
    <AppShell
      title="Product Master & Catalogue"
      subtitle="Tenant-scoped SKUs • Drug schedule flags • Approval & recall controls"
      actions={
        <div className="flex gap-2">
          <button onClick={() => setShowCsv(!showCsv)} className="btn-secondary py-2 text-xs">
            CSV Import
          </button>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      }
    >
      {msg && <div className="mb-4 rounded-lg bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-semibold text-emerald-brand">{msg}</div>}

      {showCsv && (
        <div className="glass-3d p-5 mb-5 space-y-3">
          <div className="text-sm font-extrabold text-navy">Bulk Product CSV Import (Dry-Run Preview + Rollback Guard)</div>
          <textarea className="input font-mono text-[11px]" rows={4} value={csvText} onChange={(e) => setCsvText(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                const res = await fetch("/api/v1/catalogue/import", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ csv: csvText, dryRun: true }),
                });
                const j = await res.json();
                if (j.ok) setCsvPreview(j.data);
                else setMsg(j.message);
              }}
              className="btn-secondary text-xs py-1.5"
            >
              Preview & Validate
            </button>
            {csvPreview && csvPreview.invalidCount === 0 && (
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch("/api/v1/catalogue/import", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ csv: csvText, dryRun: false }),
                  });
                  const j = await res.json();
                  setMsg(j.ok ? `Imported ${j.data.importedCount} product(s)!` : j.message);
                  if (j.ok) {
                    setShowCsv(false);
                    setCsvPreview(null);
                    load();
                  }
                }}
                className="btn-primary text-xs py-1.5"
              >
                Commit {csvPreview.validCount} Valid Row(s)
              </button>
            )}
          </div>
          {csvPreview && (
            <div className="text-xs space-y-1 bg-slate-50 border rounded-lg p-3">
              <div className="font-bold">Total: {csvPreview.total} • Valid: {csvPreview.validCount} • Errors: {csvPreview.invalidCount}</div>
              {csvPreview.rows.map((r) => (
                <div key={r.rowNum} className={r.valid ? "text-emerald-brand" : "text-rose-700"}>
                  Row {r.rowNum} ({r.sku || "—"}): {r.valid ? "OK" : r.errors.join("; ")}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showForm && (
        <form onSubmit={createProduct} className="glass-3d p-5 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div><label className="label">SKU</label><input className="input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required /></div>
          <div><label className="label">Product Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="label">Generic Composition</label><input className="input" value={form.genericComposition} onChange={(e) => setForm({ ...form, genericComposition: e.target.value })} required /></div>
          <div><label className="label">Manufacturer</label><input className="input" value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} required /></div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Drug Schedule</label>
            <select className="input" value={form.drugSchedule} onChange={(e) => setForm({ ...form, drugSchedule: e.target.value })}>
              {["OTC", "FMCG", "RX", "H", "H1", "X"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div><label className="label">MRP (₹)</label><input type="number" step="0.01" className="input" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: Number(e.target.value) })} required /></div>
          <div><label className="label">Selling Price (₹)</label><input type="number" step="0.01" className="input" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} required /></div>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-xs">Cancel</button>
            <button type="submit" className="btn-primary text-xs">Save Product</button>
          </div>
        </form>
      )}

      <div className="table-wrap">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">SKU / Name</th>
              <th className="th">Schedule</th>
              <th className="th">MRP / Sale</th>
              <th className="th">Stock</th>
              <th className="th">Status</th>
              <th className="th">Controls</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td className="td">
                  <div className="text-xs font-extrabold text-navy">{p.name}</div>
                  <div className="text-[11px] text-slate-500">{p.sku} • {p.genericComposition}</div>
                </td>
                <td className="td">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${p.prescriptionReq ? "bg-rose-50 text-rose-700 border-rose-200" : "bg-emerald-light text-emerald-brand border-emerald-border"}`}>
                    {p.drugSchedule}{p.prescriptionReq ? " (Rx)" : ""}
                  </span>
                </td>
                <td className="td text-xs">
                  <span className="font-bold">{formatInr(p.sellingPrice)}</span>
                  <span className="text-slate-400 line-through ml-1">{formatInr(p.mrp)}</span>
                  <div className="text-[10px] text-slate-400">GST {p.gstPercent}%</div>
                </td>
                <td className="td font-bold text-xs">{p.availableQty}</td>
                <td className="td"><StatusBadge status={p.approvalStatus} /></td>
                <td className="td">
                  <div className="flex gap-1.5">
                    {p.approvalStatus !== "APPROVED" && (
                      <button onClick={() => setStatus(p.id, "APPROVED")} className="text-[10px] font-bold px-2 py-1 rounded bg-emerald-light text-emerald-brand">
                        Approve
                      </button>
                    )}
                    {p.approvalStatus === "APPROVED" && (
                      <button onClick={() => setStatus(p.id, "RECALLED")} className="text-[10px] font-bold px-2 py-1 rounded bg-rose-50 text-rose-700 inline-flex items-center gap-1">
                        <ShieldAlert className="h-3 w-3" /> Recall
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
