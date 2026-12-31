import Link from "next/link";
import { ArrowRight, CheckCircle2, QrCode, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusBadge } from "@/components/ui";
import { formatDate, formatInr } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function PublicComplianceMicrositePage() {
  const tenant = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" } });
  const [outlets, licences, products] = tenant
    ? await Promise.all([
        prisma.outlet.findMany({
          where: { tenantId: tenant.id },
          select: { id: true, outletCode: true, name: true, city: true, address: true, drugLicenceNumber: true, drugLicenceStatus: true, drugLicenceExpiry: true, gstNumber: true },
          orderBy: { outletCode: "asc" },
        }),
        prisma.outletLicence.findMany({
          where: { tenantId: tenant.id },
          select: { id: true, licenceType: true, licenceNumber: true, holderName: true, status: true, expiresAt: true },
          take: 10,
        }),
        prisma.product.findMany({
          where: { tenantId: tenant.id, approvalStatus: "APPROVED", isVisible: true },
          select: { id: true, sku: true, name: true, genericComposition: true, manufacturer: true, mrp: true, sellingPrice: true, drugSchedule: true, updatedAt: true },
          orderBy: { name: "asc" },
          take: 25,
        }),
      ])
    : [[], [], []];

  const primaryOutlet = outlets[0];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="services" subtitle="Public Store Compliance & Stock Disclosure" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Transparent Disclosure Header */}
        <div className="glass-banner-light p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-emerald-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand">
              <ShieldCheck className="h-3.5 w-3.5" /> Public Self-Disclosure Microsite (Synthetic Pilot)
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-navy">
              {primaryOutlet?.name ?? "AUREVIA Partner Pharmacy"}
            </h1>
            <p className="text-xs text-slate-600">
              {primaryOutlet?.address ?? "Flagship Premises"} • Displays store-level drug licence reference, pharmacist supervision status, and weekly stock disclosure (with Brand / Generic / MRP / PTR-indicative transparency).{" "}
              <strong>Not a government portal or statutory seal.</strong>
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-border p-3 text-center shadow-md shrink-0">
            <img
              src={`/api/v1/qr?data=${encodeURIComponent("https://aureviahealth.demo/compliance-public")}`}
              alt="Compliance Disclosure QR"
              className="h-24 w-24 mx-auto"
            />
            <div className="mt-1 text-[10px] font-extrabold text-emerald-brand flex items-center justify-center gap-1">
              <QrCode className="h-3 w-3" /> Scan Store Disclosure
            </div>
          </div>
        </div>

        {/* Premises Licences */}
        <section className="glass-3d p-5 space-y-3">
          <h2 className="text-base font-extrabold text-navy flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-brand" /> Premises Drug Licence Records (Demo Reference)
          </h2>
          <div className="table-wrap">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Licence Type</th>
                  <th className="th">Number</th>
                  <th className="th">Holder</th>
                  <th className="th">Valid Until</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody>
                {licences.map((l) => (
                  <tr key={l.id}>
                    <td className="td text-xs font-bold text-navy">{l.licenceType}</td>
                    <td className="td text-xs font-mono">{l.licenceNumber}</td>
                    <td className="td text-xs">{l.holderName}</td>
                    <td className="td text-xs">{formatDate(l.expiresAt)}</td>
                    <td className="td"><StatusBadge status={l.status} /></td>
                  </tr>
                ))}
                {licences.length === 0 && (
                  <tr>
                    <td colSpan={5} className="td text-center text-xs text-slate-500 py-4">
                      Seed demo data (`npm run db:seed`) to view sample Form 20/21 licence records.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Weekly Medicine Stock & PTR/PTC-Indicative Table */}
        <section className="glass-3d p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-navy">Weekly Medicine Disclosure (Brand / Generic / MRP / Indicative PTR &amp; PTC)</h2>
            <span className="text-[10px] font-bold text-slate-500">Always verify official circulars &amp; physical invoice rates</span>
          </div>
          <div className="table-wrap">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Brand / SKU</th>
                  <th className="th">Generic Composition</th>
                  <th className="th">Schedule</th>
                  <th className="th text-right">MRP</th>
                  <th className="th text-right">Indic. PTR (72%)</th>
                  <th className="th text-right">PTC / Sale</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="td text-xs font-bold text-navy">{p.name}<div className="text-[10px] font-normal text-slate-500">{p.manufacturer} • {p.sku}</div></td>
                    <td className="td text-xs text-slate-600">{p.genericComposition}</td>
                    <td className="td"><StatusBadge status={p.drugSchedule === "OTC" ? "ACTIVE" : "PENDING"} label={p.drugSchedule} /></td>
                    <td className="td text-right text-xs">{formatInr(p.mrp)}</td>
                    <td className="td text-right text-xs text-slate-600">{formatInr(p.sellingPrice * 0.72)}</td>
                    <td className="td text-right text-xs font-extrabold text-emerald-brand">{formatInr(p.sellingPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href="/verify-batch" className="btn-primary text-xs">
            Verify Batch QR <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link href="/pharmacy-pro" className="btn-secondary text-xs">Open Pharmacy Pro</Link>
          <Link href="/franchise-plans" className="btn-secondary text-xs">Official Govt Rules Library</Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
