"use client";

import React, { useEffect, useState } from "react";
import { PackageCheck, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatDate, formatInr } from "@/lib/constants";

interface PO {
  id: string;
  poNumber: string;
  status: string;
  supplierInvoice?: string;
  totalAmount: number;
  createdAt: string;
  supplier: { name: string; code: string };
  outlet: { name: string; outletCode: string };
  items: Array<{ id: string; orderedQty: number; receivedQty: number; unitCost: number; product: { name: string; sku: string } }>;
}

export default function PurchasesPage() {
  const [data, setData] = useState<{ suppliers: Array<{ id: string; name: string; code: string; drugLicenceNo?: string; fillRatePct: number }>; purchaseOrders: PO[]; products: Array<{ id: string; name: string; sku: string; sellingPrice: number }>; outlets: Array<{ id: string; name: string; outletCode: string }> } | null>(null);
  const [msg, setMsg] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [poForm, setPoForm] = useState({ supplierId: "", outletId: "", productId: "", qty: 50, unitCost: 25 });

  async function load() {
    const res = await fetch("/api/v1/purchases");
    const json = await res.json();
    if (json.ok) {
      setData(json.data);
      if (!poForm.supplierId && json.data.suppliers[0]) {
        setPoForm((p) => ({
          ...p,
          supplierId: json.data.suppliers[0].id,
          outletId: json.data.outlets[0]?.id || "",
          productId: json.data.products[0]?.id || "",
        }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createPo(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/purchases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplierId: poForm.supplierId,
        outletId: poForm.outletId,
        items: [{ productId: poForm.productId, orderedQty: Number(poForm.qty), unitCost: Number(poForm.unitCost) }],
      }),
    });
    const json = await res.json();
    setMsg(json.ok ? `Created PO ${json.data.poNumber}` : json.message);
    if (json.ok) {
      setShowCreate(false);
      load();
    }
  }

  async function receiveGrn(po: PO) {
    const invoice = window.prompt("Supplier Invoice Number:", `SUP-INV-${Date.now().toString().slice(-4)}`);
    if (!invoice) return;
    const expiry = window.prompt("Batch Expiry Date (YYYY-MM-DD):", "2028-06-30");
    if (!expiry) return;
    const batchPrefix = `GRN${Date.now().toString().slice(-4)}`;
    const res = await fetch(`/api/v1/purchases/${po.id}/receive`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplierInvoice: invoice,
        lines: po.items.map((it, idx) => ({
          itemId: it.id,
          receivedQty: it.orderedQty,
          batchNumber: `${batchPrefix}-${idx + 1}`,
          expiryDate: expiry,
          unitCost: it.unitCost,
        })),
      }),
    });
    const json = await res.json();
    setMsg(json.ok ? `GRN posted atomically for ${po.poNumber}! Check Inventory Ledger.` : json.message);
    if (json.ok) load();
  }

  return (
    <AppShell
      title="Suppliers, Purchase Orders & GRN Receiving"
      subtitle="GRN updates StockBatch + immutable StockLedger atomically; expired goods auto-quarantine"
      actions={
        <button onClick={() => setShowCreate(!showCreate)} className="btn-primary py-2 text-xs">
          <Plus className="h-4 w-4" /> Create PO
        </button>
      }
    >
      {msg && <div className="mb-4 rounded-lg bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-semibold text-emerald-brand">{msg}</div>}

      {showCreate && data && (
        <form onSubmit={createPo} className="glass-3d p-5 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="label">Supplier</label>
            <select className="input text-xs" value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}>
              {data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Outlet</label>
            <select className="input text-xs" value={poForm.outletId} onChange={(e) => setPoForm({ ...poForm, outletId: e.target.value })}>
              {data.outlets.map((o) => <option key={o.id} value={o.id}>{o.outletCode}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Product</label>
            <select className="input text-xs" value={poForm.productId} onChange={(e) => setPoForm({ ...poForm, productId: e.target.value })}>
              {data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Qty / Unit Cost (₹)</label>
            <div className="flex gap-1.5">
              <input type="number" className="input text-xs" value={poForm.qty} onChange={(e) => setPoForm({ ...poForm, qty: Number(e.target.value) })} />
              <input type="number" step="0.01" className="input text-xs" value={poForm.unitCost} onChange={(e) => setPoForm({ ...poForm, unitCost: Number(e.target.value) })} />
            </div>
          </div>
          <button type="submit" className="btn-primary text-xs py-2.5">Issue PO</button>
        </form>
      )}

      {data && (
        <div className="space-y-5">
          <div className="table-wrap">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">PO Number</th>
                  <th className="th">Supplier / Outlet</th>
                  <th className="th">Line Items</th>
                  <th className="th">Status</th>
                  <th className="th text-right">Amount</th>
                  <th className="th">GRN Action</th>
                </tr>
              </thead>
              <tbody>
                {data.purchaseOrders.map((po) => (
                  <tr key={po.id}>
                    <td className="td">
                      <div className="font-mono text-xs font-bold text-navy">{po.poNumber}</div>
                      <div className="text-[10px] text-slate-400">{formatDate(po.createdAt)}</div>
                    </td>
                    <td className="td text-xs">
                      <div className="font-bold">{po.supplier.name}</div>
                      <div className="text-[10px] text-slate-500">{po.outlet.outletCode}</div>
                    </td>
                    <td className="td text-xs">
                      {po.items.map((i) => `${i.product.name} ×${i.orderedQty}`).join(", ")}
                    </td>
                    <td className="td"><StatusBadge status={po.status} /></td>
                    <td className="td text-right font-bold text-xs">{formatInr(po.totalAmount)}</td>
                    <td className="td">
                      {po.status !== "RECEIVED" ? (
                        <button onClick={() => receiveGrn(po)} className="btn-primary py-1.5 px-3 text-[11px]">
                          <PackageCheck className="h-3.5 w-3.5" /> Receive GRN
                        </button>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-500">{po.supplierInvoice}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3">Approved Suppliers</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data.suppliers.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-200/80 bg-white/80 p-3.5 text-xs shadow-sm">
                  <div className="font-extrabold text-navy">{s.name}</div>
                  <div className="text-slate-500 mt-0.5">{s.code} • Licence: {s.drugLicenceNo} • Fill Rate: {s.fillRatePct}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
