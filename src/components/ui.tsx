import React from "react";

export function BrandLogo({ dark = false, subtitle }: { dark?: boolean; subtitle?: string }) {
  return (
    <div className="flex items-center gap-2.5 select-none min-w-0">
      <div
        className={`flex h-11 shrink-0 items-center gap-2.5 rounded-xl border px-2.5 py-1 shadow-md transition-transform hover:scale-[1.02] ${
          dark
            ? "bg-gradient-to-r from-[#041E42] via-[#0A2E66] to-[#041E42] border-[#D49B27]/80 shadow-[0_6px_18px_-4px_rgba(212,155,39,0.45)]"
            : "bg-gradient-to-r from-white via-[#F8FBFF] to-[#FFF9E8] border-[#D49B27]/65 shadow-[0_8px_20px_-6px_rgba(4,30,66,0.22)]"
        }`}
      >
        <svg viewBox="0 0 100 100" className="h-8 w-8 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="ui-crest-gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FBE8A6" />
              <stop offset="50%" stopColor="#D49B27" />
              <stop offset="100%" stopColor="#8F6510" />
            </linearGradient>
            <linearGradient id="ui-crest-navy" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0E4A8F" />
              <stop offset="100%" stopColor="#041E42" />
            </linearGradient>
            <linearGradient id="ui-crest-leaf" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#127A4B" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="46" fill={dark ? "#041E42" : "#FFFFFF"} stroke="url(#ui-crest-gold)" strokeWidth="4" />
          <circle cx="50" cy="50" r="40" fill="none" stroke="url(#ui-crest-gold)" strokeWidth="1.2" strokeDasharray="4 3" opacity="0.7" />
          <path d="M24 76 L50 18 L76 76 L64 76 L50 44 L36 76 Z" fill={dark ? "#F8FAFC" : "url(#ui-crest-navy)"} stroke="url(#ui-crest-gold)" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 58 C34 38 66 38 84 56" fill="none" stroke="url(#ui-crest-gold)" strokeWidth="5.5" strokeLinecap="round" />
          <rect x="46.5" y="52" width="7" height="19" rx="1.8" fill="url(#ui-crest-gold)" />
          <rect x="40.5" y="58" width="19" height="7" rx="1.8" fill="url(#ui-crest-gold)" />
          <path d="M64 32 C70 18 84 16 90 25 C82 35 72 36 64 32 Z" fill="url(#ui-crest-leaf)" />
          <path d="M70 40 C78 31 89 34 91 42 C82 47 74 45 70 40 Z" fill="url(#ui-crest-leaf)" />
        </svg>
        <div className="leading-none pr-0.5">
          <div className={`text-[13px] font-black tracking-[0.06em] ${dark ? "text-white" : "text-[#041E42]"}`}>
            AUREVIA <span className="text-[#D49B27]">HEALTH</span>
          </div>
          <div className={`text-[8px] font-extrabold uppercase tracking-[0.18em] mt-0.5 ${dark ? "text-[#F3D37A]" : "text-[#127A4B]"}`}>
            Care Beyond Boundaries
          </div>
        </div>
      </div>
      {subtitle && (
        <div className="min-w-0 hidden 2xl:block max-w-[160px]">
          <div className={`text-[10px] font-extrabold uppercase tracking-[0.12em] truncate ${dark ? "text-[#F3D37A]" : "text-[#041E42]"}`}>
            {subtitle}
          </div>
        </div>
      )}
    </div>
  );
}

const BADGE_MAP: Record<string, string> = {
  ACTIVE: "bg-emerald-light text-emerald-brand border-emerald-border",
  VERIFIED: "bg-emerald-light text-emerald-brand border-emerald-border",
  APPROVED: "bg-emerald-light text-emerald-brand border-emerald-border",
  COMPLETED: "bg-emerald-light text-emerald-brand border-emerald-border",
  DELIVERED: "bg-emerald-light text-emerald-brand border-emerald-border",
  PAID: "bg-emerald-light text-emerald-brand border-emerald-border",
  PUBLISHED: "bg-emerald-light text-emerald-brand border-emerald-border",
  ISSUED: "bg-emerald-light text-emerald-brand border-emerald-border",
  SELLABLE: "bg-emerald-light text-emerald-brand border-emerald-border",
  RECONCILED: "bg-emerald-light text-emerald-brand border-emerald-border",
  PILOT_VERIFIED: "bg-emerald-light text-emerald-brand border-emerald-border",
  POSITIVE: "bg-emerald-light text-emerald-brand border-emerald-border",
  LOW: "bg-slate-100 text-slate-700 border-slate-200",

  PENDING: "bg-gold-soft text-gold-dark border-gold-border",
  PENDING_REVIEW: "bg-amber-50 text-amber-800 border-amber-200",
  PENDING_APPROVAL: "bg-amber-50 text-amber-800 border-amber-200",
  PENDING_UPLOAD: "bg-amber-50 text-amber-800 border-amber-200",
  REVIEW_REQUIRED: "bg-amber-50 text-amber-800 border-amber-200",
  NEEDS_CUSTOMER_ACTION: "bg-orange-50 text-orange-800 border-orange-200",
  DUE_DILIGENCE: "bg-gold-soft text-gold-dark border-gold-border",
  LICENCE_REVIEW: "bg-amber-50 text-amber-800 border-amber-200",
  DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
  DRAFT_ONLY: "bg-slate-100 text-slate-700 border-slate-200",
  SETUP: "bg-sky-50 text-sky-800 border-sky-200",
  CONFIRMED: "bg-sky-50 text-sky-800 border-sky-200",
  PACKING: "bg-indigo-50 text-indigo-800 border-indigo-200",
  OUT_FOR_DELIVERY: "bg-indigo-50 text-indigo-800 border-indigo-200",
  STATEMENT_ISSUED: "bg-sky-50 text-sky-800 border-sky-200",
  UNPAID: "bg-slate-100 text-slate-700 border-slate-300",

  REJECTED: "bg-rose-50 text-rose-800 border-rose-200",
  BLOCKED: "bg-rose-50 text-rose-800 border-rose-200",
  CANCELLED: "bg-rose-50 text-rose-800 border-rose-200",
  REVOKED: "bg-rose-50 text-rose-800 border-rose-200",
  RECALLED: "bg-rose-50 text-rose-800 border-rose-200",
  QUARANTINE: "bg-rose-50 text-rose-800 border-rose-200",
  EXPIRED: "bg-rose-50 text-rose-800 border-rose-200",
  SUSPENDED: "bg-rose-50 text-rose-800 border-rose-200",
  DISPUTED: "bg-rose-50 text-rose-800 border-rose-200",
  NEGATIVE: "bg-rose-50 text-rose-800 border-rose-200",
  HIGH: "bg-rose-50 text-rose-800 border-rose-200",
  CRITICAL: "bg-rose-100 text-rose-900 border-rose-300",
  VOIDED: "bg-rose-50 text-rose-800 border-rose-200",
  REFUNDED: "bg-purple-50 text-purple-800 border-purple-200",

  // v7.0 Robotics, Clinic, Hospital, Lab, Cold-Chain & Franchise Rules statuses
  AVAILABLE: "bg-emerald-light text-emerald-brand border-emerald-border",
  IDLE: "bg-emerald-light text-emerald-brand border-emerald-border",
  RECOVERED: "bg-emerald-light text-emerald-brand border-emerald-border",
  RELEASED: "bg-emerald-light text-emerald-brand border-emerald-border",
  SETTLED: "bg-emerald-light text-emerald-brand border-emerald-border",
  IN_RANGE: "bg-emerald-light text-emerald-brand border-emerald-border",
  ACTIVE_RULE: "bg-emerald-light text-emerald-brand border-emerald-border",
  OPEN: "bg-sky-50 text-sky-800 border-sky-200",
  IN_PROGRESS: "bg-indigo-50 text-indigo-800 border-indigo-200",
  IN_CABIN: "bg-indigo-50 text-indigo-800 border-indigo-200",
  IN_TRANSIT_ROBOT: "bg-indigo-50 text-indigo-800 border-indigo-200",
  WAITING: "bg-amber-50 text-amber-800 border-amber-200",
  QUEUED: "bg-sky-50 text-sky-800 border-sky-200",
  CHARGING: "bg-sky-50 text-sky-800 border-sky-200",
  UPCOMING: "bg-slate-100 text-slate-700 border-slate-200",
  OCCUPIED: "bg-amber-50 text-amber-800 border-amber-200",
  DUE_SOON: "bg-amber-50 text-amber-800 border-amber-200",
  WARNING: "bg-amber-50 text-amber-800 border-amber-200",
  PHASED: "bg-amber-50 text-amber-800 border-amber-200",
  STATE_SPECIFIC: "bg-gold-soft text-gold-dark border-gold-border",
  SANDBOX_GATED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  REFERENCE: "bg-slate-100 text-slate-700 border-slate-200",
  AWAITING_RPH_UNLOCK: "bg-amber-100 text-amber-900 border-amber-300",
  AWAITING_SIGNATORY: "bg-amber-100 text-amber-900 border-amber-300",
  CLEANING_UVC: "bg-purple-50 text-purple-800 border-purple-200",
  ESTOP: "bg-rose-100 text-rose-900 border-rose-300",
  ESTOP_HALTED: "bg-rose-100 text-rose-900 border-rose-300",
  FAULT: "bg-rose-100 text-rose-900 border-rose-300",
  MAINTENANCE: "bg-amber-50 text-amber-800 border-amber-200",
  NO_SHOW: "bg-rose-50 text-rose-800 border-rose-200",
  OVERDUE: "bg-rose-50 text-rose-800 border-rose-200",
  OUT_OF_RANGE: "bg-rose-100 text-rose-900 border-rose-300",
  HOLD_ACTIVE: "bg-rose-100 text-rose-900 border-rose-300",
};

export function StatusBadge({ status, label }: { status?: string | null; label?: string }) {
  const safeStatus = String(status || "UNKNOWN");
  const cls = BADGE_MAP[safeStatus] ?? "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide shadow-sm ${cls}`}>
      {label ?? safeStatus.replace(/_/g, " ")}
    </span>
  );
}

export function KpiCard({
  title,
  value,
  sub,
  tone = "default",
  icon,
}: {
  title: string;
  value: string | number;
  sub?: string;
  tone?: "default" | "emerald" | "amber" | "rose" | "navy";
  icon?: React.ReactNode;
}) {
  const topBar =
    tone === "emerald"
      ? "from-emerald-brand via-teal-400 to-emerald-brand/40"
      : tone === "amber"
      ? "from-gold-brand via-amber-300 to-gold-brand/40"
      : tone === "rose"
      ? "from-rose-500 via-rose-400 to-rose-200"
      : tone === "navy"
      ? "from-navy via-teal-brand to-navy/40"
      : "from-slate-300 to-slate-100";

  const iconBg =
    tone === "emerald"
      ? "bg-emerald-light text-emerald-brand border-emerald-border"
      : tone === "amber"
      ? "bg-gold-soft text-gold-dark border-gold-border"
      : tone === "rose"
      ? "bg-rose-50 text-rose-600 border-rose-200"
      : tone === "navy"
      ? "bg-navy/10 text-navy border-navy/15"
      : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <div className="glass-3d overflow-hidden p-4 sm:p-5">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${topBar}`} />
      <div className="flex items-start justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</div>
        {icon && (
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border shadow-sm ${iconBg}`}>
            {icon}
          </div>
        )}
      </div>
      <div className="mt-2.5 text-2xl sm:text-[27px] font-extrabold tracking-tight text-navy">{value}</div>
      {sub && <div className="mt-1 text-[11px] font-medium text-slate-500">{sub}</div>}
    </div>
  );
}
