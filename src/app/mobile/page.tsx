"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  FlaskConical,
  HeartPulse,
  Home,
  LogOut,
  MapPin,
  PhoneCall,
  Pill,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
} from "lucide-react";
import { DualBrandLockup } from "@/components/CoBrandProvider";
import { StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

type MobileTab = "home" | "doctors" | "bookings" | "lab" | "profile";

interface DoctorItem {
  id: string;
  doctorCode: string;
  name: string;
  specialty: string;
  qualification: string;
  nmcRegNo?: string;
  nmcRegNumber?: string;
  consultationFeeInr: number;
  cabinLabel: string;
  verificationStatus?: string;
  verifiedStatus?: string;
  status?: string;
}

interface ApptItem {
  id: string;
  tokenNumber: string;
  doctorCode: string;
  doctorName: string;
  department: string;
  patientName: string;
  visitDate: string;
  slotTime: string;
  channel?: string;
  status: string;
  feeInr: number;
}

interface LabOrderItem {
  id: string;
  orderCode: string;
  barcode: string;
  patientName: string;
  testName: string;
  status: string;
  authorizedBy?: string;
}

interface PharmacyOrderItem {
  id: string;
  reference: string;
  status: string;
  totalAmount: number;
  fulfilmentType: string;
  createdAt: string;
}

interface SuitcaseVisitItem {
  id: string;
  visitCode: string;
  specialty: string;
  patientName: string;
  visitWindow: string;
  status: string;
  feeInr: number;
}

const LAB_CATALOGUE = [
  { code: "PKG-75", name: "Complete Wellness Checkup (75 Params)", meta: "Fasting 10 hrs • Report in 12 hrs", fee: 1499, cat: "Packages" },
  { code: "CBC-01", name: "Complete Blood Count (CBC)", meta: "No fasting • Report in 6 hrs", fee: 350, cat: "Blood" },
  { code: "THY-03", name: "Thyroid Profile (T3, T4, TSH)", meta: "Morning preferred • Report in 8 hrs", fee: 599, cat: "Thyroid" },
  { code: "HBA1C", name: "HbA1c + Fasting Blood Sugar", meta: "Fasting 8 hrs • Report in 6 hrs", fee: 650, cat: "Diabetes" },
];

const TIME_SLOTS = ["10:30 AM", "11:15 AM", "12:00 PM", "04:40 PM", "05:30 PM", "06:15 PM"];

export default function MobilePatientPwaPage() {
  const router = useRouter();
  const [tab, setTab] = useState<MobileTab>("home");
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [sosOpen, setSosOpen] = useState(false);

  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [appointments, setAppointments] = useState<ApptItem[]>([]);
  const [labOrders, setLabOrders] = useState<LabOrderItem[]>([]);
  const [pharmacyOrders, setPharmacyOrders] = useState<PharmacyOrderItem[]>([]);
  const [suitcaseVisits, setSuitcaseVisits] = useState<SuitcaseVisitItem[]>([]);
  const [me, setMe] = useState<{ name: string; email: string; role: string; tenantName: string } | null>(null);
  const bookingFormRef = useRef<HTMLFormElement | null>(null);

  // 30-Second Booking State
  const [bookStep, setBookStep] = useState<1 | 2 | 3>(1);
  const [specFilter, setSpecFilter] = useState("ALL");
  const [selectedDoc, setSelectedDoc] = useState<DoctorItem | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedSlot, setSelectedSlot] = useState("04:40 PM");
  const [consultMode, setConsultMode] = useState<"IN_CLINIC" | "ONLINE_VIDEO">("IN_CLINIC");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [bookingMsg, setBookingMsg] = useState("");
  const [bookingBusy, setBookingBusy] = useState(false);

  // Lab Cart State
  const [labQuery, setLabQuery] = useState("");
  const [addedTests, setAddedTests] = useState<string[]>([]);
  const [labSlot, setLabSlot] = useState("Morning 07:00–09:00 AM");
  const [labMsg, setLabMsg] = useState("");
  const [labBusy, setLabBusy] = useState(false);

  // Live Medicine Search & Batch QR Verifier State
  const [medQuery, setMedQuery] = useState("");
  const [medResults, setMedResults] = useState<Array<{ id: string; name: string; genericComposition: string; sellingPrice: number; mrp: number; availableQty: number; prescriptionReq: boolean; slug: string }>>([]);
  const [batchCode, setBatchCode] = useState("");
  const [batchResult, setBatchResult] = useState<{ status: string; productName?: string; expiryDate?: string | null; message?: string; recalled?: boolean } | null>(null);

  async function loadData() {
    const [meRes, clinicRes, hospRes, ordersRes, suitcaseRes] = await Promise.all([
      fetch("/api/v1/auth/me").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/v1/clinic").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/v1/hospital").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/v1/orders").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/v1/suitcase").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (meRes?.ok) {
      setMe(meRes.data);
      if (!patientName) setPatientName(meRes.data.name || "");
    }
    if (clinicRes?.ok) {
      setDoctors(clinicRes.data.doctors || []);
      setAppointments(clinicRes.data.appointments || []);
      if (!selectedDoc && clinicRes.data.doctors?.length > 0) {
        setSelectedDoc(clinicRes.data.doctors[0]);
      }
    }
    if (hospRes?.ok) {
      setLabOrders(hospRes.data.labOrders || []);
    }
    if (ordersRes?.ok && Array.isArray(ordersRes.data)) {
      setPharmacyOrders(ordersRes.data.slice(0, 6));
    }
    if (suitcaseRes?.ok && Array.isArray(suitcaseRes.data?.visits)) {
      setSuitcaseVisits(suitcaseRes.data.visits.slice(0, 4));
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const specialties = useMemo(() => {
    return ["ALL", ...Array.from(new Set(doctors.map((d) => d.specialty)))];
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((d) => specFilter === "ALL" || d.specialty === specFilter);
  }, [doctors, specFilter]);

  const nowServing = useMemo(() => {
    return appointments.find((a) => a.status === "IN_CABIN") || appointments[0] || null;
  }, [appointments]);

  const filteredTests = useMemo(() => {
    const q = labQuery.trim().toLowerCase();
    return LAB_CATALOGUE.filter(
      (t) => !q || t.name.toLowerCase().includes(q) || t.cat.toLowerCase().includes(q)
    );
  }, [labQuery]);

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDoc) return;
    setBookingBusy(true);
    setBookingMsg("");
    try {
      const res = await fetch("/api/v1/clinic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "BOOK_APPOINTMENT",
          doctorCode: selectedDoc.doctorCode,
          patientName: patientName || me?.name || "Patient",
          patientPhone: patientPhone || "9876543210",
          visitDate: selectedDate,
          slotTime: selectedSlot,
          channel: consultMode === "ONLINE_VIDEO" ? "TELECONSULT_VIDEO" : "MOBILE_PWA",
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setBookingMsg(json.data.whatsappPreview || `Confirmed! Token ${json.data.appointment?.tokenNumber}`);
        setBookStep(1);
        await loadData();
        setTab("bookings");
      } else {
        setBookingMsg(json.error?.message || json.message || "Booking failed. Please retry.");
      }
    } finally {
      setBookingBusy(false);
    }
  }

  async function cancelAppointment(id: string) {
    const res = await fetch("/api/v1/clinic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "PATIENT_CANCEL", id }),
    });
    const json = await res.json();
    if (json.ok) {
      setBookingMsg("Appointment cancelled.");
      await loadData();
    } else {
      setBookingMsg(json.error?.message || "Could not cancel appointment.");
    }
  }

  async function submitHomeLabBooking() {
    if (addedTests.length === 0 || labBusy) return;
    setLabBusy(true);
    setLabMsg("");
    try {
      const selectedItems = LAB_CATALOGUE.filter((t) => addedTests.includes(t.code));
      const totalFee = selectedItems.reduce((s, t) => s + t.fee, 0);
      const testNames = selectedItems.map((t) => t.name).join(" + ");
      const res = await fetch("/api/v1/hospital", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "CREATE_LAB_ORDER",
          patientName: patientName || me?.name || "Patient",
          testName: `${testNames} (${labSlot})`,
          category: "PATHOLOGY",
          collectionMode: "HOME_PICKUP",
          feeInr: totalFee,
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        setLabMsg(json.error?.message || json.message || "Could not schedule home pickup.");
      } else {
        setLabMsg(`Booked ${json.data.orderCode} (Barcode ${json.data.barcode}) for ${labSlot}.`);
        setAddedTests([]);
        await loadData();
      }
    } catch {
      setLabMsg("Network error while booking lab pickup.");
    } finally {
      setLabBusy(false);
    }
  }

  async function searchMedicines(q: string) {
    setMedQuery(q);
    if (q.trim().length < 2) {
      setMedResults([]);
      return;
    }
    const res = await fetch(`/api/v1/storefront/products?q=${encodeURIComponent(q.trim())}&limit=8`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (res?.ok) setMedResults(res.data.products || []);
  }

  async function verifyBatch() {
    if (!batchCode.trim()) return;
    const res = await fetch(`/api/v1/darkstore?batch=${encodeURIComponent(batchCode.trim())}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (res?.ok) setBatchResult(res.data);
  }

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f4fbfa] text-navy flex flex-col items-center">
      {/* Desktop/Tablet Centered App Frame; Edge-to-Edge on Mobile */}
      <div className="w-full max-w-md md:max-w-2xl lg:max-w-4xl min-h-screen flex flex-col bg-white/85 backdrop-blur-2xl shadow-2xl border-x border-white">
        {/* Sticky Mobile App Bar */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-[#0D9488] to-[#087F68] text-white flex items-center justify-center font-extrabold text-sm shadow">
              A+
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-navy truncate">
                {lang === "hi" ? "AUREVIA मोबाइल ऐप" : "AUREVIA Patient PWA"}
              </div>
              <div className="text-[10px] text-emerald-brand font-bold truncate">
                {me?.tenantName || "Care Beyond Boundaries"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-extrabold text-navy min-h-[36px]"
            >
              {lang === "en" ? "हिन्दी" : "EN"}
            </button>
            <button
              onClick={() => setSosOpen(true)}
              className="rounded-xl bg-[#EF4444] text-white px-3 py-1.5 text-[11px] font-extrabold flex items-center gap-1 shadow-md min-h-[36px] animate-pulse-soft"
              aria-label="Emergency SOS"
            >
              <AlertTriangle className="h-3.5 w-3.5" /> SOS
            </button>
          </div>
        </header>

        {/* Emergency SOS Modal (#EF4444 reserved strictly for emergency) */}
        {sosOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl bg-white border-2 border-[#EF4444] p-6 space-y-4 shadow-2xl animate-fade-up">
              <div className="flex items-center gap-2 text-[#EF4444] font-extrabold text-base">
                <AlertTriangle className="h-5 w-5" /> Emergency Contact &amp; Directions
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>Important Disclaimer:</strong> This app is <strong>not</strong> an emergency response service and cannot guarantee ambulance dispatch. For chest pain, severe bleeding, breathing difficulty, or trauma, call official emergency services immediately.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <a href="tel:108" className="rounded-xl bg-[#EF4444] text-white py-3 text-center text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[44px]">
                  <PhoneCall className="h-4 w-4" /> Call 108 Ambulance
                </a>
                <a href="tel:112" className="rounded-xl bg-navy text-white py-3 text-center text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[44px]">
                  <PhoneCall className="h-4 w-4" /> Call 112 National
                </a>
              </div>
              <button onClick={() => setSosOpen(false)} className="btn-secondary w-full py-2.5 text-xs">
                Close
              </button>
            </div>
          </div>
        )}

        {/* Main Scrollable App Viewport (pb-24 for bottom nav) */}
        <main className="flex-1 p-3.5 sm:p-5 pb-28 space-y-4 overflow-x-hidden">
          {bookingMsg && (
            <div className="rounded-2xl bg-emerald-light border border-emerald-border p-3 text-xs font-semibold text-emerald-brand flex items-start gap-2 animate-fade-up">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{bookingMsg}</span>
            </div>
          )}

          {/* TAB 1: HOME */}
          {tab === "home" && (
            <div className="space-y-4 animate-fade-up">
              {/* Hero Mobile Card */}
              <div className="relative overflow-hidden rounded-3xl border border-emerald-border/80 shadow-md">
                <img src="/images/banner-mobile-pwa-patient.jpg" alt="Mobile Care" className="w-full h-40 object-cover opacity-85" />
                <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent p-4 flex flex-col justify-end">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-brand">
                    {lang === "hi" ? "नमस्ते" : "Welcome back"}, {me?.name || "Patient"}
                  </div>
                  <h1 className="text-lg font-extrabold text-navy">
                    {lang === "hi" ? "30 सेकंड में डॉक्टर और लैब बुक करें" : "Book Doctors & Lab Tests in 30 Seconds"}
                  </h1>
                </div>
              </div>

              {/* Live Queue Card */}
              <div className="glass-3d p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-brand flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5" /> Live OPD Token Tracker
                  </span>
                  <button onClick={loadData} className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                    <RefreshCw className="h-3 w-3" /> Sync
                  </button>
                </div>
                {nowServing ? (
                  <div className="flex items-center justify-between gap-3 bg-emerald-light/70 rounded-2xl p-3 border border-emerald-border">
                    <div>
                      <div className="text-[10px] font-bold text-slate-500">NOW SERVING</div>
                      <div className="text-2xl font-extrabold font-mono text-navy tabular-nums">{nowServing.tokenNumber}</div>
                      <div className="text-[11px] font-semibold text-teal-brand">{nowServing.doctorName}</div>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={nowServing.status} />
                      <div className="text-[10px] text-slate-500 mt-1">Est. ~12–15 min/slot</div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No active queue tokens right now.</p>
                )}
              </div>

              {/* 4 Quick Actions (44px+ touch targets) */}
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setTab("doctors")} className="glass-3d p-4 text-left space-y-1.5 min-h-[84px]">
                  <Stethoscope className="h-5 w-5 text-[#0D9488]" />
                  <div className="text-xs font-extrabold text-navy">{lang === "hi" ? "डॉक्टर बुक करें" : "30s Doctor Book"}</div>
                  <div className="text-[10px] text-slate-500">Verified RMPs • Live slots</div>
                </button>
                <button onClick={() => setTab("lab")} className="glass-3d p-4 text-left space-y-1.5 min-h-[84px]">
                  <FlaskConical className="h-5 w-5 text-sky-600" />
                  <div className="text-xs font-extrabold text-navy">{lang === "hi" ? "होम लैब टेस्ट" : "60m Home Lab"}</div>
                  <div className="text-[10px] text-slate-500">Barcode + PDF reports</div>
                </button>
                <Link href="/prescription/upload" className="glass-3d p-4 text-left space-y-1.5 min-h-[84px]">
                  <Pill className="h-5 w-5 text-emerald-brand" />
                  <div className="text-xs font-extrabold text-navy">{lang === "hi" ? "पर्ची अपलोड" : "Upload Rx"}</div>
                  <div className="text-[10px] text-slate-500">R.Ph verified dispense</div>
                </Link>
                <Link href="/suitcase" className="glass-3d p-4 text-left space-y-1.5 min-h-[84px]">
                  <HeartPulse className="h-5 w-5 text-gold-dark" />
                  <div className="text-xs font-extrabold text-navy">{lang === "hi" ? "घर पर केयर" : "Suitcase Care"}</div>
                  <div className="text-[10px] text-slate-500">ECG, Physio &amp; Nurse</div>
                </Link>
              </div>

              {/* Nearest Hospital & Medical Store Directory Link */}
              <Link href="/directory" className="glass-3d p-3.5 flex items-center justify-between gap-2 text-xs hover:border-emerald-brand">
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-emerald-brand shrink-0" />
                  <div>
                    <div className="font-extrabold text-navy">{lang === "hi" ? "नज़दीकी हॉस्पिटल व मेडिकल स्टोर" : "Nearest Hospitals & Medical Stores"}</div>
                    <div className="text-[10px] text-slate-500">Live free doctors, reviews &amp; verified licences</div>
                  </div>
                </div>
                <span className="text-[11px] font-extrabold text-emerald-brand">Open →</span>
              </Link>

              {/* Super-Care Hub / Desktop Switch (Role-Safe) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-extrabold text-navy">
                    {me?.role === "CUSTOMER" ? "Explore All-in-One Super Care Hub" : "Need Full Hospital / Pharmacy Console?"}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {me?.role === "CUSTOMER"
                      ? "Medicine delivery, diagnostics, doctors & doorstep care in one view."
                      : "Switch to Desktop Enterprise Workspace anytime."}
                  </div>
                </div>
                <Link
                  href={me?.role === "CUSTOMER" ? "/super-care" : "/app/dashboard"}
                  className="btn-navy py-2 px-3 text-[11px] shrink-0"
                >
                  {me?.role === "CUSTOMER" ? "Super Care" : "Desktop"}
                </Link>
              </div>
            </div>
          )}

          {/* TAB 2: DOCTORS (30-SECOND 3-STEP BOOKING) */}
          {tab === "doctors" && (
            <div className="space-y-4 animate-fade-up">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-navy">30-Second Appointment Booking</h2>
                <span className="text-[11px] font-bold text-emerald-brand">Step {bookStep} / 3</span>
              </div>

              {/* Specialty Chips */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {specialties.map((sp) => (
                  <button
                    key={sp}
                    onClick={() => setSpecFilter(sp)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold border min-h-[36px] ${
                      specFilter === sp ? "bg-[#0D9488] text-white border-[#0D9488]" : "bg-white text-navy border-slate-200"
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>

              {/* Step 1: Verified Doctor Cards */}
              <div className="space-y-3">
                {filteredDoctors.map((doc) => {
                  const chosen = selectedDoc?.id === doc.id;
                  return (
                    <div key={doc.id} className={`glass-3d p-4 space-y-2 ${chosen ? "ring-2 ring-[#0D9488]" : ""}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-extrabold text-navy">{doc.name}</div>
                          <div className="text-xs text-emerald-brand font-bold">{doc.specialty} • {doc.qualification}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Reg: {doc.nmcRegNo || doc.nmcRegNumber || "NMC-VERIFIED"} • {doc.cabinLabel}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-extrabold text-navy">{formatInr(doc.consultationFeeInr)}</div>
                          <StatusBadge status={doc.verificationStatus || doc.verifiedStatus || "VERIFIED"} />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDoc(doc);
                          setBookStep(2);
                          setTimeout(() => bookingFormRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
                        }}
                        className="btn-primary w-full py-2 text-xs min-h-[44px]"
                      >
                        {chosen ? "Selected — Pick Slot ↓" : "Book in 30s"}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Step 2 & 3: Slot & Confirm */}
              {selectedDoc && (
                <form ref={bookingFormRef} onSubmit={submitBooking} className="glass-3d p-4 space-y-3 border-emerald-border">
                  <div className="text-xs font-extrabold text-navy">Confirm Slot with {selectedDoc.name}</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label">Visit Date</label>
                      <input type="date" className="input text-xs" value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); setBookStep(3); }} required />
                    </div>
                    <div>
                      <label className="label">Patient Name</label>
                      <input className="input text-xs" value={patientName} onChange={(e) => setPatientName(e.target.value)} required />
                    </div>
                  </div>
                  <div>
                    <label className="label">Available Slots</label>
                    <div className="grid grid-cols-3 gap-2">
                      {TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => { setSelectedSlot(slot); setBookStep(3); }}
                          className={`rounded-xl py-2 text-[11px] font-bold border min-h-[40px] ${
                            selectedSlot === slot ? "bg-navy text-white border-navy" : "bg-white text-navy border-slate-200"
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="label">Consultation Mode</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConsultMode("IN_CLINIC")}
                        className={`rounded-xl py-2 text-[11px] font-bold border min-h-[40px] ${
                          consultMode === "IN_CLINIC" ? "bg-[#0D9488] text-white border-[#0D9488]" : "bg-white text-navy border-slate-200"
                        }`}
                      >
                        In-Clinic Visit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConsultMode("ONLINE_VIDEO")}
                        className={`rounded-xl py-2 text-[11px] font-bold border min-h-[40px] ${
                          consultMode === "ONLINE_VIDEO" ? "bg-navy text-white border-navy" : "bg-white text-navy border-slate-200"
                        }`}
                      >
                        Online Video Consult
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="label">WhatsApp / Mobile Number</label>
                    <input className="input text-xs" value={patientPhone} onChange={(e) => setPatientPhone(e.target.value)} placeholder="98XXXXXXXX" required />
                  </div>
                  <button disabled={bookingBusy} type="submit" className="btn-primary w-full py-3 text-xs min-h-[44px]">
                    {bookingBusy ? "Confirming Slot..." : `Confirm Booking (${formatInr(selectedDoc.consultationFeeInr)})`}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: MY BOOKINGS & LIVE QUEUE */}
          {tab === "bookings" && (
            <div className="space-y-3 animate-fade-up">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-navy">My Bookings &amp; Live Tokens</h2>
                <button onClick={loadData} className="btn-secondary py-1.5 px-3 text-xs"><RefreshCw className="h-3 w-3" /> Refresh</button>
              </div>
              {appointments.map((a) => (
                <div key={a.id} className="glass-3d p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-base font-extrabold text-emerald-brand tabular-nums">Token {a.tokenNumber}</span>
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="font-bold text-navy">{a.doctorName} ({a.department})</div>
                  <div className="text-slate-500 flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5" /> {a.visitDate} • {a.slotTime} • {a.patientName}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {a.channel === "TELECONSULT_VIDEO" ? (
                      <a
                        href={`https://meet.jit.si/aurevia-opd-${a.tokenNumber.replace(/[^a-zA-Z0-9]/g, "").toLowerCase()}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-navy text-white px-3 py-1.5 text-[11px] font-bold"
                      >
                        Join Online Video Tele-Consult
                      </a>
                    ) : (
                      <span className="inline-block rounded-lg bg-slate-100 text-slate-600 px-2.5 py-1 text-[10px] font-bold">
                        In-Clinic Visit ({a.channel || "OPD"})
                      </span>
                    )}
                    {(a.status === "CONFIRMED" || a.status === "WAITING") && (
                      <button
                        type="button"
                        onClick={() => cancelAppointment(a.id)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-100"
                      >
                        Cancel Slot
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {suitcaseVisits.length > 0 && (
                <div className="pt-2 space-y-2">
                  <h3 className="text-sm font-extrabold text-navy">Doorstep Suitcase Visits</h3>
                  {suitcaseVisits.map((sv) => (
                    <Link key={sv.id} href="/suitcase" className="glass-3d p-3.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-mono font-extrabold text-navy">{sv.visitCode} • {sv.specialty.replace(/_/g, " ")}</div>
                        <div className="text-[10px] text-slate-500">{sv.visitWindow} • {formatInr(sv.feeInr)}</div>
                      </div>
                      <StatusBadge status={sv.status} />
                    </Link>
                  ))}
                </div>
              )}

              <div className="pt-2 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-navy">My Pharmacy Orders</h3>
                  <Link href="/store/makkah-pharmacy" className="text-[11px] font-bold text-emerald-brand hover:underline">
                    + New Order
                  </Link>
                </div>
                {pharmacyOrders.length === 0 ? (
                  <div className="glass-3d p-4 text-xs text-slate-500">No pharmacy orders yet. Order from Storefront or upload Rx.</div>
                ) : (
                  pharmacyOrders.map((ord) => (
                    <Link key={ord.id} href={`/orders/${ord.reference}`} className="glass-3d p-3.5 flex items-center justify-between gap-2 text-xs hover:border-emerald-brand">
                      <div>
                        <div className="font-mono font-extrabold text-navy">{ord.reference}</div>
                        <div className="text-[10px] text-slate-500">{ord.fulfilmentType} • {formatInr(ord.totalAmount)}</div>
                      </div>
                      <StatusBadge status={ord.status} />
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: LAB & PHARMACY */}
          {tab === "lab" && (
            <div className="space-y-4 animate-fade-up">
              <div className="relative overflow-hidden rounded-3xl border border-slate-200">
                <img src="/images/banner-diagnostics-lab-care.jpg" alt="Diagnostics Lab" className="w-full h-32 object-cover opacity-80" />
                <div className="absolute inset-0 bg-gradient-to-t from-white via-white/75 to-transparent p-4 flex flex-col justify-end">
                  <div className="text-xs font-extrabold text-navy">Home Sample Collection &amp; Barcode Lab Reports</div>
                  <div className="text-[10px] text-emerald-brand font-bold">Cold-chain verified • Authorised Signatory PDF</div>
                </div>
              </div>

              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                <input className="input pl-9 text-xs" placeholder="Search CBC, Thyroid, HbA1c, Full Body..." value={labQuery} onChange={(e) => setLabQuery(e.target.value)} />
              </div>

              <div className="space-y-2.5">
                {filteredTests.map((t) => {
                  const added = addedTests.includes(t.code);
                  return (
                    <div key={t.code} className="glass-3d p-3.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-extrabold text-navy">{t.name}</div>
                        <div className="text-[10px] text-slate-500">{t.meta}</div>
                        <div className="text-xs font-extrabold text-emerald-brand mt-0.5">{formatInr(t.fee)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAddedTests((prev) => added ? prev.filter((x) => x !== t.code) : [...prev, t.code])}
                        className={`shrink-0 px-3 py-2 rounded-xl text-[11px] font-extrabold min-h-[40px] ${
                          added ? "bg-emerald-light text-emerald-brand border border-emerald-border" : "bg-navy text-white"
                        }`}
                      >
                        {added ? "ADDED ✓" : "ADD +"}
                      </button>
                    </div>
                  );
                })}
              </div>

              {addedTests.length > 0 && (
                <div className="glass-3d p-4 space-y-2.5 border-emerald-border">
                  <div className="text-xs font-extrabold text-navy">Home Phlebotomy Slot ({addedTests.length} test selected)</div>
                  <select className="input text-xs" value={labSlot} onChange={(e) => setLabSlot(e.target.value)}>
                    <option>Morning 07:00–09:00 AM</option>
                    <option>Midday 11:00–01:00 PM</option>
                    <option>Evening 05:00–07:00 PM</option>
                  </select>
                  <button
                    type="button"
                    disabled={labBusy}
                    onClick={submitHomeLabBooking}
                    className="btn-primary w-full py-2.5 text-xs min-h-[44px]"
                  >
                    {labBusy ? "Scheduling Home Pickup..." : "Confirm Home Pickup Slot"}
                  </button>
                  {labMsg && <div className="text-[11px] font-bold text-emerald-brand">{labMsg}</div>}
                </div>
              )}

              {/* Live Sample Tracking */}
              <div className="glass-3d p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold text-navy">Live Sample &amp; Report Vault</h3>
                {labOrders.slice(0, 3).map((l) => (
                  <div key={l.id} className="rounded-xl border border-slate-200 bg-white/80 p-3 text-xs flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono font-bold text-navy">{l.orderCode} • {l.barcode}</div>
                      <div className="text-slate-600">{l.testName}</div>
                    </div>
                    <StatusBadge status={l.status} />
                  </div>
                ))}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <Link href="/store/makkah-pharmacy" className="btn-primary py-2.5 text-[11px] text-center justify-center">Order Meds</Link>
                  <Link href="/prescription/upload" className="btn-navy py-2.5 text-[11px] text-center justify-center">Upload Rx</Link>
                  <Link href="/verify-batch" className="btn-secondary py-2.5 text-[11px] text-center justify-center"><QrCode className="h-3.5 w-3.5" /> Batch QR</Link>
                </div>
              </div>

              {/* Live Medicine Stock Search (Real DB) */}
              <div className="glass-3d p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold text-navy">Quick Medicine &amp; Salt Lookup (Live FEFO Stock)</h3>
                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    className="input pl-9 text-xs"
                    placeholder="Search Paracetamol, Metformin, Insulin..."
                    value={medQuery}
                    onChange={(e) => searchMedicines(e.target.value)}
                  />
                </div>
                {medResults.length > 0 && (
                  <div className="space-y-2">
                    {medResults.map((m) => (
                      <Link key={m.id} href={`/store/makkah-pharmacy/product/${m.slug}`} className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2 text-xs hover:border-emerald-brand">
                        <div className="min-w-0">
                          <div className="font-extrabold text-navy truncate">{m.name}</div>
                          <div className="text-[10px] text-slate-500 truncate">{m.genericComposition} • Stock: {m.availableQty}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-extrabold text-emerald-brand">{formatInr(m.sellingPrice)}</div>
                          {m.prescriptionReq && <div className="text-[9px] font-bold text-amber-700">Rx Required</div>}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Instant Anti-Counterfeit Batch Verifier */}
              <div className="glass-3d p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold text-navy">Instant Batch Authenticity Check</h3>
                <div className="flex gap-2">
                  <input
                    className="input text-xs flex-1"
                    placeholder="Enter Batch No (e.g. B2026-01)"
                    value={batchCode}
                    onChange={(e) => setBatchCode(e.target.value)}
                  />
                  <button type="button" onClick={verifyBatch} className="btn-navy px-4 py-2 text-xs shrink-0">Verify</button>
                </div>
                {batchResult && (
                  <div className={`rounded-xl p-3 text-xs border ${batchResult.recalled ? "bg-rose-50 border-rose-200 text-rose-800" : "bg-emerald-light border-emerald-border text-navy"}`}>
                    <div className="font-extrabold">{batchResult.status}</div>
                    {batchResult.productName && <div>{batchResult.productName} {batchResult.expiryDate ? `• Exp: ${batchResult.expiryDate}` : ""}</div>}
                    {batchResult.message && <div className="text-[11px] mt-0.5">{batchResult.message}</div>}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PROFILE & HEALTH VAULT */}
          {tab === "profile" && (
            <div className="space-y-4 animate-fade-up">
              <div className="glass-3d p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-base font-extrabold text-navy">{me?.name || "Patient"}</div>
                    <div className="text-xs text-slate-500">{me?.email}</div>
                  </div>
                  <ShieldCheck className="h-6 w-6 text-emerald-brand" />
                </div>
                <DualBrandLockup compact />
              </div>

              <div className="space-y-2 text-xs">
                <Link href="/account" className="glass-3d p-3.5 flex items-center justify-between font-bold text-navy">
                  <span>DPDP Consents &amp; Profile Settings</span>
                  <FileText className="h-4 w-4 text-emerald-brand" />
                </Link>
                <Link href={me?.role === "CUSTOMER" ? "/patient" : "/documents-studio"} className="glass-3d p-3.5 flex items-center justify-between font-bold text-navy">
                  <span>{me?.role === "CUSTOMER" ? "Patient & Family Care Hub" : "Dual-Logo ID & Certificate Vault"}</span>
                  <Download className="h-4 w-4 text-emerald-brand" />
                </Link>
                <Link href="/directory" className="glass-3d p-3.5 flex items-center justify-between font-bold text-navy">
                  <span>Nearest Hospitals, Free Doctors &amp; Stores</span>
                  <MapPin className="h-4 w-4 text-emerald-brand" />
                </Link>
                <Link href="/help" className="glass-3d p-3.5 flex items-center justify-between font-bold text-navy">
                  <span>Immediate Support &amp; Grievance Ticket</span>
                  <Sparkles className="h-4 w-4 text-emerald-brand" />
                </Link>
                <Link href="/compliance-public" className="glass-3d p-3.5 flex items-center justify-between font-bold text-navy">
                  <span>Store Licences &amp; Official Rules</span>
                  <ShieldCheck className="h-4 w-4 text-emerald-brand" />
                </Link>
                <button onClick={handleLogout} className="btn-danger w-full py-3 text-xs min-h-[44px]">
                  <LogOut className="h-4 w-4" /> Sign Out Securely
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Fixed 5-Tab Mobile Bottom Navigation (44px+ touch targets, safe-area inset) */}
        <nav className="fixed bottom-0 w-full max-w-md md:max-w-2xl lg:max-w-4xl z-40 bg-white/95 backdrop-blur-2xl border-t border-slate-200 px-2 pt-1.5 pb-safe shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.12)]">
          <div className="grid grid-cols-5 gap-1">
            {([
              { id: "home", label: lang === "hi" ? "होम" : "Home", icon: Home },
              { id: "doctors", label: lang === "hi" ? "डॉक्टर" : "Doctors", icon: Stethoscope },
              { id: "bookings", label: lang === "hi" ? "टोकन" : "Bookings", icon: Calendar },
              { id: "lab", label: lang === "hi" ? "लैब/दवा" : "Lab & Rx", icon: FlaskConical },
              { id: "profile", label: lang === "hi" ? "प्रोफ़ाइल" : "Profile", icon: User },
            ] as const).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex flex-col items-center justify-center rounded-xl py-1.5 min-h-[48px] transition-colors ${
                    active ? "text-[#0D9488] bg-emerald-light/70 font-extrabold" : "text-slate-500 font-semibold"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-[10px] mt-0.5 truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
