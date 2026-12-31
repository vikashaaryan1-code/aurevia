import Link from "next/link";
import { ArrowRight, FlaskConical, Pill, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { formatInr } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function MedicinesIndexPage() {
  const tenant = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" } });
  const products = tenant
    ? await prisma.product.findMany({
        where: { tenantId: tenant.id, approvalStatus: "APPROVED", isVisible: true },
        include: { category: { select: { name: true, slug: true } } },
        orderBy: { name: "asc" },
      })
    : [];

  const groups = new Map<string, typeof products>();
  const manufacturers = new Set<string>();
  const salts = new Set<string>();

  for (const p of products) {
    const ch = (p.name[0] || "#").toUpperCase();
    const key = /[A-Z]/.test(ch) ? ch : "#";
    const list = groups.get(key) ?? [];
    list.push(p);
    groups.set(key, list);
    if (p.manufacturer) manufacturers.add(p.manufacturer);
    if (p.genericComposition) salts.add(p.genericComposition.split("+")[0].trim().toLowerCase());
  }

  const letters = Array.from(groups.keys()).sort();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="medicines" subtitle="A–Z Medicine & Salt Directory" />

      {/* Luminous Hero */}
      <section className="relative overflow-hidden border-b border-white/90">
        <img src="/images/cat-tablets.jpg" alt="A–Z Medicines" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="relative glass-hero-overlay">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-emerald-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand shadow-sm">
                <Pill className="h-3.5 w-3.5" /> Live Database Master Index
              </div>
              <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-navy">
                A–Z Medicines &amp; Salt Directory
              </h1>
              <p className="mt-2 text-sm text-slate-600 max-w-2xl">
                Browse every approved product with active salt composition, manufacturer, drug schedule (OTC / Rx / H / H1), GST, and direct links to side-by-side generic alternative comparisons.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 shrink-0">
              {[
                { label: "Approved SKUs", val: products.length },
                { label: "Manufacturers", val: manufacturers.size },
                { label: "Active Salts", val: salts.size },
              ].map((stat) => (
                <div key={stat.label} className="glass-3d p-3.5 text-center min-w-[96px]">
                  <div className="text-xl font-extrabold text-emerald-brand">{stat.val}</div>
                  <div className="text-[10px] font-bold text-slate-500">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Alphabet Jump Bar */}
        <div className="glass-3d p-4 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mr-2">Jump to:</span>
          {letters.map((l) => (
            <a
              key={l}
              href={`#letter-${l}`}
              className="h-8 w-8 rounded-xl bg-white border border-slate-200 hover:bg-emerald-brand hover:text-white hover:border-emerald-brand flex items-center justify-center text-xs font-extrabold text-navy shadow-sm transition-colors"
            >
              {l}
            </a>
          ))}
        </div>

        {/* Compliance Reminder */}
        <div className="rounded-2xl bg-emerald-light/70 border border-emerald-border p-4 text-xs text-navy flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-emerald-brand shrink-0 mt-0.5" />
          <span>
            <strong>Information-First Safety Standard:</strong> Reference prices are synthetic pilot demo values. Schedule H, H1 &amp; X items require a valid prescription verified by a Registered Pharmacist before packing or dispatch.
          </span>
        </div>

        {/* Letter Sections */}
        <div className="space-y-8">
          {letters.map((letter) => (
            <section key={letter} id={`letter-${letter}`} className="scroll-mt-24 space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-brand to-teal-brand text-white font-extrabold text-lg flex items-center justify-center shadow-md">
                  {letter}
                </div>
                <div className="text-xs font-bold text-slate-500">
                  {groups.get(letter)?.length ?? 0} medicine(s)
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 perspective-stage">
                {(groups.get(letter) ?? []).map((p) => (
                  <Link
                    key={p.id}
                    href={`/store/makkah-pharmacy/product/${p.slug}`}
                    className="group glass-3d p-4 flex flex-col justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold border ${
                            p.prescriptionReq
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-emerald-light text-emerald-brand border-emerald-border"
                          }`}
                        >
                          {p.prescriptionReq ? `Rx • Sch ${p.drugSchedule}` : p.drugSchedule}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">{p.category.name}</span>
                      </div>
                      <h2 className="mt-2 text-sm font-extrabold text-navy group-hover:text-emerald-brand transition-colors">
                        {p.name}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-slate-600 flex items-center gap-1 line-clamp-1">
                        <FlaskConical className="h-3 w-3 text-emerald-brand shrink-0" />
                        {p.genericComposition}
                      </p>
                      <div className="text-[10px] font-semibold text-slate-500 mt-0.5">
                        {p.manufacturer} • {p.packSize}
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-sm font-extrabold text-navy">{formatInr(p.sellingPrice)}</span>
                      <span className="text-[11px] font-bold text-emerald-brand inline-flex items-center gap-1">
                        Compare Salt <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
