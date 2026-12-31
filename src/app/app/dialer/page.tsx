"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  CheckCircle2,
  FileText,
  Megaphone,
  Mic,
  MicOff,
  PhoneCall,
  Play,
  Printer,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DualBrandLockup } from "@/components/CoBrandProvider";
import { StatusBadge } from "@/components/ui";
import { formatDate, formatInr } from "@/lib/constants";

interface CallLogItem {
  id: string;
  callCode: string;
  actorName: string;
  callerNumber: string;
  targetPhone: string;
  targetName?: string | null;
  callMode: string;
  leadSource: string;
  durationSeconds: number;
  status: string;
  recordingStorageKey?: string | null;
  paymentSlipRef?: string | null;
  outcomeNote?: string | null;
  createdAt: string;
}

interface LeadItem {
  id: string;
  leadCode: string;
  name: string;
  phone: string;
  city?: string | null;
  leadType: string;
  stage: string;
}

const CALLER_STORAGE_KEY = "aurevia_employee_caller_number_v7";

export default function SmartDialerPage() {
  const [callerNumber, setCallerNumber] = useState("+919876543210");
  const [targetName, setTargetName] = useState("Dr. Ananya Sharma");
  const [targetPhone, setTargetPhone] = useState("+919811223344");
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [leadType, setLeadType] = useState<"CUSTOMER" | "FRANCHISE">("FRANCHISE");
  const [leadSource, setLeadSource] = useState<
    "LINKEDIN_ADS" | "META_ADS" | "GOOGLE_ADS" | "INSTAGRAM" | "WHATSAPP" | "WEBSITE" | "DIRECT"
  >("LINKEDIN_ADS");
  const [callMode, setCallMode] = useState<"EMPLOYEE_DIALER" | "AI_VOICE_AGENT" | "WHATSAPP_VOICE">("EMPLOYEE_DIALER");
  const [planName, setPlanName] = useState("Smart Clinic & Pharmacy Pro (Annual)");
  const [amountInr, setAmountInr] = useState(14999);
  const [lang, setLang] = useState<"en" | "hi">("hi");
  const [outcomeNote, setOutcomeNote] = useState("");

  const [callLogs, setCallLogs] = useState<CallLogItem[]>([]);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [telephonyStatus, setTelephonyStatus] = useState({
    cloudTelephonyConfigured: false,
    whatsappCloudConfigured: false,
    aiVoiceProviderConfigured: false,
  });

  const [outreach, setOutreach] = useState<{
    slipRef: string;
    aiVoiceScript: string;
    whatsappMessage: string;
    waDeepLink: string;
    upiDeepLink: string;
  } | null>(null);

  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function loadData() {
    const res = await fetch("/api/v1/dialer");
    const json = await res.json();
    if (json.ok) {
      setCallLogs(json.data.callLogs || []);
      setLeads(json.data.leads || []);
      if (json.data.telephonyStatus) setTelephonyStatus(json.data.telephonyStatus);
    }
  }

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CALLER_STORAGE_KEY);
      if (saved) setCallerNumber(saved);
    } catch {
      // ignore
    }
    loadData();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function saveCallerNumber(val: string) {
    setCallerNumber(val);
    try {
      window.localStorage.setItem(CALLER_STORAGE_KEY, val);
    } catch {
      // ignore
    }
  }

  function pickLead(id: string) {
    setSelectedLeadId(id);
    const found = leads.find((l) => l.id === id);
    if (found) {
      setTargetName(found.name);
      setTargetPhone(found.phone);
      setLeadType(found.leadType === "FRANCHISE" ? "FRANCHISE" : "CUSTOMER");
    }
  }

  async function generateOutreach() {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/dialer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "GENERATE_AI_OUTREACH",
          leadName: targetName,
          leadPhone: targetPhone,
          leadType,
          leadSource,
          planName,
          amountInr: Number(amountInr),
          lang,
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        setNotice({ kind: "err", text: json.error?.message || "Failed to generate AI outreach." });
      } else {
        setOutreach(json.data);
        setNotice({ kind: "ok", text: `Generated AI Voice Script, WhatsApp Drop & Payment Slip ${json.data.slipRef}.` });
      }
    } finally {
      setBusy(false);
    }
  }

  function speakScript() {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !outreach?.aiVoiceScript) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(outreach.aiVoiceScript);
    utter.lang = lang === "hi" ? "hi-IN" : "en-IN";
    window.speechSynthesis.speak(utter);
  }

  async function startBrowserRecording() {
    setNotice(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        setRecordedBlob(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRecRef.current = mr;
      setRecSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    } catch {
      setNotice({ kind: "err", text: "Microphone access denied or unavailable. You can still upload an audio file." });
    }
  }

  function stopBrowserRecording() {
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      mediaRecRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
  }

  async function saveCallAndRecording(uploadedFile?: File) {
    setBusy(true);
    setNotice(null);
    try {
      const logRes = await fetch("/api/v1/dialer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "LOG_CALL",
          callerNumber,
          targetPhone,
          targetName,
          leadId: selectedLeadId || undefined,
          callMode,
          leadSource,
          durationSeconds: recSeconds,
          status: recordedBlob || uploadedFile ? "RECORDED" : "COMPLETED",
          consentDisclosed: true,
          aiScriptDraft: outreach?.aiVoiceScript,
          outcomeNote: outcomeNote || `${callMode} outreach via ${leadSource}`,
          paymentSlipRef: outreach?.slipRef,
        }),
      });
      const logJson = await logRes.json();
      if (!logJson.ok) {
        setNotice({ kind: "err", text: logJson.error?.message || "Failed to log call." });
        return;
      }

      const audioToSave = uploadedFile || (recordedBlob ? new File([recordedBlob], `call-${Date.now()}.webm`, { type: recordedBlob.type || "audio/webm" }) : null);
      if (audioToSave) {
        const fd = new FormData();
        fd.append("callId", logJson.data.callLog.id);
        fd.append("callerNumber", callerNumber);
        fd.append("targetPhone", targetPhone);
        fd.append("targetName", targetName);
        fd.append("durationSeconds", String(recSeconds));
        fd.append("recording", audioToSave);
        const recRes = await fetch("/api/v1/dialer", { method: "POST", body: fd });
        const recJson = await recRes.json();
        if (!recJson.ok) {
          setNotice({ kind: "err", text: recJson.error?.message || "Call logged, but recording upload failed." });
          await loadData();
          return;
        }
      }

      setRecordedBlob(null);
      setRecSeconds(0);
      setOutcomeNote("");
      setNotice({ kind: "ok", text: `Saved Call ${logJson.data.callLog.callCode} to Vault.` });
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="Smart Dialer, Call Recording Vault & AI Lead Automation"
      subtitle="Employee personal caller ID • Browser/file call recording restore • LinkedIn/Meta/Google lead outreach • WhatsApp & Payment Slip"
      actions={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setLang(lang === "en" ? "hi" : "en")} className="btn-secondary py-2 text-xs">
            {lang === "en" ? "हिन्दी Script" : "English Script"}
          </button>
          <Link href="/app/crm" className="btn-navy py-2 text-xs">
            Back to CRM Pipeline
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Telephony Adapter & Compliance Banner */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2 max-w-3xl">
            <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>DPDP &amp; TRAI Recording Disclosure:</strong> Always inform the recipient before recording a call. Local browser `tel:` dialer, microphone recording, WhatsApp `wa.me`, and Payment Slip generation work immediately; automated carrier SIP/AI calling activates when `EXOTEL_API_KEY`/`TWILIO_ACCOUNT_SID` &amp; `WHATSAPP_ACCESS_TOKEN` are connected.
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
            <span className={`px-2 py-1 rounded-full ${telephonyStatus.cloudTelephonyConfigured ? "bg-emerald-100 text-emerald-800" : "bg-white text-slate-600 border"}`}>
              Cloud SIP: {telephonyStatus.cloudTelephonyConfigured ? "LIVE" : "Browser tel:"}
            </span>
            <span className={`px-2 py-1 rounded-full ${telephonyStatus.whatsappCloudConfigured ? "bg-emerald-100 text-emerald-800" : "bg-white text-slate-600 border"}`}>
              WhatsApp API: {telephonyStatus.whatsappCloudConfigured ? "LIVE" : "wa.me Handoff"}
            </span>
          </div>
        </div>

        {notice && (
          <div className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${notice.kind === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}>
            {notice.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Employee Dialer + Recorder */}
          <div className="lg:col-span-5 glass-3d p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-navy flex items-center gap-1.5">
                <PhoneCall className="h-4 w-4 text-emerald-brand" /> Employee Personal Dialer &amp; Recorder
              </h2>
              <span className="text-[10px] font-bold text-emerald-brand">Private Vault</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="label">My Personal / Work Caller Number</label>
                <input
                  className="input text-xs font-mono"
                  value={callerNumber}
                  onChange={(e) => saveCallerNumber(e.target.value)}
                  placeholder="+9198XXXXXXXX"
                />
              </div>

              {leads.length > 0 && (
                <div>
                  <label className="label">Pick Existing CRM Lead</label>
                  <select className="input text-xs" value={selectedLeadId} onChange={(e) => pickLead(e.target.value)}>
                    <option value="">-- Enter Custom Number Below --</option>
                    {leads.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l.phone}) • {l.stage}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label">Lead / Customer Name</label>
                  <input className="input text-xs" value={targetName} onChange={(e) => setTargetName(e.target.value)} />
                </div>
                <div>
                  <label className="label">Target Phone</label>
                  <input className="input text-xs font-mono" value={targetPhone} onChange={(e) => setTargetPhone(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label">Lead Source</label>
                  <select className="input text-xs" value={leadSource} onChange={(e) => setLeadSource(e.target.value as typeof leadSource)}>
                    <option value="LINKEDIN_ADS">LinkedIn Ads</option>
                    <option value="META_ADS">Meta / Facebook Ads</option>
                    <option value="INSTAGRAM">Instagram Lead</option>
                    <option value="GOOGLE_ADS">Google Ads</option>
                    <option value="WHATSAPP">WhatsApp Inbound</option>
                    <option value="WEBSITE">Website Form</option>
                    <option value="DIRECT">Direct Call</option>
                  </select>
                </div>
                <div>
                  <label className="label">Call Mode</label>
                  <select className="input text-xs" value={callMode} onChange={(e) => setCallMode(e.target.value as typeof callMode)}>
                    <option value="EMPLOYEE_DIALER">Employee Dialer</option>
                    <option value="AI_VOICE_AGENT">AI Voice Agent</option>
                    <option value="WHATSAPP_VOICE">WhatsApp Voice</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Call Outcome / Follow-Up Note</label>
                <input
                  className="input text-xs"
                  value={outcomeNote}
                  onChange={(e) => setOutcomeNote(e.target.value)}
                  placeholder="Interested in Annual Plan; requested payment slip..."
                />
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <a href={`tel:${targetPhone}`} className="btn-primary py-2.5 text-xs text-center justify-center">
                  <PhoneCall className="h-3.5 w-3.5" /> Dial Now
                </a>
                {!recording ? (
                  <button type="button" onClick={startBrowserRecording} className="btn-navy py-2.5 text-xs justify-center">
                    <Mic className="h-3.5 w-3.5" /> Record Audio
                  </button>
                ) : (
                  <button type="button" onClick={stopBrowserRecording} className="btn-danger py-2.5 text-xs justify-center animate-pulse">
                    <MicOff className="h-3.5 w-3.5" /> Stop ({recSeconds}s)
                  </button>
                )}
              </div>

              {recordedBlob && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-emerald-900 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Recorded {recSeconds}s ready to save
                  </div>
                  <audio controls src={URL.createObjectURL(recordedBlob)} className="w-full h-8" />
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => saveCallAndRecording()}
                  className="btn-gold flex-1 py-2.5 text-xs justify-center"
                >
                  {busy ? "Saving..." : "Save Call & Recording to Vault"}
                </button>
                <label className="btn-secondary py-2.5 px-3 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> Upload Audio
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) saveCallAndRecording(f);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Right: AI Voice Agent + WhatsApp Drop + Payment Slip */}
          <div className="lg:col-span-7 glass-3d p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy flex items-center gap-1.5">
                <Bot className="h-4 w-4 text-emerald-brand" /> AI Outreach, WhatsApp Drop &amp; Payment Slip
              </h2>
              <button type="button" disabled={busy} onClick={generateOutreach} className="btn-primary py-2 px-4 text-xs">
                <Sparkles className="h-3.5 w-3.5" /> Generate AI Script &amp; Payment Slip
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="label">Lead Category</label>
                <select className="input text-xs" value={leadType} onChange={(e) => setLeadType(e.target.value as typeof leadType)}>
                  <option value="FRANCHISE">Franchise / Clinic / Store</option>
                  <option value="CUSTOMER">Patient / Retail Customer</option>
                </select>
              </div>
              <div>
                <label className="label">Plan / Service</label>
                <input className="input text-xs" value={planName} onChange={(e) => setPlanName(e.target.value)} />
              </div>
              <div>
                <label className="label">Quote Amount (INR)</label>
                <input type="number" className="input text-xs" value={amountInr} onChange={(e) => setAmountInr(Number(e.target.value) || 0)} />
              </div>
            </div>

            {outreach ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-border bg-emerald-light/40 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-brand flex items-center gap-1">
                      <Megaphone className="h-3.5 w-3.5" /> AI Voice Call Script ({lang.toUpperCase()})
                    </span>
                    <button type="button" onClick={speakScript} className="btn-secondary py-1 px-2.5 text-[11px]">
                      <Play className="h-3 w-3" /> Play AI Voice Preview
                    </button>
                  </div>
                  <p className="text-xs text-navy leading-relaxed bg-white/90 rounded-xl p-3 border border-slate-200">
                    {outreach.aiVoiceScript}
                  </p>
                </div>

                {/* Printable Dual-Logo Payment Slip */}
                <div className="rounded-2xl border-2 border-amber-300 bg-white p-4 space-y-3 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <DualBrandLockup compact />
                    <div className="text-right">
                      <div className="font-mono text-xs font-extrabold text-navy">{outreach.slipRef}</div>
                      <div className="text-[10px] font-bold text-emerald-brand">Proforma Payment Slip</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div><span className="text-slate-500 block text-[10px]">Recipient</span><strong>{targetName}</strong></div>
                    <div><span className="text-slate-500 block text-[10px]">Source</span><strong>{leadSource}</strong></div>
                    <div><span className="text-slate-500 block text-[10px]">Plan / Service</span><strong>{planName}</strong></div>
                    <div><span className="text-slate-500 block text-[10px]">Amount</span><strong className="text-emerald-brand">{formatInr(amountInr)}</strong></div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a href={outreach.waDeepLink} target="_blank" rel="noreferrer" className="btn-primary py-2 px-4 text-xs">
                      <Send className="h-3.5 w-3.5" /> Drop Slip on WhatsApp
                    </a>
                    <a
                      href={`mailto:contact@aurevia.akuldravin.com?subject=${encodeURIComponent(`AUREVIA HEALTH Proposal & Payment Slip (${outreach.slipRef})`)}&body=${encodeURIComponent(outreach.aiVoiceScript)}`}
                      className="btn-navy py-2 px-3 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" /> Send Email Proposal
                    </a>
                    <button type="button" onClick={() => window.print()} className="btn-secondary py-2 px-3 text-xs">
                      <Printer className="h-3.5 w-3.5" /> Print Payment Slip
                    </button>
                    <Link href="/subscribe" className="btn-gold py-2 px-3 text-xs">
                      <FileText className="h-3.5 w-3.5" /> Dynamic UPI QR Checkout
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
                Click <strong>Generate AI Script &amp; Payment Slip</strong> to prepare a personalized LinkedIn/Meta/Google follow-up script, WhatsApp message, and Dual-Logo Payment Slip.
              </div>
            )}
          </div>
        </div>

        {/* Call & Recording Vault */}
        <div className="glass-3d p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-navy">Persisted Call Logs &amp; Recording Restore Vault ({callLogs.length})</h2>
          {callLogs.length === 0 ? (
            <p className="text-xs text-slate-500">No calls logged yet. Place a call or record audio above to store it in your tenant vault.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Call Code</th>
                    <th>Employee Caller</th>
                    <th>Target</th>
                    <th>Source &amp; Mode</th>
                    <th>Status</th>
                    <th>Recording Restore</th>
                  </tr>
                </thead>
                <tbody>
                  {callLogs.map((c) => (
                    <tr key={c.id}>
                      <td className="font-mono font-bold text-navy">
                        {c.callCode}
                        {c.paymentSlipRef && <div className="text-[10px] text-emerald-brand">{c.paymentSlipRef}</div>}
                      </td>
                      <td className="text-xs">
                        <div className="font-bold text-navy">{c.actorName}</div>
                        <div className="font-mono text-[10px] text-slate-500">{c.callerNumber}</div>
                      </td>
                      <td className="text-xs">
                        <div className="font-bold text-navy">{c.targetName || "Contact"}</div>
                        <div className="font-mono text-[10px] text-slate-500">{c.targetPhone}</div>
                      </td>
                      <td className="text-xs">
                        <span className="font-bold text-navy">{c.leadSource}</span>
                        <div className="text-[10px] text-slate-500">{c.callMode} • {formatDate(c.createdAt)}</div>
                      </td>
                      <td><StatusBadge status={c.status} /></td>
                      <td>
                        {c.recordingStorageKey ? (
                          <audio controls src={`/api/v1/dialer/recording/${c.id}`} className="h-8 w-44" />
                        ) : (
                          <span className="text-[11px] text-slate-400">No audio</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
