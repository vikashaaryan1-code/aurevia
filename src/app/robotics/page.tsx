"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Battery,
  Bot,
  Building2,
  CheckCircle2,
  Cpu,
  Lock,
  Play,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Unlock,
  Warehouse,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

interface RobotUnit {
  id: string;
  unitCode: string;
  name: string;
  robotType: string;
  facilityType: string;
  zone: string;
  status: string;
  batteryPct: number;
  temperatureC: number | null;
  payloadKg: number;
  maxPayloadKg: number;
  firmwareVersion: string;
  rphLockEngaged: boolean;
  estopActive: boolean;
  currentTaskSummary: string | null;
  missionsCompleted: number;
  lastHeartbeatAt: string;
}

interface RobotMission {
  id: string;
  missionCode: string;
  missionType: string;
  facilityType: string;
  sourceLocation: string;
  targetLocation: string;
  payloadSummary: string;
  requiresRphUnlock: boolean;
  rphUnlockedBy: string | null;
  priority: string;
  status: string;
  etaSeconds: number;
  auditNote: string | null;
  createdAt: string;
  robot?: { unitCode: string; name: string; robotType: string; facilityType: string };
}

interface RoboticsResponse {
  robots: RobotUnit[];
  missions: RobotMission[];
  missionTypes: Array<{ code: string; label: string; requiresRph: boolean; defaultEtaSec: number; priority: string }>;
  summary: {
    total: number;
    active: number;
    idle: number;
    charging: number;
    estop: number;
    awaitingRph: number;
    totalCompleted: number;
    avgBattery: number;
  };
}

const FACILITY_FILTERS = ["ALL", "PHARMACY", "HOSPITAL", "CLINIC", "DARK_STORE"] as const;

export default function RoboticsCommandPage() {
  const [data, setData] = useState<RoboticsResponse | null>(null);
  const [filter, setFilter] = useState<(typeof FACILITY_FILTERS)[number]>("ALL");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const [dispatchForm, setDispatchForm] = useState({
    robotId: "",
    missionType: "WARD_DELIVERY",
    sourceLocation: "Central Pharmacy Vault",
    targetLocation: "ICU Bed 02",
    payloadSummary: "Sealed emergency IV hydration & gauze pack",
    priority: "HIGH",
  });

  async function load() {
    try {
      const res = await fetch("/api/v1/robotics");
      const json = await res.json();
      if (json.ok) {
        setData(json.data);
        if (json.data.robots?.[0]) {
          setDispatchForm((prev) => (prev.robotId ? prev : { ...prev, robotId: json.data.robots[0].id }));
        }
      }
    } catch {
      setMsg({ text: "Could not reach robotics telemetry gateway.", ok: false });
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendAction(payload: Record<string, unknown>, okFallback: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/v1/robotics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.ok) {
        setMsg({ text: json.message || "Action blocked by safety interlock (sign in with authorised role).", ok: false });
      } else {
        setMsg({ text: json.data?.message || json.data?.safety?.reason || okFallback, ok: true });
        await load();
      }
    } catch {
      setMsg({ text: "Network error communicating with robot controller.", ok: false });
    } finally {
      setBusy(false);
    }
  }

  async function handleDispatch(e: React.FormEvent) {
    e.preventDefault();
    await sendAction({ kind: "DISPATCH_MISSION", ...dispatchForm }, "Mission dispatched to robotics queue.");
  }

  const filteredRobots = (data?.robots ?? []).filter((r) => filter === "ALL" || r.facilityType === filter);
  const anyEstop = (data?.summary.estop ?? 0) > 0;

  return (
    <AppShell
      title="AUREVIA Nexus — AI Robotics Command Center"
      subtitle="Unified Autonomous Fleet Control for Pharmacy, Clinic, Hospital & Dark-Store (Human-in-the-Loop Safety)"
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            disabled={busy}
            onClick={() => sendAction({ kind: "RUN_TELEMETRY_SWEEP" }, "Telemetry sweep complete.")}
            className="btn-secondary py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Telemetry Sweep
          </button>
          {anyEstop ? (
            <button
              disabled={busy}
              onClick={() => sendAction({ kind: "RESUME_ALL" }, "Global E-STOP cleared.")}
              className="btn-primary py-2 text-xs"
            >
              <Play className="h-3.5 w-3.5" />
              Clear E-STOP &amp; Resume
            </button>
          ) : (
            <button
              disabled={busy}
              onClick={() => sendAction({ kind: "GLOBAL_ESTOP" }, "GLOBAL E-STOP engaged.")}
              className="btn-danger py-2 text-xs font-extrabold"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              GLOBAL E-STOP
            </button>
          )}
        </div>
      }
    >
      {msg && (
        <div
          className={`mb-4 rounded-xl border px-4 py-3 text-xs font-bold shadow-sm ${
            msg.ok
              ? "bg-emerald-light border-emerald-border text-emerald-brand"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Futuristic Luminous Hero with Bespoke Robotics Atrium Banner */}
      <div className="relative overflow-hidden glass-banner-light mb-6">
        <img
          src="/images/hero-aurevia-robotics.jpg"
          alt="AUREVIA Robotics Atrium"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="relative z-10 glass-hero-overlay p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-border bg-white/90 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-brand shadow-sm">
            <Cpu className="h-3.5 w-3.5 text-gold-dark" /> AUREVIA Nexus Robotics OS v7.4 • Digital Twin Control
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-navy leading-tight">
            One Intelligent Command Brain for Every Medical Robot
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
            Orchestrate <strong>AS/RS Pharmacy Dispensing Arms</strong>, <strong>2–8°C Cold-Chain Vault Bots</strong>,{" "}
            <strong>Hospital AMR Ward Runners</strong>, <strong>UV-C Sterilization Robots</strong>,{" "}
            <strong>Clinic Triage Kiosks</strong>, and <strong>Sub-90s Dark-Store Tote Pickers</strong> — all guarded by
            hard <strong>R.Ph Dual-Key Unlocks</strong> and an instant <strong>Global E-STOP</strong>.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/hospital" className="btn-navy py-2 px-3.5 text-xs">
              <Building2 className="h-3.5 w-3.5" /> Hospital OS
            </Link>
            <Link href="/clinic" className="btn-secondary py-2 px-3.5 text-xs">
              Clinic Token Board
            </Link>
            <Link href="/pharmacy-pro" className="btn-secondary py-2 px-3.5 text-xs">
              Pharmacy Pro &amp; Cold-Chain
            </Link>
            <Link href="/darkstore" className="btn-secondary py-2 px-3.5 text-xs">
              <Warehouse className="h-3.5 w-3.5" /> 10-Min Dark-Store
            </Link>
          </div>
        </div>

        {/* Live Animated Facility Digital Twin Map */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-emerald-border/80 bg-white/90 p-4 shadow-inner">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-emerald-brand mb-2">
              <span className="flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 animate-pulse" /> Live Facility Floorplan Twin
              </span>
              <span className={anyEstop ? "text-rose-600" : "text-emerald-brand"}>
                {anyEstop ? "E-STOP LOCKED" : "ALL ZONES NOMINAL"}
              </span>
            </div>
            <svg viewBox="0 0 420 210" className="w-full h-44 rounded-xl bg-gradient-to-br from-slate-50 via-emerald-50/40 to-sky-50/60 border border-slate-200/80">
              <rect x="12" y="14" width="120" height="82" rx="10" fill="#ecfdf5" stroke="#087F68" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="22" y="34" fontSize="9" fontWeight="bold" fill="#065f4e">PHARMACY VAULT</text>
              <text x="22" y="48" fontSize="8" fill="#475569">AS/RS + 2–8°C Bot</text>
              <circle cx="72" cy="70" r="10" fill={anyEstop ? "#e11d48" : "#087F68"} />
              <text x="72" y="73" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#fff">PH1</text>

              <rect x="150" y="14" width="125" height="82" rx="10" fill="#eff6ff" stroke="#0D4F94" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="160" y="34" fontSize="9" fontWeight="bold" fill="#062447">HOSPITAL WARDS</text>
              <text x="160" y="48" fontSize="8" fill="#475569">ICU ↔ OT ↔ Lab</text>
              <circle cx="195" cy="70" r="10" fill={anyEstop ? "#e11d48" : "#0D4F94"} />
              <text x="195" y="73" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#fff">HP1</text>
              <circle cx="242" cy="70" r="9" fill="#d97706" />
              <text x="242" y="73" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#fff">UVC</text>

              <rect x="292" y="14" width="116" height="82" rx="10" fill="#fefce8" stroke="#c9a137" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="302" y="34" fontSize="9" fontWeight="bold" fill="#92400e">CLINIC OPD</text>
              <text x="302" y="48" fontSize="8" fill="#475569">Triage Kiosk Bot</text>
              <circle cx="350" cy="70" r="10" fill={anyEstop ? "#e11d48" : "#c9a137"} />
              <text x="350" y="73" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#fff">CL1</text>

              <rect x="12" y="114" width="396" height="82" rx="10" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="24" y="135" fontSize="9" fontWeight="bold" fill="#0f2530">DARK-STORE 10-MIN FULFILMENT &amp; EV DISPATCH BAY</text>
              <text x="24" y="149" fontSize="8" fill="#64748b">Aisles 1–12 Tote Picker → Auto-Labeler → Tamper-Seal Rider / EV Bay</text>
              <path d="M 50 172 L 365 172" stroke="#087F68" strokeWidth="2.5" strokeDasharray="6 4" />
              <circle cx="130" cy="172" r="11" fill={anyEstop ? "#e11d48" : "#087F68"} />
              <text x="130" y="175" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#fff">DS1</text>
              <circle cx="315" cy="172" r="11" fill={anyEstop ? "#e11d48" : "#062447"} />
              <text x="315" y="175" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#fff">BAY</text>
            </svg>
            <div className="mt-2 text-[10px] text-slate-500 flex justify-between">
              <span>Simulation / Digital Twin (Hardware Adapter Ready)</span>
              <span className="font-bold text-emerald-brand">MQTT / ROS2 Ready</span>
            </div>
          </div>
        </div>
        </div>
      </div>

      {data && (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-6 gap-3.5">
            <KpiCard title="Fleet Units" value={data.summary.total} sub="4 Facility Zones" tone="navy" icon={<Bot className="h-4 w-4" />} />
            <KpiCard title="Active Missions" value={data.summary.active} sub="Live running" tone="emerald" icon={<Activity className="h-4 w-4" />} />
            <KpiCard title="Awaiting R.Ph" value={data.summary.awaitingRph} sub="Dual-key locked" tone={data.summary.awaitingRph > 0 ? "amber" : "emerald"} icon={<Lock className="h-4 w-4" />} />
            <KpiCard title="Avg Battery" value={`${data.summary.avgBattery}%`} sub="Auto-dock <15%" tone="emerald" icon={<Battery className="h-4 w-4" />} />
            <KpiCard title="E-STOP Units" value={data.summary.estop} sub="Hardware interlock" tone={anyEstop ? "rose" : "emerald"} icon={<ShieldAlert className="h-4 w-4" />} />
            <KpiCard title="Completed Runs" value={(data.summary.totalCompleted ?? 0).toLocaleString()} sub="Audited total" tone="navy" icon={<CheckCircle2 className="h-4 w-4" />} />
          </div>

          {/* Safety Architecture Strip */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 max-w-4xl">
              <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong>Clinical &amp; Robotics Safety Invariant:</strong> Controlled/Schedule H/H1/X dispensing missions (
                <code className="bg-white px-1 rounded font-bold">RX_DISPENSE</code>) physically lock the AS/RS arm until a{" "}
                <strong>Verified Registered Pharmacist</strong> executes Dual-Key Unlock. Robots never diagnose, prescribe,
                or bypass human clinical authority.
              </span>
            </div>
            <Link href="/login" className="btn-secondary py-1.5 px-3 text-[11px] shrink-0">
              Sign in as R.Ph / Admin to Dispatch
            </Link>
          </div>

          {/* Filter Pills + Fleet Grid */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-extrabold text-navy flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-brand" /> Connected Robot Fleet ({filteredRobots.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {FACILITY_FILTERS.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={filter === f ? "btn-navy py-1.5 px-3 text-[11px]" : "btn-secondary py-1.5 px-3 text-[11px]"}
                  >
                    {f.replace(/_/g, " ")}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 perspective-stage">
              {filteredRobots.map((bot) => (
                <div
                  key={bot.id}
                  className={`glass-3d p-4 space-y-3 text-xs ${
                    bot.estopActive ? "border-rose-300 bg-rose-50/70" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-extrabold text-emerald-brand">{bot.unitCode}</div>
                      <div className="font-extrabold text-sm text-navy truncate">{bot.name}</div>
                      <div className="text-[10px] text-slate-500">{bot.facilityType.replace(/_/g, " ")} • {bot.robotType.replace(/_/g, " ")}</div>
                    </div>
                    <StatusBadge status={bot.estopActive ? "ESTOP" : bot.status} />
                  </div>

                  <div className="rounded-xl bg-white/80 border border-slate-200/80 p-2.5 text-[11px] space-y-1">
                    <div className="text-slate-500 truncate"><strong>Zone:</strong> {bot.zone}</div>
                    <div className="text-navy font-medium line-clamp-2">{bot.currentTaskSummary || "Standby"}</div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[10px] font-bold">
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-1.5 text-center">
                      <Battery className="h-3 w-3 mx-auto text-emerald-brand mb-0.5" />
                      {bot.batteryPct}%
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-1.5 text-center">
                      <Thermometer className="h-3 w-3 mx-auto text-sky-600 mb-0.5" />
                      {bot.temperatureC !== null ? `${bot.temperatureC}°C` : "—"}
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-1.5 text-center">
                      {bot.rphLockEngaged ? (
                        <Lock className="h-3 w-3 mx-auto text-amber-600 mb-0.5" />
                      ) : (
                        <Unlock className="h-3 w-3 mx-auto text-emerald-brand mb-0.5" />
                      )}
                      {bot.rphLockEngaged ? "R.Ph Lock" : "Open"}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                    <span className="text-[10px] text-slate-500">{bot.missionsCompleted} runs</span>
                    <button
                      disabled={busy}
                      onClick={() =>
                        sendAction(
                          { kind: "UNIT_TOGGLE_ESTOP", robotId: bot.id, engage: !bot.estopActive },
                          bot.estopActive ? "Unit resumed." : "Unit halted."
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold ${
                        bot.estopActive
                          ? "bg-emerald-brand text-white"
                          : "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                      }`}
                    >
                      {bot.estopActive ? "Clear E-STOP" : "Unit E-STOP"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dispatch New Autonomous Mission */}
          <form onSubmit={handleDispatch} className="glass-3d p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-navy flex items-center gap-2">
                <Zap className="h-4 w-4 text-emerald-brand" /> Dispatch Autonomous Robot Mission
              </h3>
              <span className="text-[10px] font-bold text-slate-500">All dispatches run thermal, battery &amp; R.Ph interlock checks</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
              <div className="lg:col-span-2">
                <label className="label">Target Robot Unit</label>
                <select
                  className="input text-xs"
                  value={dispatchForm.robotId}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, robotId: e.target.value })}
                >
                  {data.robots.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.unitCode} — {r.name} ({r.facilityType})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Mission Type</label>
                <select
                  className="input text-xs"
                  value={dispatchForm.missionType}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, missionType: e.target.value })}
                >
                  {data.missionTypes.map((m) => (
                    <option key={m.code} value={m.code}>
                      {m.label}{m.requiresRph ? " (R.Ph Lock)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">From</label>
                <input
                  className="input text-xs"
                  value={dispatchForm.sourceLocation}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, sourceLocation: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label">Destination</label>
                <input
                  className="input text-xs"
                  value={dispatchForm.targetLocation}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, targetLocation: e.target.value })}
                  required
                />
              </div>
              <button disabled={busy} type="submit" className="btn-primary py-2.5 text-xs">
                <Play className="h-3.5 w-3.5" /> Launch Mission
              </button>
              <div className="sm:col-span-2 lg:col-span-6">
                <label className="label">Payload / Task Summary</label>
                <input
                  className="input text-xs"
                  value={dispatchForm.payloadSummary}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, payloadSummary: e.target.value })}
                  required
                />
              </div>
            </div>
          </form>

          {/* Live Mission Queue & R.Ph Unlock Gate */}
          <div className="glass-3d p-5">
            <h3 className="text-sm font-extrabold text-navy mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-brand" /> Live Robotics Mission Queue &amp; Audit Log ({data.missions.length})
            </h3>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Mission / Robot</th>
                    <th className="th">Route &amp; Payload</th>
                    <th className="th">Safety Gate</th>
                    <th className="th">Status</th>
                    <th className="th">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.missions.map((m) => (
                    <tr key={m.id}>
                      <td className="td text-xs">
                        <div className="font-mono font-bold text-navy">{m.missionCode}</div>
                        <div className="text-[10px] text-emerald-brand font-bold">
                          {m.robot?.unitCode ?? "BOT"} • {m.missionType.replace(/_/g, " ")}
                        </div>
                        <div className="text-[10px] text-slate-400">{formatDateTime(m.createdAt)}</div>
                      </td>
                      <td className="td text-xs">
                        <div className="font-semibold text-navy">{m.sourceLocation} → {m.targetLocation}</div>
                        <div className="text-[11px] text-slate-600">{m.payloadSummary}</div>
                      </td>
                      <td className="td text-[11px]">
                        {m.requiresRphUnlock ? (
                          m.rphUnlockedBy ? (
                            <span className="text-emerald-brand font-bold">Unlocked: {m.rphUnlockedBy}</span>
                          ) : (
                            <span className="text-amber-700 font-bold flex items-center gap-1">
                              <Lock className="h-3 w-3" /> R.Ph Dual-Key Required
                            </span>
                          )
                        ) : (
                          <span className="text-slate-500">LiDAR / Interlock OK</span>
                        )}
                      </td>
                      <td className="td"><StatusBadge status={m.status} /></td>
                      <td className="td">
                        <div className="flex flex-wrap gap-1.5">
                          {m.status === "AWAITING_RPH_UNLOCK" && (
                            <button
                              disabled={busy}
                              onClick={() => sendAction({ kind: "RPH_UNLOCK_MISSION", missionId: m.id }, "Unlocked by Verified R.Ph!")}
                              className="btn-gold py-1 px-2.5 text-[10px]"
                            >
                              <Unlock className="h-3 w-3" /> R.Ph Unlock
                            </button>
                          )}
                          {m.status === "IN_PROGRESS" && (
                            <button
                              disabled={busy}
                              onClick={() => sendAction({ kind: "COMPLETE_MISSION", missionId: m.id }, "Mission completed & safety lock re-armed.")}
                              className="btn-primary py-1 px-2.5 text-[10px]"
                            >
                              Complete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {data.missions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="td text-center text-xs text-slate-500 py-6">
                        No missions dispatched yet. Launch a robot mission above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
