"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

interface SessRow {
  id: string;
  activeRole: string;
  ipAddress?: string;
  userAgent?: string;
  mfaVerified: boolean;
  expiresAt: string;
  createdAt: string;
  isCurrent: boolean;
  isActive: boolean;
}

export default function SecuritySettingsPage() {
  const [sessions, setSessions] = useState<SessRow[]>([]);
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/v1/auth/sessions");
    const j = await res.json();
    if (j.ok) setSessions(j.data.sessions);
  }

  useEffect(() => {
    load();
  }, []);

  async function revokeOne(sessionId: string) {
    const res = await fetch("/api/v1/auth/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "REVOKE_ONE", sessionId }),
    });
    const j = await res.json();
    setMsg(j.ok ? "Session revoked." : j.message);
    if (j.ok) load();
  }

  async function revokeOthers() {
    const res = await fetch("/api/v1/auth/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "REVOKE_OTHERS" }),
    });
    const j = await res.json();
    setMsg(j.ok ? `Signed out ${j.data.revokedCount} other active session(s).` : j.message);
    if (j.ok) load();
  }

  return (
    <AppShell
      title="Security & Active Sessions"
      subtitle="Device/session tracking, MFA status & remote revocation (PRD v4.0 §17)"
      actions={
        <button onClick={revokeOthers} className="btn-danger py-2 text-xs">
          Sign Out Other Devices
        </button>
      }
    >
      {msg && <div className="mb-4 rounded-lg bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-semibold text-emerald-brand">{msg}</div>}

      <div className="glass-3d p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-navy flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-brand" /> Your Session History ({sessions.length})
        </h2>
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Role / Status</th>
                <th className="th">IP / Device</th>
                <th className="th">MFA</th>
                <th className="th">Created / Expires</th>
                <th className="th">Action</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="td text-xs">
                    <div className="font-bold text-navy">{s.activeRole} {s.isCurrent && <span className="text-emerald-brand">(Current)</span>}</div>
                    <StatusBadge status={s.isActive ? "ACTIVE" : "REVOKED"} label={s.isActive ? "ACTIVE" : "REVOKED"} />
                  </td>
                  <td className="td text-[11px] max-w-xs truncate">
                    <div className="font-mono">{s.ipAddress || "local"}</div>
                    <div className="text-slate-400 truncate">{s.userAgent || "unknown"}</div>
                  </td>
                  <td className="td"><StatusBadge status={s.mfaVerified ? "VERIFIED" : "PENDING"} label={s.mfaVerified ? "MFA OK" : "NO"} /></td>
                  <td className="td text-[11px]">
                    <div>{formatDateTime(s.createdAt)}</div>
                    <div className="text-slate-400">Exp: {formatDateTime(s.expiresAt)}</div>
                  </td>
                  <td className="td">
                    {s.isActive && !s.isCurrent && (
                      <button onClick={() => revokeOne(s.id)} className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline">
                        <Trash2 className="h-3.5 w-3.5" /> Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
