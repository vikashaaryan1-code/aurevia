"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui";

export default function SingleUseOnboardingPage() {
  const params = useParams();
  const token = String(params.token || "");
  const [invite, setInvite] = useState<{
    inviteType: string;
    applicantName: string;
    targetRole: string;
    checklist: string[];
    expiresAt: string;
  } | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetch(`/api/v1/onboarding/invites?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setInvite(json.data.invite);
        else setErr(json.message || "Invalid or expired onboarding link.");
      })
      .catch(() => setErr("Failed to verify onboarding token."));
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/onboarding/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "SUBMIT_ONBOARDING",
        token,
        submittedDocLabels: checked,
      }),
    });
    const json = await res.json();
    if (json.ok) setDone(true);
    else setErr(json.message || "Submission failed.");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f4fbfa]">
      <header className="bg-white/90 border-b border-slate-200 px-4 py-3.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/"><BrandLogo subtitle="Secure Single-Use Onboarding" /></Link>
          <span className="text-[11px] font-bold text-emerald-brand">Zero-PII Token</span>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10">
        {err ? (
          <div className="glass-3d p-8 text-center space-y-3">
            <AlertCircle className="h-10 w-10 text-rose-600 mx-auto" />
            <h1 className="text-lg font-extrabold text-navy">Onboarding Link Unavailable</h1>
            <p className="text-xs text-slate-600">{err}</p>
            <Link href="/" className="btn-primary text-xs">Return Home</Link>
          </div>
        ) : done ? (
          <div className="glass-3d p-8 text-center space-y-3">
            <CheckCircle2 className="h-10 w-10 text-emerald-brand mx-auto" />
            <h1 className="text-lg font-extrabold text-navy">Checklist Submitted &amp; Link Sealed!</h1>
            <p className="text-xs text-slate-600">
              This single-use link is now marked used. Your reviewer will verify your credentials before account activation.
            </p>
            <Link href="/login" className="btn-primary text-xs">Go to Sign In</Link>
          </div>
        ) : invite ? (
          <form onSubmit={handleSubmit} className="glass-3d p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-brand">
              <ShieldCheck className="h-4 w-4" /> {invite.inviteType} Onboarding Checklist
            </div>
            <h1 className="text-2xl font-extrabold text-navy">Welcome, {invite.applicantName}</h1>
            <p className="text-xs text-slate-600">Target Role: <strong>{invite.targetRole}</strong>. Confirm each required document below to submit for human verification.</p>
            <div className="space-y-2">
              {invite.checklist.map((item) => {
                const isChecked = checked.includes(item);
                return (
                  <label key={item} className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white/85 p-3 text-xs font-bold text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() =>
                        setChecked((prev) => (isChecked ? prev.filter((x) => x !== item) : [...prev, item]))
                      }
                      className="accent-emerald-brand"
                    />
                    <span>{item}</span>
                  </label>
                );
              })}
            </div>
            <button disabled={checked.length === 0} type="submit" className="btn-primary w-full py-3 text-xs disabled:opacity-50">
              Submit Onboarding Checklist (Single-Use)
            </button>
          </form>
        ) : (
          <div className="glass-3d p-8 text-center text-xs text-slate-500">Verifying single-use cryptographic link...</div>
        )}
      </main>
    </div>
  );
}
