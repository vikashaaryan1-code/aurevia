"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/constants";

interface OutletItem {
  id: string;
  outletCode: string;
  name: string;
  city: string;
  status: string;
  drugLicenceStatus: string;
  drugLicenceExpiry?: string;
  isOpen?: boolean;
  operatingHours?: string;
  deliveryEnabled?: boolean;
  pickupEnabled?: boolean;
}

export default function SettingsPage() {
  const [outlets, setOutlets] = useState<OutletItem[]>([]);
  const [hoursDraft, setHoursDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/v1/dashboard")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          const list: OutletItem[] = json.data.outlets || [];
          setOutlets(list);
          const drafts: Record<string, string> = {};
          for (const o of list) {
            drafts[o.id] = o.operatingHours || "08:00-22:00";
          }
          setHoursDraft(drafts);
        }
      });
  }, []);

  async function updateOutletOps(
    outletId: string,
    patch: Partial<Pick<OutletItem, "isOpen" | "operatingHours" | "deliveryEnabled" | "pickupEnabled">>
  ) {
    setSavingId(outletId);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outletId, ...patch }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setNotice({ kind: "err", text: json.error?.message || "Failed to update outlet settings." });
        return;
      }
      setOutlets((prev) => prev.map((item) => (item.id === outletId ? { ...item, ...json.data } : item)));
      setNotice({ kind: "ok", text: `Updated ${json.data.name} (${json.data.outletCode}).` });
    } catch {
      setNotice({ kind: "err", text: "Network error while saving outlet settings." });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <AppShell
      title="Outlet Licences & Configuration"
      subtitle="Per-premises drug licence tracking & operational readiness"
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href="/documents-studio" className="btn-secondary py-2 text-xs">
            Dual-Logo Studio
          </Link>
          <Link href="/renewals" className="btn-gold py-2 text-xs">
            Auto-Renewal Alerts
          </Link>
          <Link href="/commissions" className="btn-secondary py-2 text-xs">
            Commission Slabs
          </Link>
          <Link href="/app/settings/security" className="btn-navy py-2 text-xs">
            Security &amp; Active Sessions
          </Link>
        </div>
      }
    >
      <div className="space-y-4">
        {notice && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
              notice.kind === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {notice.text}
          </div>
        )}
        {outlets.map((o) => (
          <div key={o.id} className="glass-3d p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-mono text-xs font-bold text-emerald-brand">{o.outletCode}</div>
                <h3 className="text-base font-extrabold text-navy">{o.name}</h3>
                <p className="text-xs text-slate-500">{o.city} • Expiry: {o.drugLicenceExpiry ? formatDate(o.drugLicenceExpiry) : "—"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={o.status} label={`Outlet: ${o.status}`} />
                <StatusBadge status={o.drugLicenceStatus} label={`Licence: ${o.drugLicenceStatus}`} />
                <Link href="/compliance" className="btn-secondary py-1.5 px-3 text-xs">Manage in Compliance</Link>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingId === o.id}
                  onClick={() => updateOutletOps(o.id, { isOpen: !(o.isOpen ?? true) })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    o.isOpen ?? true
                      ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                      : "bg-rose-100 text-rose-800 hover:bg-rose-200"
                  }`}
                >
                  {(o.isOpen ?? true) ? "Store Open" : "Store Closed"}
                </button>
                <button
                  type="button"
                  disabled={savingId === o.id}
                  onClick={() => updateOutletOps(o.id, { deliveryEnabled: !(o.deliveryEnabled ?? true) })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    o.deliveryEnabled ?? true
                      ? "bg-sky-100 text-sky-800 hover:bg-sky-200"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Delivery: {(o.deliveryEnabled ?? true) ? "ON" : "OFF"}
                </button>
                <button
                  type="button"
                  disabled={savingId === o.id}
                  onClick={() => updateOutletOps(o.id, { pickupEnabled: !(o.pickupEnabled ?? true) })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    o.pickupEnabled ?? true
                      ? "bg-sky-100 text-sky-800 hover:bg-sky-200"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Counter Pickup: {(o.pickupEnabled ?? true) ? "ON" : "OFF"}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={hoursDraft[o.id] ?? o.operatingHours ?? "08:00-22:00"}
                  onChange={(e) => setHoursDraft((prev) => ({ ...prev, [o.id]: e.target.value }))}
                  placeholder="08:00-22:00"
                  aria-label={`Operating hours for ${o.name}`}
                  className="w-32 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                />
                <button
                  type="button"
                  disabled={savingId === o.id}
                  onClick={() => updateOutletOps(o.id, { operatingHours: hoursDraft[o.id] ?? "08:00-22:00" })}
                  className="btn-navy py-1.5 px-3 text-xs"
                >
                  {savingId === o.id ? "Saving..." : "Save Hours"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
