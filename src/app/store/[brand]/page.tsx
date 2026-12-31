"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  FileUp,
  MapPin,
  Minus,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { BrandLogo, StatusBadge } from "@/components/ui";
import { SiteFooter } from "@/components/SiteFooter";
import { formatInr } from "@/lib/constants";

interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  genericComposition: string;
  manufacturer: string;
  packSize: string;
  gstPercent: number;
  mrp: number;
  sellingPrice: number;
  drugSchedule: string;
  prescriptionReq: boolean;
  coldChain: boolean;
  availableQty: number;
  inStock: boolean;
  imageUrl?: string | null;
  category: { name: string; nameHi?: string; slug: string };
}

interface OutletInfo {
  id: string;
  outletCode: string;
  name: string;
  address: string;
  city: string;
  pincode: string;
  phone: string;
  operatingHours: string;
  drugLicenceNumber?: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export default function StorefrontPage() {
  const params = useParams();
  const router = useRouter();
  const brandSlug = String(params.brand || "makkah-pharmacy");

  const [lang, setLang] = useState<"en" | "hi">("en");
  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState<{ name: string; brandCode: string; supportPhone?: string; outlets: OutletInfo[] } | null>(null);
  const [selectedOutletId, setSelectedOutletId] = useState<string>("");
  const [categories, setCategories] = useState<Array<{ slug: string; name: string; nameHi?: string }>>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [rxFilter, setRxFilter] = useState<"" | "otc" | "rx">("");
  const [activeLetter, setActiveLetter] = useState("");
  const [hydratedParams, setHydratedParams] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const q = sp.get("q") || "";
      const c = sp.get("category") || "";
      if (q) setSearch(q);
      if (c) setCategory(c);
    }
    setHydratedParams(true);
  }, []);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "checkout" | "done">("cart");
  const [customerName, setCustomerName] = useState("Aisha Khan");
  const [customerPhone, setCustomerPhone] = useState("+91-98111-22334");
  const [fulfilmentType, setFulfilmentType] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [address, setAddress] = useState("Flat 302, Al-Noor Residency, Boring Road, Patna");
  const [pincode, setPincode] = useState("800013");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "UPI">("COD");
  const [promoCode, setPromoCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [createdOrder, setCreatedOrder] = useState<{ reference: string; status: string; requiresPrescription: boolean; totalAmount: number; trackingToken?: string } | null>(null);

  // Customer AI Concierge Drawer
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiMessages, setAiMessages] = useState<Array<{ role: "user" | "bot"; text: string; safetyFlag?: string; products?: Array<{ name: string; sellingPrice: number; prescriptionReq: boolean }> }>>([
    {
      role: "bot",
      text: "Namaste! I am your Pharmacy AI Concierge. I can help find approved products, track orders (share an ORD-... code), or guide prescription upload. I cannot diagnose or prescribe.",
    },
  ]);

  async function loadStore(outletOverride?: string) {
    setLoading(true);
    const sp = new URLSearchParams();
    if (search) sp.set("q", search);
    if (category) sp.set("category", category);
    if (rxFilter) sp.set("rx", rxFilter);
    if (outletOverride || selectedOutletId) sp.set("outletId", outletOverride || selectedOutletId);

    const res = await fetch(`/api/v1/storefront/${brandSlug}?${sp.toString()}`);
    const data = await res.json();
    if (data.ok) {
      setTenant(data.data.tenant);
      setCategories(data.data.categories);
      setProducts(data.data.products);
      if (!selectedOutletId && data.data.selectedOutletId) {
        setSelectedOutletId(data.data.selectedOutletId);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    if (!hydratedParams) return;
    loadStore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandSlug, category, rxFilter, hydratedParams]);

  function addToCart(product: Product) {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(next[idx].quantity + 1, product.availableQty) };
        return next;
      }
      return [...prev, { product, quantity: 1 }];
    });
    setCartOpen(true);
    setCheckoutStep("cart");
  }

  function updateQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => (c.product.id === productId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const cartSubtotal = cart.reduce((s, c) => s + c.product.sellingPrice * c.quantity, 0);
  const cartTax = cart.reduce((s, c) => s + (c.product.sellingPrice * c.quantity * c.product.gstPercent) / 100, 0);
  const cartHasRx = cart.some((c) => c.product.prescriptionReq);
  // Global Safety Pattern (CVS/Walgreens-inspired): Detect overlapping active salt compositions inside the cart
  const saltCounts = new Map<string, number>();
  for (const item of cart) {
    const key = item.product.genericComposition.split("+")[0].split("(")[0].trim().toLowerCase();
    if (key.length >= 4) saltCounts.set(key, (saltCounts.get(key) ?? 0) + 1);
  }
  const duplicateSalts = Array.from(saltCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([salt]) => salt);
  const selectedOutlet = tenant?.outlets.find((o) => o.id === selectedOutletId) ?? tenant?.outlets[0];

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setCheckoutError("");
    try {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandSlug,
          outletId: selectedOutletId,
          idempotencyKey: `web-${Date.now()}-${cartCount}`,
          customerName,
          customerPhone,
          fulfilmentType,
          deliveryAddress: fulfilmentType === "DELIVERY" ? address : undefined,
          deliveryPincode: pincode,
          paymentMethod,
          promoCode: promoCode || undefined,
          consentAccepted: true,
          items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setCheckoutError(data.message || "Could not place order.");
      } else {
        setCreatedOrder({ ...data.data.order, trackingToken: data.data.trackingToken });
        setCart([]);
        setCheckoutStep("done");
        loadStore();
      }
    } catch {
      setCheckoutError("Network error. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  async function sendConcierge(e: React.FormEvent) {
    e.preventDefault();
    if (!aiInput.trim()) return;
    const q = aiInput.trim();
    setAiMessages((prev) => [...prev, { role: "user", text: q }]);
    setAiInput("");
    const res = await fetch("/api/v1/ai/concierge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brandSlug, query: q, lang }),
    });
    const data = await res.json();
    if (data.ok) {
      setAiMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: data.data.reply,
          safetyFlag: data.data.safetyFlag,
          products: data.data.matchedProducts,
        },
      ]);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Light Pearl Pilot Notice */}
      <div className="bg-gradient-to-r from-emerald-50/95 via-amber-50/95 to-sky-50/95 text-navy border-b border-emerald-border/60 px-4 py-1.5 text-[11px] font-semibold flex flex-wrap items-center justify-between gap-2">
        <span>{lang === "hi" ? "पायलट डेमो स्टोर — कृत्रिम डेटा। Rx दवाइयाँ फ़ार्मासिस्ट सत्यापन के बाद ही भेजी जाती हैं।" : "PILOT STOREFRONT DEMO — Synthetic data. Rx items strictly require Registered Pharmacist approval."}</span>
        <div className="flex items-center gap-3">
          <button onClick={() => setLang(lang === "en" ? "hi" : "en")} className="border border-emerald-border bg-white rounded-lg px-2 py-0.5 text-[10px] font-extrabold text-emerald-brand shadow-sm">
            {lang === "en" ? "हिन्दी" : "EN"}
          </button>
          <Link href="/orders/ORD-2026-1002" className="underline hover:text-emerald-brand">Track Order</Link>
          <Link href="/account" className="underline hover:text-emerald-brand">Account</Link>
          <Link href="/help" className="underline hover:text-emerald-brand">Help</Link>
          <Link href="/login" className="font-extrabold text-emerald-brand hover:underline">Staff Portal</Link>
        </div>
      </div>

      {/* Storefront Light Glass Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-2xl border-b border-white/90 shadow-[0_8px_28px_-14px_rgba(15,37,48,0.12)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="shrink-0">
            <BrandLogo subtitle={tenant?.name ?? "Smart Store"} />
          </Link>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadStore();
            }}
            className="hidden md:flex flex-1 max-w-md items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                className="input pl-9"
                placeholder={lang === "hi" ? "दवाइयाँ, जेनेरिक या ब्रांड खोजें..." : "Search medicines, generics, wellness..."}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-navy py-2">Search</button>
          </form>

          <div className="flex items-center gap-2 shrink-0">
            <Link href="/prescription/upload" className="btn-secondary py-2 px-3 text-xs hidden sm:inline-flex">
              <FileUp className="h-4 w-4 text-emerald-brand" />
              {lang === "hi" ? "प्रिस्क्रिप्शन" : "Upload Rx"}
            </Link>
            <button
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-brand px-3 py-2 text-xs font-bold text-gold-brand hover:bg-navy"
            >
              <Bot className="h-4 w-4" />
              <span className="hidden sm:inline">{lang === "hi" ? "AI सहायक" : "AI Concierge"}</span>
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="btn-primary py-2 px-3 text-xs relative"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>{cartCount}</span>
            </button>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="md:hidden px-4 pb-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadStore();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              className="input text-xs"
              placeholder={lang === "hi" ? "दवाइयाँ खोजें..." : "Search medicines, generics..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn-navy py-2 px-3 text-xs">Go</button>
          </form>
        </div>
      </header>

      {/* Luminous Light Crystal Hero & Outlet Selector */}
      <section className="relative overflow-hidden text-navy min-h-[220px] flex items-center border-b border-white/90">
        <img
          src="/images/hero-pharmacy-banner.jpg"
          alt="Smart Pharmacy Flagship"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 glass-hero-overlay" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-9 w-full flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-emerald-brand">
              <ShieldCheck className="h-4 w-4" />
              {tenant?.brandCode ?? "ADPH-BR"} • Licensed Pharmacy Network
            </div>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
              {tenant?.name ?? "Loading Pharmacy..."}
            </h1>
            {selectedOutlet && (
              <p className="mt-1 text-xs text-slate-600 flex items-center gap-1.5 flex-wrap font-medium">
                <MapPin className="h-3.5 w-3.5 text-emerald-brand" />
                {selectedOutlet.address} • Hours: {selectedOutlet.operatingHours} • Licence: {selectedOutlet.drugLicenceNumber}
              </p>
            )}
          </div>

          {tenant && tenant.outlets.length > 0 && (
            <div className="bg-white/90 backdrop-blur-xl rounded-2xl p-3.5 border border-white shadow-lg w-full lg:w-80">
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-brand block mb-1">
                Active Fulfilling Outlet (Click &amp; Mortar)
              </label>
              <select
                className="w-full rounded-xl bg-white text-navy border border-slate-200 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-brand/25"
                value={selectedOutletId}
                onChange={(e) => {
                  setSelectedOutletId(e.target.value);
                  loadStore(e.target.value);
                }}
              >
                {tenant.outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.pincode})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {/* Filters & Products */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        {/* Health Concern Quick-Browse Row (Apollo 24|7 / Tata 1mg UX) */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 mr-1">
            {lang === "hi" ? "स्वास्थ्य श्रेणी:" : "Shop by Need:"}
          </span>
          {[
            { label: "Fever & Pain", q: "Paracetamol" },
            { label: "Immunity & Vitamins", q: "Vitamin" },
            { label: "Diabetes Care", q: "Metformin" },
            { label: "Heart & BP", q: "Telmisartan" },
            { label: "Digestive Care", q: "Pantoprazole" },
            { label: "Skin & Derma", q: "Cream" },
            { label: "Ayurveda", q: "Himalaya" },
          ].map((need) => (
            <button
              key={need.label}
              onClick={() => {
                setSearch(need.q);
                setActiveLetter("");
                setTimeout(() => loadStore(), 20);
              }}
              className="rounded-full bg-white/90 border border-slate-200/90 hover:border-emerald-brand hover:bg-emerald-light px-3 py-1 text-[11px] font-bold text-navy shadow-sm transition-all"
            >
              {need.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <button
            onClick={() => setCategory("")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
              category === "" ? "bg-navy text-white border-navy" : "bg-white text-ink border-slate-200 hover:border-emerald-brand"
            }`}
          >
            {lang === "hi" ? "सभी श्रेणियाँ" : "All Categories"}
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              onClick={() => setCategory(c.slug)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                category === c.slug ? "bg-emerald-brand text-white border-emerald-brand" : "bg-white text-ink border-slate-200 hover:border-emerald-brand"
              }`}
            >
              {lang === "hi" && c.nameHi ? c.nameHi : c.name}
            </button>
          ))}
          <div className="ml-auto flex gap-1.5">
            {(["", "otc", "rx"] as const).map((mode) => (
              <button
                key={mode || "all"}
                onClick={() => setRxFilter(mode)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border ${
                  rxFilter === mode ? "bg-teal-brand text-gold-brand border-teal-brand" : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                {mode === "" ? "All" : mode === "otc" ? "OTC Only" : "Rx / Sch H"}
              </button>
            ))}
          </div>
        </div>

        {/* Manufacturer Quick Chips & A-Z Jump Bar */}
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          {["Cipla", "Sun Pharma", "Dr. Reddy", "Alkem", "Lupin", "Abbott", "GSK", "Himalaya", "Dabur", "Sanofi", "Glenmark", "Torrent", "Omron"].map((m) => (
            <button
              key={m}
              onClick={() => {
                setSearch(m);
                setActiveLetter("");
                setTimeout(() => loadStore(), 20);
              }}
              className="rounded-full border border-slate-200 bg-white/85 px-2.5 py-1 text-[10px] font-bold text-navy hover:border-emerald-brand hover:bg-emerald-light transition-colors"
            >
              {m}
            </button>
          ))}
          {(search || activeLetter || category || rxFilter) && (
            <button
              onClick={() => {
                setSearch("");
                setActiveLetter("");
                setCategory("");
                setRxFilter("");
                setTimeout(() => loadStore(), 20);
              }}
              className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="mb-5 flex flex-wrap items-center gap-1 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveLetter("")}
            className={`h-7 px-2.5 rounded-lg text-[10px] font-extrabold border ${activeLetter === "" ? "bg-navy text-gold-brand border-navy" : "bg-white text-slate-600 border-slate-200"}`}
          >
            A–Z
          </button>
          {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => (
            <button
              key={letter}
              onClick={() => setActiveLetter(letter)}
              className={`h-7 w-7 rounded-lg text-[10px] font-bold border transition-colors ${activeLetter === letter ? "bg-emerald-brand text-white border-emerald-brand" : "bg-white/80 text-slate-600 border-slate-200 hover:border-emerald-brand"}`}
            >
              {letter}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="card p-4 h-72 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : products.filter((p) => !activeLetter || p.name.toUpperCase().startsWith(activeLetter)).length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-500">
            No approved products matched your filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 perspective-stage">
            {products
              .filter((p) => !activeLetter || p.name.toUpperCase().startsWith(activeLetter))
              .map((p) => {
                const imgSrc =
                  p.imageUrl ||
                  (p.coldChain
                    ? "/images/banner-cold-chain.jpg"
                    : p.category.slug === "ayurvedic-herbal"
                    ? "/images/banner-ayurveda.jpg"
                    : p.category.slug === "devices-diagnostics"
                    ? "/images/banner-diagnostics.jpg"
                    : p.category.slug === "derma-personal"
                    ? "/images/cat-derma.jpg"
                    : p.category.slug === "vitamins-wellness"
                    ? "/images/banner-otc-wellness.jpg"
                    : "/images/cat-tablets.jpg");
                return (
              <div key={p.id} className="glass-3d overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="relative h-32 w-full bg-slate-100 overflow-hidden">
                    <img src={imgSrc} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border backdrop-blur-md shadow-sm ${
                          p.prescriptionReq
                            ? "bg-rose-600/90 text-white border-rose-300/60"
                            : "bg-emerald-brand/90 text-white border-white/40"
                        }`}
                      >
                        {p.prescriptionReq ? `Rx • Sch ${p.drugSchedule}` : p.drugSchedule}
                      </span>
                      {p.coldChain && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-600/90 text-white border border-white/40 backdrop-blur-md">
                          2–8°C
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-4 pb-0">
                    <Link href={`/store/${brandSlug}/product/${p.slug}`} className="block text-sm font-extrabold text-navy leading-snug hover:text-emerald-brand transition-colors">
                      {p.name}
                    </Link>
                    <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{p.genericComposition}</p>
                    <p className="mt-1 text-[10px] font-semibold text-emerald-brand/90">
                      {p.manufacturer} • {p.packSize}
                    </p>
                  </div>
                </div>

                  <div className="p-4 pt-3 mt-3 border-t border-slate-100">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-lg font-extrabold text-navy">{formatInr(p.sellingPrice)}</span>
                      {p.mrp > p.sellingPrice && (
                        <>
                          <span className="ml-1.5 text-xs text-slate-400 line-through">{formatInr(p.mrp)}</span>
                          <span className="ml-1.5 rounded bg-emerald-light px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-brand">
                            {Math.round(((p.mrp - p.sellingPrice) / p.mrp) * 100)}% OFF
                          </span>
                        </>
                      )}
                      <div className="text-[10px] text-slate-400">+{p.gstPercent}% GST • Stock: {p.availableQty}</div>
                    </div>
                  </div>
                  <button
                    disabled={!p.inStock}
                    onClick={() => addToCart(p)}
                    className="mt-3 w-full btn-primary py-2 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {p.inStock ? (lang === "hi" ? "कार्ट में जोड़ें" : "Add to Cart") : "Out of Stock"}
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Cart & Checkout Slide-over */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-navy/50 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-2xl h-full shadow-2xl flex flex-col border-l border-white">
            <div className="px-5 py-4 bg-gradient-to-r from-emerald-50 via-white to-sky-50 text-navy border-b border-emerald-border/60 flex items-center justify-between">
              <div className="font-extrabold text-sm flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-emerald-brand" />
                {checkoutStep === "cart" ? `Your Cart (${cartCount})` : checkoutStep === "checkout" ? "Secure Checkout" : "Order Placed"}
              </div>
              <button onClick={() => setCartOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="h-5 w-5 text-navy" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {checkoutStep === "done" && createdOrder ? (
                <div className="text-center py-6 space-y-4">
                  <CheckCircle2 className="h-14 w-14 text-emerald-brand mx-auto" />
                  <h2 className="text-xl font-extrabold text-navy">Order {createdOrder.reference}</h2>
                  <StatusBadge status={createdOrder.status} />
                  <div className="text-sm font-bold text-ink">Server-Validated Total: {formatInr(createdOrder.totalAmount)}</div>
                  {createdOrder.requiresPrescription ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      This order contains a Schedule H / Rx item and is held in <strong>PENDING_REVIEW</strong> until our Registered Pharmacist approves your prescription.
                      <Link
                        href={`/prescription/upload?orderRef=${createdOrder.reference}`}
                        className="btn-primary w-full mt-3 text-xs"
                      >
                        <FileUp className="h-4 w-4" />
                        Upload Prescription Now
                      </Link>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600">Stock has been atomically reserved via FEFO batch ledger.</p>
                  )}
                  <button
                    onClick={() => router.push(`/orders/${createdOrder.reference}${createdOrder.trackingToken ? `?trackToken=${encodeURIComponent(createdOrder.trackingToken)}` : ""}`)}
                    className="btn-navy w-full text-xs"
                  >
                    Track Live Order Timeline
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-12 text-sm text-slate-500">Your cart is empty.</div>
              ) : checkoutStep === "cart" ? (
                <>
                  {cartHasRx && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                      <strong>Rx Notice:</strong> Prescription item detected. Order will enter pharmacist review before packing or dispatch.
                    </div>
                  )}
                  {duplicateSalts.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <strong>Duplicate-Salt Safety Check:</strong> Multiple items in your cart share active ingredient{" "}
                      <span className="font-bold uppercase">{duplicateSalts.join(", ")}</span>. Please confirm with a Registered Pharmacist to avoid accidental duplication.
                    </div>
                  )}
                  {cart.map((c) => (
                    <div key={c.product.id} className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-navy truncate">{c.product.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {formatInr(c.product.sellingPrice)} + {c.product.gstPercent}% GST
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button onClick={() => updateQty(c.product.id, -1)} className="h-7 w-7 rounded border flex items-center justify-center hover:bg-slate-100">
                          {c.quantity === 1 ? <Trash2 className="h-3.5 w-3.5 text-rose-500" /> : <Minus className="h-3.5 w-3.5" />}
                        </button>
                        <span className="w-6 text-center text-xs font-bold">{c.quantity}</span>
                        <button onClick={() => updateQty(c.product.id, 1)} className="h-7 w-7 rounded border flex items-center justify-center hover:bg-slate-100">
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="rounded-lg bg-slate-50 p-3.5 space-y-1.5 text-xs">
                    <div className="flex justify-between"><span>Subtotal</span><span className="font-semibold">{formatInr(cartSubtotal)}</span></div>
                    <div className="flex justify-between"><span>Estimated GST</span><span className="font-semibold">{formatInr(cartTax)}</span></div>
                    <div className="flex justify-between"><span>Delivery Fee</span><span className="font-semibold">{cartSubtotal >= 499 ? "FREE" : formatInr(30)}</span></div>
                    <div className="flex justify-between pt-2 border-t text-sm font-extrabold text-navy">
                      <span>Est. Total (server verified)</span>
                      <span>{formatInr(cartSubtotal + cartTax + (cartSubtotal >= 499 ? 0 : 30))}</span>
                    </div>
                  </div>
                  <button onClick={() => setCheckoutStep("checkout")} className="btn-primary w-full">
                    Proceed to Checkout
                  </button>
                </>
              ) : (
                <form onSubmit={placeOrder} className="space-y-3">
                  {checkoutError && (
                    <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800">{checkoutError}</div>
                  )}
                  <div>
                    <label className="label">Full Name</label>
                    <input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
                  </div>
                  <div>
                    <label className="label">Mobile Number</label>
                    <input className="input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} required />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setFulfilmentType("DELIVERY")} className={`py-2 rounded-lg text-xs font-bold border ${fulfilmentType === "DELIVERY" ? "bg-emerald-brand text-white border-emerald-brand" : "bg-white"}`}>
                      Home Delivery
                    </button>
                    <button type="button" onClick={() => setFulfilmentType("PICKUP")} className={`py-2 rounded-lg text-xs font-bold border ${fulfilmentType === "PICKUP" ? "bg-emerald-brand text-white border-emerald-brand" : "bg-white"}`}>
                      Store Pickup
                    </button>
                  </div>
                  {fulfilmentType === "DELIVERY" && (
                    <>
                      <div>
                        <label className="label">Delivery Address</label>
                        <textarea className="input" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} required />
                      </div>
                      <div>
                        <label className="label">Pincode</label>
                        <input className="input" value={pincode} onChange={(e) => setPincode(e.target.value)} required />
                      </div>
                    </>
                  )}
                  <div>
                    <label className="label">Payment Method</label>
                    <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as "COD" | "UPI")}>
                      <option value="COD">Cash on Delivery (COD)</option>
                      <option value="UPI">UPI / Online (Pending verification)</option>
                    </select>
                  </div>
                  {!cartHasRx && (
                    <div>
                      <label className="label">Promo Code (try WELCOME10 for OTC)</label>
                      <input className="input uppercase" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="WELCOME10" />
                    </div>
                  )}
                  <p className="text-[10px] text-slate-500">
                    By submitting, you consent to transactional order processing under DPDP notice v1.
                  </p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setCheckoutStep("cart")} className="btn-secondary flex-1">Back</button>
                    <button type="submit" disabled={submitting} className="btn-primary flex-[2]">
                      {submitting ? "Placing Order..." : "Confirm Order Request"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Customer AI Concierge Drawer */}
      {aiOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-navy/40" onClick={() => setAiOpen(false)} />
          <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-2xl h-full shadow-2xl flex flex-col border-l border-white">
            <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-50 via-white to-amber-50 text-navy border-b border-emerald-border/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-emerald-light border border-emerald-border flex items-center justify-center">
                  <Bot className="h-4 w-4 text-emerald-brand" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-navy">Pharmacy AI Concierge</div>
                  <div className="text-[10px] font-bold text-emerald-brand">Policy-Guarded • No Diagnosis / Rx Approval</div>
                </div>
              </div>
              <button onClick={() => setAiOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="h-5 w-5 text-navy" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-slate-50/70 to-emerald-50/30">
              {aiMessages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${m.role === "user" ? "bg-emerald-brand text-white" : "bg-white text-ink border border-slate-200"}`}>
                    {m.safetyFlag && (
                      <div className="text-[9px] font-bold uppercase tracking-wider text-gold-dark mb-1">
                        {m.safetyFlag.replace(/_/g, " ")}
                      </div>
                    )}
                    <p>{m.text}</p>
                    {m.products && m.products.length > 0 && (
                      <div className="mt-2 space-y-1.5">
                        {m.products.map((prod) => (
                          <div key={prod.name} className="rounded bg-slate-50 border p-2 flex justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-navy">{prod.name}</span>
                            <span className="font-bold text-emerald-brand">{formatInr(prod.sellingPrice)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-2 bg-slate-50 border-t flex gap-1.5 overflow-x-auto">
              {["ORD-2026-1002", "Find Paracetamol", "What dosage should I take?"].map((q) => (
                <button key={q} onClick={() => setAiInput(q)} className="whitespace-nowrap rounded-full border bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600 hover:border-emerald-brand">
                  {q}
                </button>
              ))}
            </div>
            <form onSubmit={sendConcierge} className="p-3 bg-white border-t flex gap-2">
              <input className="input text-xs" value={aiInput} onChange={(e) => setAiInput(e.target.value)} placeholder="Ask store, order or product question..." />
              <button type="submit" className="btn-primary py-2 px-3"><Send className="h-4 w-4" /></button>
            </form>
          </div>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}
