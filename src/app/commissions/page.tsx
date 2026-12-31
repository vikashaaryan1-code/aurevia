"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Calculator, CheckCircle2, Copy, Link2, ShieldAlert, ShieldCheck, Users, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard, StatusBadge } from "@/components/ui";
import { formatInr } from "@/lib/constants";

interface AffiliateItem {
  id: string;
  affiliateCode: string;
  partnerName: string;
  partnerPhone: string;
  partnerRole: string;
  referralUrl: string;
  commissionRatePct: number;
  qualifiedConversions: number;
  earnedInr: number;
  paidOutInr: number;
}

interface BankItem {
  id: string;
  franchiseCode: string;
  accountHolderName: string;
  bankName: string;
  accountNumberMasked: string;
  ifscCode: string;
  upiId?: string | null;
  isPrimary: boolean;
  verificationStatus: string;
}

interface Slab {
  id: string;
  roleTitle: string;
  category: string;
  baseMonthlyInr: number;
  tiers: Array<{ label: string; min: number; max: number; ratePerUnitInr: number }>;
  bonuses: string[];
  unitLabel: string;
}

interface SimResult {
  slabTitle: string;
  baseMonthlyInr: number;
  variableInr: number;
  slaBonus: number;
  coldBonus: number;
  grossTotalInr: number;
  indicativeTdsInr: number;
  netEstimatedInr: number;
  breakdown: Array<{ label: string; units: number; rate: number; amount: number }>;
  note: string;
}

export default function CommissionsPage() {
  const [slabs, setSlabs] = useState<Slab[]>([]);
  const [complianceRule, setComplianceRule] = useState("");
  const [slabId, setSlabId] = useState("RIDER_DELIVERY");
  const [volume, setVolume] = useState(280);
  const [coldChainDrops, setColdChainDrops] = useState(35);
  const [onTimeSlaMet, setOnTimeSlaMet] = useState(true);
  const [customRoleName, setCustomRoleName] = useState("");
  const [result, setResult] = useState<SimResult | null>(null);
  const [error, setError] = useState("");

  const [affiliates, setAffiliates] = useState<AffiliateItem[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankItem[]>([]);
  const [payoutLive, setPayoutLive] = useState(false);
  const [affNotice, setAffNotice] = useState("");
  const [affForm, setAffForm] = useState({
    partnerName: "",
    partnerPhone: "",
    partnerRole: "B2B_AFFILIATE",
    commissionRatePct: 10,
    nmcFirewallAccepted: true,
  });
  const [bankForm, setBankForm] = useState({
    franchiseCode: "ADPH-FR-000123",
    accountHolderName: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    upiId: "",
    isPrimary: true,
  });

  async function loadReferrals() {
    const res = await fetch("/api/v1/referrals");
    const j = await res.json();
    if (j.ok) {
      setAffiliates(j.data.affiliates || []);
      setBankAccounts(j.data.bankAccounts || []);
      setPayoutLive(Boolean(j.data.payoutGatewayConfigured));
    }
  }

  useEffect(() => {
    fetch("/api/v1/commissions")
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) {
          setSlabs(j.data.slabs || []);
          setComplianceRule(j.data.complianceRule || "");
        }
      });
    loadReferrals().catch(() => {});
  }, []);

  async function createAffiliate(e: React.FormEvent) {
    e.preventDefault();
    setAffNotice("");
    const res = await fetch("/api/v1/referrals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "CREATE_AFFILIATE", ...affForm, commissionRatePct: Number(affForm.commissionRatePct) }),
    });
    const j = await res.json();
    if (j.ok) {
      setAffForm({ partnerName: "", partnerPhone: "", partnerRole: "B2B_AFFILIATE", commissionRatePct: 10, nmcFirewallAccepted: true });
      setAffNotice(`Created Affiliate ${j.data.affiliate.affiliateCode} with referral link!`);
      loadReferrals();
    } else {
      setAffNotice(j.error?.message || "Failed to create affiliate.");
    }
  }

  async function addBankAccount(e: React.FormEvent) {
    e.preventDefault();
    setAffNotice("");
    const res = await fetch("/api/v1/referrals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "ADD_BANK_ACCOUNT", ...bankForm }),
    });
    const j = await res.json();
    if (j.ok) {
      setBankForm({ ...bankForm, accountHolderName: "", bankName: "", accountNumber: "", ifscCode: "", upiId: "" });
      setAffNotice(`Added ${j.data.bankAccount.bankName} (${j.data.bankAccount.accountNumberMasked}) for ${j.data.bankAccount.franchiseCode}.`);
      loadReferrals();
    } else {
      setAffNotice(j.error?.message || "Failed to add bank account.");
    }
  }

  async function recordDemoConversion(affiliateId: string) {
    const res = await fetch("/api/v1/referrals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "RECORD_CONVERSION", affiliateId, saleAmountInr: 14999 }),
    });
    if ((await res.json()).ok) {
      setAffNotice("Credited B2B SaaS referral conversion commission!");
      loadReferrals();
    }
  }

  async function settlePayout(affiliateId: string) {
    const primaryBank = bankAccounts.find((b) => b.isPrimary) || bankAccounts[0];
    if (!primaryBank) {
      setAffNotice("Please add a verified partner bank account first.");
      return;
    }
    const res = await fetch("/api/v1/referrals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "SETTLE_PAYOUT", affiliateId, bankAccountId: primaryBank.id }),
    });
    const j = await res.json();
    if (j.ok) {
      setAffNotice(`Settled ${formatInr(j.data.payableInr)} to ${primaryBank.bankName} (${primaryBank.accountNumberMasked}) in FinancialLedger.`);
      loadReferrals();
    } else {
      setAffNotice(j.error?.message || "Payout failed.");
    }
  }

  async function simulate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    const res = await fetch("/api/v1/commissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slabId, volume, coldChainDrops, onTimeSlaMet, customRoleName: customRoleName || undefined }),
    });
    const j = await res.json();
    if (!j.ok) setError(j.message || "Blocked by compliance policy.");
    else setResult(j.data);
  }

  return (
    <AppShell
      title="Employee, Rider & Territory Commission Slab Engine"
      subtitle="Progressive tiered payouts for non-clinical roles • Hard NMC Clause 6.4 Anti-Kickback Firewall"
      actions={
        <div className="flex gap-2">
          <Link href="/app/workforce" className="btn-secondary py-2 text-xs"><Users className="h-3.5 w-3.5" /> Workforce &amp; HR</Link>
          <Link href="/documents-studio" className="btn-primary py-2 text-xs">Dual-Logo Studio</Link>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs text-rose-900 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span><strong>NMC Clause 6.4 Firewall:</strong> {complianceRule || "Doctor referral, prescription-linked, and diagnostic specimen referral commissions are strictly prohibited and blocked server-side."}</span>
        </div>

        <div className="perspective-stage grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {slabs.map((s) => (
            <div key={s.id} className={`glass-3d p-5 text-xs space-y-2.5 ${slabId === s.id ? "ring-2 ring-emerald-brand" : ""}`}>
              <div className="flex justify-between items-center">
                <span className="rounded-full bg-emerald-light border border-emerald-border px-2 py-0.5 text-[10px] font-extrabold text-emerald-brand">
                  {s.category}
                </span>
                <Wallet className="h-4 w-4 text-gold-dark" />
              </div>
              <h2 className="text-sm font-extrabold text-navy">{s.roleTitle}</h2>
              <div className="font-bold text-slate-600">Base: <span className="text-navy">{formatInr(s.baseMonthlyInr)}/mo</span></div>
              <ul className="space-y-1 text-[11px] text-slate-700 border-t border-slate-100 pt-2">
                {s.tiers.map((t) => (
                  <li key={t.label} className="flex justify-between gap-2">
                    <span>{t.label}</span>
                    <strong className="text-emerald-brand">{formatInr(t.ratePerUnitInr)}</strong>
                  </li>
                ))}
              </ul>
              <ul className="space-y-0.5 text-[10px] text-slate-500 pt-1">
                {s.bonuses.map((b) => (
                  <li key={b} className="flex items-start gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-brand shrink-0 mt-0.5" /> {b}
                  </li>
                ))}
              </ul>
              <button onClick={() => setSlabId(s.id)} className="btn-secondary py-1.5 text-[11px] w-full">
                Simulate This Slab
              </button>
            </div>
          ))}
        </div>

        {/* Live Progressive Payout Simulator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={simulate} className="lg:col-span-5 glass-3d p-6 space-y-4 text-xs">
            <h2 className="text-base font-extrabold text-navy flex items-center gap-2">
              <Calculator className="h-4 w-4 text-emerald-brand" /> Live Tiered Payout Simulator
            </h2>
            <div>
              <label className="label">Role Slab</label>
              <select className="input text-xs" value={slabId} onChange={(e) => setSlabId(e.target.value)}>
                {slabs.map((s) => <option key={s.id} value={s.id}>{s.roleTitle}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Monthly Volume</label><input type="number" className="input text-xs" value={volume} onChange={(e) => setVolume(Number(e.target.value))} /></div>
              <div><label className="label">Cold-Chain Drops</label><input type="number" className="input text-xs" value={coldChainDrops} onChange={(e) => setColdChainDrops(Number(e.target.value))} /></div>
            </div>
            <label className="inline-flex items-center gap-2 font-bold text-navy cursor-pointer">
              <input type="checkbox" checked={onTimeSlaMet} onChange={(e) => setOnTimeSlaMet(e.target.checked)} className="accent-emerald-brand" />
              On-Time / Retention SLA Bonus Achieved
            </label>
            <div>
              <label className="label">Test Custom Role Label (Try &ldquo;Doctor referral&rdquo; to verify block!)</label>
              <input className="input text-xs" value={customRoleName} onChange={(e) => setCustomRoleName(e.target.value)} placeholder="Optional compliance test" />
            </div>
            <button type="submit" className="btn-primary w-full text-xs">Calculate Payout</button>
          </form>

          <div className="lg:col-span-7 glass-3d p-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 font-bold flex items-start gap-2">
                <ShieldAlert className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {result ? (
              <>
                <div className="flex items-center gap-2 text-emerald-brand text-xs font-extrabold uppercase">
                  <ShieldCheck className="h-4 w-4" /> Compliant Payout Breakdown — {result.slabTitle}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <KpiCard title="Base Salary" value={formatInr(result.baseMonthlyInr)} tone="navy" />
                  <KpiCard title="Tier Variable" value={formatInr(result.variableInr)} tone="emerald" />
                  <KpiCard title="Bonuses" value={formatInr(result.slaBonus + result.coldBonus)} tone="amber" />
                  <KpiCard title="Net Est. Payout" value={formatInr(result.netEstimatedInr)} tone="emerald" />
                </div>
                <div className="table-wrap">
                  <table className="w-full text-xs">
                    <thead><tr><th className="th">Slab Tier</th><th className="th text-right">Units</th><th className="th text-right">Rate</th><th className="th text-right">Amount</th></tr></thead>
                    <tbody>
                      {result.breakdown.map((b) => (
                        <tr key={b.label}>
                          <td className="td font-semibold">{b.label}</td>
                          <td className="td text-right">{b.units}</td>
                          <td className="td text-right">{formatInr(b.rate)}</td>
                          <td className="td text-right font-bold text-emerald-brand">{formatInr(b.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-500">{result.note}</p>
              </>
            ) : !error && (
              <div className="text-center py-12 text-xs text-slate-500">
                Click <strong>Calculate Payout</strong> to see exact progressive slab breakdown, bonuses, and TDS estimate.
              </div>
            )}
          </div>
        </div>

        {/* Affiliate & Referral Program + Multi-Franchise Bank Payouts */}
        {affNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {affNotice}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Create Affiliate Partner & Referral Links */}
          <div className="lg:col-span-6 glass-3d p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-navy flex items-center gap-1.5">
                <Link2 className="h-4 w-4 text-emerald-brand" /> B2B Affiliate &amp; Referral Partner Links
              </h2>
              <span className="text-[10px] font-bold text-emerald-brand">NMC 6.4 Safe</span>
            </div>
            <form onSubmit={createAffiliate} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div><label className="label">Partner Name</label><input className="input text-xs" value={affForm.partnerName} onChange={(e) => setAffForm({ ...affForm, partnerName: e.target.value })} required /></div>
              <div><label className="label">Mobile / WhatsApp</label><input className="input text-xs" value={affForm.partnerPhone} onChange={(e) => setAffForm({ ...affForm, partnerPhone: e.target.value })} required /></div>
              <div>
                <label className="label">Program Type</label>
                <select className="input text-xs" value={affForm.partnerRole} onChange={(e) => setAffForm({ ...affForm, partnerRole: e.target.value })}>
                  <option value="B2B_AFFILIATE">B2B SaaS Affiliate</option>
                  <option value="FRANCHISE_PARTNER">Franchise Network Partner</option>
                  <option value="WELLNESS_CREATOR">OTC Wellness Creator</option>
                </select>
              </div>
              <div><label className="label">Commission % (Max 30%)</label><input type="number" min={1} max={30} className="input text-xs" value={affForm.commissionRatePct} onChange={(e) => setAffForm({ ...affForm, commissionRatePct: Number(e.target.value) })} /></div>
              <label className="sm:col-span-2 flex items-center gap-2 text-[11px] font-semibold text-navy">
                <input type="checkbox" checked={affForm.nmcFirewallAccepted} onChange={(e) => setAffForm({ ...affForm, nmcFirewallAccepted: e.target.checked })} className="accent-emerald-brand" />
                Confirm zero doctor, prescription, or lab specimen referral commissions (NMC Clause 6.4).
              </label>
              <button type="submit" className="sm:col-span-2 btn-primary py-2 text-xs">Generate Referral Link</button>
            </form>

            <div className="space-y-2 pt-2">
              {affiliates.map((a) => {
                const pending = Math.max(0, a.earnedInr - a.paidOutInr);
                return (
                  <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-emerald-brand">{a.affiliateCode}</span> • <strong className="text-navy">{a.partnerName}</strong>
                      </div>
                      <span className="text-[11px] font-extrabold text-navy">{a.commissionRatePct}% • {a.qualifiedConversions} conv</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-slate-50 rounded-lg px-2.5 py-1.5 font-mono text-[10px] text-slate-600">
                      <span className="truncate">{a.referralUrl}</span>
                      <button type="button" onClick={() => navigator.clipboard?.writeText(a.referralUrl)} className="text-emerald-brand font-bold shrink-0 inline-flex items-center gap-1">
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px]">
                        Earned: <strong>{formatInr(a.earnedInr)}</strong> • Pending: <strong className="text-emerald-brand">{formatInr(pending)}</strong>
                      </span>
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => recordDemoConversion(a.id)} className="btn-secondary py-1 px-2 text-[10px]">+ Credit SaaS Sale</button>
                        <button type="button" disabled={pending <= 0} onClick={() => settlePayout(a.id)} className="btn-gold py-1 px-2 text-[10px]">Settle Payout</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Multi-Franchise Bank Accounts */}
          <div className="lg:col-span-6 glass-3d p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-navy flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-emerald-brand" /> Multi-Franchise Bank Accounts &amp; Payouts
              </h2>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${payoutLive ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                {payoutLive ? "Payout API Live" : "Ledger Settlement Mode"}
              </span>
            </div>
            <form onSubmit={addBankAccount} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div><label className="label">Franchise / Partner Code</label><input className="input text-xs font-mono" value={bankForm.franchiseCode} onChange={(e) => setBankForm({ ...bankForm, franchiseCode: e.target.value })} required /></div>
              <div><label className="label">Account Holder Name</label><input className="input text-xs" value={bankForm.accountHolderName} onChange={(e) => setBankForm({ ...bankForm, accountHolderName: e.target.value })} required /></div>
              <div><label className="label">Bank Name</label><input className="input text-xs" value={bankForm.bankName} onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })} placeholder="HDFC / SBI / ICICI" required /></div>
              <div><label className="label">Account Number (Masked on Save)</label><input className="input text-xs font-mono" value={bankForm.accountNumber} onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })} required /></div>
              <div><label className="label">IFSC Code</label><input className="input text-xs font-mono uppercase" value={bankForm.ifscCode} onChange={(e) => setBankForm({ ...bankForm, ifscCode: e.target.value.toUpperCase() })} placeholder="HDFC0001234" required /></div>
              <div><label className="label">UPI ID (Optional)</label><input className="input text-xs font-mono" value={bankForm.upiId} onChange={(e) => setBankForm({ ...bankForm, upiId: e.target.value })} placeholder="partner@okaxis" /></div>
              <button type="submit" className="sm:col-span-2 btn-navy py-2 text-xs">Add Verified Bank Account</button>
            </form>

            <div className="space-y-2 pt-2">
              {bankAccounts.map((b) => (
                <div key={b.id} className="rounded-xl border border-slate-200 bg-white p-3 text-xs flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-navy">{b.bankName} • <span className="font-mono">{b.accountNumberMasked}</span></div>
                    <div className="text-[10px] text-slate-500">{b.accountHolderName} • {b.ifscCode} • {b.franchiseCode}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {b.isPrimary && <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">Primary</span>}
                    <StatusBadge status={b.verificationStatus} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
