"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Plus,
  Printer,
  Scale,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { CREDENTIAL_CLASS_META, formatDate } from "@/lib/constants";

interface ComplianceData {
  jurisdictions: Array<{
    code: string;
    name: string;
    type: string;
    drugControlAuthority: string;
    pharmacyCouncilName: string;
    labourDepartment: string;
    ruleVersion: string;
    status: string;
  }>;
  ruleChanges: Array<{
    id: string;
    jurisdictionCode: string;
    title: string;
    actReference: string;
    summary: string;
    status: string;
    jurisdiction: { name: string };
  }>;
  outletLicences: Array<{
    id: string;
    licenceType: string;
    licenceNumber: string;
    holderName: string;
    status: string;
    expiresAt: string;
    outlet: { name: string; outletCode: string; jurisdictionCode: string };
  }>;
  credentials: Array<{
    id: string;
    credentialClass: string;
    title: string;
    issuingAuthority: string;
    registrationNumber: string;
    status: string;
    expiresAt?: string;
    user: { name: string; email: string };
  }>;
  documents: Array<{
    id: string;
    docCode: string;
    qrToken: string;
    templateFamily: string;
    language?: string;
    title: string;
    recipientName: string;
    recipientType?: string;
    jurisdictionCode: string;
    status: string;
    issuedAt?: string;
  }>;
  outlets?: Array<{
    id: string;
    name: string;
    outletCode: string;
    city: string;
    jurisdictionCode: string;
    address: string;
  }>;
  users?: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
  }>;
}

interface PreviewRow {
  rowNum: number;
  templateFamily: string;
  language: string;
  jurisdictionCode: string;
  title: string;
  recipientName: string;
  valid: boolean;
  errors: string[];
}

const TEMPLATE_FAMILIES = [
  "TRAINING_CERT",
  "FRANCHISE_LOI",
  "APPOINTMENT_LETTER",
  "PHARMACIST_ENGAGEMENT",
  "RIDER_ID",
  "OUTLET_READINESS",
  "WELCOME_KIT",
  "OFFER_LETTER",
];

const SAMPLE_IMPORT_CSV = `templateFamily,title,recipientName,recipientType,jurisdictionCode,language,bodyText
TRAINING_CERT,"GDP & Cold-Chain SOP Completion",Ravi Sharma,EMPLOYEE,IN-BR,en,"Completed internal pharmacy cold-chain SOP module. Company-issued only, not a statutory licence."
WELCOME_KIT,"Franchise Onboarding Welcome Kit",Neha Verma,FRANCHISE_OWNER,IN-MH,en,"Welcome to Akul Dravin Pharmacy Network. Internal onboarding reference letter only."
APPOINTMENT_LETTER,"नियुक्ति पत्र (आंतरिक संदर्भ)",Amit Kumar,EMPLOYEE,IN-UP,hi,"यह कंपनी द्वारा जारी आंतरिक नियुक्ति पत्र है, सरकारी लाइसेंस नहीं।"`;

export default function CompliancePage() {
  const [data, setData] = useState<ComplianceData | null>(null);
  const [tab, setTab] = useState<"jurisdictions" | "licences" | "credentials" | "studio">("jurisdictions");
  const [stateSearch, setStateSearch] = useState("");
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [origin, setOrigin] = useState("http://localhost:3000");

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  // Forms visibility
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [showLicenceForm, setShowLicenceForm] = useState(false);
  const [showCredForm, setShowCredForm] = useState(false);
  const [showImport, setShowImport] = useState(false);

  // Document Studio form
  const [docForm, setDocForm] = useState({
    templateFamily: "TRAINING_CERT",
    language: "en",
    title: "SOP & Cold-Chain Handling Internal Completion",
    recipientName: "Deepak Kumar",
    recipientType: "RIDER",
    jurisdictionCode: "IN-BR",
    bodyText:
      "Internal training module completed. This is NOT a government licence or statutory certification.",
    asDraft: false,
  });

  // Bulk CSV Import state
  const [importCsv, setImportCsv] = useState(SAMPLE_IMPORT_CSV);
  const [preview, setPreview] = useState<{
    total: number;
    validCount: number;
    invalidCount: number;
    rows: PreviewRow[];
  } | null>(null);

  // Rule Change form
  const [ruleForm, setRuleForm] = useState({
    jurisdictionCode: "IN-BR",
    title: "",
    actReference: "Drugs & Cosmetics Rules 1945",
    summary: "",
  });

  // Add Outlet Licence form
  const [licForm, setLicForm] = useState({
    outletId: "",
    licenceType: "RETAIL_DRUG_20",
    licenceNumber: "",
    holderName: "",
    premisesAddress: "",
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  });

  // Add Professional Credential form
  const [credForm, setCredForm] = useState({
    userId: "",
    credentialClass: "STATE_PHARMACY_COUNCIL_REG",
    title: "",
    issuingAuthority: "",
    registrationNumber: "",
    jurisdictionCode: "IN-BR",
    expiresAt: new Date(Date.now() + 730 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    notes: "",
  });

  function notify(text: string, err = false) {
    setMsg(text);
    setIsError(err);
  }

  async function load() {
    const res = await fetch("/api/v1/compliance");
    const json = await res.json();
    if (json.ok) {
      setData(json.data);
      if (json.data.outlets?.[0] && !licForm.outletId) {
        const first = json.data.outlets[0];
        setLicForm((prev) => ({ ...prev, outletId: first.id, premisesAddress: prev.premisesAddress || first.address }));
      }
      if (json.data.users?.[0] && !credForm.userId) {
        setCredForm((prev) => ({ ...prev, userId: json.data.users[0].id }));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function act(payload: Record<string, unknown>, okMsg: string) {
    const res = await fetch("/api/v1/compliance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    notify(json.ok ? okMsg : json.message || "Action failed.", !json.ok);
    if (json.ok) load();
    return json;
  }

  async function exportCsv(type: "JURISDICTIONS" | "LICENCES" | "CREDENTIALS" | "DOCUMENTS") {
    const res = await fetch(`/api/v1/compliance/export?type=${type}`);
    if (!res.ok) {
      const json = await res.json().catch(() => ({ message: "Export failed." }));
      notify(json.message || "Export failed.", true);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `akul-dravin-${type.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`${type} CSV exported (formula-injection sanitized & audit logged).`);
  }

  async function issueDoc(e: React.FormEvent) {
    e.preventDefault();
    const json = await act(
      { kind: "CREATE_DOCUMENT", ...docForm },
      docForm.asDraft
        ? "Document saved as DRAFT."
        : "Internal document submitted/issued with SHA-256 hash & opaque QR verification token!"
    );
    if (json.ok) {
      setDocForm((prev) => ({ ...prev, title: "", recipientName: "", bodyText: "" }));
    }
  }

  async function previewImport() {
    const res = await fetch("/api/v1/compliance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "IMPORT_DOCUMENTS", csv: importCsv, dryRun: true }),
    });
    const json = await res.json();
    if (!json.ok) {
      notify(json.message || "Preview failed.", true);
      return;
    }
    setPreview(json.data);
    notify(`Dry-run complete: ${json.data.validCount}/${json.data.total} valid row(s).`, json.data.invalidCount > 0);
  }

  async function commitImport() {
    const res = await fetch("/api/v1/compliance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "IMPORT_DOCUMENTS", csv: importCsv, dryRun: false, issueNow: false }),
    });
    const json = await res.json();
    notify(
      json.ok
        ? `Imported ${json.data.importedCount} document(s) in ${json.data.status} state with opaque QR tokens!`
        : json.message || "Import failed.",
      !json.ok
    );
    if (json.ok) {
      setPreview(null);
      setShowImport(false);
      load();
    }
  }

  function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImportCsv(String(reader.result || ""));
      setPreview(null);
    };
    reader.readAsText(file);
  }

  async function addRule(e: React.FormEvent) {
    e.preventDefault();
    const json = await act({ kind: "ADD_RULE_CHANGE", ...ruleForm }, "Rule change submitted for Legal review (not auto-published).");
    if (json.ok) {
      setShowRuleForm(false);
      setRuleForm({ jurisdictionCode: "IN-BR", title: "", actReference: "Drugs & Cosmetics Rules 1945", summary: "" });
    }
  }

  async function addLicence(e: React.FormEvent) {
    e.preventDefault();
    const json = await act({ kind: "ADD_LICENCE", ...licForm }, "Outlet licence added in PENDING verification status.");
    if (json.ok) {
      setShowLicenceForm(false);
      setLicForm((prev) => ({ ...prev, licenceNumber: "", holderName: "" }));
    }
  }

  async function addCredential(e: React.FormEvent) {
    e.preventDefault();
    const json = await act({ kind: "ADD_CREDENTIAL", ...credForm }, "Professional credential recorded in PENDING verification status.");
    if (json.ok) {
      setShowCredForm(false);
      setCredForm((prev) => ({ ...prev, title: "", issuingAuthority: "", registrationNumber: "", notes: "" }));
    }
  }

  const states = (data?.jurisdictions ?? []).filter(
    (j) =>
      !stateSearch.trim() ||
      j.name.toLowerCase().includes(stateSearch.toLowerCase()) ||
      j.code.toLowerCase().includes(stateSearch.toLowerCase())
  );

  return (
    <AppShell
      title="Pan-India Compliance Tower & Document Studio (v4.0)"
      subtitle="All 28 States + 8 UTs • Add / Import / Export / Print PDF • QR-verified internal documents"
      actions={
        <button onClick={() => exportCsv("DOCUMENTS")} className="btn-secondary py-2 text-xs">
          <Download className="h-3.5 w-3.5" /> Export Docs CSV
        </button>
      }
    >
      {msg && (
        <div
          className={`mb-4 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-sm ${
            isError
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-emerald-light border-emerald-border text-emerald-brand"
          }`}
        >
          {msg}
        </div>
      )}

      {data && (
        <div className="space-y-5">
          {/* KPIs */}
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="Pan-India Jurisdictions" value={data.jurisdictions.length} sub="28 States + 8 Union Territories" tone="navy" icon={<Scale className="h-5 w-5" />} />
            <KpiCard title="Outlet Licences" value={data.outletLicences.length} sub={`${data.outletLicences.filter((l) => l.status === "VERIFIED").length} verified`} tone="emerald" />
            <KpiCard title="Professional Credentials" value={data.credentials.length} sub="Strictly separated classes" tone="amber" icon={<Award className="h-5 w-5" />} />
            <KpiCard title="QR Issued Documents" value={data.documents.length} sub={`${data.documents.filter((d) => d.status === "REVOKED").length} revoked`} tone="navy" icon={<FileText className="h-5 w-5" />} />
          </div>

          {/* Tab Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "jurisdictions", label: `28+8 Jurisdictions (${data.jurisdictions.length})` },
                { id: "licences", label: `Outlet Licences (${data.outletLicences.length})` },
                { id: "credentials", label: `Credentials (${data.credentials.length})` },
                { id: "studio", label: `Document Studio (${data.documents.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as typeof tab)}
                  className={tab === t.id ? "btn-navy py-2 text-xs" : "btn-secondary py-2 text-xs"}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab 1: 36 Indian Jurisdictions */}
          {tab === "jurisdictions" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  className="input max-w-xs text-xs"
                  placeholder="Filter state or UT (e.g. Bihar, IN-MH, Delhi)..."
                  value={stateSearch}
                  onChange={(e) => setStateSearch(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setShowRuleForm(!showRuleForm)} className="btn-primary py-2 text-xs">
                    <Plus className="h-3.5 w-3.5" /> Add Rule Change
                  </button>
                  <button onClick={() => exportCsv("JURISDICTIONS")} className="btn-secondary py-2 text-xs">
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                </div>
              </div>

              {showRuleForm && (
                <form onSubmit={addRule} className="glass-3d p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="label">Jurisdiction</label>
                    <select className="input text-xs" value={ruleForm.jurisdictionCode} onChange={(e) => setRuleForm({ ...ruleForm, jurisdictionCode: e.target.value })}>
                      {data.jurisdictions.map((j) => <option key={j.code} value={j.code}>{j.code} — {j.name}</option>)}
                    </select>
                  </div>
                  <div><label className="label">Rule Title</label><input className="input text-xs" value={ruleForm.title} onChange={(e) => setRuleForm({ ...ruleForm, title: e.target.value })} required /></div>
                  <div><label className="label">Act Reference</label><input className="input text-xs" value={ruleForm.actReference} onChange={(e) => setRuleForm({ ...ruleForm, actReference: e.target.value })} required /></div>
                  <button type="submit" className="btn-primary text-xs py-2.5">Submit for Legal Review</button>
                  <div className="sm:col-span-2 lg:col-span-4">
                    <label className="label">Summary</label>
                    <input className="input text-xs" value={ruleForm.summary} onChange={(e) => setRuleForm({ ...ruleForm, summary: e.target.value })} placeholder="Describe statutory update or SOP impact..." required />
                  </div>
                </form>
              )}

              {data.ruleChanges.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.ruleChanges.map((rc) => (
                    <div key={rc.id} className="rounded-xl border border-amber-200 bg-amber-50/90 backdrop-blur p-3 text-xs flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-bold text-navy">{rc.jurisdiction.name}: {rc.title}</div>
                        <div className="text-[11px] text-amber-900">{rc.actReference} • {rc.summary}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={rc.status} />
                        {rc.status !== "PUBLISHED" && (
                          <button onClick={() => act({ kind: "PUBLISH_RULE", id: rc.id }, "Rule approved & published by Legal.")} className="btn-primary py-1 px-2.5 text-[10px]">
                            Publish
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="table-wrap">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">Code / State or UT</th>
                      <th className="th">Drug Control Authority</th>
                      <th className="th">State Pharmacy Council</th>
                      <th className="th">Labour Dept.</th>
                      <th className="th">Rule Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {states.map((j) => (
                      <tr key={j.code}>
                        <td className="td text-xs font-bold text-navy">{j.name}<div className="font-mono text-[10px] text-slate-400">{j.code} • {j.type.replace(/_/g, " ")}</div></td>
                        <td className="td text-xs">{j.drugControlAuthority}</td>
                        <td className="td text-xs">{j.pharmacyCouncilName}</td>
                        <td className="td text-xs">{j.labourDepartment}</td>
                        <td className="td"><StatusBadge status={j.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 2: Per-Premises Outlet Licences */}
          {tab === "licences" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button onClick={() => setShowLicenceForm(!showLicenceForm)} className="btn-primary py-2 text-xs">
                  <Plus className="h-3.5 w-3.5" /> Add Outlet Licence
                </button>
                <button onClick={() => exportCsv("LICENCES")} className="btn-secondary py-2 text-xs">
                  <Download className="h-3.5 w-3.5" /> Export Licences CSV
                </button>
              </div>

              {showLicenceForm && (
                <form onSubmit={addLicence} className="glass-3d p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="label">Outlet</label>
                    <select className="input text-xs" value={licForm.outletId} onChange={(e) => setLicForm({ ...licForm, outletId: e.target.value })} required>
                      {(data.outlets ?? []).map((o) => <option key={o.id} value={o.id}>{o.outletCode} — {o.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Licence Type</label>
                    <select className="input text-xs" value={licForm.licenceType} onChange={(e) => setLicForm({ ...licForm, licenceType: e.target.value })}>
                      {["RETAIL_DRUG_20", "RETAIL_DRUG_21", "WHOLESALE_20B", "FSSAI", "GST", "SHOPS_EST"].map((lt) => <option key={lt} value={lt}>{lt}</option>)}
                    </select>
                  </div>
                  <div><label className="label">Licence Number</label><input className="input text-xs font-mono" value={licForm.licenceNumber} onChange={(e) => setLicForm({ ...licForm, licenceNumber: e.target.value })} placeholder="BR/PAT/20/2026/0099" required /></div>
                  <div><label className="label">Holder Name</label><input className="input text-xs" value={licForm.holderName} onChange={(e) => setLicForm({ ...licForm, holderName: e.target.value })} required /></div>
                  <div><label className="label">Expiry Date</label><input type="date" className="input text-xs" value={licForm.expiresAt} onChange={(e) => setLicForm({ ...licForm, expiresAt: e.target.value })} required /></div>
                  <button type="submit" className="btn-primary text-xs py-2.5">Save (Pending Verification)</button>
                  <div className="sm:col-span-2 lg:col-span-3"><label className="label">Premises Address</label><input className="input text-xs" value={licForm.premisesAddress} onChange={(e) => setLicForm({ ...licForm, premisesAddress: e.target.value })} required /></div>
                </form>
              )}

              <div className="table-wrap">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">Outlet</th>
                      <th className="th">Form / Licence #</th>
                      <th className="th">Holder</th>
                      <th className="th">Expiry</th>
                      <th className="th">Status</th>
                      <th className="th">Compliance Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.outletLicences.map((l) => (
                      <tr key={l.id}>
                        <td className="td text-xs font-bold text-navy">{l.outlet.name}<div className="font-mono text-[10px] text-slate-400">{l.outlet.outletCode} • {l.outlet.jurisdictionCode}</div></td>
                        <td className="td text-xs">{l.licenceType}<div className="font-mono font-bold text-navy">{l.licenceNumber}</div></td>
                        <td className="td text-xs">{l.holderName}</td>
                        <td className="td text-xs">{formatDate(l.expiresAt)}</td>
                        <td className="td"><StatusBadge status={l.status} /></td>
                        <td className="td">
                          <div className="flex gap-1.5">
                            <button onClick={() => act({ kind: "VERIFY_LICENCE", id: l.id, status: "VERIFIED" }, "Licence verified & outlet activated.")} className="btn-primary py-1 px-2 text-[10px]">Verify</button>
                            <button onClick={() => act({ kind: "VERIFY_LICENCE", id: l.id, status: "SUSPENDED" }, "Licence suspended & outlet restricted.")} className="btn-danger py-1 px-2 text-[10px]">Suspend</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: Strictly Separated Professional Credentials */}
          {tab === "credentials" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-900 flex items-start gap-2 flex-1 min-w-[260px]">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>PRD v4.0 Hard Rule:</strong> Academic Degree (B.Pharm/D.Pharm) ≠ State Pharmacy Council Registration ≠ Company Pharmacist ID ≠ Outlet Drug Licence. Only a <strong>VERIFIED State Pharmacy Council Registration</strong> enables prescription approval.
                  </span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setShowCredForm(!showCredForm)} className="btn-primary py-2 text-xs">
                    <Plus className="h-3.5 w-3.5" /> Add Credential
                  </button>
                  <button onClick={() => exportCsv("CREDENTIALS")} className="btn-secondary py-2 text-xs">
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                </div>
              </div>

              {showCredForm && (
                <form onSubmit={addCredential} className="glass-3d p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="label">Staff / Member</label>
                    <select className="input text-xs" value={credForm.userId} onChange={(e) => setCredForm({ ...credForm, userId: e.target.value })} required>
                      {(data.users ?? []).map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role.split("_")[0]})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Credential Class</label>
                    <select className="input text-xs" value={credForm.credentialClass} onChange={(e) => setCredForm({ ...credForm, credentialClass: e.target.value })}>
                      {Object.keys(CREDENTIAL_CLASS_META).map((k) => <option key={k} value={k}>{k.replace(/_/g, " ")}</option>)}
                    </select>
                  </div>
                  <div><label className="label">Title</label><input className="input text-xs" value={credForm.title} onChange={(e) => setCredForm({ ...credForm, title: e.target.value })} placeholder="B.Pharm / BSPC Reg." required /></div>
                  <div><label className="label">Registration #</label><input className="input text-xs font-mono" value={credForm.registrationNumber} onChange={(e) => setCredForm({ ...credForm, registrationNumber: e.target.value })} required /></div>
                  <div><label className="label">Issuing Authority</label><input className="input text-xs" value={credForm.issuingAuthority} onChange={(e) => setCredForm({ ...credForm, issuingAuthority: e.target.value })} required /></div>
                  <div><label className="label">Jurisdiction</label><input className="input text-xs font-mono" value={credForm.jurisdictionCode} onChange={(e) => setCredForm({ ...credForm, jurisdictionCode: e.target.value })} required /></div>
                  <div><label className="label">Expiry Date</label><input type="date" className="input text-xs" value={credForm.expiresAt} onChange={(e) => setCredForm({ ...credForm, expiresAt: e.target.value })} /></div>
                  <button type="submit" className="btn-primary text-xs py-2.5">Save Credential</button>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.credentials.map((c) => {
                  const meta = CREDENTIAL_CLASS_META[c.credentialClass];
                  return (
                    <div key={c.id} className="glass-3d p-4 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-brand">{c.credentialClass.replace(/_/g, " ")}</span>
                        <StatusBadge status={c.status} />
                      </div>
                      <div className="font-extrabold text-navy text-sm">{c.title}</div>
                      <div className="font-mono text-[11px] font-bold">{c.registrationNumber}</div>
                      <div className="text-[11px] text-slate-600">{c.user.name} • {c.issuingAuthority}</div>
                      {meta && <p className="text-[10px] text-rose-700 bg-rose-50/90 border border-rose-100 rounded-lg p-2"><strong>Does NOT prove:</strong> {meta.doesNotProve}</p>}
                      <div className="flex gap-1.5 pt-1">
                        <button onClick={() => act({ kind: "VERIFY_CREDENTIAL", id: c.id, status: "VERIFIED" }, "Credential verified.")} className="btn-primary py-1 px-2.5 text-[10px]"><CheckCircle2 className="h-3 w-3" />Verify</button>
                        <button onClick={() => act({ kind: "VERIFY_CREDENTIAL", id: c.id, status: "SUSPENDED" }, "Credential suspended — dispensing gate will block.")} className="btn-danger py-1 px-2.5 text-[10px]">Suspend</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 4: Company Document & Certificate Studio */}
          {tab === "studio" && (
            <div className="space-y-5">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-600">
                  8 Internal Template Families • Bilingual EN/HI • Maker-Checker Lifecycle • Opaque QR Verification
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setShowImport(!showImport)} className="btn-navy py-2 text-xs">
                    <Upload className="h-3.5 w-3.5" /> Bulk Import CSV
                  </button>
                  <button onClick={() => exportCsv("DOCUMENTS")} className="btn-secondary py-2 text-xs">
                    <Download className="h-3.5 w-3.5" /> Export All CSV
                  </button>
                </div>
              </div>

              {/* Bulk Import Panel */}
              {showImport && (
                <div className="glass-3d p-5 space-y-3 border-gold-brand/30">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
                      <Upload className="h-4 w-4 text-emerald-brand" /> Bulk Import Letters & Certificates (CSV Dry-Run + Atomic Commit)
                    </h2>
                    <label className="btn-secondary py-1.5 px-3 text-[11px] cursor-pointer">
                      Choose .CSV File
                      <input type="file" accept=".csv,text/csv" className="hidden" onChange={onFileSelect} />
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Header: <code className="bg-slate-100 px-1.5 py-0.5 rounded">templateFamily,title,recipientName,recipientType,jurisdictionCode,language,bodyText</code>
                  </p>
                  <textarea
                    className="input font-mono text-[11px]"
                    rows={5}
                    value={importCsv}
                    onChange={(e) => {
                      setImportCsv(e.target.value);
                      setPreview(null);
                    }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={previewImport} className="btn-secondary text-xs py-2">
                      Validate & Preview (Dry-Run)
                    </button>
                    <button
                      type="button"
                      disabled={!preview || preview.invalidCount > 0 || preview.validCount === 0}
                      onClick={commitImport}
                      className="btn-primary text-xs py-2"
                    >
                      Commit Import ({preview?.validCount ?? 0} valid)
                    </button>
                  </div>

                  {preview && (
                    <div className="table-wrap mt-2">
                      <table className="w-full text-xs">
                        <thead>
                          <tr>
                            <th className="th">Row</th>
                            <th className="th">Template</th>
                            <th className="th">Title / Recipient</th>
                            <th className="th">State / Lang</th>
                            <th className="th">Validation</th>
                          </tr>
                        </thead>
                        <tbody>
                          {preview.rows.map((r) => (
                            <tr key={r.rowNum}>
                              <td className="td font-mono">{r.rowNum}</td>
                              <td className="td font-semibold">{r.templateFamily}</td>
                              <td className="td">{r.title}<div className="text-[10px] text-slate-500">{r.recipientName}</div></td>
                              <td className="td font-mono">{r.jurisdictionCode} • {r.language.toUpperCase()}</td>
                              <td className="td">
                                {r.valid ? (
                                  <StatusBadge status="VERIFIED" label="VALID" />
                                ) : (
                                  <span className="text-[11px] font-semibold text-rose-700">{r.errors.join("; ")}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Create / Issue Single Document Form */}
              <form onSubmit={issueDoc} className="glass-3d p-5 space-y-3">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
                  <FilePlus2 className="h-4 w-4 text-emerald-brand" /> Create / Issue Internal Letter or Certificate
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="label">Template Family</label>
                    <select className="input text-xs" value={docForm.templateFamily} onChange={(e) => setDocForm({ ...docForm, templateFamily: e.target.value })}>
                      {TEMPLATE_FAMILIES.map((f) => <option key={f} value={f}>{f.replace(/_/g, " ")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Language</label>
                    <select className="input text-xs" value={docForm.language} onChange={(e) => setDocForm({ ...docForm, language: e.target.value })}>
                      <option value="en">English (EN)</option>
                      <option value="hi">हिन्दी (HI)</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Recipient Type</label>
                    <select className="input text-xs" value={docForm.recipientType} onChange={(e) => setDocForm({ ...docForm, recipientType: e.target.value })}>
                      {["EMPLOYEE", "RIDER", "REGISTERED_PHARMACIST", "FRANCHISE_OWNER", "OUTLET", "VENDOR"].map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Jurisdiction</label>
                    <select className="input text-xs" value={docForm.jurisdictionCode} onChange={(e) => setDocForm({ ...docForm, jurisdictionCode: e.target.value })}>
                      {data.jurisdictions.map((j) => <option key={j.code} value={j.code}>{j.code} — {j.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Recipient Name</label>
                    <input className="input text-xs" value={docForm.recipientName} onChange={(e) => setDocForm({ ...docForm, recipientName: e.target.value })} required />
                  </div>
                </div>
                <div>
                  <label className="label">Document Title</label>
                  <input className="input text-xs" value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Body Text (Mandatory non-government disclaimer appended automatically)</label>
                  <textarea className="input text-xs" rows={2} value={docForm.bodyText} onChange={(e) => setDocForm({ ...docForm, bodyText: e.target.value })} required />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={docForm.asDraft} onChange={(e) => setDocForm({ ...docForm, asDraft: e.target.checked })} className="h-4 w-4 accent-emerald-brand" />
                    Save as DRAFT first (maker-checker)
                  </label>
                  <button type="submit" className="btn-primary text-xs">
                    {docForm.asDraft ? "Save Draft" : "Issue with SHA-256 Digest & QR Code"}
                  </button>
                </div>
              </form>

              {/* Document Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.documents.map((d) => (
                  <div key={d.id} className="glass-3d p-4 flex items-start justify-between gap-4">
                    <div className="space-y-1 text-xs min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-navy">{d.docCode}</span>
                        <StatusBadge status={d.status} />
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {(d.language || "en").toUpperCase()}
                        </span>
                      </div>
                      <div className="font-extrabold text-sm text-navy">{d.title}</div>
                      <div className="text-slate-600">{d.recipientName} • {d.templateFamily.replace(/_/g, " ")} • {d.jurisdictionCode}</div>
                      <div className="flex flex-wrap gap-2 pt-2">
                        <Link href={`/verify/${d.qrToken}`} className="btn-secondary py-1 px-2.5 text-[11px]">
                          QR Verify
                        </Link>
                        <Link href={`/verify/${d.qrToken}?print=1`} className="btn-navy py-1 px-2.5 text-[11px]">
                          <Printer className="h-3 w-3" /> Certificate / PDF
                        </Link>
                        {(d.status === "DRAFT" || d.status === "PENDING_APPROVAL") && (
                          <button onClick={() => act({ kind: "APPROVE_ISSUE_DOCUMENT", id: d.id }, "Document approved & issued with SHA-256 digest.")} className="btn-primary py-1 px-2.5 text-[11px]">
                            Approve & Issue
                          </button>
                        )}
                        {d.status === "ISSUED" && (
                          <>
                            <button onClick={() => act({ kind: "SUPERSEDE_DOCUMENT", id: d.id, reason: "Replaced by newer version" }, "Document marked SUPERSEDED. Old QR displays SUPERSEDED.")} className="btn-secondary py-1 px-2.5 text-[11px]">
                              Supersede
                            </button>
                            <button onClick={() => act({ kind: "REVOKE_DOCUMENT", id: d.id, reason: "Revoked from studio" }, "Document revoked. Old QR now displays REVOKED.")} className="btn-danger py-1 px-2.5 text-[11px]">
                              Revoke
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <img
                      src={`/api/v1/qr?data=${encodeURIComponent(`${origin}/verify/${d.qrToken}`)}`}
                      alt="QR"
                      className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
