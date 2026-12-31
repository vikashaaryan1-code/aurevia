"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, Truck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatDateTime, formatInr } from "@/lib/constants";

interface OrderRow {
  id: string;
  reference: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  requiresPrescription: boolean;
  prescriptionStatus: string;
  totalAmount: number;
  fulfilmentType: string;
  createdAt: string;
  customer: { name: string; phone: string };
  outlet: { name: string; outletCode: string };
  items: Array<{ productName: string; quantity: number; prescriptionReq: boolean }>;
  deliveryJob?: { status: string; deliveryOtp: string };
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function load() {
    const res = await fetch("/api/v1/orders");
    const data = await res.json();
    if (data.ok) setOrders(data.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function transition(id: string, action: string) {
    setMsg(null);
    const reason = action === "CANCEL" || action === "REFUND" ? window.prompt(`Reason for ${action}:`) || "" : undefined;
    if ((action === "CANCEL" || action === "REFUND") && !reason) return;

    const res = await fetch(`/api/v1/orders/${id}/transition`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    });
    const data = await res.json();
    if (!data.ok) {
      setMsg({ text: data.message, ok: false });
    } else {
      setMsg({ text: `Order updated via action: ${action}`, ok: true });
      load();
    }
  }

  return (
    <AppShell
      title="Order Fulfilment Queue"
      subtitle="Strict separation of Order State & Payment State • Rx approval gate enforced server-side"
    >
      {msg && (
        <div className={`mb-4 rounded-lg border px-4 py-2.5 text-xs font-semibold ${msg.ok ? "bg-emerald-light border-emerald-border text-emerald-brand" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {msg.text}
        </div>
      )}

      <div className="table-wrap">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">Order Ref</th>
              <th className="th">Customer / Items</th>
              <th className="th">Rx Gate</th>
              <th className="th">Order State</th>
              <th className="th">Payment State</th>
              <th className="th text-right">Total</th>
              <th className="th">Workflow Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="td">
                  <Link href={`/orders/${o.reference}`} className="font-mono text-xs font-bold text-emerald-brand hover:underline">
                    {o.reference}
                  </Link>
                  <div className="text-[10px] text-slate-400">{formatDateTime(o.createdAt)}</div>
                </td>
                <td className="td">
                  <div className="text-xs font-bold text-navy">{o.customer.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {o.items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}
                  </div>
                </td>
                <td className="td">
                  {o.requiresPrescription ? (
                    <div className="flex flex-col gap-1 items-start">
                      <StatusBadge status={o.prescriptionStatus} />
                      {o.prescriptionStatus !== "APPROVED" && (
                        <Link href="/app/prescriptions" className="text-[10px] font-bold text-rose-600 flex items-center gap-1 hover:underline">
                          <ShieldAlert className="h-3 w-3" /> Needs R.Ph
                        </Link>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400">OTC</span>
                  )}
                </td>
                <td className="td"><StatusBadge status={o.status} /></td>
                <td className="td">
                  <div className="flex flex-col gap-1 items-start">
                    <StatusBadge status={o.paymentStatus} />
                    <span className="text-[10px] text-slate-500">{o.paymentMethod}</span>
                  </div>
                </td>
                <td className="td text-right font-bold text-xs">{formatInr(o.totalAmount)}</td>
                <td className="td">
                  <div className="flex flex-wrap gap-1.5">
                    {["CONFIRMED", "APPROVED", "PENDING_REVIEW"].includes(o.status) && (
                      <button onClick={() => transition(o.id, "PACK")} className="rounded bg-indigo-50 border border-indigo-200 px-2 py-1 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100">
                        Pack
                      </button>
                    )}
                    {["PACKING", "CONFIRMED", "APPROVED"].includes(o.status) && (
                      <button onClick={() => transition(o.id, "DISPATCH")} className="rounded bg-emerald-light border border-emerald-border px-2 py-1 text-[10px] font-bold text-emerald-brand hover:bg-emerald-brand hover:text-white inline-flex items-center gap-1">
                        <Truck className="h-3 w-3" /> Dispatch
                      </button>
                    )}
                    {o.paymentStatus !== "PAID" && o.paymentStatus !== "REFUNDED" && (
                      <button onClick={() => transition(o.id, "MARK_PAID")} className="rounded bg-gold-soft border border-gold-border px-2 py-1 text-[10px] font-bold text-gold-dark">
                        Mark Paid
                      </button>
                    )}
                    {o.status !== "COMPLETED" && o.status !== "CANCELLED" && (
                      <button onClick={() => transition(o.id, "CANCEL")} className="rounded bg-rose-50 border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-700">
                        Cancel
                      </button>
                    )}
                    {o.paymentStatus === "PAID" && (
                      <button onClick={() => transition(o.id, "REFUND")} className="rounded bg-purple-50 border border-purple-200 px-2 py-1 text-[10px] font-bold text-purple-700">
                        Refund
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
