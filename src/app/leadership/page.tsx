"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Edit3,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusBadge } from "@/components/ui";

interface FounderData {
  fullName: string;
  designation: string;
  companyName: string;
  parentTechBrand: string;
  portraitUrl: string;
  linkedinUrl?: string | null;
  introCopy: string;
  aboutCopy: string;
  visionHeadline: string;
  visionCopy: string;
  missionCopy: string;
  founderMessage: string;
  businessStrategy: string;
  aiAutomationVision: string;
  internationalExpansion: string;
}

interface RoleItem {
  id: string;
  roleCode: string;
  roleTitle: string;
  department: string;
  holderName?: string | null;
  status: "APPOINTED" | "VACANT" | "HIDDEN";
  bioSummary?: string | null;
  linkedinUrl?: string | null;
  displayOrder: number;
}

export default function LeadershipPage() {
  const [founder, setFounder] = useState<FounderData | null>(null);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showCms, setShowCms] = useState(false);
  const [notice, setNotice] = useState("");
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);

  async function loadAll() {
    const [leadRes, meRes] = await Promise.all([
      fetch("/api/v1/leadership").then((r) => r.json()),
      fetch("/api/v1/auth/me").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (leadRes.ok) {
      setFounder(leadRes.data.founder);
      setRoles(leadRes.data.roles || []);
    }
    if (meRes?.ok && ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN"].includes(meRes.data?.role)) {
      setIsAdmin(true);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveFounder(e: React.FormEvent) {
    e.preventDefault();
    if (!founder) return;
    setNotice("");
    const res = await fetch("/api/v1/leadership", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "UPDATE_FOUNDER",
        ...founder,
        linkedinUrl: founder.linkedinUrl || "",
      }),
    });
    const j = await res.json();
    if (j.ok) {
      setNotice("Founder Profile updated in CMS & audit log.");
      loadAll();
    } else {
      setNotice(j.error?.message || "Failed to update founder profile.");
    }
  }

  async function saveRole(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRole) return;
    setNotice("");
    const res = await fetch("/api/v1/leadership", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "UPDATE_ROLE",
        id: editingRole.id,
        holderName: editingRole.holderName || "",
        status: editingRole.status,
        bioSummary: editingRole.bioSummary || "",
        linkedinUrl: editingRole.linkedinUrl || "",
      }),
    });
    const j = await res.json();
    if (j.ok) {
      setNotice(`Updated ${editingRole.roleTitle} (${editingRole.status}).`);
      setEditingRole(null);
      loadAll();
    } else {
      setNotice(j.error?.message || "Could not update leadership role.");
    }
  }

  const visibleRoles = isAdmin ? roles : roles.filter((r) => r.status !== "HIDDEN");

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="about" subtitle="Corporate Leadership & Executive Board" />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="border-b border-slate-200/70 bg-white/75 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-1.5">
            <Link href="/" className="hover:text-navy">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/about" className="hover:text-navy">About</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-navy font-extrabold">Corporate Leadership</span>
          </div>
          {isAdmin && (
            <button type="button" onClick={() => setShowCms((v) => !v)} className="btn-gold py-1 px-3 text-[11px]">
              <Edit3 className="h-3 w-3" /> {showCms ? "Close Leadership CMS" : "Manage Leadership CMS"}
            </button>
          )}
        </div>
      </nav>

      <section className="glass-banner-light border-b border-white/90 rounded-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#D49B27]/50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#03265A]">
              <Building2 className="h-3.5 w-3.5 text-[#D49B27]" /> Corporate Governance &amp; Organization
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#03265A]">
              Corporate Leadership &amp; Executive Structure
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Transparent executive governance for <strong>AUREVIA HEALTH</strong> &amp; <strong>Akul Dravin Digitify Solutions</strong>. Unappointed executive seats remain transparently marked as open until formal appointments are made.
            </p>
          </div>
          <Link href="/founder" className="btn-primary py-2.5 px-5 text-xs">
            <Sparkles className="h-3.5 w-3.5" /> Read Founder &amp; CEO Profile
          </Link>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-brand" /> {notice}
          </div>
        )}

        {/* Admin CMS Panel */}
        {isAdmin && showCms && founder && (
          <div className="glass-3d p-6 space-y-6 border-2 border-[#D49B27]/60">
            <h2 className="text-base font-extrabold text-[#03265A]">Admin Leadership &amp; Founder Profile CMS</h2>
            <form onSubmit={saveFounder} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><label className="label">Founder Name</label><input className="input text-xs" value={founder.fullName} onChange={(e) => setFounder({ ...founder, fullName: e.target.value })} required /></div>
              <div><label className="label">Official Designation</label><input className="input text-xs" value={founder.designation} onChange={(e) => setFounder({ ...founder, designation: e.target.value })} required /></div>
              <div><label className="label">Portrait Image Path</label><input className="input text-xs font-mono" value={founder.portraitUrl} onChange={(e) => setFounder({ ...founder, portraitUrl: e.target.value })} required /></div>
              <div><label className="label">Verified LinkedIn URL (Optional)</label><input className="input text-xs" value={founder.linkedinUrl || ""} onChange={(e) => setFounder({ ...founder, linkedinUrl: e.target.value })} placeholder="https://www.linkedin.com/in/..." /></div>
              <div className="sm:col-span-2"><label className="label">Vision Headline</label><input className="input text-xs" value={founder.visionHeadline} onChange={(e) => setFounder({ ...founder, visionHeadline: e.target.value })} required /></div>
              <div className="sm:col-span-2"><label className="label">Executive Introduction</label><textarea className="input text-xs" rows={3} value={founder.introCopy} onChange={(e) => setFounder({ ...founder, introCopy: e.target.value })} required /></div>
              <div className="sm:col-span-2"><label className="label">Founder Message</label><textarea className="input text-xs" rows={3} value={founder.founderMessage} onChange={(e) => setFounder({ ...founder, founderMessage: e.target.value })} required /></div>
              <button type="submit" className="btn-primary py-2 px-5 text-xs w-fit">Save Founder Profile</button>
            </form>

            {editingRole && (
              <form onSubmit={saveRole} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs">
                <div>
                  <label className="label">Role</label>
                  <div className="font-bold text-navy">{editingRole.roleTitle}</div>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select className="input text-xs" value={editingRole.status} onChange={(e) => setEditingRole({ ...editingRole, status: e.target.value as RoleItem["status"] })}>
                    <option value="APPOINTED">APPOINTED</option>
                    <option value="VACANT">VACANT</option>
                    <option value="HIDDEN">HIDDEN</option>
                  </select>
                </div>
                <div>
                  <label className="label">Appointed Person Name</label>
                  <input className="input text-xs" value={editingRole.holderName || ""} onChange={(e) => setEditingRole({ ...editingRole, holderName: e.target.value })} placeholder="Leave blank if vacant" />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary py-2 px-4 text-xs">Save Role</button>
                  <button type="button" onClick={() => setEditingRole(null)} className="btn-secondary py-2 px-3 text-xs">Cancel</button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Confirmed Founder Spotlight */}
        {founder && (
          <div className="glass-3d p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-2 border-[#D49B27]/50">
            <div className="lg:col-span-4">
              <img
                src={founder.portraitUrl}
                alt={founder.fullName}
                className="w-full max-w-sm mx-auto aspect-[4/3] object-cover object-top rounded-2xl shadow-lg"
              />
            </div>
            <div className="lg:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-light border border-emerald-border px-3 py-1 text-[10px] font-extrabold text-emerald-brand">
                <UserCheck className="h-3.5 w-3.5" /> Confirmed Executive Leadership
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#03265A]">{founder.fullName}</h2>
              <div className="text-sm font-extrabold text-[#B88619]">{founder.designation}</div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{founder.introCopy}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link href="/founder" className="btn-navy py-2 px-4 text-xs">Full Founder Profile &amp; Vision →</Link>
                {founder.linkedinUrl && (
                  <a href={founder.linkedinUrl} target="_blank" rel="noreferrer" className="btn-secondary py-2 px-4 text-xs">
                    LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Full 10-Role Organizational Matrix */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#03265A] flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-brand" /> Executive &amp; Department Leadership Matrix
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleRoles.map((r) => (
              <div key={r.id} className="glass-3d p-5 space-y-2.5 flex flex-col justify-between text-xs">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{r.department}</span>
                    <StatusBadge
                      status={r.status === "APPOINTED" ? "VERIFIED" : "PENDING_REVIEW"}
                      label={r.status === "APPOINTED" ? "APPOINTED" : r.status === "HIDDEN" ? "HIDDEN" : "VACANT"}
                    />
                  </div>
                  <h3 className="text-sm font-extrabold text-[#03265A]">{r.roleTitle}</h3>
                  {r.status === "APPOINTED" && r.holderName ? (
                    <div className="text-sm font-extrabold text-emerald-brand flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4" /> {r.holderName}
                    </div>
                  ) : (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
                      Position Open — Pending Official Appointment
                    </div>
                  )}
                  {r.bioSummary && <p className="text-slate-600 leading-relaxed">{r.bioSummary}</p>}
                </div>

                {isAdmin && (
                  <div className="pt-2 border-t border-slate-100 flex justify-end">
                    <button type="button" onClick={() => setEditingRole(r)} className="text-[11px] font-bold text-[#03265A] hover:underline">
                      Edit / Appoint →
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
