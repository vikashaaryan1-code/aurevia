"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, MessageCircle, PhoneCall, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { formatInr } from "@/lib/constants";

interface FranchiseOption {
  franchiseCode: string;
  franchiseName: string;
  whatsappNumber: string;
}

interface ChatDoctor {
  doctorCode: string;
  name: string;
  specialty: string;
  qualification: string;
  consultationFeeInr: number;
  cabinLabel: string;
  status?: string;
}

interface ChatOutlet {
  outletCode: string;
  name: string;
  city: string;
  address: string;
  operatingHours: string;
  isOpen: boolean;
}

interface ChatMedicine {
  name: string;
  genericComposition: string;
  drugSchedule: string;
  prescriptionReq: boolean;
  sellingPrice: number;
}

interface ChatMessage {
  role: "user" | "bot";
  text: string;
  doctors?: ChatDoctor[];
  outlets?: ChatOutlet[];
  medicines?: ChatMedicine[];
  waLink?: string;
  waLabel?: string;
  emergency?: boolean;
  actions?: Array<{ label: string; href: string }>;
}

export function GlobalCareChatbot() {
  const pathname = usePathname();
  const isMobilePwa = pathname === "/mobile" || pathname?.startsWith("/mobile/");
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [franchises, setFranchises] = useState<FranchiseOption[]>([]);
  const [selectedFranchise, setSelectedFranchise] = useState<string>("");
  const [savedProfiles, setSavedProfiles] = useState<Array<{ id: string; memberName: string; memberGroup: string; routines: Array<{ doneToday?: boolean }> }>>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [quickBookDoc, setQuickBookDoc] = useState<ChatDoctor | null>(null);
  const [bookName, setBookName] = useState("");
  const [bookPhone, setBookPhone] = useState("");
  const [bookBusy, setBookBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "bot",
      text: "Namaste! Ask me about nearby verified doctors, safe medicine timing (1-0-1, OD, BD, AC/PC per Digital Parchi), lab tests, doorstep Suitcase care, or connect to your local Franchise WhatsApp.",
    },
  ]);

  useEffect(() => {
    if (!open) return;
    if (franchises.length === 0) {
      fetch("/api/v1/chatbot")
        .then((r) => r.json())
        .then((json) => {
          if (json.ok && Array.isArray(json.data?.franchises)) {
            setFranchises(json.data.franchises);
            if (json.data.franchises[0]?.franchiseCode) {
              setSelectedFranchise((prev) => prev || json.data.franchises[0].franchiseCode);
            }
          }
        })
        .catch(() => {});
    }
    fetch("/api/v1/health-companion")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.ok && json.data) {
          setIsLoggedIn(true);
          const list = json.data.profiles || [];
          setSavedProfiles(list);
          if (list[0]?.id) setSelectedProfileId((prev) => prev || list[0].id);
        } else {
          setIsLoggedIn(false);
        }
      })
      .catch(() => {});
  }, [open, franchises.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy, open]);

  async function sendQuery(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/v1/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          lang,
          ...(selectedFranchise ? { franchiseCode: selectedFranchise } : {}),
          ...(selectedProfileId ? { profileId: selectedProfileId } : {}),
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        setMessages((prev) => [
          ...prev,
          { role: "bot", text: json.error?.message || json.message || "Request could not be processed." },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: json.data.reply,
            doctors: json.data.doctors,
            outlets: json.data.outlets,
            medicines: json.data.medicines,
            waLink: json.data.waLink,
            waLabel: json.data.waLabel,
            emergency: json.data.safetyFlag === "EMERGENCY_ESCALATION",
            actions: json.data.actions,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: "bot", text: "Network error. Please retry." }]);
    } finally {
      setBusy(false);
    }
  }

  async function confirmInChatBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!quickBookDoc || bookBusy) return;
    setBookBusy(true);
    try {
      const res = await fetch("/api/v1/clinic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "BOOK_APPOINTMENT",
          doctorCode: quickBookDoc.doctorCode,
          patientName: bookName.trim() || "Patient",
          patientPhone: bookPhone.trim() || "9876543210",
          visitDate: new Date().toISOString().slice(0, 10),
          slotTime: "Next Available Slot",
          channel: "CARE_BOT",
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: json.data.whatsappPreview || `Booking Confirmed! Token: ${json.data.appointment?.tokenNumber}`,
            actions: [{ label: lang === "hi" ? "मेरे टोकन देखें" : "View My Tokens", href: "/login?next=/mobile" }],
          },
        ]);
        setQuickBookDoc(null);
        setBookName("");
        setBookPhone("");
      } else {
        setMessages((prev) => [...prev, { role: "bot", text: json.error?.message || "Could not complete booking." }]);
      }
    } finally {
      setBookBusy(false);
    }
  }

  return (
    <div className={`no-print fixed right-4 z-50 ${isMobilePwa ? "bottom-20" : "bottom-4"}`}>
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="rounded-full bg-gradient-to-r from-[#0D9488] to-[#062447] text-white px-4 py-3 shadow-2xl border border-white/40 flex items-center gap-2 text-xs font-extrabold hover:scale-105 transition-transform"
          aria-label="Open AUREVIA Health Assistant"
        >
          <Bot className="h-4 w-4 text-gold-brand" />
          <span className="hidden sm:inline">AUREVIA Care Bot</span>
          <Sparkles className="h-3.5 w-3.5 text-gold-brand" />
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-96 max-h-[82vh] rounded-3xl border border-white bg-white/95 backdrop-blur-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-up">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#041E42] to-[#0A2E66] border-b border-[#D49B27]/40 text-white px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bot className="h-5 w-5 text-[#F3D37A] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">AUREVIA Care &amp; Body Companion</div>
                <div className="text-[10px] text-[#F3D37A] truncate">Family Routine • Rx Timing • 50% CareShield</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      role: "bot",
                      text:
                        lang === "hi"
                          ? "नमस्ते! आप नज़दीकी डॉक्टर, दवाई लेने का समय (1-0-1 / OD / AC / PC), लैब टेस्ट, या फ्रेंचाइज़ी WhatsApp के बारे में पूछ सकते हैं।"
                          : "Namaste! Ask me about nearby verified doctors, safe medicine timing (1-0-1, OD, BD, AC/PC per Digital Parchi), lab tests, doorstep Suitcase care, or connect to your local Franchise WhatsApp.",
                    },
                  ])
                }
                className="rounded-lg bg-white/15 p-1 hover:bg-white/25"
                title="Reset Chat"
                aria-label="Reset Chat"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "hi" : "en")}
                className="rounded-lg bg-white/15 px-2 py-1 text-[10px] font-bold hover:bg-white/25"
              >
                {lang === "en" ? "हिन्दी" : "EN"}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-white/15" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Personal Health Memory Strip */}
          <div className="px-3 py-1.5 bg-gold-soft/80 border-b border-gold-border/50 flex items-center justify-between gap-2">
            {isLoggedIn ? (
              savedProfiles.length > 0 ? (
                <>
                  <span className="text-[10px] font-extrabold text-navy shrink-0">Memory Active:</span>
                  <select
                    value={selectedProfileId}
                    onChange={(e) => setSelectedProfileId(e.target.value)}
                    aria-label="Select Family Health Profile"
                    className="w-full rounded-lg border border-gold-border bg-white px-2 py-0.5 text-[10px] font-bold text-navy"
                  >
                    {savedProfiles.map((p) => {
                      const done = (p.routines || []).filter((r) => r.doneToday).length;
                      return (
                        <option key={p.id} value={p.id}>
                          {p.memberName} ({p.memberGroup}) • {done}/{p.routines?.length || 0} today
                        </option>
                      );
                    })}
                  </select>
                </>
              ) : (
                <Link href="/patient" className="text-[10px] font-extrabold text-navy hover:underline w-full flex items-center justify-between">
                  <span>Signed in • Create Family Health Profile &amp; Routine →</span>
                </Link>
              )
            ) : (
              <Link href="/login?next=/patient" className="text-[10px] font-extrabold text-navy hover:underline w-full flex items-center justify-between">
                <span>Sign in to remember Man/Woman/Child routine &amp; health →</span>
              </Link>
            )}
          </div>

          {/* Per-Franchise WhatsApp Selector */}
          {franchises.length > 0 && (
            <div className="px-3 py-1.5 bg-emerald-50/70 border-b border-emerald-200/70 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-emerald-900 shrink-0">Franchise Desk:</span>
              <select
                value={selectedFranchise}
                onChange={(e) => setSelectedFranchise(e.target.value)}
                aria-label="Select Franchise WhatsApp Desk"
                className="w-full rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[10px] font-semibold text-navy"
              >
                {franchises.map((f) => (
                  <option key={f.franchiseCode} value={f.franchiseCode}>
                    {f.franchiseName} ({f.whatsappNumber})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quick Chips */}
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex gap-1.5 overflow-x-auto">
            {[
              lang === "hi" ? "मेरा डेली रूटीन और फल-सब्जी डाइट" : "Daily routine & veg/fruit diet",
              lang === "hi" ? "50% CareShield आर्थिक सहायता" : "50% CareShield financial aid",
              lang === "hi" ? "आयुर्वेदिक और अंग्रेजी वेलनेस" : "Ayurvedic & modern wellness",
              lang === "hi" ? "बुखार के लिए डॉक्टर" : "Doctor for fever",
              lang === "hi" ? "दवाई कब लेनी है 1-0-1" : "When to take 1-0-1?",
              lang === "hi" ? "घर पर लैब टेस्ट" : "Lab test at home",
              lang === "hi" ? "मेरी समस्या / टिकट सहायता" : "Raise support ticket",
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendQuery(chip)}
                className="shrink-0 rounded-full border border-emerald-border bg-white px-2.5 py-1 text-[10px] font-bold text-emerald-brand hover:bg-emerald-light"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs max-h-80">
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`rounded-2xl px-3.5 py-2.5 max-w-[90%] leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#062447] text-white"
                      : m.emergency
                      ? "bg-rose-50 border border-rose-300 text-rose-950 font-semibold"
                      : "bg-slate-100 text-navy"
                  }`}
                >
                  {m.text}
                </div>

                {m.emergency && (
                  <a href="tel:108" className="mt-1.5 inline-flex items-center gap-1 rounded-xl bg-[#EF4444] text-white px-3 py-1.5 text-[11px] font-extrabold">
                    <PhoneCall className="h-3.5 w-3.5" /> Call 108 Emergency
                  </a>
                )}

                {m.doctors && m.doctors.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {m.doctors.map((d) => (
                      <div key={d.doctorCode} className="rounded-xl border border-emerald-border/70 bg-emerald-light/40 p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-extrabold text-navy truncate">{d.name}</div>
                          <div className="text-[10px] text-emerald-brand font-bold truncate">{d.specialty} • {d.qualification}</div>
                          <div className="text-[10px] text-slate-500">{d.cabinLabel} • {d.status === "AVAILABLE" ? "Free Now" : d.status || "Available"}</div>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <div className="text-[11px] font-extrabold text-navy">{formatInr(d.consultationFeeInr)}</div>
                          <button
                            type="button"
                            onClick={() => setQuickBookDoc(d)}
                            className="rounded-lg bg-[#0D9488] text-white px-2 py-1 text-[10px] font-bold hover:bg-[#087F68]"
                          >
                            {lang === "hi" ? "बुक करें" : "Book Now"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {m.outlets && m.outlets.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {m.outlets.map((o) => (
                      <div key={o.outletCode} className="rounded-xl border border-sky-200 bg-sky-50/60 p-2.5 text-[11px]">
                        <div className="font-extrabold text-navy">{o.name} ({o.isOpen ? "OPEN" : "CLOSED"})</div>
                        <div className="text-[10px] text-slate-600">{o.address}, {o.city} • {o.operatingHours}</div>
                      </div>
                    ))}
                  </div>
                )}

                {m.medicines && m.medicines.length > 0 && (
                  <div className="mt-2 w-full space-y-1">
                    {m.medicines.map((med) => (
                      <div key={med.name} className="rounded-xl border border-slate-200 bg-white p-2 flex items-center justify-between text-[11px]">
                        <div>
                          <div className="font-bold text-navy">{med.name}</div>
                          <div className="text-[10px] text-slate-500">{med.genericComposition} • {med.prescriptionReq ? "Rx Required" : "OTC"}</div>
                        </div>
                        <span className="font-extrabold text-emerald-brand">{formatInr(med.sellingPrice)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {(m.actions || m.waLink) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.actions?.map((act) => (
                      <Link key={act.href} href={act.href} className="rounded-lg bg-navy text-white px-2.5 py-1 text-[10px] font-bold">
                        {act.label}
                      </Link>
                    ))}
                    {m.waLink && (
                      <a href={m.waLink} target="_blank" rel="noreferrer" className="rounded-lg bg-[#25D366] text-white px-2.5 py-1 text-[10px] font-extrabold inline-flex items-center gap-1">
                        <MessageCircle className="h-3 w-3" /> {m.waLabel || "WhatsApp"}
                      </a>
                    )}
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="text-[11px] text-slate-400">Checking verified network...</div>}
            <div ref={bottomRef} />
          </div>

          {quickBookDoc && (
            <form onSubmit={confirmInChatBooking} className="p-3 bg-emerald-50 border-t border-emerald-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-navy truncate">Quick Book: {quickBookDoc.name}</span>
                <button type="button" onClick={() => setQuickBookDoc(null)} className="text-[10px] font-bold text-rose-600">Cancel</button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  className="input text-[11px] py-1.5"
                  placeholder={lang === "hi" ? "मरीज़ का नाम" : "Patient Name"}
                  value={bookName}
                  onChange={(e) => setBookName(e.target.value)}
                  required
                />
                <input
                  className="input text-[11px] py-1.5"
                  placeholder="98XXXXXXXX"
                  value={bookPhone}
                  onChange={(e) => setBookPhone(e.target.value)}
                  required
                />
              </div>
              <button disabled={bookBusy} type="submit" className="btn-primary w-full py-1.5 text-[11px]">
                {bookBusy ? "Booking..." : `Confirm Token (${formatInr(quickBookDoc.consultationFeeInr)})`}
              </button>
            </form>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="p-2.5 border-t border-slate-200 bg-white flex gap-2"
          >
            <input
              className="input text-xs py-2"
              placeholder={lang === "hi" ? "डॉक्टर या दवाई समय पूछें..." : "Ask about doctor, timing, or lab..."}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button disabled={busy} type="submit" className="btn-primary px-3 py-2">
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
