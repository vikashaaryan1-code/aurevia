"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Apple,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Droplets,
  FileUp,
  FlaskConical,
  HeartHandshake,
  HeartPulse,
  Leaf,
  Pill,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface RoutineItem {
  id: string;
  timeSlot: string;
  clockTime: string;
  category: string;
  title: string;
  instructions: string;
  foodTiming: string;
  doneToday?: boolean;
}

interface HealthProfileItem {
  id: string;
  memberName: string;
  memberGroup: "MAN" | "WOMAN" | "CHILD" | "SENIOR";
  ageYears: number;
  gender: string;
  bloodGroup?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  bmi?: number | null;
  conditions: string[];
  allergies: string[];
  currentRx: string[];
  dietPreference: string;
  wellnessMode: string;
  hydrationTargetLiters: number;
  sleepTargetHours: number;
  routines: RoutineItem[];
}

interface SubsidyRequestItem {
  id: string;
  requestCode: string;
  patientName: string;
  city: string;
  areaOrPincode: string;
  serviceType: string;
  estimatedBillInr: number;
  companySubsidyPct: number;
  companySubsidyInr: number;
  patientPayableInr: number;
  hardshipReason: string;
  status: string;
  reviewNote?: string | null;
}

const PATIENT_CARDS = [
  { title: "Book Clinic Token", desc: "Instant slot selection, live reception token tracking & WhatsApp reminders.", href: "/clinic", icon: Calendar, cta: "Book Care" },
  { title: "Order Verified Medicines", desc: "Browse A–Z medicines with salt composition comparison & duplicate-salt safety check.", href: "/store/makkah-pharmacy", icon: ShoppingCart, cta: "Shop Storefront" },
  { title: "Upload Prescription Vault", desc: "Encrypted storage outside public/ with verified Registered Pharmacist sign-off.", href: "/prescription/upload", icon: FileUp, cta: "Upload Rx" },
  { title: "Doorstep Suitcase Care", desc: "Pediatrics, Gynaecology, ECG at Home, Diabetes, Physio & Dental visits.", href: "/suitcase", icon: HeartPulse, cta: "Schedule Home Visit" },
  { title: "Diagnostics & Lab Reports", desc: "Home sample pickup, barcode tracking & authorised signatory PDF reports.", href: "/lab", icon: FlaskConical, cta: "View Lab" },
  { title: "Verify Medicine Batch QR", desc: "Check pack genuineness, expiry date & active manufacturer recall status.", href: "/verify-batch", icon: QrCode, cta: "Verify Batch" },
  { title: "A–Z Salt Directory", desc: "Compare active ingredients & transparent generic alternatives safely.", href: "/medicines", icon: Pill, cta: "Browse Salts" },
  { title: "DPDP Consent & Orders", desc: "Manage family profile, WhatsApp/SMS consent, bills & grievance desk.", href: "/account", icon: ShieldCheck, cta: "My Account" },
];

export default function PatientHubPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [profiles, setProfiles] = useState<HealthProfileItem[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>("");
  const [msg, setMsg] = useState("");

  const [profileForm, setProfileForm] = useState({
    memberName: "",
    memberGroup: "MAN" as "MAN" | "WOMAN" | "CHILD" | "SENIOR",
    ageYears: 32,
    gender: "MALE" as "MALE" | "FEMALE" | "OTHER",
    heightCm: 170,
    weightKg: 68,
    conditionsText: "",
    allergiesText: "",
    currentRxText: "",
    dietPreference: "VEGETARIAN" as "VEGETARIAN" | "EGGETARIAN" | "NON_VEG" | "AYURVEDIC_SATTVIC",
    wellnessMode: "INTEGRATIVE" as "INTEGRATIVE" | "ALLOPATHIC_GUIDED" | "AYURVEDIC_GUIDED",
    hydrationTargetLiters: 3.0,
    sleepTargetHours: 7.5,
  });

  const [routineForm, setRoutineForm] = useState({
    timeSlot: "MORNING" as "MORNING" | "AFTERNOON" | "EVENING" | "NIGHT",
    clockTime: "08:00 AM",
    category: "VEGETABLE_FRUIT" as "HYDRATION" | "VEGETABLE_FRUIT" | "AYURVEDIC_WELLNESS" | "RX_TIMING" | "MOVEMENT" | "SLEEP",
    title: "",
    instructions: "",
    foodTiming: "AFTER_FOOD" as "EMPTY_STOMACH" | "BEFORE_FOOD" | "AFTER_FOOD" | "BEDTIME",
  });

  // CareShield 50%+ Financial Aid state
  const [subsidies, setSubsidies] = useState<SubsidyRequestItem[]>([]);
  const [canReviewSubsidy, setCanReviewSubsidy] = useState(false);
  const [subsidyForm, setSubsidyForm] = useState({
    patientName: "",
    patientPhone: "",
    city: "Patna",
    areaOrPincode: "800001",
    serviceType: "OPD_CONSULT" as "OPD_CONSULT" | "DIAGNOSTICS_LAB" | "ESSENTIAL_MEDICINES" | "SUITCASE_HOMECARE" | "HOSPITAL_CARE",
    estimatedBillInr: 1000,
    requestedSubsidyPct: 50,
    hardshipReason: "",
  });

  async function loadCompanion() {
    const res = await fetch("/api/v1/health-companion");
    if (res.status === 401) {
      setLoggedIn(false);
      return;
    }
    const j = await res.json();
    if (j.ok) {
      setLoggedIn(true);
      const list = (j.data.profiles || []) as HealthProfileItem[];
      setProfiles(list);
      if (list[0]?.id) {
        setActiveProfileId((prev) => (prev && list.some((p) => p.id === prev) ? prev : list[0].id));
      }
    }
  }

  async function loadCareShield() {
    const res = await fetch("/api/v1/care-shield");
    const j = await res.json();
    if (j.ok) {
      setSubsidies(j.data.requests || []);
      setCanReviewSubsidy(Boolean(j.data.canReview));
    }
  }

  useEffect(() => {
    loadCompanion().catch(() => {});
    loadCareShield().catch(() => {});
  }, []);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const splitCsv = (s: string) =>
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
    const res = await fetch("/api/v1/health-companion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "UPSERT_PROFILE",
        memberName: profileForm.memberName,
        memberGroup: profileForm.memberGroup,
        ageYears: profileForm.ageYears,
        gender: profileForm.gender,
        heightCm: profileForm.heightCm,
        weightKg: profileForm.weightKg,
        conditions: splitCsv(profileForm.conditionsText),
        allergies: splitCsv(profileForm.allergiesText),
        currentRx: splitCsv(profileForm.currentRxText),
        dietPreference: profileForm.dietPreference,
        wellnessMode: profileForm.wellnessMode,
        hydrationTargetLiters: profileForm.hydrationTargetLiters,
        sleepTargetHours: profileForm.sleepTargetHours,
      }),
    });
    const j = await res.json();
    if (j.ok) {
      setMsg(`Saved health profile & personalized daily routine for ${profileForm.memberName}!`);
      setProfileForm((f) => ({ ...f, memberName: "", conditionsText: "", allergiesText: "", currentRxText: "" }));
      await loadCompanion();
    } else {
      setMsg(j.message || "Could not save profile.");
    }
  }

  async function addRoutineItem(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProfile) return;
    const res = await fetch("/api/v1/health-companion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "ADD_ROUTINE_ITEM",
        profileId: activeProfile.id,
        ...routineForm,
      }),
    });
    const j = await res.json();
    if (j.ok) {
      setRoutineForm((f) => ({ ...f, title: "", instructions: "" }));
      await loadCompanion();
    }
  }

  async function toggleRoutine(id: string, completed: boolean) {
    await fetch("/api/v1/health-companion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TOGGLE_ROUTINE", id, completed }),
    });
    await loadCompanion();
  }

  async function deleteRoutine(id: string) {
    await fetch("/api/v1/health-companion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "DELETE_ROUTINE", id }),
    });
    await loadCompanion();
  }

  async function applyCareShield(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/v1/care-shield", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "APPLY_SUBSIDY", ...subsidyForm }),
    });
    const j = await res.json();
    if (j.ok) {
      setMsg(
        `CareShield Application Submitted (${j.data.request.requestCode})! Company Subsidy: ${formatInr(j.data.request.companySubsidyInr)} (${j.data.request.companySubsidyPct}%)`
      );
      setSubsidyForm((f) => ({ ...f, patientName: "", patientPhone: "", hardshipReason: "" }));
      await loadCareShield();
    } else {
      setMsg(j.message || "Could not submit CareShield application.");
    }
  }

  async function approveCareShield(id: string, status: "APPROVED_50_PLUS" | "APPLIED_TO_BILL") {
    const res = await fetch("/api/v1/care-shield", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "REVIEW_SUBSIDY",
        id,
        status,
        reviewNote: "Verified financial hardship — AUREVIA Company 50%+ CareShield Subsidy approved.",
      }),
    });
    const j = await res.json();
    if (j.ok) {
      setMsg(`Subsidy ${j.data.request.requestCode} updated → ${status}`);
      await loadCareShield();
    }
  }

  const companyPaysPreview = Math.round((subsidyForm.estimatedBillInr * subsidyForm.requestedSubsidyPct) / 100);
  const patientPaysPreview = Math.max(0, Math.round(subsidyForm.estimatedBillInr - companyPaysPreview));

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="services" subtitle="Patient & Family Care Hub" />

      <section className="glass-banner-light border-b border-gold-border/40 rounded-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-gold-border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-navy">
            <Sparkles className="h-3.5 w-3.5 text-gold-brand" /> Connected Care • Family Health Memory • CareShield 50%+ Aid
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy max-w-4xl">
            Whole-Family Health Companion, Daily Routine &amp; CareShield 50%+ Support
          </h1>
          <p className="text-sm text-slate-700 max-w-3xl">
            Save profiles for <strong>Men, Women, Children &amp; Seniors</strong> — track daily vegetables, fruits, hydration, Ayurvedic wellness &amp; Doctor-prescribed medicine timings after login, or apply for <strong>50%–100% Company-Sponsored CareShield Aid</strong> in any area.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-12">
        {msg && (
          <div className="rounded-2xl border border-emerald-border bg-emerald-light px-4 py-3 text-xs font-extrabold text-emerald-brand">
            {msg}
          </div>
        )}

        {/* Section 1: Persistent Family Body & Daily Routine Companion */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-brand">
                Persistent After-Login Memory • Man • Woman • Child • Senior
              </div>
              <h2 className="text-2xl font-extrabold text-navy">Personal &amp; Family Daily Health Routine</h2>
            </div>
            <span className="text-[11px] font-bold text-navy bg-gold-soft border border-gold-border px-3 py-1 rounded-full">
              Zero AI Prescribing • Doctor &amp; R.Ph Verified Rx
            </span>
          </div>

          {!loggedIn ? (
            <div className="glass-3d p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 border-gold-border/50">
              <div className="space-y-1.5 max-w-2xl">
                <h3 className="text-lg font-extrabold text-navy flex items-center gap-2">
                  <Users className="h-5 w-5 text-gold-dark" /> Sign In to Unlock Your Saved Body &amp; Daily Routine Memory
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Once signed in, AUREVIA remembers every family member&apos;s profile (Man, Woman, Child, Senior), conditions, allergies, daily vegetable/fruit plan, hydration, Ayurvedic wellness, and Doctor&apos;s Parchi medicine timings.
                </p>
              </div>
              <div className="flex gap-2.5">
                <Link href="/login?next=/patient" className="btn-navy text-xs py-2.5 px-5">
                  Sign In to Save Routine <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/register" className="btn-gold text-xs py-2.5 px-4">
                  Register Free
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Create / Add Family Member Profile */}
              <form onSubmit={saveProfile} className="lg:col-span-5 glass-3d p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-navy flex items-center gap-2">
                  <Plus className="h-4 w-4 text-emerald-brand" /> Add Family Member Profile
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="label">Member Name</label>
                    <input
                      className="input text-xs"
                      placeholder="e.g. Aarav / Priya"
                      value={profileForm.memberName}
                      onChange={(e) => setProfileForm({ ...profileForm, memberName: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Category</label>
                    <select
                      className="input text-xs"
                      value={profileForm.memberGroup}
                      onChange={(e) => setProfileForm({ ...profileForm, memberGroup: e.target.value as "MAN" | "WOMAN" | "CHILD" | "SENIOR" })}
                    >
                      <option value="MAN">Man (Adult)</option>
                      <option value="WOMAN">Woman (Adult)</option>
                      <option value="CHILD">Child / Pediatric</option>
                      <option value="SENIOR">Senior Citizen</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="label">Age (Yrs)</label>
                    <input type="number" className="input text-xs" value={profileForm.ageYears} onChange={(e) => setProfileForm({ ...profileForm, ageYears: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className="label">Height (cm)</label>
                    <input type="number" className="input text-xs" value={profileForm.heightCm} onChange={(e) => setProfileForm({ ...profileForm, heightCm: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className="label">Weight (kg)</label>
                    <input type="number" className="input text-xs" value={profileForm.weightKg} onChange={(e) => setProfileForm({ ...profileForm, weightKg: Number(e.target.value) })} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="label">Diet Preference</label>
                    <select className="input text-xs" value={profileForm.dietPreference} onChange={(e) => setProfileForm({ ...profileForm, dietPreference: e.target.value as "VEGETARIAN" | "EGGETARIAN" | "NON_VEG" | "AYURVEDIC_SATTVIC" })}>
                      <option value="VEGETARIAN">Vegetarian (Fruits &amp; Veg)</option>
                      <option value="AYURVEDIC_SATTVIC">Ayurvedic Sattvic</option>
                      <option value="EGGETARIAN">Eggetarian</option>
                      <option value="NON_VEG">Balanced Non-Veg</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Care Mode</label>
                    <select className="input text-xs" value={profileForm.wellnessMode} onChange={(e) => setProfileForm({ ...profileForm, wellnessMode: e.target.value as "INTEGRATIVE" | "ALLOPATHIC_GUIDED" | "AYURVEDIC_GUIDED" })}>
                      <option value="INTEGRATIVE">Integrative (Modern + Ayurveda)</option>
                      <option value="ALLOPATHIC_GUIDED">Modern Doctor-Guided</option>
                      <option value="AYURVEDIC_GUIDED">Ayurvedic Wellness</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="label">Known Conditions (comma-separated)</label>
                  <input className="input text-xs" placeholder="e.g. Diabetes, Thyroid, BP" value={profileForm.conditionsText} onChange={(e) => setProfileForm({ ...profileForm, conditionsText: e.target.value })} />
                </div>
                <div>
                  <label className="label">Doctor-Prescribed Medicines / Parchi Notes</label>
                  <input className="input text-xs" placeholder="e.g. Metformin 500mg (1-0-1 PC)" value={profileForm.currentRxText} onChange={(e) => setProfileForm({ ...profileForm, currentRxText: e.target.value })} />
                </div>
                <button type="submit" className="btn-navy w-full text-xs">
                  Save Profile &amp; Generate Daily Routine
                </button>
              </form>

              {/* Right: Active Profile + Daily Routine Checklist */}
              <div className="lg:col-span-7 glass-3d p-5 space-y-4">
                {profiles.length === 0 ? (
                  <div className="text-xs text-slate-600 py-8 text-center">
                    No family profile yet. Add your first profile on the left to generate a personalized daily vegetable, fruit, hydration, and medicine-timing routine!
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                      <div className="flex flex-wrap gap-1.5">
                        {profiles.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setActiveProfileId(p.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold border transition-all ${
                              activeProfile?.id === p.id
                                ? "bg-navy text-[#F3D37A] border-[#D49B27]"
                                : "bg-white text-navy border-slate-200 hover:border-gold-brand"
                            }`}
                          >
                            {p.memberName} ({p.memberGroup})
                          </button>
                        ))}
                      </div>
                      {activeProfile?.bmi && (
                        <span className="rounded-full bg-emerald-light border border-emerald-border px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-brand">
                          BMI {activeProfile.bmi} • {activeProfile.hydrationTargetLiters}L Water/day
                        </span>
                      )}
                    </div>

                    {activeProfile && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-2 text-[11px]">
                          {activeProfile.conditions.map((c) => (
                            <span key={c} className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 font-bold text-amber-900">
                              Condition: {c}
                            </span>
                          ))}
                          {activeProfile.currentRx.map((rx) => (
                            <span key={rx} className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 font-bold text-sky-900">
                              Rx: {rx}
                            </span>
                          ))}
                        </div>

                        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                          {activeProfile.routines.map((r) => (
                            <div key={r.id} className="rounded-xl border border-slate-200 bg-white/95 p-3 flex items-start justify-between gap-3 text-xs">
                              <div className="flex items-start gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => toggleRoutine(r.id, !r.doneToday)}
                                  className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                                    r.doneToday ? "bg-emerald-brand border-emerald-brand text-white" : "border-slate-300 bg-white"
                                  }`}
                                  aria-label="Toggle routine completion"
                                >
                                  {r.doneToday && <CheckCircle2 className="h-3.5 w-3.5" />}
                                </button>
                                <div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-mono text-[10px] font-extrabold text-navy bg-gold-soft px-2 py-0.5 rounded">
                                      {r.clockTime} • {r.timeSlot}
                                    </span>
                                    <span className="text-[10px] font-bold text-emerald-brand inline-flex items-center gap-1">
                                      {r.category === "VEGETABLE_FRUIT" && <Apple className="h-3 w-3" />}
                                      {r.category === "HYDRATION" && <Droplets className="h-3 w-3" />}
                                      {r.category === "AYURVEDIC_WELLNESS" && <Leaf className="h-3 w-3" />}
                                      {r.category === "RX_TIMING" && <Pill className="h-3 w-3" />}
                                      {r.category === "MOVEMENT" && <Activity className="h-3 w-3" />}
                                      {r.category.replace(/_/g, " ")}
                                    </span>
                                  </div>
                                  <div className={`font-extrabold mt-1 ${r.doneToday ? "line-through text-slate-400" : "text-navy"}`}>
                                    {r.title}
                                  </div>
                                  <div className="text-[11px] text-slate-600">{r.instructions}</div>
                                </div>
                              </div>
                              <button type="button" onClick={() => deleteRoutine(r.id)} className="text-slate-400 hover:text-rose-600 p-1" aria-label="Remove routine item">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Add Custom Routine Item */}
                        <form onSubmit={addRoutineItem} className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <select className="input text-xs sm:col-span-3" value={routineForm.timeSlot} onChange={(e) => setRoutineForm({ ...routineForm, timeSlot: e.target.value as "MORNING" | "AFTERNOON" | "EVENING" | "NIGHT" })}>
                            <option value="MORNING">Morning</option>
                            <option value="AFTERNOON">Afternoon</option>
                            <option value="EVENING">Evening</option>
                            <option value="NIGHT">Night</option>
                          </select>
                          <select className="input text-xs sm:col-span-3" value={routineForm.category} onChange={(e) => setRoutineForm({ ...routineForm, category: e.target.value as "HYDRATION" | "VEGETABLE_FRUIT" | "AYURVEDIC_WELLNESS" | "RX_TIMING" | "MOVEMENT" | "SLEEP" })}>
                            <option value="VEGETABLE_FRUIT">Veg &amp; Fruit</option>
                            <option value="AYURVEDIC_WELLNESS">Ayurvedic</option>
                            <option value="RX_TIMING">Doctor Rx Timing</option>
                            <option value="HYDRATION">Hydration</option>
                            <option value="MOVEMENT">Movement</option>
                          </select>
                          <input className="input text-xs sm:col-span-4" placeholder="Add task (e.g. Pomegranate + Spinach)" value={routineForm.title} onChange={(e) => setRoutineForm({ ...routineForm, title: e.target.value, instructions: "Saved to personal daily schedule." })} required />
                          <button type="submit" className="btn-primary text-xs py-2 sm:col-span-2">Add</button>
                        </form>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Section 2: AUREVIA CareShield 50%+ Financial Aid */}
        <section id="careshield" className="glass-banner-light p-6 sm:p-8 border-[#D49B27]/60 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-navy text-[#F3D37A] px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest">
                <HeartHandshake className="h-3.5 w-3.5" /> AUREVIA CareShield • Pan-India 50%+ Financial Aid
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy">
                Facing Financial Hardship? Company-Sponsored 50%+ Care Subsidy
              </h2>
              <p className="text-xs sm:text-sm text-slate-700">
                Available in <strong>any area or city</strong> across India for patients who cannot afford full treatment costs — covering OPD Consultations, Lab Diagnostics, Essential Medicines, Suitcase Homecare, and Hospital Care.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={applyCareShield} className="lg:col-span-6 rounded-2xl border border-white bg-white/95 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-extrabold text-navy">Apply for CareShield 50%+ Subsidy</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><label className="label">Patient Full Name</label><input className="input text-xs" value={subsidyForm.patientName} onChange={(e) => setSubsidyForm({ ...subsidyForm, patientName: e.target.value })} required /></div>
                <div><label className="label">Mobile Number</label><input className="input text-xs" value={subsidyForm.patientPhone} onChange={(e) => setSubsidyForm({ ...subsidyForm, patientPhone: e.target.value })} required /></div>
                <div><label className="label">City / District</label><input className="input text-xs" value={subsidyForm.city} onChange={(e) => setSubsidyForm({ ...subsidyForm, city: e.target.value })} required /></div>
                <div><label className="label">Area / Pincode</label><input className="input text-xs" value={subsidyForm.areaOrPincode} onChange={(e) => setSubsidyForm({ ...subsidyForm, areaOrPincode: e.target.value })} required /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="label">Service Needed</label>
                  <select className="input text-xs" value={subsidyForm.serviceType} onChange={(e) => setSubsidyForm({ ...subsidyForm, serviceType: e.target.value as "OPD_CONSULT" | "DIAGNOSTICS_LAB" | "ESSENTIAL_MEDICINES" | "SUITCASE_HOMECARE" | "HOSPITAL_CARE" })}>
                    <option value="OPD_CONSULT">OPD Consultation</option>
                    <option value="DIAGNOSTICS_LAB">Diagnostics Lab</option>
                    <option value="ESSENTIAL_MEDICINES">Essential Medicines</option>
                    <option value="SUITCASE_HOMECARE">Suitcase Homecare</option>
                    <option value="HOSPITAL_CARE">Hospital Care</option>
                  </select>
                </div>
                <div>
                  <label className="label">Estimated Bill (₹)</label>
                  <input type="number" min={50} className="input text-xs" value={subsidyForm.estimatedBillInr} onChange={(e) => setSubsidyForm({ ...subsidyForm, estimatedBillInr: Number(e.target.value) })} required />
                </div>
                <div>
                  <label className="label">Subsidy % (50–100%)</label>
                  <select className="input text-xs" value={subsidyForm.requestedSubsidyPct} onChange={(e) => setSubsidyForm({ ...subsidyForm, requestedSubsidyPct: Number(e.target.value) })}>
                    <option value={50}>50% Company Support</option>
                    <option value={75}>75% Priority Support</option>
                    <option value={100}>100% Full Hardship Aid</option>
                  </select>
                </div>
              </div>
              <div className="rounded-xl bg-navy text-white p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <span>Company CareShield Pays: <strong className="text-[#F3D37A]">{formatInr(companyPaysPreview)}</strong></span>
                <span>Patient Payable: <strong className="text-emerald-300">{formatInr(patientPaysPreview)}</strong></span>
              </div>
              <div>
                <label className="label">Brief Financial Hardship Note</label>
                <textarea className="input text-xs" rows={2} placeholder="Describe why support is needed..." value={subsidyForm.hardshipReason} onChange={(e) => setSubsidyForm({ ...subsidyForm, hardshipReason: e.target.value })} required />
              </div>
              <button type="submit" className="btn-gold w-full text-xs">
                Submit CareShield 50%+ Aid Request
              </button>
            </form>

            <div className="lg:col-span-6 rounded-2xl border border-white bg-white/95 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-extrabold text-navy">CareShield Applications &amp; Approval Queue ({subsidies.length})</h3>
              {subsidies.length === 0 ? (
                <p className="text-xs text-slate-500 py-6">
                  {loggedIn
                    ? "No CareShield applications yet. Submit a request on the left to receive 50%+ company-sponsored aid."
                    : "Sign in to view your submitted CareShield subsidy history, or submit a new request directly on the left."}
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {subsidies.map((s) => (
                    <div key={s.id} className="rounded-xl border border-slate-200 p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-extrabold text-navy">{s.requestCode}</span>
                        <StatusBadge status={s.status} />
                      </div>
                      <div className="font-bold text-navy">{s.patientName} • {s.city} ({s.areaOrPincode})</div>
                      <div className="text-[11px] text-slate-600">
                        {s.serviceType.replace(/_/g, " ")} • Bill {formatInr(s.estimatedBillInr)} → Company Pays <strong>{formatInr(s.companySubsidyInr)} ({s.companySubsidyPct}%)</strong>
                      </div>
                      {canReviewSubsidy && s.status === "SUBMITTED" && (
                        <div className="flex gap-2 pt-1">
                          <button type="button" onClick={() => approveCareShield(s.id, "APPROVED_50_PLUS")} className="btn-primary py-1 px-3 text-[11px]">
                            Approve {s.companySubsidyPct}% Aid
                          </button>
                          <button type="button" onClick={() => approveCareShield(s.id, "APPLIED_TO_BILL")} className="btn-navy py-1 px-3 text-[11px]">
                            Apply to Bill
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Connected Patient Services */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-navy">All Connected Patient &amp; Family Services</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 perspective-stage">
            {PATIENT_CARDS.map((c) => {
              const Icon = c.icon;
              return (
                <Link key={c.href} href={c.href} className="group glass-3d p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#041E42] to-[#0A2E66] text-[#F3D37A] flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-extrabold text-navy">{c.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{c.desc}</p>
                  </div>
                  <div className="text-xs font-extrabold text-navy flex items-center gap-1">
                    {c.cta} <ArrowRight className="h-3.5 w-3.5 text-gold-dark group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
