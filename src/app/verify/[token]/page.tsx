import Link from "next/link";
import { headers } from "next/headers";
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BrandLogo, StatusBadge } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";
import { formatDateTime } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function VerifyQrPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || (host?.includes("localhost") ? "http" : "https");
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || (host ? `${proto}://${host}` : "http://localhost:3000");
  const doc = await prisma.generatedDocument.findUnique({
    where: { qrToken: token },
    include: { tenant: { select: { name: true, brandCode: true } } },
  });

  const isIssued = doc?.status === "ISSUED";

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print bg-white/92 backdrop-blur-2xl text-navy px-4 py-3 border-b border-[#D49B27]/30 shadow-sm">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="shrink-0">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-[11px] font-extrabold text-emerald-brand uppercase tracking-wider">
              Dual-Logo QR Verification
            </span>
            {doc && <PrintButton label="Print / Save PDF" autoPrint className="btn-navy py-1.5 px-3 text-xs" />}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8 sm:py-10">
        {!doc ? (
          <div className="glass-3d p-8 text-center">
            <AlertTriangle className="h-12 w-12 text-rose-500 mx-auto" />
            <h1 className="mt-4 text-xl font-extrabold text-navy">Invalid Verification Token</h1>
            <p className="mt-2 text-sm text-slate-600">
              No issued record matches token <code className="bg-slate-100 px-1.5 py-0.5 rounded">{token}</code>.
            </p>
            <Link href="/" className="btn-primary mt-6">Back to Platform</Link>
          </div>
        ) : (
          <div className="glass-3d overflow-hidden border-2 border-[#D49B27]/70 shadow-[0_24px_60px_-20px_rgba(4,30,66,0.35)]">
            {/* Royal Navy & Metallic Gold Dual-Logo Certificate Header */}
            <div className="h-2 bg-gradient-to-r from-[#041E42] via-[#D49B27] to-[#127A4B]" />

            <div
              className={`p-6 flex flex-wrap items-center justify-between gap-4 border-b ${
                isIssued
                  ? "bg-gradient-to-r from-[#041E42] via-[#0A2E66] to-[#041E42] text-white border-[#D49B27]/50"
                  : "bg-gradient-to-r from-rose-900 via-rose-800 to-rose-900 text-white border-rose-300"
              }`}
            >
              <div className="flex items-center gap-4">
                {isIssued ? (
                  <CheckCircle2 className="h-10 w-10 shrink-0 text-[#F3D37A]" />
                ) : (
                  <ShieldAlert className="h-10 w-10 shrink-0 text-rose-200" />
                )}
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-widest text-[#F3D37A]">
                    Public Dual-Logo Verification &amp; Certificate
                  </div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-white">
                    {isIssued ? "ISSUED & ACTIVE" : doc.status}
                  </h1>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">Ref Code</div>
                <div className="font-mono text-sm font-extrabold text-[#F3D37A]">{doc.docCode}</div>
              </div>
            </div>

            <div className="px-6 sm:px-8 pt-5 pb-3 bg-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
              <BrandLogo subtitle="Company: AUREVIA HEALTH" />
              <div className="rounded-xl border border-[#D49B27]/40 bg-gold-soft/70 px-3.5 py-2 text-right">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-gold-dark">Authorised Partner / Clinic / Pharmacy</div>
                <div className="text-xs font-extrabold text-navy">{doc.tenant.name} ({doc.tenant.brandCode})</div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6 bg-white/95">
              {doc.revocationReason && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  <strong>Revocation / Supersede Note:</strong> {doc.revocationReason}
                </div>
              )}

              <div className="text-center border-b border-slate-100 pb-5">
                <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
                  {doc.tenant.name} ({doc.tenant.brandCode})
                </div>
                <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold text-navy">{doc.title}</h2>
                <p className="mt-2 text-sm text-slate-600 max-w-xl mx-auto leading-relaxed whitespace-pre-line">
                  {doc.bodyText}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl bg-slate-50/90 border border-slate-100 p-3">
                  <div className="label">Recipient</div>
                  <div className="font-extrabold text-navy">{doc.recipientName}</div>
                </div>
                <div className="rounded-xl bg-slate-50/90 border border-slate-100 p-3">
                  <div className="label">Status</div>
                  <div className="mt-0.5"><StatusBadge status={doc.status} /></div>
                </div>
                <div className="rounded-xl bg-slate-50/90 border border-slate-100 p-3">
                  <div className="label">Document Type</div>
                  <div className="font-semibold text-ink">{doc.templateFamily.replace(/_/g, " ")} ({doc.templateVersion} • {(doc.language || "en").toUpperCase()})</div>
                </div>
                <div className="rounded-xl bg-slate-50/90 border border-slate-100 p-3">
                  <div className="label">Jurisdiction / Issued At</div>
                  <div className="font-semibold text-ink">
                    {doc.jurisdictionCode} • {doc.issuedAt ? formatDateTime(doc.issuedAt) : "Pending Approval"}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-4 text-xs text-amber-900 flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-navy">Mandatory Legal Disclaimer</div>
                  <p className="mt-1 leading-relaxed">{doc.disclaimerText}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <div className="text-[10px] text-slate-500 font-mono break-all">
                  <div><strong>SHA-256 Digest:</strong> {doc.signatureHash ?? "Pending Approval"}</div>
                  <div className="mt-0.5"><strong>Method:</strong> {doc.signatureMethod}</div>
                </div>
                <img
                  src={`/api/v1/qr?data=${encodeURIComponent(`${origin}/verify/${doc.qrToken}`)}`}
                  alt="Document verification QR code"
                  className="h-24 w-24 shrink-0 rounded-xl border border-gold-brand/40 bg-white p-1.5 shadow-sm"
                />
              </div>

              <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-[11px] text-slate-400">
                  Privacy notice: Aadhaar numbers, phone numbers, residential addresses, and scanned statutory files are NEVER exposed here.
                </p>
                <div className="flex gap-2">
                  <Link href="/compliance" className="btn-secondary py-1.5 px-3 text-xs">Document Studio</Link>
                  <PrintButton label="Print / Save PDF" className="btn-navy py-1.5 px-3 text-xs" />
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
