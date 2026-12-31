"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, QrCode, Search, ShieldAlert } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusBadge } from "@/components/ui";

interface BatchResult {
  found: boolean;
  batchNumber: string;
  productName?: string;
  manufacturer?: string;
  genericComposition?: string;
  expiryDate?: string | null;
  recalled?: boolean;
  recallReason?: string | null;
  isExpired?: boolean;
  status: string;
  message?: string;
}

export default function VerifyBatchPage() {
  const [query, setQuery] = useState("DX-2025-882");
  const [result, setResult] = useState<BatchResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [ticketNotice, setTicketNotice] = useState("");

  async function runVerify(batchText: string) {
    const clean = batchText.trim();
    if (!clean) return;
    setBusy(true);
    setTicketNotice("");
    try {
      const res = await fetch(`/api/v1/darkstore?batch=${encodeURIComponent(clean)}`);
      const j = await res.json();
      if (j.ok) setResult(j.data);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const param =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("batch")
        : null;
    const initial = param?.trim() || "DX-2025-882";
    setQuery(initial);
    runVerify(initial);
  }, []);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    await runVerify(query);
  }

  async function reportBatchIssue() {
    if (!result) return;
    const res = await fetch("/api/v1/support/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: "PRESCRIPTION",
        urgency: "CRITICAL",
        subject: `Batch Safety Alert: ${result.batchNumber} (${result.status})`,
        description: `Patient/staff flagged batch ${result.batchNumber} via Verify Batch QR (${result.recallReason || result.message || "Requires R.Ph check"}).`,
      }),
    });
    const j = await res.json();
    if (j.ok) {
      setTicketNotice(`Alert Ticket Raised: ${j.data.ticketCode} — Routed to R.Ph for immediate 15-min review.`);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader subtitle="Anti-Counterfeit Batch QR Verification" />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-12 space-y-6">
        <div className="glass-banner-light p-6 sm:p-8 text-center space-y-2 border-[#D49B27]/50">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#041E42] to-[#0A2E66] border border-[#D49B27]/60 mx-auto flex items-center justify-center text-[#F3D37A] shadow-md">
            <QrCode className="h-6 w-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy">Verify Medicine Batch &amp; Expiry</h1>
          <p className="text-xs text-slate-600 max-w-lg mx-auto">
            Scan or type any batch number printed on your strip or box to check pilot registry authenticity, expiry date, and active manufacturer recall holds.
          </p>
        </div>

        <form onSubmit={verify} className="glass-3d p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              className="input text-sm font-mono flex-1"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter batch number (e.g. DX-2025-882)"
              required
            />
            <button disabled={busy} type="submit" className="btn-primary text-xs px-5 py-2.5 justify-center">
              <Search className="h-4 w-4" /> {busy ? "Checking..." : "Verify"}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-slate-500 font-semibold">Quick Test:</span>
            {[
              { code: "DX-2025-882", label: "DX-2025-882 (Recall Alert)" },
              { code: "B26-007-A", label: "B26-007-A (Valid Stock)" },
            ].map((sample) => (
              <button
                key={sample.code}
                type="button"
                onClick={() => {
                  setQuery(sample.code);
                  runVerify(sample.code);
                }}
                className="rounded-full border border-emerald-border bg-emerald-light/60 px-2.5 py-0.5 font-bold text-emerald-brand hover:bg-emerald-brand hover:text-white transition"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </form>

        {result && (
          <div
            className={`glass-3d p-6 space-y-3 text-xs ${
              result.recalled || result.isExpired
                ? "border-rose-300 bg-rose-50/80"
                : result.found
                ? "border-emerald-border bg-emerald-light/40"
                : "border-amber-200 bg-amber-50/70"
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-navy">Batch: {result.batchNumber}</span>
                  <StatusBadge status={result.recalled ? "RECALLED" : result.isExpired ? "EXPIRED" : result.found ? "VERIFIED" : "REVIEW_REQUIRED"} label={result.status.replace(/_/g, " ")} />
                </div>
              </div>
              <img
                src={`/api/v1/qr?data=${encodeURIComponent(`BATCH:${result.batchNumber}|STATUS:${result.status}`)}`}
                alt="Batch Verification QR"
                className="h-16 w-16 rounded-xl border border-[#D49B27]/50 bg-white p-1 shrink-0 shadow-sm"
              />
            </div>

            {result.recalled ? (
              <div className="flex items-start gap-2 text-rose-800 font-bold">
                <ShieldAlert className="h-5 w-5 shrink-0" />
                <span>DO NOT CONSUME OR DISPENSE: {result.recallReason}</span>
              </div>
            ) : result.found ? (
              <div className="space-y-1 text-navy">
                <div className="flex items-center gap-1.5 font-extrabold text-emerald-brand">
                  <CheckCircle2 className="h-4 w-4" /> Matched in Pilot Registry
                </div>
                <div><strong>Product:</strong> {result.productName}</div>
                <div><strong>Composition:</strong> {result.genericComposition}</div>
                <div><strong>Manufacturer:</strong> {result.manufacturer}</div>
                <div><strong>Expiry:</strong> {result.expiryDate || "Check strip"}</div>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-amber-900">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <span>{result.message}</span>
              </div>
            )}

            <p className="text-[10px] text-slate-500 pt-2 border-t border-slate-200/80">
              Synthetic pilot registry check only. Always verify statutory CDSCO/state drug safety notices and inspect physical pack seals.
            </p>

            {(result.recalled || result.isExpired || !result.found) && (
              <div className="pt-1 space-y-2">
                <button type="button" onClick={reportBatchIssue} className="btn-danger py-2 px-4 text-xs">
                  <ShieldAlert className="h-3.5 w-3.5" /> Report Batch / Adverse Issue to R.Ph
                </button>
                {ticketNotice && (
                  <div className="rounded-xl bg-white border border-emerald-border p-2.5 text-[11px] font-bold text-emerald-brand">
                    {ticketNotice}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold">
          <Link href="/directory" className="text-emerald-brand hover:underline">
            Nearest Licensed Medical Stores →
          </Link>
          <Link href="/pharmacy-pro" className="text-navy hover:underline">
            ← Pharmacy Pro &amp; Recall Tower (Staff)
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
