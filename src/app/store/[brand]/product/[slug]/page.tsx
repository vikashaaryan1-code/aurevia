import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, FileUp, FlaskConical, ShieldAlert, ShieldCheck, Thermometer } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSellableStockMap } from "@/lib/ledger";
import { BrandLogo, StatusBadge } from "@/components/ui";
import { SiteFooter } from "@/components/SiteFooter";
import { formatDate, formatInr } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ brand: string; slug: string }>;
}) {
  const { brand, slug } = await params;
  const tenant = await prisma.tenant.findUnique({ where: { slug: brand } });
  if (!tenant) notFound();

  const product = await prisma.product.findFirst({
    where: { tenantId: tenant.id, slug, approvalStatus: "APPROVED", isVisible: true },
    include: { category: { select: { name: true, nameHi: true } } },
  });
  if (!product) notFound();

  const stockMap = await getSellableStockMap(tenant.id);
  const stock = stockMap.get(product.id) ?? { available: 0, earliestExpiry: null };

  // Global Best Practice: Real DB Same-Salt / Same-Category Alternatives Comparison
  const saltPrefix = product.genericComposition.split("+")[0].split("(")[0].trim().slice(0, 12);
  const sameSaltAlternatives = await prisma.product.findMany({
    where: {
      tenantId: tenant.id,
      id: { not: product.id },
      approvalStatus: "APPROVED",
      isVisible: true,
      OR: [
        { genericComposition: { contains: saltPrefix } },
        { categoryId: product.categoryId },
      ],
    },
    take: 4,
    orderBy: { sellingPrice: "asc" },
  });

  const savingsPct =
    product.mrp > product.sellingPrice
      ? Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 100)
      : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-2xl text-navy px-4 py-3.5 border-b border-white/90 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <Link href={`/store/${brand}`}>
            <BrandLogo subtitle={tenant.name} />
          </Link>
          <Link href={`/store/${brand}`} className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-emerald-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Storefront
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-6">
        <div className="glass-3d overflow-hidden">
          <div className="relative h-56 sm:h-64 w-full overflow-hidden">
            <img
              src={
                product.imageUrl ||
                (product.coldChain
                  ? "/images/banner-cold-chain.jpg"
                  : product.category.name.toLowerCase().includes("ayurvedic")
                  ? "/images/banner-ayurveda.jpg"
                  : product.category.name.toLowerCase().includes("device")
                  ? "/images/banner-diagnostics.jpg"
                  : product.category.name.toLowerCase().includes("skin")
                  ? "/images/cat-derma.jpg"
                  : product.category.name.toLowerCase().includes("vitamin")
                  ? "/images/banner-otc-wellness.jpg"
                  : "/images/cat-tablets.jpg")
              }
              alt={product.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent" />
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-emerald-brand uppercase tracking-wider">{product.category.name}</span>
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                      product.prescriptionReq
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-emerald-light text-emerald-brand border-emerald-border"
                    }`}
                  >
                    {product.prescriptionReq ? `Rx • Schedule ${product.drugSchedule}` : `${product.drugSchedule} Eligible`}
                  </span>
                  {product.coldChain && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                      <Thermometer className="h-3 w-3" /> Cold Chain (2–8°C)
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-navy">{product.name}</h1>
                <p className="text-sm font-medium text-slate-600 flex items-center gap-1.5">
                  <FlaskConical className="h-4 w-4 text-emerald-brand shrink-0" />
                  Salt Composition: <strong className="text-navy">{product.genericComposition}</strong>
                </p>
              </div>
              <div className="text-left sm:text-right">
                <div className="flex items-center sm:justify-end gap-2">
                  <span className="text-3xl font-extrabold text-navy">{formatInr(product.sellingPrice)}</span>
                  {savingsPct > 0 && (
                    <span className="rounded-full bg-emerald-light border border-emerald-border px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-brand">
                      {savingsPct}% OFF
                    </span>
                  )}
                </div>
                {product.mrp > product.sellingPrice && (
                  <div className="text-xs text-slate-400 line-through">MRP {formatInr(product.mrp)}</div>
                )}
                <div className="text-[11px] text-slate-500 mt-0.5">+{product.gstPercent}% GST • HSN {product.hsnCode}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="rounded-xl bg-white/90 border border-slate-200/80 p-3.5 shadow-sm">
                <div className="label">Manufacturer</div>
                <div className="font-extrabold text-navy">{product.manufacturer}</div>
              </div>
              <div className="rounded-xl bg-white/90 border border-slate-200/80 p-3.5 shadow-sm">
                <div className="label">Pack Size / SKU</div>
                <div className="font-extrabold text-navy">{product.packSize}</div>
                <div className="font-mono text-[10px] text-slate-500">{product.sku}</div>
              </div>
              <div className="rounded-xl bg-white/90 border border-slate-200/80 p-3.5 shadow-sm">
                <div className="label">Live Sellable Stock</div>
                <StatusBadge status={stock.available > 0 ? "ACTIVE" : "OUT_OF_STOCK"} label={stock.available > 0 ? `${stock.available} Available` : "Out of Stock"} />
              </div>
              <div className="rounded-xl bg-white/90 border border-slate-200/80 p-3.5 shadow-sm">
                <div className="label">FEFO Next Expiry</div>
                <div className="font-extrabold text-navy">{stock.earliestExpiry ? formatDate(stock.earliestExpiry) : "—"}</div>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-light/60 border border-emerald-border p-4 text-xs text-navy flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-brand shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-navy">Verified Catalogue Facts &amp; Storage</div>
                <p className="mt-1 text-slate-700">{product.description}</p>
                <p className="mt-1 text-slate-600"><strong>Storage:</strong> {product.storageCondition}</p>
              </div>
            </div>

            {product.prescriptionReq && (
              <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-4 text-xs text-amber-900 flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Mandatory Pharmacist Verification:</strong> This Schedule {product.drugSchedule} medicine cannot be packed or dispatched without a valid prescription verified by a Registered Pharmacist holding an active State Pharmacy Council registration.
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={`/store/${brand}`} className="btn-primary text-xs">
                Order via Storefront Cart
              </Link>
              {product.prescriptionReq && (
                <Link href="/prescription/upload" className="btn-secondary text-xs">
                  <FileUp className="h-4 w-4 text-emerald-brand" /> Upload Prescription
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Same-Salt / Affordable Alternatives Comparison (Real DB) */}
        {sameSaltAlternatives.length > 0 && (
          <section className="glass-3d p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-navy flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-emerald-brand" />
                  Related &amp; Same-Category Alternatives (Side-by-Side)
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Always confirm any prescription medicine substitution with a Registered Pharmacist or your prescribing doctor.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {sameSaltAlternatives.map((alt) => {
                const exactSalt =
                  alt.genericComposition.toLowerCase().trim() ===
                  product.genericComposition.toLowerCase().trim();
                const diff = product.sellingPrice - alt.sellingPrice;
                return (
                  <Link
                    key={alt.id}
                    href={`/store/${brand}/product/${alt.slug}`}
                    className="rounded-xl border border-slate-200/90 bg-white/90 p-3.5 hover:border-emerald-brand hover:shadow-md transition-all flex flex-col justify-between gap-2 text-xs"
                  >
                    <div>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold border mb-1.5 ${
                          exactSalt
                            ? "bg-emerald-light text-emerald-brand border-emerald-border"
                            : "bg-sky-50 text-sky-700 border-sky-200"
                        }`}
                      >
                        {exactSalt ? "Exact Same Salt" : "Same Category"}
                      </span>
                      <div className="font-extrabold text-navy line-clamp-1">{alt.name}</div>
                      <div className="text-[10px] text-slate-500 line-clamp-1">{alt.manufacturer}</div>
                    </div>
                    <div className="flex items-baseline justify-between gap-1 pt-2 border-t border-slate-100">
                      <span className="font-extrabold text-sm text-navy">{formatInr(alt.sellingPrice)}</span>
                      {diff > 0 ? (
                        <span className="text-[10px] font-bold text-emerald-brand">Save {formatInr(diff)}</span>
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
