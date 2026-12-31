"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
  Store,
  Upload,
  Video,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusBadge } from "@/components/ui";
import { formatDate, formatInr } from "@/lib/constants";

interface DoctorEntry {
  id: string;
  doctorCode: string;
  name: string;
  qualification: string;
  specialty: string;
  nmcRegNo: string;
  verificationStatus: string;
  chamberName: string;
  consultationFeeInr: number;
  teleconsultEnabled: boolean;
  cabinLabel: string;
  isFreeNow: boolean;
  liveStatus: string;
}

interface OutletEntry {
  id: string;
  outletCode: string;
  name: string;
  address: string;
  city: string;
  pincode: string;
  operatingHours: string;
  isOpen: boolean;
  drugLicenceNumber?: string | null;
  drugLicenceStatus: string;
  drugLicenceExpiry?: string | null;
  avgRating: number;
  reviewCount: number;
}

interface GovtRule {
  code: string;
  title: string;
  authority: string;
  ruleSummary: string;
  officialUrl: string;
}

export default function DirectoryPage() {
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [specialty, setSpecialty] = useState("ALL");
  const [availableOnly, setAvailableOnly] = useState(false);

  const [doctors, setDoctors] = useState<DoctorEntry[]>([]);
  const [outlets, setOutlets] = useState<OutletEntry[]>([]);
  const [hospitalSummary, setHospitalSummary] = useState({ totalBeds: 0, availableBeds: 0, icuAvailable: 0 });
  const [verifiedDocsCount, setVerifiedDocsCount] = useState(0);
  const [govtRules, setGovtRules] = useState<GovtRule[]>([]);

  async function loadDirectory() {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (city.trim()) params.set("city", city.trim());
    if (specialty !== "ALL") params.set("specialty", specialty);
    if (availableOnly) params.set("availableOnly", "true");
    const res = await fetch(`/api/v1/directory?${params.toString()}`);
    const json = await res.json();
    if (json.ok) {
      setDoctors(json.data.doctors || []);
      setOutlets(json.data.outlets || []);
      if (json.data.hospitalSummary) setHospitalSummary(json.data.hospitalSummary);
      setVerifiedDocsCount(json.data.verifiedDocsCount || 0);
      setGovtRules(json.data.govtRules || []);
    }
  }

  useEffect(() => {
    loadDirectory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableOnly, specialty]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader subtitle="Nearest Hospitals, Verified Doctors & Medical Stores" />

      <section className="glass-banner-light border-b border-white/90 rounded-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-emerald-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-brand">
                <MapPin className="h-3.5 w-3.5" /> Location, Reviews, Live Availability &amp; Govt Rules Verified
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-navy">
                Find Nearest Hospitals, Free Doctors &amp; Licensed Medical Stores
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Check live doctor availability (<strong>Free Now vs In Cabin</strong>), NMC registration, qualification, customer reviews, hospital ICU bed readiness, Drug Licences, and official compliance documents.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/compliance-public" className="btn-secondary text-xs py-2">
                <ShieldCheck className="h-3.5 w-3.5" /> Govt Rules Register
              </Link>
              <Link href="/login?next=/dms" className="btn-primary text-xs py-2">
                <Upload className="h-3.5 w-3.5" /> Upload &amp; Verify Documents
              </Link>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadDirectory();
            }}
            className="glass-3d p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          >
            <div className="lg:col-span-4">
              <label className="label">Search Doctor, Hospital, Specialty or Store</label>
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                <input
                  className="input pl-9 text-xs"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cardiology, MBBS, Patna, Makkah..."
                />
              </div>
            </div>
            <div className="lg:col-span-3">
              <label className="label">City / Pincode</label>
              <input
                className="input text-xs"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Patna, 800001..."
              />
            </div>
            <div className="lg:col-span-2">
              <label className="label">Specialty</label>
              <select className="input text-xs" value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
                <option value="ALL">All Specialties</option>
                <option value="General">General Medicine</option>
                <option value="Cardio">Cardiology</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="Gynae">Gynaecology</option>
                <option value="Ortho">Orthopedics</option>
              </select>
            </div>
            <label className="lg:col-span-2 flex items-center gap-2 text-xs font-bold text-navy pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="accent-emerald-brand h-4 w-4"
              />
              Free Doctors Only
            </label>
            <button type="submit" className="lg:col-span-1 btn-primary py-2.5 text-xs">
              Search
            </button>
          </form>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Hospital Readiness & Verified Docs Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass-3d p-4">
            <div className="text-[11px] font-bold text-slate-500">Hospital Beds Available</div>
            <div className="text-2xl font-extrabold text-emerald-brand">{hospitalSummary.availableBeds} / {hospitalSummary.totalBeds}</div>
          </div>
          <div className="glass-3d p-4">
            <div className="text-[11px] font-bold text-slate-500">ICU Beds Open</div>
            <div className="text-2xl font-extrabold text-navy">{hospitalSummary.icuAvailable}</div>
          </div>
          <div className="glass-3d p-4">
            <div className="text-[11px] font-bold text-slate-500">Active Licensed Stores</div>
            <div className="text-2xl font-extrabold text-emerald-brand">{outlets.length}</div>
          </div>
          <div className="glass-3d p-4">
            <div className="text-[11px] font-bold text-slate-500">Verified Docs in DMS Vault</div>
            <div className="text-2xl font-extrabold text-navy">{verifiedDocsCount}</div>
          </div>
        </div>

        {/* 1. Doctors Directory */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-navy flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-emerald-brand" /> Verified Doctors &amp; Live Availability ({doctors.length})
            </h2>
            <Link href="/login?next=/mobile" className="text-xs font-bold text-emerald-brand hover:underline">
              Book 30s / Video Consult →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {doctors.map((d) => (
              <div key={d.id} className="glass-3d p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-navy">{d.name}</h3>
                      <div className="text-xs font-bold text-emerald-brand">{d.specialty} • {d.qualification}</div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        d.isFreeNow ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {d.isFreeNow ? "FREE NOW" : d.liveStatus}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" /> {d.chamberName} ({d.cabinLabel})
                    </div>
                    <div className="flex items-center gap-1.5">
                      <FileCheck2 className="h-3.5 w-3.5 text-emerald-brand" /> NMC Reg: <span className="font-mono font-bold">{d.nmcRegNo}</span> ({d.verificationStatus})
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-navy">{formatInr(d.consultationFeeInr)}</div>
                    {d.teleconsultEnabled && (
                      <div className="text-[10px] font-bold text-sky-700 inline-flex items-center gap-1">
                        <Video className="h-3 w-3" /> Video Consult Ready
                      </div>
                    )}
                  </div>
                  <Link href="/login?next=/mobile" className="btn-primary py-2 px-3.5 text-xs">
                    Book Slot
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Nearest Medical Stores & Clinics */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-navy flex items-center gap-2">
            <Store className="h-5 w-5 text-emerald-brand" /> Nearest Licensed Medical Stores &amp; Pharmacies ({outlets.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {outlets.map((o) => (
              <div key={o.id} className="glass-3d p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10px] font-bold text-emerald-brand">{o.outletCode}</div>
                    <h3 className="text-base font-extrabold text-navy">{o.name}</h3>
                    <p className="text-xs text-slate-600">{o.address}, {o.city} — {o.pincode}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" /> {o.avgRating} ({o.reviewCount})
                    </div>
                    <div className="mt-1">
                      <StatusBadge status={o.isOpen ? "ACTIVE" : "CLOSED"} label={o.isOpen ? "OPEN NOW" : "CLOSED"} />
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                  <div><strong>Drug Licence:</strong> <span className="font-mono">{o.drugLicenceNumber || "VERIFIED"}</span> ({o.drugLicenceStatus})</div>
                  <div><strong>Hours:</strong> {o.operatingHours} • <strong>Expiry:</strong> {o.drugLicenceExpiry ? formatDate(o.drugLicenceExpiry) : "Active"}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href="/store/makkah-pharmacy" className="btn-primary py-2 px-4 text-xs">
                    Order Medicines
                  </Link>
                  <Link href="/compliance-public" className="btn-secondary py-2 px-4 text-xs">
                    Verify Licence &amp; Rules
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Official Government Rules & End-to-End Document Workflow */}
        <section className="glass-3d p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-navy flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-brand" /> Government Rules, Regulations &amp; Document Upload Workflow
              </h2>
              <p className="text-xs text-slate-600">
                All licences, NMC certificates, CEA approvals, and degrees undergo magic-byte validation and human verification in our Document Intelligence Vault.
              </p>
            </div>
            <Link href="/login?next=/dms" className="btn-navy py-2 px-4 text-xs">
              <Upload className="h-3.5 w-3.5" /> Open DMS Document Upload
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {govtRules.map((r) => (
              <div key={r.code} className="rounded-2xl border border-slate-200 bg-white p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold text-emerald-brand">{r.code}</span>
                  <a href={r.officialUrl} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-sky-700 hover:underline inline-flex items-center gap-1">
                    Official Portal <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="font-extrabold text-navy">{r.title}</div>
                <div className="text-slate-600">{r.ruleSummary}</div>
                <div className="text-[10px] text-slate-500 font-semibold">Authority: {r.authority}</div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
