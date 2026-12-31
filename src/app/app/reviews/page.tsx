"use client";

import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

interface ReviewRow {
  id: string;
  overallRating: number;
  comment: string;
  verifiedBadge: boolean;
  aiSentiment?: string;
  publicResponse?: string;
  responseDraft?: string;
  createdAt: string;
  order: { reference: string };
  customer: { name: string };
}

interface TicketRow {
  id: string;
  ticketCode: string;
  category: string;
  urgency: string;
  status: string;
  subject: string;
  orderRef?: string;
  createdAt: string;
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);

  async function load() {
    const [rr, tr] = await Promise.all([
      fetch("/api/v1/reviews").then((r) => r.json()),
      fetch("/api/v1/support/tickets").then((r) => r.json()),
    ]);
    if (rr.ok) setReviews(rr.data);
    if (tr.ok) setTickets(tr.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function respond(id: string, draft?: string) {
    const text = window.prompt("Approved public response (never disclose health/Rx details):", draft || "Thank you for your feedback!");
    if (!text) return;
    await fetch("/api/v1/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, publicResponse: text }),
    });
    load();
  }

  async function resolveTicket(id: string) {
    const note = window.prompt("Resolution note:");
    if (!note) return;
    await fetch("/api/v1/support/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "RESOLVED", resolutionNotes: note }),
    });
    load();
  }

  return (
    <AppShell
      title="Verified Reviews & Service Recovery"
      subtitle="Only COMPLETED orders can submit reviews • Negative reviews auto-open service recovery cases"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold text-navy flex items-center gap-1.5">
            <Star className="h-4 w-4 text-gold-brand" /> Verified Reviews ({reviews.length})
          </h2>
          {reviews.map((r) => (
            <div key={r.id} className="glass-3d p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div className="font-bold text-navy">
                  {"★".repeat(r.overallRating)} <span className="ml-1 text-emerald-brand">Verified Buyer ({r.order.reference})</span>
                </div>
                {r.aiSentiment && <StatusBadge status={r.aiSentiment} label={`AI: ${r.aiSentiment}`} />}
              </div>
              <p className="text-ink">{r.comment}</p>
              <div className="text-[10px] text-slate-400">{r.customer.name} • {formatDateTime(r.createdAt)}</div>
              {r.publicResponse ? (
                <div className="rounded bg-emerald-light border border-emerald-border p-2 text-[11px] text-emerald-brand">
                  <strong>Outlet Response:</strong> {r.publicResponse}
                </div>
              ) : (
                <button onClick={() => respond(r.id, r.responseDraft)} className="btn-secondary py-1 px-2.5 text-[11px]">
                  Approve & Post Response
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-extrabold text-navy">Support & Service Recovery Tickets ({tickets.length})</h2>
          {tickets.map((t) => (
            <div key={t.id} className="glass-3d p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-navy">{t.ticketCode}</span>
                <div className="flex gap-1.5">
                  <StatusBadge status={t.urgency} />
                  <StatusBadge status={t.status} />
                </div>
              </div>
              <div className="font-bold text-ink">{t.subject}</div>
              <div className="text-[11px] text-slate-500">{t.category} {t.orderRef ? `• Order ${t.orderRef}` : ""}</div>
              {t.status !== "RESOLVED" && (
                <button onClick={() => resolveTicket(t.id)} className="btn-primary py-1 px-2.5 text-[11px]">
                  Mark Resolved
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
