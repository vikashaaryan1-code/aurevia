"use client";

import React, { useEffect, useState } from "react";
import { MessageCircle, PlusCircle, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";

interface WaConfig {
  id: string;
  franchiseCode: string;
  franchiseName: string;
  whatsappNumber: string;
  phoneNumberId?: string;
  businessAccountId?: string;
  apiTokenMasked?: string;
  webhookVerifyToken?: string;
  chatbotEnabled: boolean;
  botGreetingEn: string;
  botGreetingHi: string;
  isActive: boolean;
}

export default function FranchiseWhatsAppPage() {
  const [configs, setConfigs] = useState<WaConfig[]>([]);
  const [franchiseCode, setFranchiseCode] = useState("ADPH-FR-000123");
  const [franchiseName, setFranchiseName] = useState("Makkah Smart Pharmacy & Clinic");
  const [whatsappNumber, setWhatsappNumber] = useState("+919876543210");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [businessAccountId, setBusinessAccountId] = useState("");
  const [apiToken, setApiToken] = useState("");
  const [webhookVerifyToken, setWebhookVerifyToken] = useState("aurevia_wa_verify");
  const [botGreetingEn, setBotGreetingEn] = useState("Welcome to AUREVIA HEALTH! Ask about nearby doctors, medicine timings, or book in 30 seconds.");
  const [botGreetingHi, setBotGreetingHi] = useState("AUREVIA HEALTH में आपका स्वागत है! नज़दीकी डॉक्टर या दवाई समय की जानकारी पाएं।");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function load() {
    const res = await fetch("/api/v1/whatsapp/config");
    const json = await res.json();
    if (json.ok) setConfigs(json.data.configs);
    else setErr(json.message || "Admin/Franchise login required.");
  }

  useEffect(() => {
    load();
  }, []);

  function editRow(c: WaConfig) {
    setFranchiseCode(c.franchiseCode);
    setFranchiseName(c.franchiseName);
    setWhatsappNumber(c.whatsappNumber);
    setPhoneNumberId(c.phoneNumberId || "");
    setBusinessAccountId(c.businessAccountId || "");
    setBotGreetingEn(c.botGreetingEn);
    setBotGreetingHi(c.botGreetingHi);
    setMsg(`Loaded ${c.franchiseCode} into editor — update with your own WhatsApp number & Save.`);
  }

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/v1/whatsapp/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        franchiseCode,
        franchiseName,
        whatsappNumber,
        phoneNumberId,
        businessAccountId,
        apiToken,
        webhookVerifyToken,
        chatbotEnabled: true,
        botGreetingEn,
        botGreetingHi,
        isActive: true,
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg(`Saved WhatsApp Cloud API & Chatbot for ${json.data.config.franchiseCode} (${json.data.config.whatsappNumber}).`);
      setApiToken("");
      load();
    } else setErr(json.message || "Failed to save config.");
  }

  return (
    <AppShell
      title="Per-Franchise WhatsApp API & Chatbot Builder"
      subtitle="Assign a dedicated WhatsApp number, Meta Cloud API credentials & bilingual chatbot per franchise model"
    >
      <div className="space-y-6">
        {msg && <div className="rounded-xl bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-bold text-emerald-brand">{msg}</div>}
        {err && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2 text-xs text-rose-800">{err}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={saveConfig} className="lg:col-span-5 glass-3d p-5 space-y-3 text-xs">
            <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
              <PlusCircle className="h-4 w-4 text-emerald-brand" /> Configure Franchise WhatsApp Number &amp; API
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">Franchise Code</label><input className="input font-mono text-xs" required value={franchiseCode} onChange={(e) => setFranchiseCode(e.target.value)} /></div>
              <div><label className="label">Dedicated WhatsApp #</label><input className="input font-mono text-xs" required value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} /></div>
            </div>
            <div><label className="label">Franchise / Branch Name</label><input className="input text-xs" required value={franchiseName} onChange={(e) => setFranchiseName(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">Phone Number ID</label><input className="input font-mono text-xs" value={phoneNumberId} onChange={(e) => setPhoneNumberId(e.target.value)} placeholder="Meta Phone ID" /></div>
              <div><label className="label">WABA Business ID</label><input className="input font-mono text-xs" value={businessAccountId} onChange={(e) => setBusinessAccountId(e.target.value)} placeholder="WABA ID" /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">WhatsApp API Token</label><input type="password" className="input font-mono text-xs" value={apiToken} onChange={(e) => setApiToken(e.target.value)} placeholder="Stored hashed/masked" /></div>
              <div><label className="label">Webhook Verify Token</label><input className="input font-mono text-xs" value={webhookVerifyToken} onChange={(e) => setWebhookVerifyToken(e.target.value)} /></div>
            </div>
            <div><label className="label">Chatbot Greeting (English)</label><textarea className="input text-xs" rows={2} value={botGreetingEn} onChange={(e) => setBotGreetingEn(e.target.value)} /></div>
            <div><label className="label">Chatbot Greeting (हिन्दी)</label><textarea className="input text-xs" rows={2} value={botGreetingHi} onChange={(e) => setBotGreetingHi(e.target.value)} /></div>
            <button type="submit" className="btn-primary w-full py-2.5 text-xs">
              <ShieldCheck className="h-3.5 w-3.5" /> Save Franchise WhatsApp Bot
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-2xl border border-emerald-border bg-emerald-light/40 p-3.5 text-xs text-navy space-y-1">
              <div className="font-extrabold">Own WhatsApp Number or Free Meta Cloud API Test Number</div>
              <p className="text-[11px] text-slate-600">
                1. <strong>Use Your Own Number (Instant, Free):</strong> Click <strong>Edit Number</strong> on <code>AUREVIA-HQ-VIRTUAL</code> (or any franchise), enter your real WhatsApp number, and Save — Care Bot &amp; Storefront immediately route to your real WhatsApp.
                <br />
                2. <strong>Free Meta Cloud API Test Number:</strong> Create a free Meta App at <code>developers.facebook.com</code> → WhatsApp → API Setup to get a free Meta Test Number, <code>Phone Number ID</code>, <code>WABA ID</code> &amp; Access Token.
              </p>
            </div>
            {configs.map((c) => {
              const digits = c.whatsappNumber.replace(/[^0-9]/g, "");
              return (
              <div key={c.id} className="glass-3d p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-emerald-brand">{c.franchiseCode}</span>
                    <h3 className="text-sm font-extrabold text-navy">{c.franchiseName}</h3>
                  </div>
                  <StatusBadge status={c.isActive && c.chatbotEnabled ? "ACTIVE" : "PAUSED"} label={c.chatbotEnabled ? "BOT ACTIVE" : "PAUSED"} />
                </div>
                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1 font-bold text-navy"><MessageCircle className="h-3.5 w-3.5 text-[#25D366]" /> {c.whatsappNumber}</span>
                  <span>Phone ID: {c.phoneNumberId || "—"}</span>
                  <span>Token: {c.apiTokenMasked || "—"}</span>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 text-[11px] text-slate-600">
                  <strong>EN Bot:</strong> {c.botGreetingEn}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" onClick={() => editRow(c)} className="btn-navy py-1 px-3 text-[11px]">
                    Edit / Set Own Number
                  </button>
                  <a
                    href={`https://wa.me/${digits}?text=${encodeURIComponent(`Hi ${c.franchiseName}, testing AUREVIA WhatsApp Desk`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary py-1 px-3 text-[11px]"
                  >
                    Test Live on WhatsApp
                  </a>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
