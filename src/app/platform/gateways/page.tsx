"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, PlusCircle, ShieldCheck, Trash2, UserCheck, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

interface GatewayConfig {
  id: string;
  provider: string;
  displayName: string;
  merchantId?: string;
  apiKeyId?: string;
  apiSecretMasked?: string;
  upiVpa?: string;
  mode: string;
  isEnabled: boolean;
  isDefault: boolean;
}

interface RegistrationItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  businessName?: string;
  city?: string;
  gstOrLicenceNo?: string;
  registrationStatus: string;
  approvalNote?: string;
  createdAt: string;
  memberships: Array<{ role: string; tenant: { name: string; status: string } }>;
}

export default function GatewaysAndApprovalsPage() {
  const [tab, setTab] = useState<"gateways" | "approvals">("gateways");
  const [gateways, setGateways] = useState<GatewayConfig[]>([]);
  const [catalog, setCatalog] = useState<Array<{ provider: string; label: string; docsHint: string }>>([]);
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Add/Edit Gateway Form
  const [provider, setProvider] = useState("RAZORPAY");
  const [displayName, setDisplayName] = useState("Razorpay Live / Sandbox");
  const [merchantId, setMerchantId] = useState("");
  const [apiKeyId, setApiKeyId] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [upiVpa, setUpiVpa] = useState("aureviahealth@icici");
  const [mode, setMode] = useState<"SANDBOX" | "LIVE">("SANDBOX");
  const [isDefault, setIsDefault] = useState(false);

  async function loadAll() {
    const [gwRes, regRes] = await Promise.all([
      fetch("/api/v1/payments/gateways").then((r) => r.json()),
      fetch("/api/v1/admin/registrations").then((r) => r.json()),
    ]);
    if (gwRes.ok) {
      setGateways(gwRes.data.gateways);
      setCatalog(gwRes.data.catalog);
    } else {
      setErr(gwRes.message || "Admin/Finance login required.");
    }
    if (regRes.ok) {
      setRegistrations(regRes.data.registrations);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveGateway(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/v1/payments/gateways", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider,
        displayName,
        merchantId,
        apiKeyId,
        apiSecret,
        webhookSecret,
        upiVpa,
        mode,
        isEnabled: true,
        isDefault,
      }),
    });
    const json = await res.json();
    if (!json.ok) setErr(json.message || "Failed to save gateway.");
    else {
      setMsg(`Saved ${provider} API configuration (secret masked & audit-logged).`);
      setApiSecret("");
      setWebhookSecret("");
      loadAll();
    }
  }

  async function toggleGateway(gw: GatewayConfig, patch: Partial<GatewayConfig>) {
    await fetch("/api/v1/payments/gateways", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: gw.id,
        provider: gw.provider,
        displayName: gw.displayName,
        merchantId: gw.merchantId || "",
        apiKeyId: gw.apiKeyId || "",
        upiVpa: gw.upiVpa || "",
        mode: gw.mode,
        isEnabled: patch.isEnabled ?? gw.isEnabled,
        isDefault: patch.isDefault ?? gw.isDefault,
      }),
    });
    loadAll();
  }

  async function deleteGateway(id: string) {
    await fetch(`/api/v1/payments/gateways?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    loadAll();
  }

  async function decideRegistration(userId: string, decision: "APPROVED" | "REJECTED") {
    const res = await fetch("/api/v1/admin/registrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, decision }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg(`Registration ${decision} & audit-logged.`);
      loadAll();
    } else {
      setErr(json.message || "Approval action failed.");
    }
  }

  return (
    <AppShell
      title="Payment Gateways & Partner Approvals"
      subtitle="Configure Razorpay, Soupay, UPI Dynamic QR & multi-gateway APIs + approve Business registrations"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setTab("gateways")} className={tab === "gateways" ? "btn-navy text-xs py-2" : "btn-secondary text-xs py-2"}>
            <CreditCard className="h-3.5 w-3.5" /> Multi-Payment Gateway APIs ({gateways.length})
          </button>
          <button onClick={() => setTab("approvals")} className={tab === "approvals" ? "btn-navy text-xs py-2" : "btn-secondary text-xs py-2"}>
            <UserCheck className="h-3.5 w-3.5" /> Business Registration Approvals ({registrations.filter((r) => r.registrationStatus === "PENDING_APPROVAL").length} pending)
          </button>
        </div>

        {msg && <div className="rounded-xl bg-emerald-light border border-emerald-border px-4 py-2.5 text-xs font-bold text-emerald-brand">{msg}</div>}
        {err && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-800">{err}</div>}

        {tab === "gateways" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 glass-3d p-5">
              <h2 className="text-sm font-extrabold text-navy flex items-center gap-2 mb-4">
                <PlusCircle className="h-4 w-4 text-emerald-brand" /> Add / Configure Payment Gateway API
              </h2>
              <form onSubmit={saveGateway} className="space-y-3 text-xs">
                <div>
                  <label className="label">Gateway Provider</label>
                  <select className="input text-xs" value={provider} onChange={(e) => {
                    const val = e.target.value;
                    setProvider(val);
                    const found = catalog.find((c) => c.provider === val);
                    if (found) setDisplayName(found.label);
                  }}>
                    {catalog.map((c) => (
                      <option key={c.provider} value={c.provider}>{c.label} ({c.provider})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Display Name</label>
                  <input className="input text-xs" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="label">Merchant ID</label>
                    <input className="input text-xs" value={merchantId} onChange={(e) => setMerchantId(e.target.value)} placeholder="merchant_..." />
                  </div>
                  <div>
                    <label className="label">Mode</label>
                    <select className="input text-xs" value={mode} onChange={(e) => setMode(e.target.value as "SANDBOX" | "LIVE")}>
                      <option value="SANDBOX">SANDBOX</option>
                      <option value="LIVE">LIVE</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label">API Key ID / Public Key</label>
                  <input className="input font-mono text-xs" value={apiKeyId} onChange={(e) => setApiKeyId(e.target.value)} placeholder="rzp_live_... or sp_key_..." />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="label">API Secret / Salt</label>
                    <input type="password" className="input font-mono text-xs" value={apiSecret} onChange={(e) => setApiSecret(e.target.value)} placeholder="Stored hashed/masked" />
                  </div>
                  <div>
                    <label className="label">Webhook Secret</label>
                    <input type="password" className="input font-mono text-xs" value={webhookSecret} onChange={(e) => setWebhookSecret(e.target.value)} placeholder="whsec_..." />
                  </div>
                </div>
                <div>
                  <label className="label">UPI VPA (for Dynamic QR)</label>
                  <input className="input font-mono text-xs" value={upiVpa} onChange={(e) => setUpiVpa(e.target.value)} placeholder="aureviahealth@icici" />
                </div>
                <label className="inline-flex items-center gap-2 font-bold text-navy cursor-pointer">
                  <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="accent-emerald-brand" />
                  Set as Default Checkout Gateway
                </label>
                <button type="submit" className="btn-primary w-full py-2.5 text-xs">
                  <ShieldCheck className="h-3.5 w-3.5" /> Save Gateway API Config
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {gateways.map((gw) => (
                <div key={gw.id} className="glass-3d p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-navy text-sm">{gw.displayName}</span>
                      <StatusBadge status={gw.isEnabled ? "ACTIVE" : "SUSPENDED"} label={gw.provider} />
                      {gw.isDefault && <span className="rounded-full bg-gold-soft border border-gold-border px-2 py-0.5 text-[10px] font-extrabold text-gold-dark">DEFAULT</span>}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Mode: {gw.mode} • Key: {gw.apiKeyId || "—"} • Secret: {gw.apiSecretMasked || "—"} • UPI: {gw.upiVpa || "—"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => toggleGateway(gw, { isEnabled: !gw.isEnabled })} className="btn-secondary py-1 px-2.5 text-[11px]">
                      {gw.isEnabled ? "Disable" : "Enable"}
                    </button>
                    {!gw.isDefault && (
                      <button onClick={() => toggleGateway(gw, { isDefault: true })} className="btn-gold py-1 px-2.5 text-[11px]">
                        Make Default
                      </button>
                    )}
                    <button onClick={() => deleteGateway(gw.id)} className="btn-danger py-1 px-2.5 text-[11px]" title="Delete Gateway">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "approvals" && (
          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3">Registered Business / Clinic / Pharmacy Accounts</h2>
            <div className="table-wrap">
              <table className="w-full text-xs">
                <thead>
                  <tr>
                    <th className="th">Applicant &amp; Business</th>
                    <th className="th">Contact &amp; Licence</th>
                    <th className="th">Role</th>
                    <th className="th">Status</th>
                    <th className="th">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.length === 0 ? (
                    <tr><td colSpan={5} className="td text-center text-slate-500 py-6">No business registrations submitted yet.</td></tr>
                  ) : (
                    registrations.map((r) => (
                      <tr key={r.id}>
                        <td className="td">
                          <div className="font-extrabold text-navy">{r.businessName || r.name}</div>
                          <div className="text-[11px] text-slate-500">{r.name} • {r.city || "India"} • {formatDateTime(r.createdAt)}</div>
                        </td>
                        <td className="td">
                          <div>{r.email}</div>
                          <div className="text-[10px] font-mono text-slate-500">{r.phone} • {r.gstOrLicenceNo || "No GST/DL"}</div>
                        </td>
                        <td className="td font-mono text-[11px]">{r.memberships[0]?.role || "—"}</td>
                        <td className="td"><StatusBadge status={r.registrationStatus === "APPROVED" ? "VERIFIED" : r.registrationStatus === "REJECTED" ? "REJECTED" : "PENDING"} label={r.registrationStatus} /></td>
                        <td className="td">
                          {r.registrationStatus !== "APPROVED" && (
                            <div className="flex gap-1.5">
                              <button onClick={() => decideRegistration(r.id, "APPROVED")} className="btn-primary py-1 px-2.5 text-[11px]">
                                <CheckCircle2 className="h-3 w-3" /> Approve
                              </button>
                              <button onClick={() => decideRegistration(r.id, "REJECTED")} className="btn-danger py-1 px-2.5 text-[11px]">
                                <XCircle className="h-3 w-3" /> Reject
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
