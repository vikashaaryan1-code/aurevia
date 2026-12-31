"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Plus, Printer, Receipt, RotateCcw, Search, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PartnerLogoBadge, useCoBrand } from "@/components/CoBrandProvider";
import { BrandLogo, StatusBadge } from "@/components/ui";
import { formatDateTime, formatInr } from "@/lib/constants";
import { computeGstInvoice } from "@/lib/tax-engine";

interface Prod {
  id: string;
  sku: string;
  barcode?: string;
  name: string;
  genericComposition: string;
  mrp: number;
  sellingPrice: number;
  gstPercent: number;
  drugSchedule: string;
  prescriptionReq: boolean;
  availableQty: number;
}

interface Sale {
  id: string;
  invoiceNumber: string;
  customerName: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string;
  items: Array<{
    productName: string;
    batchNumber: string;
    hsnCode?: string;
    gstPercent?: number;
    quantity: number;
    unitPrice?: number;
    lineTotal: number;
  }>;
}

export default function PosPage() {
  const { config } = useCoBrand();
  const [products, setProducts] = useState<Prod[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [outlets, setOutlets] = useState<Array<{ id: string; name: string; outletCode: string }>>([]);
  const [selectedOutletId, setSelectedOutletId] = useState("");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Array<{ prod: Prod; qty: number }>>([]);
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI" | "CARD">("CASH");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [partySlab, setPartySlab] = useState<"RETAIL" | "A" | "B" | "C" | "W">("RETAIL");
  const [receiptFormat, setReceiptFormat] = useState<"A4" | "80MM" | "58MM">("A4");
  const [placeOfSupply, setPlaceOfSupply] = useState<"10" | "27">("10");
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const [busy, setBusy] = useState(false);

  async function loadAll() {
    const [pr, sr, dr] = await Promise.all([
      fetch(`/api/v1/catalogue/products?q=${encodeURIComponent(query)}`).then((r) => r.json()),
      fetch("/api/v1/pos/sales").then((r) => r.json()),
      fetch("/api/v1/dashboard").then((r) => r.json()).catch(() => ({ ok: false })),
    ]);
    if (pr.ok) setProducts(pr.data.products);
    if (sr.ok) setSales(sr.data);
    if (dr.ok && Array.isArray(dr.data?.outlets)) {
      setOutlets(dr.data.outlets);
      if (!selectedOutletId && dr.data.outlets[0]?.id) {
        setSelectedOutletId(dr.data.outlets[0].id);
      }
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addItem(prod: Prod) {
    if (prod.availableQty <= 0) return;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.prod.id === prod.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(next[idx].qty + 1, prod.availableQty) };
        return next;
      }
      return [...prev, { prod, qty: 1 }];
    });
  }

  const subtotal = cart.reduce((s, c) => s + c.prod.sellingPrice * c.qty, 0);
  const disc = (subtotal * discountPercent) / 100;
  // Matches backend post-discount taxable GST calculation
  const tax = cart.reduce((s, c) => {
    const lineSub = c.prod.sellingPrice * c.qty;
    const lineDisc = (lineSub * discountPercent) / 100;
    return s + ((lineSub - lineDisc) * c.prod.gstPercent) / 100;
  }, 0);
  const total = subtotal - disc + tax;

  async function completeSale() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/v1/pos/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idempotencyKey: `pos-${Date.now()}`,
        ...(selectedOutletId ? { outletId: selectedOutletId } : {}),
        customerName,
        paymentMethod,
        discountPercent,
        items: cart.map((c) => ({ productId: c.prod.id, quantity: c.qty })),
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      setError(data.error?.message || data.message || "Billing failed.");
    } else {
      setReceipt(data.data.sale);
      setCart([]);
      setDiscountPercent(0);
      setPartySlab("RETAIL");
      loadAll();
    }
    setBusy(false);
  }

  async function voidSale(id: string) {
    const reason = window.prompt("Enter mandatory reversal/return reason:");
    if (!reason || reason.trim().length < 4) return;
    const res = await fetch(`/api/v1/pos/sales/${id}/void`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    const data = await res.json();
    if (!data.ok) alert(data.message);
    else loadAll();
  }

  const filtered = products.filter(
    (p) =>
      !query.trim() ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase()) ||
      (p.barcode || "").includes(query)
  );

  return (
    <AppShell
      title="POS Counter Billing"
      subtitle="Atomic FEFO batch deduction • Discount cap enforced • Immutable Stock & Financial Ledger"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Product picker */}
        <div className="lg:col-span-7 space-y-4 no-print">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="input pl-9"
              placeholder="Scan barcode or search SKU / medicine name..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
            {filtered.map((p) => (
              <button
                key={p.id}
                onClick={() => addItem(p)}
                disabled={p.availableQty <= 0}
                className="card p-3.5 text-left hover:border-emerald-brand transition-colors disabled:opacity-50"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-extrabold text-navy">{p.name}</span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${p.prescriptionReq ? "bg-rose-50 text-rose-700" : "bg-emerald-light text-emerald-brand"}`}>
                    {p.prescriptionReq ? `Rx ${p.drugSchedule}` : p.drugSchedule}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">{p.sku} • Stock: {p.availableQty}</div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-emerald-brand">{formatInr(p.sellingPrice)}</span>
                  <span className="text-[10px] text-slate-400">+{p.gstPercent}% GST</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Cart / Invoice panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-3d p-5 space-y-4 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
                <Receipt className="h-4 w-4 text-emerald-brand" /> Current Bill
              </h2>
              {outlets.length > 0 && (
                <select
                  value={selectedOutletId}
                  onChange={(e) => setSelectedOutletId(e.target.value)}
                  aria-label="Select POS Outlet"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-navy"
                >
                  {outlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} ({o.outletCode})
                    </option>
                  ))}
                </select>
              )}
            </div>
            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800 space-y-1.5">
                <div>{error}</div>
                {error.toLowerCase().includes("pharmacist") && (
                  <div className="flex flex-wrap gap-2 pt-0.5 text-[11px] font-bold">
                    <Link href="/app/prescriptions" className="text-emerald-brand hover:underline">
                      Open Rx Review Queue →
                    </Link>
                    <Link href="/login" className="text-navy hover:underline">
                      Sign in as Registered Pharmacist (pharmacist@makkah.demo) →
                    </Link>
                  </div>
                )}
              </div>
            )}
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">Tap a product or scan barcode to add.</p>
              ) : (
                cart.map((c) => (
                  <div key={c.prod.id} className="flex items-center justify-between gap-2 text-xs border-b pb-2">
                    <div className="min-w-0">
                      <div className="font-bold text-navy truncate">{c.prod.name}</div>
                      <div className="text-[10px] text-slate-500">{formatInr(c.prod.sellingPrice)} each</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setCart((p) => p.map((i) => i.prod.id === c.prod.id ? { ...i, qty: i.qty - 1 } : i).filter((i) => i.qty > 0))} className="h-6 w-6 border rounded flex items-center justify-center">
                        {c.qty === 1 ? <Trash2 className="h-3 w-3 text-rose-500" /> : <Minus className="h-3 w-3" />}
                      </button>
                      <span className="w-5 text-center font-bold">{c.qty}</span>
                      <button onClick={() => addItem(c.prod)} className="h-6 w-6 border rounded flex items-center justify-center"><Plus className="h-3 w-3" /></button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-emerald-border/80 bg-emerald-light/40 p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-emerald-brand">
                <span>Wholesale Party Rate Slab</span>
                <span>{cart.reduce((s, c) => s + c.qty, 0) >= 10 ? "10+1 Free Eligible (Check Scheme)" : "10+1 Scheme @ 10+ qty"}</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {([
                  { id: "RETAIL", label: "Retail", disc: 0 },
                  { id: "A", label: "Party A", disc: 5 },
                  { id: "B", label: "Party B", disc: 8 },
                  { id: "C", label: "Party C", disc: 10 },
                  { id: "W", label: "Whole.", disc: 15 },
                ] as const).map((slab) => (
                  <button
                    key={slab.id}
                    type="button"
                    onClick={() => {
                      setPartySlab(slab.id);
                      setDiscountPercent(slab.disc);
                    }}
                    className={`rounded-lg py-1.5 text-[10px] font-extrabold border transition-colors ${
                      partySlab === slab.id
                        ? "bg-emerald-brand text-white border-emerald-brand"
                        : "bg-white text-navy border-slate-200 hover:border-emerald-brand"
                    }`}
                  >
                    {slab.label} ({slab.disc}%)
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="label">Customer Name</label>
                <input className="input text-xs" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
              </div>
              <div>
                <label className="label">Discount % (Cap checked)</label>
                <input type="number" min={0} max={20} className="input text-xs" value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(["CASH", "UPI", "CARD"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setPaymentMethod(m)}
                  className={`py-2 rounded-lg text-xs font-bold border ${paymentMethod === m ? "bg-navy text-gold-brand border-navy" : "bg-white"}`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="rounded-lg bg-slate-50 p-3 text-xs space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatInr(subtotal)}</span></div>
              {disc > 0 && <div className="flex justify-between text-emerald-brand"><span>Discount ({discountPercent}%)</span><span>-{formatInr(disc)}</span></div>}
              <div className="flex justify-between"><span>GST</span><span>{formatInr(tax)}</span></div>
              <div className="flex justify-between pt-2 border-t text-base font-extrabold text-navy">
                <span>Grand Total</span><span>{formatInr(total)}</span>
              </div>
            </div>

            <button disabled={cart.length === 0 || busy} onClick={completeSale} className="btn-primary w-full py-3">
              {busy ? "Posting Atomic Sale..." : `Complete Sale & Issue Invoice (${formatInr(total)})`}
            </button>
          </div>

          {/* Printable Dual-Logo GST Tax Invoice & Thermal Receipt */}
          {receipt && (() => {
            const taxSummary = computeGstInvoice({
              sellerStateCode: "10",
              placeOfSupplyStateCode: placeOfSupply,
              enableRoundOff: false,
              lines: receipt.items.map((it) => {
                const qty = Math.max(1, it.quantity);
                const unitPrice = it.unitPrice ?? Number((it.lineTotal / qty).toFixed(2));
                return {
                  description: `${it.productName} (${it.batchNumber})`,
                  hsnSacCode: it.hsnCode || "3004",
                  quantity: qty,
                  unitPrice,
                  gstPercent: it.gstPercent ?? 12,
                  taxCategory: "TAXABLE",
                };
              }),
            });

            const formatClass =
              receiptFormat === "58MM"
                ? "print-thermal-58 max-w-[260px] mx-auto font-mono text-[11px]"
                : receiptFormat === "80MM"
                ? "print-thermal-80 max-w-[340px] mx-auto font-mono text-xs"
                : "print-sheet-a4 w-full text-xs";

            return (
              <div className={`glass-3d p-5 border-2 border-[#03265A]/20 bg-white space-y-3 ${formatClass}`}>
                {/* Print Format & Supply Controls */}
                <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex gap-1">
                    {(["A4", "80MM", "58MM"] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setReceiptFormat(fmt)}
                        className={`rounded-lg px-2 py-1 text-[10px] font-bold border ${
                          receiptFormat === fmt ? "bg-[#03265A] text-white border-[#03265A]" : "bg-white text-navy border-slate-200"
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={placeOfSupply}
                      onChange={(e) => setPlaceOfSupply(e.target.value as "10" | "27")}
                      aria-label="Place of Supply"
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-navy"
                    >
                      <option value="10">Intra-State (CGST+SGST)</option>
                      <option value="27">Inter-State (IGST)</option>
                    </select>
                    <button onClick={() => window.print()} className="btn-primary py-1 px-3 text-[11px]">
                      <Printer className="h-3.5 w-3.5" /> Print
                    </button>
                  </div>
                </div>

                {/* Dual-Logo Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <BrandLogo subtitle="TAX INVOICE & RECEIPT" />
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <div className="font-extrabold text-navy">{config.partnerName}</div>
                      <div className="text-[10px] text-slate-500">{config.partnerCity} • DL: {config.partnerLicenceRef}</div>
                    </div>
                    <PartnerLogoBadge config={config} size="xs" />
                  </div>
                </div>

                {/* Invoice Metadata */}
                <div className="flex flex-wrap justify-between gap-2 bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase text-emerald-brand">
                      {receiptFormat === "A4" ? "TAX INVOICE" : "RETAIL POS RECEIPT"}
                    </div>
                    <div className="font-mono font-extrabold text-navy">{receipt.invoiceNumber}</div>
                    <div className="text-[10px] text-slate-600">Buyer: {receipt.customerName}</div>
                  </div>
                  <div className="text-right text-[10px] text-slate-600">
                    <div>Date: {formatDateTime(receipt.createdAt)}</div>
                    <div>Mode: <strong>{receipt.paymentMethod}</strong> • Status: <strong>{receipt.paymentStatus}</strong></div>
                    <div>Supply: {taxSummary.supplyType === "INTRA_STATE" ? "CGST + SGST" : "IGST"}</div>
                  </div>
                </div>

                {/* Line Items Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-left">
                        <th className="py-1 pr-2">Item &amp; Batch</th>
                        {receiptFormat === "A4" && <th className="py-1 pr-2">HSN</th>}
                        <th className="py-1 text-right pr-2">Qty</th>
                        <th className="py-1 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {receipt.items.map((it, idx) => (
                        <tr key={idx} className="border-b border-slate-100">
                          <td className="py-1.5 pr-2">
                            <div className="font-semibold text-navy">{it.productName}</div>
                            <div className="text-[9px] text-slate-400">Batch: {it.batchNumber}</div>
                          </td>
                          {receiptFormat === "A4" && <td className="py-1.5 pr-2 font-mono text-[10px]">{it.hsnCode || "3004"}</td>}
                          <td className="py-1.5 text-right pr-2">{it.quantity}</td>
                          <td className="py-1.5 text-right font-bold">{formatInr(it.lineTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Tax Breakdown & Grand Total */}
                <div className="space-y-1 border-t border-slate-200 pt-2 text-[11px]">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatInr(receipt.subtotal)}</span></div>
                  {receipt.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-brand"><span>Discount</span><span>-{formatInr(receipt.discountAmount)}</span></div>
                  )}
                  {taxSummary.supplyType === "INTRA_STATE" ? (
                    <>
                      <div className="flex justify-between text-slate-600"><span>CGST</span><span>{formatInr(Number((receipt.taxAmount / 2).toFixed(2)))}</span></div>
                      <div className="flex justify-between text-slate-600"><span>SGST</span><span>{formatInr(Number((receipt.taxAmount / 2).toFixed(2)))}</span></div>
                    </>
                  ) : (
                    <div className="flex justify-between text-slate-600"><span>IGST</span><span>{formatInr(receipt.taxAmount)}</span></div>
                  )}
                  <div className="flex justify-between text-sm font-extrabold text-[#03265A] pt-1.5 border-t border-slate-200">
                    <span>Grand Total Paid</span><span>{formatInr(receipt.totalAmount)}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 italic">{taxSummary.amountInWords}</div>
                </div>

                {/* QR Verification Footer */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="text-[9px] text-slate-500">
                    Authorised Dual-Logo POS Document • Non-returnable after cold-chain break.
                  </div>
                  <img
                    src={`/api/v1/qr?data=${encodeURIComponent(`INV:${receipt.invoiceNumber}|AMT:${receipt.totalAmount}|PARTNER:${config.partnerCode}`)}`}
                    alt="Invoice QR"
                    className="h-12 w-12 rounded border border-slate-200 p-0.5 bg-white shrink-0"
                  />
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Recent POS Sales */}
      <div className="mt-6 glass-3d p-5 no-print">
        <h2 className="text-sm font-extrabold text-navy mb-3">Recent POS Invoices & Reversals</h2>
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Invoice</th>
                <th className="th">Customer</th>
                <th className="th">Method</th>
                <th className="th">Status</th>
                <th className="th text-right">Total</th>
                <th className="th">Action</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id}>
                  <td className="td font-mono text-xs font-bold">{s.invoiceNumber}</td>
                  <td className="td text-xs">{s.customerName}</td>
                  <td className="td text-xs">{s.paymentMethod}</td>
                  <td className="td"><StatusBadge status={s.paymentStatus} /></td>
                  <td className="td text-right font-bold text-xs">{formatInr(s.totalAmount)}</td>
                  <td className="td">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReceipt(s)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-brand hover:underline"
                      >
                        <Printer className="h-3.5 w-3.5" /> Reprint
                      </button>
                      {s.paymentStatus === "PAID" && (
                        <button onClick={() => voidSale(s.id)} className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline">
                          <RotateCcw className="h-3.5 w-3.5" /> Void/Return
                        </button>
                      )}
                    </div>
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
