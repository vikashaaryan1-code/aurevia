"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Megaphone, PauseCircle, ShieldAlert, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface Placement {
  id: string;
  advertiserName: string;
  campaignName: string;
  destinationUrl: string;
  placementSlot: string;
  budgetInr: number;
  impressions: number;
  clicks: number;
  sponsoredLabel: string;
  status: string;
  legalReviewedBy?: string;
}

export default function SponsoredAdsPage() {
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [advertiserName, setAdvertiserName] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("https://aureviahealth.demo/services");
  const [placementSlot, setPlacementSlot] = useState("HOMEPAGE");
  const [budgetInr, setBudgetInr] = useState(5000);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function load() {
    const res = await fetch("/api/v1/ads");
    const json = await res.json();
    if (json.ok) setPlacements(json.data.placements);
    else setErr(json.message || "Admin/Marketing role required.");
  }

  useEffect(() => {
    load();
  }, []);

  async function createPlacement(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/v1/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "CREATE_PLACEMENT",
        advertiserName,
        campaignName,
        destinationUrl,
        placementSlot,
        budgetInr: Number(budgetInr),
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg("Sponsored placement submitted for Legal/Compliance review.");
      setAdvertiserName("");
      setCampaignName("");
      load();
    } else {
      setErr(json.message || "Submission failed.");
    }
  }

  async function reviewPlacement(id: string, status: "APPROVED" | "ACTIVE" | "PAUSED" | "REJECTED") {
    const res = await fetch("/api/v1/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "REVIEW_PLACEMENT", id, status }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg(`Placement updated to ${status}.`);
      load();
    } else {
      setErr(json.message || "Review failed.");
    }
  }

  return (
    <AppShell
      title="Sponsored Placement & Advertisement Manager"
      subtitle="Explicit 'Sponsored' labelling, medical-claim policy screening & zero PHI targeting"
    >
      <div className="space-y-6">
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong>Clinical Separation Rule:</strong> Sponsored placements are strictly prohibited inside prescriptions, diagnostic lab reports, discharge summaries, or clinical certificates, and never use patient PHI for targeting.
          </span>
        </div>

        {msg && <div className="rounded-xl bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-bold text-emerald-brand">{msg}</div>}
        {err && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2 text-xs text-rose-800">{err}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={createPlacement} className="lg:col-span-4 glass-3d p-5 space-y-3 text-xs">
            <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-emerald-brand" /> Submit Sponsored Placement
            </h2>
            <div><label className="label">Advertiser / Partner Name</label><input className="input text-xs" required value={advertiserName} onChange={(e) => setAdvertiserName(e.target.value)} /></div>
            <div><label className="label">Campaign Headline</label><input className="input text-xs" required value={campaignName} onChange={(e) => setCampaignName(e.target.value)} placeholder="e.g. Preventive Health Checkup" /></div>
            <div><label className="label">Destination URL</label><input type="url" className="input text-xs" required value={destinationUrl} onChange={(e) => setDestinationUrl(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">Allowed Slot</label>
                <select className="input text-xs" value={placementSlot} onChange={(e) => setPlacementSlot(e.target.value)}>
                  <option value="HOMEPAGE">Homepage</option>
                  <option value="SERVICE_PAGE">Service Pages</option>
                  <option value="DOCTOR_DISCOVERY">Doctor Discovery</option>
                  <option value="PHARMACY_CATALOGUE">Pharmacy Catalogue</option>
                  <option value="LAB_PAGE">Diagnostics Page</option>
                  <option value="PARTNER_PAGE">Franchise / Partner</option>
                </select>
              </div>
              <div><label className="label">Budget (INR)</label><input type="number" min={0} className="input text-xs" value={budgetInr} onChange={(e) => setBudgetInr(Number(e.target.value))} /></div>
            </div>
            <button type="submit" className="btn-primary w-full py-2.5 text-xs">Submit for Legal Review</button>
          </form>

          <div className="lg:col-span-8 glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3">Campaign Approvals &amp; Placements</h2>
            <div className="table-wrap">
              <table className="w-full text-xs">
                <thead><tr><th className="th">Campaign</th><th className="th">Slot &amp; Budget</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
                <tbody>
                  {placements.length === 0 ? (
                    <tr><td colSpan={4} className="td text-center text-slate-500 py-6">No sponsored placements submitted yet.</td></tr>
                  ) : (
                    placements.map((p) => (
                      <tr key={p.id}>
                        <td className="td">
                          <div className="font-extrabold text-navy">{p.campaignName}</div>
                          <div className="text-[10px] text-slate-500">{p.advertiserName} • Label: <strong>{p.sponsoredLabel}</strong></div>
                        </td>
                        <td className="td"><div>{p.placementSlot}</div><div className="text-[10px] text-slate-500">{formatInr(p.budgetInr)}</div></td>
                        <td className="td"><StatusBadge status={p.status} /></td>
                        <td className="td">
                          <div className="flex flex-wrap gap-1">
                            {p.status === "PENDING_REVIEW" && (
                              <>
                                <button onClick={() => reviewPlacement(p.id, "ACTIVE")} className="btn-primary py-1 px-2 text-[10px]"><CheckCircle2 className="h-3 w-3" /> Activate</button>
                                <button onClick={() => reviewPlacement(p.id, "REJECTED")} className="btn-danger py-1 px-2 text-[10px]"><XCircle className="h-3 w-3" /> Reject</button>
                              </>
                            )}
                            {p.status === "ACTIVE" && (
                              <button onClick={() => reviewPlacement(p.id, "PAUSED")} className="btn-secondary py-1 px-2 text-[10px]"><PauseCircle className="h-3 w-3" /> Pause</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
