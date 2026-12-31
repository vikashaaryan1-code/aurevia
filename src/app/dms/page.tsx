"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, FileCheck2, Link2, ShieldCheck, Upload, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDate } from "@/lib/constants";

interface DocItem {
  id: string;
  docCode: string;
  ownerType: string;
  ownerName: string;
  category: string;
  fileName: string;
  sizeBytes: number;
  status: string;
  scanResult: string;
  accessClass: string;
  expiresAt?: string;
  reviewerName?: string;
  createdAt: string;
}

interface InviteItem {
  id: string;
  inviteType: string;
  applicantName: string;
  applicantEmail: string;
  targetRole: string;
  status: string;
  expiresAt: string;
}

export default function DmsVaultPage() {
  const [tab, setTab] = useState<"vault" | "onboarding">("vault");
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [buckets, setBuckets] = useState({ expired: 0, d7: 0, d15: 0, d30: 0, d60: 0, d90: 0 });
  const [invites, setInvites] = useState<InviteItem[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Upload state
  const [ownerType, setOwnerType] = useState("DOCTOR");
  const [ownerName, setOwnerName] = useState("");
  const [category, setCategory] = useState("NMC_REG");
  const [expiresAt, setExpiresAt] = useState("");
  const [file, setFile] = useState<File | null>(null);

  // Invite state
  const [inviteType, setInviteType] = useState<"DOCTOR" | "EMPLOYEE" | "FRANCHISE">("DOCTOR");
  const [appName, setAppName] = useState("");
  const [appEmail, setAppEmail] = useState("");
  const [appPhone, setAppPhone] = useState("");
  const [createdUrl, setCreatedUrl] = useState("");

  async function loadAll() {
    const [dRes, iRes] = await Promise.all([
      fetch("/api/v1/dms").then((r) => r.json()),
      fetch("/api/v1/onboarding/invites").then((r) => r.json()),
    ]);
    if (dRes.ok) {
      setDocs(dRes.data.documents);
      setBuckets(dRes.data.expiryBuckets);
    }
    if (iRes.ok) setInvites(iRes.data.invites);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setMsg("");
    setErr("");
    const fd = new FormData();
    fd.append("ownerType", ownerType);
    fd.append("ownerName", ownerName || "Staff / Doctor");
    fd.append("category", category);
    if (expiresAt) fd.append("expiresAt", expiresAt);
    fd.append("file", file);

    const res = await fetch("/api/v1/dms", { method: "POST", body: fd });
    const json = await res.json();
    if (!json.ok) setErr(json.message || "Upload failed.");
    else {
      setMsg(`Uploaded ${json.data.document.docCode} (Magic-byte verified & stored privately outside public/).`);
      setFile(null);
      loadAll();
    }
  }

  async function reviewDoc(id: string, status: "VERIFIED" | "APPROVED" | "REJECTED") {
    const res = await fetch("/api/v1/dms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "REVIEW_DOC", id, status }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg(`Document marked ${status} by human reviewer.`);
      loadAll();
    } else setErr(json.message || "Review failed.");
  }

  async function createInvite(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const checklist =
      inviteType === "DOCTOR"
        ? ["NMC / State Medical Council Reg", "MBBS/MD Degree Certificate", "Professional Indemnity", "Signature Specimen"]
        : inviteType === "FRANCHISE"
        ? ["Entity PAN & GST", "Premises Lease / Ownership", "Form 20/21 Drug Licence", "BMW & Fire Safety NOC"]
        : ["Identity Proof", "Qualification Certificate", "Signed Offer & Confidentiality"];

    const res = await fetch("/api/v1/onboarding/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "CREATE_INVITE",
        inviteType,
        applicantName: appName,
        applicantEmail: appEmail,
        applicantPhone: appPhone,
        targetRole: inviteType === "DOCTOR" ? "DOCTOR_RMP" : inviteType === "FRANCHISE" ? "FRANCHISE_OWNER" : "STAFF",
        checklist,
        expiryHours: 72,
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setCreatedUrl(json.data.onboardingUrl);
      setMsg("Single-use 72-hour cryptographic onboarding link created!");
      setAppName("");
      setAppEmail("");
      setAppPhone("");
      loadAll();
    } else setErr(json.message || "Failed to create invite.");
  }

  return (
    <AppShell
      title="Document Intelligence Vault & Onboarding Links"
      subtitle="Private encrypted-at-rest storage, magic-byte scanning, 90/60/30/15/7d expiry alerts & single-use onboarding tokens"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setTab("vault")} className={tab === "vault" ? "btn-navy text-xs py-2" : "btn-secondary text-xs py-2"}>
            <FileCheck2 className="h-3.5 w-3.5" /> Document Intelligence Vault ({docs.length})
          </button>
          <button onClick={() => setTab("onboarding")} className={tab === "onboarding" ? "btn-navy text-xs py-2" : "btn-secondary text-xs py-2"}>
            <Link2 className="h-3.5 w-3.5" /> Single-Use Onboarding Links ({invites.length})
          </button>
        </div>

        {msg && <div className="rounded-xl bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-bold text-emerald-brand">{msg}</div>}
        {err && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2 text-xs text-rose-800">{err}</div>}

        {tab === "vault" && (
          <>
            <div className="perspective-stage grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <KpiCard title="Expired" value={buckets.expired} tone={buckets.expired > 0 ? "rose" : "emerald"} />
              <KpiCard title="≤ 7 Days" value={buckets.d7} tone="rose" />
              <KpiCard title="≤ 15 Days" value={buckets.d15} tone="amber" />
              <KpiCard title="≤ 30 Days" value={buckets.d30} tone="amber" />
              <KpiCard title="≤ 60 Days" value={buckets.d60} tone="navy" />
              <KpiCard title="≤ 90 Days" value={buckets.d90} tone="emerald" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleUpload} className="lg:col-span-4 glass-3d p-5 space-y-3 text-xs">
                <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
                  <Upload className="h-4 w-4 text-emerald-brand" /> Secure Document Upload
                </h2>
                <div>
                  <label className="label">Owner Type</label>
                  <select className="input text-xs" value={ownerType} onChange={(e) => setOwnerType(e.target.value)}>
                    <option value="DOCTOR">Doctor / RMP</option>
                    <option value="EMPLOYEE">Employee / Staff</option>
                    <option value="FRANCHISE">Franchise / Facility</option>
                    <option value="PATIENT">Patient Record</option>
                  </select>
                </div>
                <div>
                  <label className="label">Owner Legal Name</label>
                  <input className="input text-xs" required value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="e.g. Dr. R. Mehta" />
                </div>
                <div>
                  <label className="label">Category</label>
                  <select className="input text-xs" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="NMC_REG">NMC / State Medical Council Reg</option>
                    <option value="PHARMACY_LICENCE">Form 20 / 21 Pharmacy Licence</option>
                    <option value="CEA_REG">Clinical Establishment Reg</option>
                    <option value="BMW_PERMIT">Biomedical Waste Permit</option>
                    <option value="FIRE_NOC">Fire &amp; Safety NOC</option>
                    <option value="DEGREE">Qualification / Degree</option>
                    <option value="INSURANCE">Indemnity / Insurance</option>
                  </select>
                </div>
                <div>
                  <label className="label">Expiry Date (Optional)</label>
                  <input type="date" className="input text-xs" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
                </div>
                <div>
                  <label className="label">File (JPG, PNG, WebP, PDF • Max 5MB)</label>
                  <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-xs" required />
                </div>
                <button type="submit" className="btn-primary w-full py-2.5 text-xs">
                  <ShieldCheck className="h-3.5 w-3.5" /> Scan &amp; Store Privately
                </button>
              </form>

              <div className="lg:col-span-8 glass-3d p-5">
                <h2 className="text-sm font-extrabold text-navy mb-3">Human Verification Queue</h2>
                <div className="table-wrap">
                  <table className="w-full text-xs">
                    <thead>
                      <tr>
                        <th className="th">Doc ID &amp; Owner</th>
                        <th className="th">Category &amp; File</th>
                        <th className="th">Scan &amp; Expiry</th>
                        <th className="th">Status</th>
                        <th className="th">Review</th>
                      </tr>
                    </thead>
                    <tbody>
                      {docs.length === 0 ? (
                        <tr><td colSpan={5} className="td text-center text-slate-500 py-6">No documents uploaded yet.</td></tr>
                      ) : (
                        docs.map((d) => (
                          <tr key={d.id}>
                            <td className="td">
                              <div className="font-mono font-bold text-navy">{d.docCode}</div>
                              <div className="text-[11px] text-slate-600">{d.ownerName} ({d.ownerType})</div>
                            </td>
                            <td className="td">
                              <div className="font-bold text-emerald-brand">{d.category}</div>
                              <div className="text-[10px] text-slate-500">{d.fileName}</div>
                            </td>
                            <td className="td">
                              <StatusBadge status={d.scanResult === "CLEAN" ? "VERIFIED" : "CRITICAL"} label={d.scanResult} />
                              <div className="text-[10px] text-slate-500 mt-1">{d.expiresAt ? `Exp: ${formatDate(d.expiresAt)}` : "No expiry"}</div>
                            </td>
                            <td className="td"><StatusBadge status={d.status} /></td>
                            <td className="td">
                              <div className="flex gap-1">
                                <button onClick={() => reviewDoc(d.id, "VERIFIED")} className="btn-primary py-1 px-2 text-[10px]"><CheckCircle2 className="h-3 w-3" /></button>
                                <button onClick={() => reviewDoc(d.id, "REJECTED")} className="btn-danger py-1 px-2 text-[10px]"><XCircle className="h-3 w-3" /></button>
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
          </>
        )}

        {tab === "onboarding" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={createInvite} className="lg:col-span-5 glass-3d p-5 space-y-3 text-xs">
              <h2 className="text-sm font-extrabold text-navy">Generate Expiring Single-Use Onboarding Link</h2>
              <div>
                <label className="label">Onboarding Track</label>
                <select className="input text-xs" value={inviteType} onChange={(e) => setInviteType(e.target.value as "DOCTOR" | "EMPLOYEE" | "FRANCHISE")}>
                  <option value="DOCTOR">Doctor / RMP Credentialing</option>
                  <option value="EMPLOYEE">Employee / Staff HRMS</option>
                  <option value="FRANCHISE">Franchise / Partner Compliance</option>
                </select>
              </div>
              <div><label className="label">Applicant Name</label><input className="input text-xs" required value={appName} onChange={(e) => setAppName(e.target.value)} /></div>
              <div><label className="label">Email</label><input type="email" className="input text-xs" required value={appEmail} onChange={(e) => setAppEmail(e.target.value)} /></div>
              <div><label className="label">Mobile</label><input className="input text-xs" required value={appPhone} onChange={(e) => setAppPhone(e.target.value)} /></div>
              <button type="submit" className="btn-primary w-full py-2.5 text-xs">Generate 72h Cryptographic Link</button>
              {createdUrl && (
                <div className="rounded-xl bg-emerald-light border border-emerald-border p-3 text-[11px]">
                  <div className="font-bold text-emerald-brand">Single-Use Link (Zero PII in URL):</div>
                  <code className="block break-all font-mono text-navy mt-1">{createdUrl}</code>
                </div>
              )}
            </form>

            <div className="lg:col-span-7 glass-3d p-5">
              <h2 className="text-sm font-extrabold text-navy mb-3">Issued Onboarding Invites</h2>
              <div className="table-wrap">
                <table className="w-full text-xs">
                  <thead><tr><th className="th">Applicant</th><th className="th">Track / Role</th><th className="th">Expires</th><th className="th">Status</th></tr></thead>
                  <tbody>
                    {invites.map((inv) => (
                      <tr key={inv.id}>
                        <td className="td"><div className="font-bold text-navy">{inv.applicantName}</div><div className="text-[10px] text-slate-500">{inv.applicantEmail}</div></td>
                        <td className="td">{inv.inviteType} • {inv.targetRole}</td>
                        <td className="td">{formatDate(inv.expiresAt)}</td>
                        <td className="td"><StatusBadge status={inv.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
