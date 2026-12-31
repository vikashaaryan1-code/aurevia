"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bot, ClipboardCheck, IndianRupee, Package, Receipt, Scale, ShoppingBag, Store } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDate, formatDateTime, formatInr } from "@/lib/constants";

interface DashboardData {
  kpis: {
    totalSalesInr: number;
    totalTaxInr: number;
    onlineSalesInr: number;
    posSalesInr: number;
    totalOrders: number;
    pendingOrders: number;
    pendingRx: number;
    lowStockCount: number;
    expiringBatchCount: number;
    openTickets: number;
    activeOutlets: number;
    licenceAlerts: number;
  };
  revenueBreakdown: Array<{ channel: string; amount: number }>;
  lowStockItems: Array<{ id: string; name: string; sku: string; available: number; reorderLevel: number }>;
  expiringBatches: Array<{ id: string; batchNumber: string; onHandQty: number; expiryDate: string; product: { name: string; sku: string } }>;
  recentOrders: Array<{ id: string; reference: string; status: string; paymentStatus: string; totalAmount: number; createdAt: string; customer: { name: string }; outlet: { outletCode: string } }>;
  recentLedger: Array<{ id: string; entryType: string; direction: string; amountInr: number; sourceRef: string; createdAt: string }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    fetch("/api/v1/dashboard")
      .then(async (r) => {
        if (r.status === 401) {
          setAuthError(true);
          return;
        }
        const json = await r.json();
        if (json.ok) setData(json.data);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell
      title="Outlet Operations Dashboard"
      subtitle="Live metrics computed strictly from persisted database & ledger records"
      actions={
        <Link href="/app/pos" className="btn-primary py-2 text-xs">
          Open POS Counter
        </Link>
      }
    >
      {authError ? (
        <div className="card p-8 text-center">
          <h2 className="text-lg font-extrabold text-navy">Authentication Required</h2>
          <p className="mt-1 text-xs text-slate-600">Sign in with any staff persona to inspect tenant-scoped live metrics.</p>
          <Link href="/login" className="btn-primary mt-4 text-xs">Sign In</Link>
        </div>
      ) : !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="card h-28 animate-pulse bg-slate-100" />)}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Luminous Light 3D Glass Command Banner */}
          <div className="glass-banner-light">
            <img
              src="/images/banner-otc-wellness.jpg"
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="relative z-10 glass-hero-overlay p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
                  Live Outlet Command Centre
                </div>
                <h2 className="mt-1 text-lg sm:text-2xl font-extrabold text-navy">
                  Real-Time Pharmacy Operations &amp; Safety Gates
                </h2>
                <p className="mt-1 text-xs text-slate-600 max-w-xl">
                  Every rupee, batch deduction, and prescription sign-off is backed by immutable ledger rows and pharmacist verification.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/app/pos" className="btn-gold py-2 text-xs">
                  <Receipt className="h-3.5 w-3.5" /> POS Billing
                </Link>
                <Link href="/app/autopilot" className="btn-primary py-2 text-xs">
                  <Bot className="h-3.5 w-3.5" /> AI Autopilot
                </Link>
                <Link href="/app/prescriptions" className="btn-secondary py-2 text-xs">
                  <ClipboardCheck className="h-3.5 w-3.5" /> Rx Queue
                </Link>
                <Link href="/documents-studio" className="btn-secondary py-2 text-xs">
                  <Scale className="h-3.5 w-3.5" /> Dual-Logo Studio
                </Link>
              </div>
            </div>
          </div>

          {/* KPIs */}
          <div className="perspective-stage grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="Persisted Revenue"
              value={formatInr(data.kpis.totalSalesInr)}
              sub={`GST: ${formatInr(data.kpis.totalTaxInr)} • Ledger backed`}
              tone="emerald"
              icon={<IndianRupee className="h-5 w-5" />}
            />
            <KpiCard
              title="Orders / Active Queue"
              value={`${data.kpis.totalOrders} / ${data.kpis.pendingOrders}`}
              sub={`${data.kpis.openTickets} open support tickets`}
              tone="navy"
              icon={<ShoppingBag className="h-5 w-5" />}
            />
            <KpiCard
              title="Pending Rx Reviews"
              value={data.kpis.pendingRx}
              sub="Pharmacist verification gate active"
              tone={data.kpis.pendingRx > 0 ? "amber" : "emerald"}
              icon={<ClipboardCheck className="h-5 w-5" />}
            />
            <KpiCard
              title="Expiry / Licence Alerts"
              value={`${data.kpis.expiringBatchCount} / ${data.kpis.licenceAlerts}`}
              sub={`${data.kpis.activeOutlets} active verified outlet(s)`}
              tone={data.kpis.expiringBatchCount > 0 || data.kpis.licenceAlerts > 0 ? "rose" : "emerald"}
              icon={<AlertTriangle className="h-5 w-5" />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Revenue Chart */}
            <div className="glass-3d p-5 lg:col-span-2">
              <h2 className="text-sm font-extrabold text-navy mb-4">Revenue by Channel (Real FinancialLedger)</h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.revenueBreakdown}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0ea586" stopOpacity={1} />
                        <stop offset="100%" stopColor="#065f4e" stopOpacity={0.9} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="channel" tick={{ fontSize: 12, fill: "#182A33" }} />
                    <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                    <Tooltip formatter={(val: number) => formatInr(val)} />
                    <Bar dataKey="amount" fill="url(#revGrad)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Expiring Batches */}
            <div className="glass-3d p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-1.5">
                  <Package className="h-4 w-4 text-amber-600" /> Expiring Within 60d
                </h2>
                <Link href="/app/inventory" className="text-xs font-bold text-emerald-brand hover:underline">View All</Link>
              </div>
              {data.expiringBatches.length === 0 ? (
                <p className="text-xs text-slate-500">No near-expiry batches detected.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.expiringBatches.map((b) => (
                    <div key={b.id} className="rounded-lg border border-amber-200 bg-amber-50/60 p-2.5 text-xs">
                      <div className="font-bold text-navy">{b.product.name}</div>
                      <div className="flex justify-between text-[11px] text-amber-900 mt-0.5">
                        <span>Batch {b.batchNumber} • Qty {b.onHandQty}</span>
                        <span className="font-semibold">Exp: {formatDate(b.expiryDate)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Recent Orders */}
            <div className="glass-3d p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-extrabold text-navy">Recent Orders</h2>
                <Link href="/app/orders" className="text-xs font-bold text-emerald-brand hover:underline">Manage Queue</Link>
              </div>
              <div className="table-wrap">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">Ref</th>
                      <th className="th">Order</th>
                      <th className="th">Payment</th>
                      <th className="th text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="td">
                          <Link href={`/orders/${o.reference}`} className="font-mono text-xs font-bold text-emerald-brand hover:underline">
                            {o.reference}
                          </Link>
                          <div className="text-[10px] text-slate-500">{o.customer.name}</div>
                        </td>
                        <td className="td"><StatusBadge status={o.status} /></td>
                        <td className="td"><StatusBadge status={o.paymentStatus} /></td>
                        <td className="td text-right font-bold">{formatInr(o.totalAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Financial Ledger */}
            <div className="glass-3d p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-1.5">
                  <Store className="h-4 w-4 text-emerald-brand" /> Recent Immutable Ledger
                </h2>
                <Link href="/app/reports" className="text-xs font-bold text-emerald-brand hover:underline">View Reports</Link>
              </div>
              <div className="table-wrap">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">Source</th>
                      <th className="th">Type</th>
                      <th className="th text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentLedger.map((l) => (
                      <tr key={l.id}>
                        <td className="td">
                          <div className="font-mono text-xs font-bold text-navy">{l.sourceRef}</div>
                          <div className="text-[10px] text-slate-400">{formatDateTime(l.createdAt)}</div>
                        </td>
                        <td className="td text-xs">{l.entryType}</td>
                        <td className={`td text-right font-bold text-xs ${l.direction === "CREDIT" ? "text-emerald-brand" : "text-rose-600"}`}>
                          {l.direction === "CREDIT" ? "+" : "-"}{formatInr(l.amountInr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
