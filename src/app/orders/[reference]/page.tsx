"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, PackageCheck, Star, Truck } from "lucide-react";
import { BrandLogo, StatusBadge } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";
import { SiteFooter } from "@/components/SiteFooter";
import { formatDateTime, formatInr } from "@/lib/constants";

interface OrderDetail {
  id: string;
  reference: string;
  status: string;
  paymentStatus: string;
  paymentMethod?: string;
  requiresPrescription?: boolean;
  prescriptionStatus?: string | null;
  subtotal?: number;
  taxAmount?: number;
  deliveryFee?: number;
  totalAmount: number;
  etaRange?: string;
  deliveryAddress?: string;
  itemCount?: number;
  outlet: { name: string; city?: string; outletCode?: string; phone?: string };
  items?: Array<{ id: string; productName: string; quantity: number; lineTotal: number; prescriptionReq: boolean; allocatedBatchNo?: string }>;
  events?: Array<{ id: string; eventType: string; toState: string; note: string; actorRole: string; createdAt: string }>;
  prescriptions?: Array<{ id: string; rxCode: string; status: string; reviewerName?: string; decisionReason?: string }>;
  deliveryJob?: { status: string; deliveryOtp?: string; riderFirstName?: string | null; vehicleType?: string | null; rider?: { name: string; riderCode: string; vehicleType: string } } | null;
  reviews?: Array<{ id: string; overallRating: number; comment: string; verifiedBadge: boolean }>;
}

export default function OrderTrackingPage() {
  const params = useParams();
  const reference = String(params.reference || "");
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");

  async function load() {
    setLoading(true);
    const sp = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const token = sp?.get("trackToken") || "";
    const url = token
      ? `/api/v1/orders/${reference}?trackToken=${encodeURIComponent(token)}`
      : `/api/v1/orders/${reference}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.ok) setOrder(data.data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference]);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    const res = await fetch("/api/v1/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.id, overallRating: rating, comment }),
    });
    const data = await res.json();
    if (data.ok) {
      setReviewMsg("Verified review submitted! Thank you.");
      setComment("");
      load();
    } else {
      setReviewMsg(data.message || "Could not submit review.");
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print bg-white/80 backdrop-blur-2xl text-navy px-4 py-3.5 border-b border-white/90 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <Link href="/store/makkah-pharmacy"><BrandLogo subtitle="Live Order Tracking" /></Link>
          <div className="flex items-center gap-3">
            {order && <PrintButton label="Print Summary" className="btn-primary py-1.5 px-3 text-xs" />}
            <Link href="/store/makkah-pharmacy" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-emerald-brand">
              <ArrowLeft className="h-3.5 w-3.5" /> Storefront
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-5">
        {loading ? (
          <div className="card p-10 text-center text-sm text-slate-500">Loading order status...</div>
        ) : !order ? (
          <div className="card p-10 text-center">
            <h1 className="text-lg font-bold text-navy">Order not found</h1>
            <Link href="/store/makkah-pharmacy" className="btn-primary mt-4 text-xs">Return to Store</Link>
          </div>
        ) : (
          <>
            <div className="glass-3d p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Order Reference</div>
                <h1 className="text-2xl font-extrabold text-navy font-mono">{order.reference}</h1>
                <p className="text-xs text-slate-600 mt-1">
                  {order.outlet.name}
                  {order.outlet.outletCode ? ` (${order.outlet.outletCode})` : order.outlet.city ? ` • ${order.outlet.city}` : ""}
                  {order.outlet.phone ? ` • ${order.outlet.phone}` : ""}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500 font-semibold">Fulfilment:</span>
                  <StatusBadge status={order.status} />
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500 font-semibold">Payment:</span>
                  <StatusBadge status={order.paymentStatus} />
                  {order.paymentMethod && <span className="text-[11px] font-bold text-navy">{order.paymentMethod}</span>}
                </div>
                {order.etaRange && <div className="text-xs font-semibold text-emerald-brand">ETA: {order.etaRange}</div>}
              </div>
            </div>

            {order.deliveryJob && (
              <div className="card p-5 bg-teal-soft/50 border-emerald-border flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Truck className="h-6 w-6 text-emerald-brand" />
                  <div>
                    <div className="text-sm font-extrabold text-navy">Delivery Status: {order.deliveryJob.status.replace(/_/g, " ")}</div>
                    <div className="text-xs text-slate-600">
                      {order.deliveryJob.rider
                        ? `Rider: ${order.deliveryJob.rider.name} (${order.deliveryJob.rider.riderCode} • ${order.deliveryJob.rider.vehicleType})`
                        : order.deliveryJob.riderFirstName
                        ? `Rider: ${order.deliveryJob.riderFirstName}${order.deliveryJob.vehicleType ? ` • ${order.deliveryJob.vehicleType}` : ""}`
                        : "Awaiting rider assignment"}
                    </div>
                  </div>
                </div>
                {order.deliveryJob.status !== "DELIVERED" && order.deliveryJob.deliveryOtp && (
                  <div className="rounded-lg bg-white border border-gold-brand px-4 py-2 text-center">
                    <div className="text-[10px] font-bold uppercase text-gold-dark">One-Time Delivery OTP</div>
                    <div className="text-xl font-extrabold font-mono text-navy tracking-widest">{order.deliveryJob.deliveryOtp}</div>
                  </div>
                )}
              </div>
            )}

            {!order.items && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
                <strong>Privacy Protection Active:</strong> Showing minimal public status ({order.itemCount ?? 0} item(s), Total {formatInr(order.totalAmount)}). Sign in or open the signed <code className="font-mono">?trackToken=...</code> link from checkout to view item breakdown, delivery OTP, and event history.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Items */}
              <div className="glass-3d p-5">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-2 mb-3">
                  <PackageCheck className="h-4 w-4 text-emerald-brand" /> Order Items (Price Snapshot)
                </h2>
                <div className="space-y-2.5">
                  {(order.items ?? []).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {order.itemCount ? `${order.itemCount} item(s) — sign in or use your private tracking link to view details.` : "No item details available in minimal view."}
                    </p>
                  ) : (
                    (order.items ?? []).map((item) => (
                      <div key={item.id} className="flex justify-between gap-2 text-xs border-b border-slate-100 pb-2">
                        <div>
                          <div className="font-bold text-navy">{item.productName} × {item.quantity}</div>
                          <div className="text-[10px] text-slate-500">
                            {item.allocatedBatchNo ? `Batch: ${item.allocatedBatchNo}` : "Batch pending allocation"}
                            {item.prescriptionReq && <span className="ml-2 text-rose-600 font-bold">Rx Required</span>}
                          </div>
                        </div>
                        <span className="font-bold text-ink">{formatInr(item.lineTotal)}</span>
                      </div>
                    ))
                  )}
                  <div className="pt-2 flex justify-between text-sm font-extrabold text-navy">
                    <span>Total (incl. GST)</span>
                    <span>{formatInr(order.totalAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="glass-3d p-5">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-2 mb-3">
                  <Clock className="h-4 w-4 text-emerald-brand" /> Event Timeline
                </h2>
                {(order.events ?? []).length === 0 ? (
                  <p className="text-xs text-slate-500">Detailed event history requires customer sign-in or private tracking token.</p>
                ) : (
                  <ol className="space-y-3 border-l-2 border-emerald-border pl-4">
                    {(order.events ?? []).map((ev) => (
                      <li key={ev.id} className="relative text-xs">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-brand bg-white absolute -left-[24px] top-0.5" />
                        <div className="font-bold text-navy">{ev.eventType.replace(/_/g, " ")} → {ev.toState}</div>
                        <div className="text-slate-600 mt-0.5">{ev.note}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{formatDateTime(ev.createdAt)} • {ev.actorRole}</div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            {/* Verified Review Form (only eligible when COMPLETED & full view loaded) */}
            {order.status === "COMPLETED" && order.items && (
              <div className="card p-5">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-2 mb-3">
                  <Star className="h-4 w-4 text-gold-brand" /> Verified Customer Review
                </h2>
                {(order.reviews ?? []).length > 0 ? (
                  <div className="space-y-2">
                    {(order.reviews ?? []).map((r) => (
                      <div key={r.id} className="rounded-lg bg-slate-50 p-3 text-xs">
                        <div className="font-bold text-navy">{"★".repeat(r.overallRating)} • Verified Buyer</div>
                        <p className="mt-1 text-slate-700">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <form onSubmit={submitReview} className="space-y-3">
                    {reviewMsg && <div className="text-xs font-semibold text-emerald-brand">{reviewMsg}</div>}
                    <div className="flex items-center gap-2">
                      <label className="label mb-0">Rating:</label>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" onClick={() => setRating(n)} className={`text-lg ${n <= rating ? "text-gold-brand" : "text-slate-300"}`}>★</button>
                      ))}
                    </div>
                    <textarea className="input text-xs" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share packaging, delivery or pharmacy experience..." required />
                    <button type="submit" className="btn-primary text-xs">Submit Verified Review</button>
                  </form>
                )}
              </div>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
