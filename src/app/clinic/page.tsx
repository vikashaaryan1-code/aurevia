"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  MessageSquare,
  Plus,
  Receipt,
  Stethoscope,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface ClinicData {
  doctors: Array<{ id: string; doctorCode: string; name: string; qualification: string; specialty: string; nmcRegNo: string; verificationStatus: string; consultationFeeInr: number; cabinLabel: string; status: string; availableSlotsJson: string }>;
  appointments: Array<{ id: string; doctorCode: string; doctorName: string; department: string; tokenNumber: string; patientName: string; patientPhone: string; visitDate: string; slotTime: string; channel: string; status: string; parchiSummary: string | null; chosenPharmacyName: string | null; feeInr: number }>;
  expenses: Array<{ id: string; category: string; title: string; amountInr: number; recordedDate: string }>;
  chambers: Array<{ id: string; listingCode: string; pharmacyName: string; city: string; addressSummary: string; timingSlot: string; monthlyRentInr: number; status: string }>;
  aiAgents: Array<{ key: string; name: string; role: string; cadence: string }>;
  summary: { todayAppointments: number; waiting: number; inCabin: number; noShows: number; revenueInr: number; totalExpensesInr: number; netProfitInr: number };
}

export default function ClinicOsPage() {
  const [data, setData] = useState<ClinicData | null>(null);
  const [tab, setTab] = useState<"queue" | "book" | "kharcha" | "chambers" | "agents">("queue");
  const [msg, setMsg] = useState("");
  const [waPreview, setWaPreview] = useState("");

  const [bookForm, setBookForm] = useState({
    doctorCode: "DOC-001",
    patientName: "Aarav Sharma",
    patientPhone: "9876543210",
    slotTime: "11:30 AM",
    channel: "WHATSAPP_BOT",
    chosenPharmacyName: "Patient Choice — Nearest Verified Pharmacy",
  });
  const [expForm, setExpForm] = useState({ category: "MEDICINE_SUPPLIER", title: "Clinic Consumables", amountInr: 4500 });

  async function load() {
    const res = await fetch("/api/v1/clinic");
    const j = await res.json();
    if (j.ok) setData(j.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function bookAppt(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/clinic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "BOOK_APPOINTMENT", ...bookForm }),
    });
    const j = await res.json();
    if (j.ok) {
      setWaPreview(j.data.whatsappPreview);
      setMsg(`Booked! Live Token ${j.data.appointment.tokenNumber} pushed to Reception TV.`);
      load();
      setTab("queue");
    } else setMsg(j.message || "Booking failed.");
  }

  async function updateAppt(id: string, status: string, parchiSummary?: string) {
    const res = await fetch("/api/v1/clinic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "UPDATE_STATUS", id, status, parchiSummary }),
    });
    const j = await res.json();
    setMsg(j.ok ? `Appointment updated → ${status}` : j.message || "Sign in required for clinical desk actions.");
    if (j.ok) load();
  }

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/clinic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "ADD_EXPENSE", ...expForm }),
    });
    const j = await res.json();
    setMsg(j.ok ? "Expense recorded in Kharcha ledger." : j.message || "Sign in required.");
    if (j.ok) load();
  }

  const nowServing = data?.appointments.find((a) => a.status === "IN_CABIN");

  return (
    <AppShell
      title="Smart Clinic OS & Live Reception Token Board"
      subtitle="24/7 WhatsApp booking • T-1d/T-2h reminders • No-show recovery • Digital Parchi • 7 Clinic AI Agents • Chamber Marketplace"
      actions={
        <Link href="/robotics" className="btn-navy py-2 text-xs">
          <Bot className="h-3.5 w-3.5" /> Clinic Kiosk Robot
        </Link>
      }
    >
      {msg && (
        <div className="mb-4 rounded-xl border border-emerald-border bg-emerald-light px-4 py-2.5 text-xs font-bold text-emerald-brand">
          {msg}
        </div>
      )}
      {waPreview && (
        <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-900 flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-sky-700 shrink-0" />
          <span><strong>WhatsApp Confirmation Sent (Demo):</strong> {waPreview}</span>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* Live Waiting Room TV Token Banner with Bespoke Smart Clinic Image */}
          <div className="relative overflow-hidden glass-banner-light">
            <img
              src="/images/banner-smart-clinic.jpg"
              alt="Smart Clinic Reception"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="relative z-10 glass-hero-overlay p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
                  Live Waiting Room TV Display • Reception Token Screen
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-navy">
                  NOW SERVING: <span className="text-emerald-brand font-mono">{nowServing?.tokenNumber ?? "READY"}</span>
                </div>
                <p className="text-xs text-slate-600">
                  {nowServing ? `${nowServing.doctorName} (${nowServing.department}) • ${nowServing.patientName}` : "All cabins clear — ready for next token check-in."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setTab("book")} className="btn-primary py-2 text-xs">
                  <Plus className="h-3.5 w-3.5" /> Book Token (WhatsApp Bot)
                </button>
                <Link href="/doctor" className="btn-secondary py-2 text-xs">
                  <Stethoscope className="h-3.5 w-3.5" /> Doctor Desk
                </Link>
              </div>
            </div>
          </div>

          {/* KPIs */}
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-6 gap-3.5">
            <KpiCard title="Appointments" value={data.summary?.todayAppointments ?? 0} tone="navy" icon={<Calendar className="h-4 w-4" />} />
            <KpiCard title="Waiting" value={data.summary?.waiting ?? 0} tone="amber" icon={<Clock className="h-4 w-4" />} />
            <KpiCard title="In Cabin" value={data.summary?.inCabin ?? 0} tone="emerald" icon={<Stethoscope className="h-4 w-4" />} />
            <KpiCard title="No-Shows" value={data.summary?.noShows ?? 0} sub="15-min recovery" tone={(data.summary?.noShows ?? 0) > 0 ? "rose" : "emerald"} />
            <KpiCard title="Clinic Revenue" value={formatInr(data.summary?.revenueInr ?? 0)} tone="emerald" icon={<Receipt className="h-4 w-4" />} />
            <KpiCard title="Total Kharcha" value={formatInr(data.summary?.totalExpensesInr ?? 0)} tone="navy" />
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "queue", label: "Live Token Queue & Parchi" },
              { id: "book", label: "24/7 WhatsApp Booking" },
              { id: "kharcha", label: "Kharcha & Monthly P&L" },
              { id: "chambers", label: "Doctor ↔ Pharmacy Chambers" },
              { id: "agents", label: "7 Clinic AI Agents" },
            ].map((t) => (
              <button key={t.id} onClick={() => setTab(t.id as typeof tab)} className={tab === t.id ? "btn-navy py-2 text-xs" : "btn-secondary py-2 text-xs"}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === "queue" && (
            <div className="glass-3d p-5 space-y-4">
              <div className="table-wrap">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">Token / Slot</th>
                      <th className="th">Patient &amp; Channel</th>
                      <th className="th">Doctor / Dept</th>
                      <th className="th">Digital Parchi &amp; Patient Choice</th>
                      <th className="th">Status</th>
                      <th className="th">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.appointments.map((a) => (
                      <tr key={a.id}>
                        <td className="td text-xs">
                          <div className="font-mono font-extrabold text-sm text-emerald-brand">{a.tokenNumber}</div>
                          <div className="text-[10px] text-slate-500">{a.slotTime}</div>
                        </td>
                        <td className="td text-xs font-bold text-navy">
                          {a.patientName}
                          <div className="text-[10px] font-normal text-slate-500">{a.channel.replace(/_/g, " ")} • {a.patientPhone}</div>
                        </td>
                        <td className="td text-xs">
                          {a.doctorName}
                          <div className="text-[10px] text-slate-500">{a.department} • {formatInr(a.feeInr)}</div>
                        </td>
                        <td className="td text-[11px]">
                          <div>{a.parchiSummary || "Pending doctor sign-off"}</div>
                          <div className="text-[10px] text-emerald-brand font-semibold mt-0.5">
                            {a.chosenPharmacyName || "Patient chooses pharmacy (zero forced routing)"}
                          </div>
                        </td>
                        <td className="td"><StatusBadge status={a.status} /></td>
                        <td className="td">
                          <div className="flex flex-wrap gap-1.5">
                            {a.status === "CONFIRMED" && (
                              <button onClick={() => updateAppt(a.id, "WAITING")} className="btn-secondary py-1 px-2 text-[10px]">Check-In</button>
                            )}
                            {a.status === "WAITING" && (
                              <button onClick={() => updateAppt(a.id, "IN_CABIN")} className="btn-primary py-1 px-2 text-[10px]">Call In</button>
                            )}
                            {a.status === "IN_CABIN" && (
                              <button
                                onClick={() => updateAppt(a.id, "COMPLETED", "Paracetamol 650 (1-0-1 · 3d) + Rest — Clinician Verified")}
                                className="btn-gold py-1 px-2 text-[10px]"
                              >
                                Issue Parchi
                              </button>
                            )}
                            {a.status === "NO_SHOW" && (
                              <button onClick={() => updateAppt(a.id, "RECOVERED")} className="btn-primary py-1 px-2 text-[10px]">Recover Slot</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "book" && (
            <form onSubmit={bookAppt} className="glass-3d p-6 space-y-4">
              <h3 className="text-sm font-extrabold text-navy">24/7 WhatsApp / Kiosk Appointment Booking Simulator</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="label">Doctor (NMC Verified)</label>
                  <select className="input text-xs" value={bookForm.doctorCode} onChange={(e) => setBookForm({ ...bookForm, doctorCode: e.target.value })}>
                    {data.doctors.map((d) => (
                      <option key={d.doctorCode} value={d.doctorCode}>{d.name} — {d.specialty} ({formatInr(d.consultationFeeInr)})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Patient Name</label>
                  <input className="input text-xs" value={bookForm.patientName} onChange={(e) => setBookForm({ ...bookForm, patientName: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Mobile (Masked in Queue)</label>
                  <input className="input text-xs" value={bookForm.patientPhone} onChange={(e) => setBookForm({ ...bookForm, patientPhone: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Slot Time</label>
                  <select className="input text-xs" value={bookForm.slotTime} onChange={(e) => setBookForm({ ...bookForm, slotTime: e.target.value })}>
                    {["10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "4:30 PM", "5:30 PM"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Channel</label>
                  <select className="input text-xs" value={bookForm.channel} onChange={(e) => setBookForm({ ...bookForm, channel: e.target.value })}>
                    {["WHATSAPP_BOT", "WEB", "KIOSK", "VOICE_AI", "WALK_IN"].map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Patient-Choice Pharmacy (Optional)</label>
                  <input className="input text-xs" value={bookForm.chosenPharmacyName} onChange={(e) => setBookForm({ ...bookForm, chosenPharmacyName: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn-primary text-xs">Confirm Booking &amp; Issue Live Token</button>
            </form>
          )}

          {tab === "kharcha" && (
            <div className="space-y-4">
              <form onSubmit={addExpense} className="glass-3d p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="label">Category</label>
                  <select className="input text-xs" value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
                    {["MEDICINE_SUPPLIER", "RENT", "STAFF_SALARY", "LAB_ELECTRICITY", "LOGISTICS", "ROBOTICS_MAINT"].map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
                  </select>
                </div>
                <div><label className="label">Title</label><input className="input text-xs" value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} required /></div>
                <div><label className="label">Amount (INR)</label><input type="number" className="input text-xs" value={expForm.amountInr} onChange={(e) => setExpForm({ ...expForm, amountInr: Number(e.target.value) })} required /></div>
                <button type="submit" className="btn-primary text-xs py-2.5">Add Kharcha</button>
              </form>
              <div className="table-wrap">
                <table className="w-full">
                  <thead><tr><th className="th">Date</th><th className="th">Category</th><th className="th">Description</th><th className="th text-right">Amount</th></tr></thead>
                  <tbody>
                    {data.expenses.map((ex) => (
                      <tr key={ex.id}>
                        <td className="td text-xs font-mono">{ex.recordedDate}</td>
                        <td className="td text-xs font-bold">{ex.category.replace(/_/g, " ")}</td>
                        <td className="td text-xs">{ex.title}</td>
                        <td className="td text-right text-xs font-bold text-rose-700">{formatInr(ex.amountInr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "chambers" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-emerald-light/80 border border-emerald-border p-3.5 text-xs text-navy">
                <strong>NMC Clause 6.4 Safeguard:</strong> Doctor ↔ Pharmacy Chamber Marketplace charges <strong>fixed premises rent only</strong>. Zero patient referral commission, zero prescription kickbacks, full patient pharmacy choice preserved.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.chambers.map((c) => (
                  <div key={c.id} className="glass-3d p-5 text-xs space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-mono text-[10px] font-bold text-emerald-brand">{c.listingCode}</span>
                        <h4 className="text-sm font-extrabold text-navy">{c.pharmacyName}</h4>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="text-slate-600">{c.city} • {c.addressSummary}</p>
                    <p className="text-slate-500">Timing: {c.timingSlot}</p>
                    <div className="font-extrabold text-navy text-sm">Fixed Rent: {formatInr(c.monthlyRentInr)}/mo</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "agents" && (
            <div className="space-y-4">
              <div className="glass-banner-light p-5 border-[#D49B27]/50 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand">
                    Clinic Booking Autopilot • 7 Specialized AI Agents
                  </div>
                  <h3 className="text-lg font-extrabold text-navy">
                    Keep Every OPD Slot Booked, Reminded &amp; No-Show Recovered Automatically
                  </h3>
                  <p className="text-xs text-slate-600">
                    All 7 agents handle scheduling, reminders, waitlist recovery &amp; P&amp;L analytics — verified doctors retain 100% clinical authority.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const noShow = data.appointments.find((a) => a.status === "NO_SHOW");
                      if (noShow) {
                        updateAppt(noShow.id, "RECOVERED");
                      } else {
                        setMsg("All 7 Clinic AI Agents active: T-24h/T-2h reminders sent, waitlist synced, zero unrecovered no-shows!");
                      }
                    }}
                    className="btn-gold text-xs py-2 px-4"
                  >
                    <Bot className="h-3.5 w-3.5" /> Run 7-Agent Booking Sweep
                  </button>
                  <button type="button" onClick={() => setTab("book")} className="btn-navy text-xs py-2 px-4">
                    Test 24/7 Booking Bot
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.aiAgents.map((ag, idx) => (
                  <div key={ag.key} className="glass-3d p-4 text-xs space-y-2 border-gold-border/40">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-navy text-[#F3D37A] px-2.5 py-0.5 text-[10px] font-extrabold">
                        AGENT 0{idx + 1} • {ag.cadence}
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-brand" />
                    </div>
                    <div className="font-extrabold text-sm text-navy">{ag.name}</div>
                    <p className="text-slate-600 leading-relaxed">{ag.role}</p>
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
