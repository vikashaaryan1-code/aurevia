"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, FileUp, ShieldAlert } from "lucide-react";
import { BrandLogo } from "@/components/ui";
import { SiteFooter } from "@/components/SiteFooter";

function UploadForm() {
  const sp = useSearchParams();
  const [patientName, setPatientName] = useState("Aisha Khan");
  const [doctorName, setDoctorName] = useState("Dr. S. K. Sinha (MD)");
  const [doctorRegNo, setDoctorRegNo] = useState("DEMO-MC-2026-009");
  const [orderReference, setOrderReference] = useState(sp.get("orderRef") || "");
  const [customerPhone, setCustomerPhone] = useState("+91-98111-22334");
  const [syntheticNote, setSyntheticNote] = useState("Synthetic prescription test upload for Pharmacist Review Queue");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ rxCode: string; status: string; ocrDraft?: { disclaimer: string } } | null>(null);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      let res: Response;
      if (file) {
        const fd = new FormData();
        fd.append("patientName", patientName);
        fd.append("doctorName", doctorName);
        fd.append("doctorRegNo", doctorRegNo);
        fd.append("orderReference", orderReference);
        fd.append("customerPhone", customerPhone);
        fd.append("file", file);
        res = await fetch("/api/v1/prescriptions", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/v1/prescriptions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patientName, doctorName, doctorRegNo, orderReference, customerPhone, syntheticNote }),
        });
      }
      const data = await res.json();
      if (!data.ok) setError(data.message || "Upload failed");
      else setResult(data.data);
    } catch {
      setError("Network error while uploading.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-3d p-6 sm:p-8 max-w-xl mx-auto">
      <div className="flex items-center gap-2 text-emerald-brand text-xs font-bold uppercase tracking-wider">
        <FileUp className="h-4 w-4" />
        Private Encrypted Storage (Outside public/)
      </div>
      <h1 className="mt-2 text-2xl font-extrabold text-navy">Upload Prescription</h1>
      <p className="mt-1 text-xs text-slate-600">
        Files are saved privately with SHA-256 hashing and served only via short-lived signed URLs to verified Registered Pharmacists.
      </p>

      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
        <span>AI may extract an OCR draft checklist, but <strong>never approves prescriptions</strong>. Order progression waits for a verified pharmacist sign-off.</span>
      </div>

      {result ? (
        <div className="mt-6 text-center space-y-3 py-4">
          <CheckCircle2 className="h-12 w-12 text-emerald-brand mx-auto" />
          <h2 className="text-lg font-extrabold text-navy">Uploaded Successfully: {result.rxCode}</h2>
          <p className="text-xs text-slate-600">Status: <strong>{result.status}</strong> — Queued for Pharmacist Verification.</p>
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded p-2">{result.ocrDraft?.disclaimer}</p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/store/makkah-pharmacy" className="btn-secondary text-xs">Back to Storefront</Link>
            <Link href="/app/prescriptions" className="btn-primary text-xs">Open Pharmacist Queue</Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Patient Name *</label>
              <input className="input" value={patientName} onChange={(e) => setPatientName(e.target.value)} required />
            </div>
            <div>
              <label className="label">Phone Number</label>
              <input className="input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Prescribing Doctor</label>
              <input className="input" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} />
            </div>
            <div>
              <label className="label">Doctor Reg. No.</label>
              <input className="input" value={doctorRegNo} onChange={(e) => setDoctorRegNo(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Link to Order Reference (Optional)</label>
            <input className="input font-mono" value={orderReference} onChange={(e) => setOrderReference(e.target.value)} placeholder="ORD-2026-..." />
          </div>
          <div>
            <label className="label">Attach Prescription Image / PDF (optional in demo)</label>
            <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" className="input text-xs" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <p className="mt-1 text-[10px] text-slate-500">Leave blank to generate a clearly marked synthetic demo prescription SVG in private storage.</p>
          </div>
          {!file && (
            <div>
              <label className="label">Synthetic Demo Note</label>
              <input className="input" value={syntheticNote} onChange={(e) => setSyntheticNote(e.target.value)} />
            </div>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Encrypting & Uploading..." : "Submit for Pharmacist Review"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function PrescriptionUploadPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white/80 backdrop-blur-2xl text-navy px-4 py-3.5 border-b border-white/90 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/store/makkah-pharmacy"><BrandLogo subtitle="Secure Rx Upload" /></Link>
          <Link href="/store/makkah-pharmacy" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-emerald-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Storefront
          </Link>
        </div>
      </header>
      <main className="flex-1 px-4 py-8">
        <Suspense fallback={<div className="text-center text-sm text-slate-500">Loading upload form...</div>}>
          <UploadForm />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
