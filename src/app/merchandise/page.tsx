"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Layers, Package, Printer, Ruler, Shirt, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PartnerLogoBadge, useCoBrand } from "@/components/CoBrandProvider";
import { BrandLogo, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";
import type { MerchandiseSku } from "@/lib/merchandise-catalog";

interface BannerPreset {
  id: string;
  label: string;
  widthIn: number;
  heightIn: number;
  material: string;
  bleedMm: number;
}

interface MerchOrder {
  id: string;
  orderCode: string;
  kitName: string;
  orderedQty: number;
  totalInr: number;
  milestone: string;
  proofStatus: string;
  dimensionsSpec: string;
}

export default function MerchandiseStudioPage() {
  const { config } = useCoBrand();
  const [catalogue, setCatalogue] = useState<MerchandiseSku[]>([]);
  const [presets, setPresets] = useState<BannerPreset[]>([]);
  const [orders, setOrders] = useState<MerchOrder[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  // Doctor Flex & Banner Studio State
  const [selectedPreset, setSelectedPreset] = useState("doc-header");
  const [widthIn, setWidthIn] = useState(48);
  const [heightIn, setHeightIn] = useState(18);
  const [bannerMaterial, setBannerMaterial] = useState("3mm Sunboard + Matte Vinyl");
  const [doctorTitle, setDoctorTitle] = useState("Dr. A. Sharma • MBBS, MD (General Medicine)");
  const [nmcReg, setNmcReg] = useState("DEMO-NMC-44102 (Verified)");
  const [bannerQty, setBannerQty] = useState(2);

  async function load() {
    const res = await fetch("/api/v1/merchandise");
    const json = await res.json();
    if (json.ok) {
      setCatalogue(json.data.catalogue || []);
      setPresets(json.data.bannerPresets || []);
      setOrders(json.data.orders || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function applyPreset(id: string) {
    setSelectedPreset(id);
    const found = presets.find((p) => p.id === id);
    if (found) {
      setWidthIn(found.widthIn);
      setHeightIn(found.heightIn);
      setBannerMaterial(found.material);
    }
  }

  async function orderSku(sku: MerchandiseSku) {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/v1/merchandise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "CREATE_MERCH_ORDER",
          skuCode: sku.skuCode,
          kitName: sku.kitName,
          category: sku.category,
          dimensionsSpec: sku.dimensionsSpec,
          materialSpec: sku.materialSpec,
          printMethod: sku.printMethod,
          logoPlacementZone: sku.logoPlacementZone,
          variantColor: config.partnerDarkColor || "#03265A",
          orderedQty: 5,
          unitPriceInr: sku.unitPriceInr,
          gstPercent: sku.gstPercent,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(`Created PO ${json.data.order.orderCode} for 5 × ${sku.kitName}.`);
        load();
      } else {
        setNotice(json.error?.message || "Failed to create merchandise PO.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function orderDoctorBanner(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const sqFt = Math.max(1, (widthIn * heightIn) / 144);
      const unitPrice = Math.round(sqFt * 120);
      const res = await fetch("/api/v1/merchandise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "CREATE_MERCH_ORDER",
          skuCode: `MCH-FLX-${selectedPreset.toUpperCase()}`,
          kitName: `Doctor/Clinic Flex: ${doctorTitle}`,
          category: "DOCTOR_FLEX_BANNER",
          dimensionsSpec: `${widthIn}×${heightIn} in (${Math.round(widthIn * 25.4)}×${Math.round(heightIn * 25.4)} mm) • 5mm Bleed`,
          materialSpec: bannerMaterial,
          printMethod: "ECO_SOLVENT_FLEX",
          logoPlacementZone: "DUAL_LOGO_HEADER_SAFE_ZONE",
          variantColor: config.partnerDarkColor || "#03265A",
          orderedQty: bannerQty,
          unitPriceInr: unitPrice,
          gstPercent: 18,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(`Created Print PO ${json.data.order.orderCode} (${widthIn}×${heightIn} in) — sent to Supplier Portal.`);
        load();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="Brand Merchandise, Uniform Mockups & Doctor Flex Studio"
      subtitle="SKU launch kits, uniform embroidery specs, suitcase engineering, and exact-dimension banner preflight"
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href="/supplier-portal" className="btn-navy py-2 text-xs">
            <Package className="h-3.5 w-3.5" /> Supplier &amp; QC Portal
          </Link>
          <Link href="/brand-studio" className="btn-secondary py-2 text-xs">
            <Shirt className="h-3.5 w-3.5" /> SVG T-Shirt &amp; Banner Generator
          </Link>
        </div>
      }
    >
      <div className="space-y-8">
        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-brand" /> {notice}
          </div>
        )}

        {/* 1. SKU Merchandise & Configurable Launch Kits */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-navy flex items-center gap-2">
              <Layers className="h-5 w-5 text-emerald-brand" /> Configurable Merchandise &amp; Launch Kit Catalogue
            </h2>
            <span className="text-xs font-bold text-slate-500">Visual previews — obtain physical proof before bulk run</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {catalogue.map((sku) => (
              <div key={sku.skuCode} className="glass-3d p-5 flex flex-col justify-between space-y-3 text-xs">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold text-emerald-brand">{sku.skuCode}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-navy">{sku.printMethod}</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-navy">{sku.kitName}</h3>
                  <p className="text-slate-600 leading-relaxed">{sku.includesSummary}</p>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1 text-[11px]">
                    <div><strong>Dimensions:</strong> {sku.dimensionsSpec}</div>
                    <div><strong>Material:</strong> {sku.materialSpec}</div>
                    <div><strong>Logo Zone:</strong> {sku.logoPlacementZone}</div>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-base font-extrabold text-navy">{formatInr(sku.unitPriceInr)}</div>
                    <div className="text-[10px] text-slate-500">+{sku.gstPercent}% GST • Qty 5 PO</div>
                  </div>
                  <button type="button" disabled={busy} onClick={() => orderSku(sku)} className="btn-primary py-2 px-3.5 text-xs">
                    Order 5-Pack PO
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Doctor Flex & Clinic Banner Dimension Studio */}
        <section className="glass-3d p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-navy flex items-center gap-2">
                <Ruler className="h-5 w-5 text-emerald-brand" /> Doctor Flex, Clinic Fascia &amp; Signage Studio
              </h2>
              <p className="text-xs text-slate-600">
                Exact physical dimensions in inches/mm, bleed &amp; safe-zone preflight, verified doctor credentials, and Dual-Logo lockup.
              </p>
            </div>
            <button type="button" onClick={() => window.print()} className="btn-secondary py-2 text-xs">
              <Printer className="h-3.5 w-3.5" /> Print Proof Sheet
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={orderDoctorBanner} className="lg:col-span-5 space-y-3 text-xs">
              <div>
                <label className="label">Signage Preset</label>
                <select className="input text-xs" value={selectedPreset} onChange={(e) => applyPreset(e.target.value)}>
                  {presets.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="label">Width (in)</label><input type="number" min={6} max={360} className="input text-xs" value={widthIn} onChange={(e) => setWidthIn(Number(e.target.value) || 12)} /></div>
                <div><label className="label">Height (in)</label><input type="number" min={6} max={240} className="input text-xs" value={heightIn} onChange={(e) => setHeightIn(Number(e.target.value) || 12)} /></div>
                <div><label className="label">Qty</label><input type="number" min={1} max={100} className="input text-xs" value={bannerQty} onChange={(e) => setBannerQty(Number(e.target.value) || 1)} /></div>
              </div>
              <div>
                <label className="label">Print Material</label>
                <input className="input text-xs" value={bannerMaterial} onChange={(e) => setBannerMaterial(e.target.value)} />
              </div>
              <div>
                <label className="label">Verified Doctor / Clinic Title</label>
                <input className="input text-xs" value={doctorTitle} onChange={(e) => setDoctorTitle(e.target.value)} required />
              </div>
              <div>
                <label className="label">Verified NMC / Facility Reg No.</label>
                <input className="input text-xs font-mono" value={nmcReg} onChange={(e) => setNmcReg(e.target.value)} required />
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 text-xs">
                <Sparkles className="h-3.5 w-3.5" /> Create Print PO &amp; Send to Supplier Portal
              </button>
            </form>

            {/* Live Safe-Zone & Bleed Visual Proof Preview */}
            <div className="lg:col-span-7 space-y-2">
              <div className="rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50/30 p-3">
                <div className="text-[10px] font-mono font-bold text-amber-800 mb-2 flex justify-between">
                  <span>BLEED: 5mm • SAFE ZONE: 15mm</span>
                  <span>{widthIn}×{heightIn} in ({Math.round(widthIn * 25.4)}×{Math.round(heightIn * 25.4)} mm)</span>
                </div>
                <div
                  className="rounded-xl p-6 text-white space-y-4 shadow-xl"
                  style={{
                    background: `linear-gradient(135deg, ${config.partnerDarkColor || "#03265A"}, ${config.partnerColor || "#2F8F2F"})`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="rounded-xl bg-white/95 px-3 py-1.5">
                      <BrandLogo subtitle="Authorised Clinical Partner" />
                    </div>
                    <div className="rounded-xl bg-white/95 px-3 py-1.5 flex items-center gap-2">
                      <span className="text-xs font-extrabold text-navy">{config.partnerName}</span>
                      <PartnerLogoBadge config={config} size="xs" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xl sm:text-2xl font-extrabold">{doctorTitle}</div>
                    <div className="text-xs font-mono text-amber-200">{nmcReg} • {config.partnerCity}</div>
                    <div className="text-xs text-white/90 pt-1">OPD Consultation • Digital Parchi • 24×7 Pharmacy &amp; Diagnostics</div>
                  </div>
                </div>
              </div>
              <div className="text-[10px] text-slate-500 text-center">
                Visual Mockup Preview — requires Doctor/Facility Sign-Off &amp; Supplier Proof Approval before bulk printing.
              </div>
            </div>
          </div>
        </section>

        {/* 3. Recent Merchandise & Banner POs */}
        <section className="glass-3d p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-navy">Recent Merchandise &amp; Signage POs ({orders.length})</h2>
          {orders.length === 0 ? (
            <p className="text-xs text-slate-500">No merchandise POs created yet. Order a kit or banner above.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>PO Code</th>
                    <th>Kit / Banner</th>
                    <th>Dimensions</th>
                    <th>Qty</th>
                    <th>Proof</th>
                    <th>Milestone</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="font-mono font-bold text-navy">{o.orderCode}</td>
                      <td className="font-semibold text-navy">{o.kitName}</td>
                      <td className="text-xs text-slate-600">{o.dimensionsSpec}</td>
                      <td>{o.orderedQty}</td>
                      <td><StatusBadge status={o.proofStatus} /></td>
                      <td><StatusBadge status={o.milestone} /></td>
                      <td className="text-right font-bold text-emerald-brand">{formatInr(o.totalInr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
