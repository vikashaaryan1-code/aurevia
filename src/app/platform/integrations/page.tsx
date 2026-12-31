"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, RefreshCw, ShieldCheck, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";

interface InventoryItem {
  category: string;
  name: string;
  authMethod: string;
  docsUrl: string;
  sandboxStatus: string;
  productionStatus: string;
  missingConfig: string[];
  rollbackPlan: string;
}

export default function IntegrationsCentrePage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [appMode, setAppMode] = useState("DEMO_PILOT");
  const [gatewaysCount, setGatewaysCount] = useState(0);
  const [err, setErr] = useState("");

  async function load() {
    const res = await fetch("/api/v1/integrations");
    const json = await res.json();
    if (json.ok) {
      setInventory(json.data.inventory);
      setAppMode(json.data.appMode);
      setGatewaysCount(json.data.gatewaysConfigured);
    } else {
      setErr(json.message || "Admin role required.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <AppShell
      title="Universal API Integration & Maintenance Centre"
      subtitle="Honest server configuration inventory, official docs, missing credentials & controlled rollback plans"
      actions={
        <div className="flex gap-2">
          <Link href="/platform/gateways" className="btn-primary py-2 text-xs">Configure Payment APIs</Link>
          <button onClick={load} className="btn-secondary py-2 text-xs"><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
        </div>
      }
    >
      <div className="space-y-6">
        {err && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">{err}</div>}

        <div className="perspective-stage grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard title="Runtime Mode" value={appMode} tone="navy" icon={<Wrench className="h-4 w-4" />} />
          <KpiCard title="Configured Gateways" value={gatewaysCount} sub="Razorpay, Soupay, UPI QR+" tone="emerald" icon={<ShieldCheck className="h-4 w-4" />} />
          <KpiCard title="Tracked Categories" value={inventory.length} sub="Never fakes live status" tone="amber" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {inventory.map((item) => (
            <div key={item.name} className="glass-3d p-5 text-xs space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-extrabold text-emerald-brand">{item.category}</span>
                  <h2 className="text-sm font-extrabold text-navy">{item.name}</h2>
                </div>
                <StatusBadge
                  status={item.productionStatus.includes("CONFIGURED") || item.productionStatus.includes("READY") ? "VERIFIED" : "PENDING"}
                  label={item.productionStatus.replace(/_/g, " ")}
                />
              </div>
              <div className="text-slate-600"><strong>Auth:</strong> {item.authMethod}</div>
              <div className="text-slate-600"><strong>Sandbox:</strong> {item.sandboxStatus.replace(/_/g, " ")}</div>
              {item.missingConfig.length > 0 && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-900">
                  <strong>Missing / Required for Production:</strong> {item.missingConfig.join(", ")}
                </div>
              )}
              <div className="text-[11px] text-slate-500"><strong>Rollback:</strong> {item.rollbackPlan}</div>
              <a href={item.docsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-emerald-brand hover:underline">
                Official Docs <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
