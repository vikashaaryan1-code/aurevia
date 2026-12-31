"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Award, Download, FileText, IdCard, Palette, Printer, ShieldAlert, Sparkles, Store, Upload } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PartnerLogoBadge, useCoBrand } from "@/components/CoBrandProvider";
import { BrandLogo } from "@/components/ui";
import { BRAND_COLOR_KITS } from "@/lib/brand-training-kit";
import { DOCUMENT_CATALOGUE, type PageSizeFormat } from "@/lib/document-catalogue";

type DocKind = "LETTER" | "CERTIFICATE" | "ID_CARD" | "VISITING_CARD" | "POSTER" | "PAYMENT_SLIP";

interface TemplateDef {
  id: string;
  kind: DocKind;
  name: string;
  nameHi: string;
  badge: string;
  defaultTitle: string;
  defaultBodyEn: string;
  defaultBodyHi: string;
}

const TEMPLATES: TemplateDef[] = [
  { id: "offer-letter", kind: "LETTER", name: "1. Offer Letter", nameHi: "1. ऑफ़र लेटर", badge: "HR", defaultTitle: "Employment Offer Letter", defaultBodyEn: "We are pleased to extend this offer for the position below within our authorised partner facility. Compensation, shift schedule, confidentiality, and statutory terms will be governed by the signed appointment agreement.", defaultBodyHi: "हमें आपको हमारे अधिकृत पार्टनर संस्थान में निम्नलिखित पद हेतु नियुक्त करने का प्रस्ताव देते हुए प्रसन्नता हो रही है।" },
  { id: "appointment-letter", kind: "LETTER", name: "2. Appointment Letter", nameHi: "2. नियुक्ति पत्र", badge: "HR", defaultTitle: "Official Appointment Letter", defaultBodyEn: "This confirms your appointment with the partner entity named above. Please adhere strictly to SOPs, DPDP privacy norms, pharmacy safety protocols, and code of conduct.", defaultBodyHi: "यह उपरोक्त पार्टनर इकाई में आपकी नियुक्ति की पुष्टि करता है। कृपया SOP, DPDP गोपनीयता और सुरक्षा नियमों का पालन करें।" },
  { id: "franchise-loi", kind: "LETTER", name: "3. Franchise LOI", nameHi: "3. फ्रेंचाइज़ी LOI", badge: "Franchise", defaultTitle: "Letter of Intent — Franchise Partner", defaultBodyEn: "This non-binding Letter of Intent outlines preliminary commercial discussion for joining the AUREVIA HEALTH connected-care network. Final rights apply only after due diligence, licence verification, and signed Master Franchise Agreement.", defaultBodyHi: "यह LOI AUREVIA HEALTH नेटवर्क में फ्रेंचाइज़ी साझेदारी की प्रारंभिक सहमति को दर्शाता है।" },
  { id: "master-franchise-summary", kind: "LETTER", name: "4. Master Franchise Summary", nameHi: "4. मास्टर फ्रेंचाइज़ी सारांश", badge: "Legal Draft", defaultTitle: "Master Franchise Agreement Summary (Draft)", defaultBodyEn: "Covers brand licence, co-branding lockup rules ('Powered by AUREVIA HEALTH'), fixed software/royalty fees, audit rights, data protection, renewal terms, and exit de-branding obligations.", defaultBodyHi: "यह ब्रांड लाइसेंस, को-ब्रांडिंग, शुल्क, ऑडिट और नवीनीकरण शर्तों का मसौदा सारांश है।" },
  { id: "territory-schedule", kind: "LETTER", name: "5. Territory Schedule", nameHi: "5. क्षेत्र अनुसूची", badge: "Territory", defaultTitle: "Territory Allocation Schedule (Draft)", defaultBodyEn: "Defines assigned service pincodes, boundary version, exclusivity status (non-exclusive unless expressly agreed), online lead routing policy, and annual review cycle.", defaultBodyHi: "यह निर्धारित सेवा पिनकोड, क्षेत्र सीमा और वार्षिक समीक्षा शर्तों को परिभाषित करता है।" },
  { id: "brand-auth-letter", kind: "LETTER", name: "6. Co-Brand Authorization", nameHi: "6. को-ब्रांड अधिकार पत्र", badge: "Branding", defaultTitle: "Co-Brand Usage Authorization Letter", defaultBodyEn: "Authorises dual-logo display combining the Master AUREVIA HEALTH platform mark alongside the independent partner logo, subject to brand style guidelines and active subscription.", defaultBodyHi: "यह मास्टर AUREVIA HEALTH लोगो और पार्टनर लोगो के संयुक्त उपयोग की अनुमति देता है।" },
  { id: "pharmacist-engagement", kind: "LETTER", name: "7. Pharmacist Engagement", nameHi: "7. फार्मासिस्ट अनुबंध", badge: "Clinical Ops", defaultTitle: "Registered Pharmacist Engagement Letter", defaultBodyEn: "Internal engagement record for a licensed dispensing role. Note: independent, active State Pharmacy Council registration is mandatory before any Schedule H/H1/X prescription review or approval.", defaultBodyHi: "यह आंतरिक फार्मासिस्ट अनुबंध है। दवा वितरण हेतु सक्रिय स्टेट फार्मेसी काउंसिल पंजीकरण अनिवार्य है।" },
  { id: "rider-contract", kind: "LETTER", name: "8. Delivery Rider Charter", nameHi: "8. राइडर अनुबंध पत्र", badge: "Logistics", defaultTitle: "Rider Logistics Agreement & Safety Charter", defaultBodyEn: "Establishes transparent per-delivery slab terms, tamper-evident cold-chain custody, masked customer contact rules, mandatory OTP proof of delivery, and road-safety standards.", defaultBodyHi: "यह डिलीवरी स्लैब, OTP प्रमाण, कोल्ड-चेन सुरक्षा और राइडर आचार संहिता को दर्शाता है।" },
  { id: "employee-id", kind: "ID_CARD", name: "9. Employee ID Card", nameHi: "9. कर्मचारी आईडी कार्ड", badge: "ID Card", defaultTitle: "Official Staff Identity Badge", defaultBodyEn: "Authorised Staff Member — Internal Platform & Partner ID", defaultBodyHi: "अधिकृत कर्मचारी पहचान पत्र" },
  { id: "rider-id", kind: "ID_CARD", name: "10. Delivery Rider ID Badge", nameHi: "10. डिलीवरी राइडर आईडी", badge: "Rider ID", defaultTitle: "Verified Delivery Partner Badge", defaultBodyEn: "Authorised Cold-Chain & OTP Delivery Partner", defaultBodyHi: "अधिकृत डिलीवरी पार्टनर आईडी" },
  { id: "partner-cert", kind: "CERTIFICATE", name: "11. Partner Certificate", nameHi: "11. पार्टनर प्रमाण पत्र", badge: "Gold Cert", defaultTitle: "Authorised Network Partner Certificate", defaultBodyEn: "This certifies that the partner entity displayed above is registered as a Technology Network Partner on the AUREVIA HEALTH ecosystem, subject to active subscription and statutory compliance.", defaultBodyHi: "यह प्रमाणित करता है कि उपरोक्त संस्थान AUREVIA HEALTH नेटवर्क का सक्रिय टेक्नोलॉजी पार्टनर है।" },
  { id: "training-cert", kind: "CERTIFICATE", name: "12. Training Completion Cert", nameHi: "12. प्रशिक्षण प्रमाण पत्र", badge: "SOP Cert", defaultTitle: "Certificate of Training Completion", defaultBodyEn: "Awarded upon successful completion of the internal GDP, Cold-Chain (2–8°C), DPDP Privacy, and AI-Safety Operations module. Internal completion record only.", defaultBodyHi: "GDP, कोल्ड-चेन, DPDP गोपनीयता और सुरक्षा SOP प्रशिक्षण सफलतापूर्वक पूरा करने पर प्रदत्त।" },
  { id: "visiting-card", kind: "VISITING_CARD", name: "13. Dual-Logo Visiting Card", nameHi: "13. विजिटिंग कार्ड", badge: "Print Ready", defaultTitle: "Executive Business Card", defaultBodyEn: "Connecting Healthcare, Pharmacy, Diagnostics & Robotics", defaultBodyHi: "हेल्थकेयर, फार्मेसी और रोबोटिक्स से जुड़ा नेटवर्क" },
  { id: "welcome-kit", kind: "LETTER", name: "14. Launch Welcome Letter", nameHi: "14. वेलकम किट पत्र", badge: "Onboarding", defaultTitle: "Partner Launch Welcome Kit Letter", defaultBodyEn: "Welcome aboard! Your Dual-Logo header, Monthly Plan alerts, QR Document Studio, POS, and AI Robotics Command are ready for onboarding and staff training.", defaultBodyHi: "AUREVIA HEALTH नेटवर्क में आपका स्वागत है! आपका ड्यूल-लोगो पोर्टल तैयार है।" },
  { id: "settlement-statement", kind: "LETTER", name: "15. Settlement Statement", nameHi: "15. कमीशन / सेटलमेंट पत्र", badge: "Finance", defaultTitle: "Monthly Non-Clinical Settlement Statement", defaultBodyEn: "Summarises fixed software fees, transparent delivery charges, and non-clinical B2B territory slabs. Zero physician referral or prescription-linked commissions are permitted or included.", defaultBodyHi: "यह मासिक गैर-चिकित्सीय शुल्क एवं सेटलमेंट सारांश है (NMC 6.4 के पूर्ण अनुरूप)।" },
  { id: "exit-debranding", kind: "LETTER", name: "16. Exit & De-Branding", nameHi: "16. निकास व डी-ब्रांडिंग", badge: "Exit Gate", defaultTitle: "Exit, Handover & De-Branding Clearance", defaultBodyEn: "Confirms completion of portal access revocation, patient record continuity export, signage/logo removal, asset return, and final financial settlement.", defaultBodyHi: "यह पोर्टल एक्सेस समाप्ति, रिकॉर्ड निर्यात और डी-ब्रांडिंग पूर्णता की पुष्टि करता है।" },
  { id: "shopfront-hero-poster", kind: "POSTER", name: "17. Shopfront Hero Poster", nameHi: "17. शॉपफ्रंट मुख्य पोस्टर", badge: "Shopfront", defaultTitle: "24×7 Smart Pharmacy, Clinic & 10-Min Delivery", defaultBodyEn: "Genuine Medicines • Verified R.Ph Safety Gate • 30-Sec Doctor Booking • Home Lab Sample Collection • Scan QR to Order or Book", defaultBodyHi: "असली दवाइयाँ • सत्यापित फार्मासिस्ट जांच • 30 सेकंड डॉक्टर बुकिंग • 60 मिनट होम लैब • ऑर्डर के लिए QR स्कैन करें" },
  { id: "homecare-lab-poster", kind: "POSTER", name: "18. Suitcase & Lab Poster", nameHi: "18. होमकेयर व लैब पोस्टर", badge: "Doorstep", defaultTitle: "Hospital OPD, ECG & Lab Tests at Your Doorstep", defaultBodyEn: "Pediatrics • Gynaecology • 12-Lead ECG at Home • Diabetes & Heart Check • Home Physiotherapy • Non-Emergency Scheduled Visits Only (Emergency: Call 108/112)", defaultBodyHi: "घर बैठे डॉक्टर विज़िट, 12-लीड ECG, शुगर व ब्लड टेस्ट, और फिजियोथेरेपी (आपातकाल में 108/112 पर कॉल करें)" },
  { id: "uniform-poster", kind: "POSTER", name: "19. Uniform & Dress Code Poster", nameHi: "19. स्टाफ ड्रेस कोड पोस्टर", badge: "Dress Code", defaultTitle: "Mandatory Staff Uniform, Dual-Logo & Hygiene Standard", defaultBodyEn: "Pharmacist: White Coat + R.Ph Badge • Rider: Teal Reflective Jacket + 2–8°C Bag + OTP POD • Suitcase Team: Teal Scrubs + PPE • Counter Staff: Navy Polo + QR ID", defaultBodyHi: "फार्मासिस्ट: व्हाइट कोट + R.Ph बैज • राइडर: टील जैकेट + OTP डिलीवरी • सूटकेस टीम: टील स्क्रब्स • काउंटर: नेवी पोलो + QR ID" },
  { id: "salary-slip", kind: "PAYMENT_SLIP", name: "20. Monthly Salary & Payout Slip", nameHi: "20. मासिक सैलरी स्लिप", badge: "Payroll Slip", defaultTitle: "Monthly Salary & Attendance Payslip", defaultBodyEn: "Earnings: Basic Pay + HRA + Non-Clinical SLA / Shift Allowance (Fixed & Transparent). Deductions: Statutory PF/ESI/TDS as applicable. Zero clinical referral incentives.", defaultBodyHi: "मासिक वेतन विवरण: मूल वेतन + HRA + शिफ्ट/SLA भत्ता। यह कंपनी द्वारा जारी आंतरिक पेस्लिप है।" },
  { id: "payment-receipt", kind: "PAYMENT_SLIP", name: "21. Official Payment & GST Slip", nameHi: "21. ऑफिशियल पेमेंट व GST स्लिप", badge: "Payment Slip", defaultTitle: "Official Dual-Logo Payment Receipt & Settlement Slip", defaultBodyEn: "Confirms verified receipt of payment for Consultation / Diagnostics / Franchise / SaaS Plan via UPI QR / Razorpay / Soupay with transparent GST & CareShield subsidy breakdown.", defaultBodyHi: "UPI QR / Razorpay / Soupay द्वारा प्राप्त भुगतान की आधिकारिक ड्यूल-लोगो रसीद व GST विवरण।" },
];

export default function DocumentsStudioPage() {
  const { config, updateConfig } = useCoBrand();
  const [selectedId, setSelectedId] = useState("partner-cert");
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [recipientName, setRecipientName] = useState("Rohan Verma");
  const [recipientRole, setRecipientRole] = useState("Senior Pharmacy & Ops Lead");
  const [empCode, setEmpCode] = useState("ADPH-EMP-2026-042");
  const [validUntil, setValidUntil] = useState("2027-12-31");
  const [signatory, setSignatory] = useState("Authorised HQ Signatory");
  const [extraLine, setExtraLine] = useState("Slab / Comp: Fixed Base + Non-Clinical SLA Bonus");
  const [pageSize, setPageSize] = useState<PageSizeFormat>("A4_PORTRAIT");
  const [templateVersion, setTemplateVersion] = useState(1);
  const [showCatalogue, setShowCatalogue] = useState(false);

  // Live Salary Structure & Payment Slip Calculator
  const [monthlyGrossInr, setMonthlyGrossInr] = useState(32000);
  const [paymentBaseInr, setPaymentBaseInr] = useState(10000);
  const [careShieldPct, setCareShieldPct] = useState(0);
  const [paymentMode, setPaymentMode] = useState<"UPI_QR" | "RAZORPAY" | "SOUPAY" | "BANK_NEFT">("UPI_QR");

  const salaryCalc = useMemo(() => {
    const basic = Math.round(monthlyGrossInr * 0.5);
    const hra = Math.round(monthlyGrossInr * 0.25);
    const allowance = Math.max(0, monthlyGrossInr - basic - hra);
    const pf = Math.min(1800, Math.round(basic * 0.12));
    const esic = monthlyGrossInr <= 21000 ? Math.round(monthlyGrossInr * 0.0075) : 0;
    const profTax = monthlyGrossInr >= 15000 ? 200 : 0;
    const totalDeductions = pf + esic + profTax;
    const netInHand = Math.max(0, monthlyGrossInr - totalDeductions);
    return { basic, hra, allowance, pf, esic, profTax, totalDeductions, netInHand, annualCtc: monthlyGrossInr * 12 };
  }, [monthlyGrossInr]);

  const receiptCalc = useMemo(() => {
    const gst = Math.round(paymentBaseInr * 0.18);
    const gross = paymentBaseInr + gst;
    const subsidy = Math.round((gross * careShieldPct) / 100);
    const netPaid = Math.max(0, gross - subsidy);
    return { gst, gross, subsidy, netPaid };
  }, [paymentBaseInr, careShieldPct]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tplParam = params.get("tpl");
    if (tplParam && TEMPLATES.some((t) => t.id === tplParam)) {
      setSelectedId(tplParam);
    }
    const nameParam = params.get("name");
    const roleParam = params.get("role");
    const codeParam = params.get("code");
    if (nameParam) setRecipientName(nameParam);
    if (roleParam) setRecipientRole(roleParam);
    if (codeParam) setEmpCode(codeParam);
  }, []);

  const tpl = useMemo(() => TEMPLATES.find((t) => t.id === selectedId) ?? TEMPLATES[0], [selectedId]);

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) return;
    const reader = new FileReader();
    reader.onload = () => updateConfig({ partnerLogoDataUrl: String(reader.result || "") });
    reader.readAsDataURL(file);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader active="templates" subtitle="16-Template Dual-Logo Document Studio" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Hero */}
        <div className="no-print glass-banner-light p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-brand">
              <Sparkles className="h-3.5 w-3.5 text-gold-dark" /> Dual-Logo Global Co-Branding Engine
            </div>
            <h1 className="mt-1 text-2xl sm:text-4xl font-extrabold text-navy">
              21-Template Letters, Certificates, Payment Slips &amp; Cards Studio
            </h1>
            <p className="mt-1 text-xs text-slate-600 max-w-2xl">
              Upload your Franchise Partner Logo once — it automatically updates <strong>EVERY header, dashboard, letter, certificate, ID badge &amp; visiting card</strong> across the entire platform alongside the master <strong>AUREVIA HEALTH</strong> logo!
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowCatalogue(!showCatalogue)} className="btn-navy text-xs py-2">
              {showCatalogue ? "Hide 5-Category Catalogue" : `Browse Universal Catalogue (${DOCUMENT_CATALOGUE.length})`}
            </button>
            <button type="button" onClick={() => setTemplateVersion((v) => v + 1)} className="btn-gold text-xs py-2">
              New Version (v{templateVersion}.0)
            </button>
            <button onClick={() => setLang(lang === "en" ? "hi" : "en")} className="btn-secondary text-xs py-2">
              {lang === "en" ? "Switch to हिन्दी" : "Switch to English"}
            </button>
            <button onClick={() => window.print()} className="btn-primary text-xs py-2">
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
          </div>
        </div>

        {/* Non-Govt Compliance Guard */}
        <div className="no-print rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Universal Template Governance (v{templateVersion}.0 • PUBLISHED):</strong> Every generated document is an <strong>internal company/partner record</strong> with Dual-Logo lockup &amp; QR verification. Never imitate government emblems or statutory seals.
            </span>
          </div>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value as PageSizeFormat)}
            aria-label="Select Print Page Size"
            className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-bold text-navy"
          >
            <option value="A4_PORTRAIT">A4 Portrait</option>
            <option value="A4_LANDSCAPE">A4 Landscape</option>
            <option value="A5">A5 Compact</option>
            <option value="THERMAL_80MM">80mm Thermal</option>
            <option value="THERMAL_58MM">58mm Thermal</option>
          </select>
        </div>

        {showCatalogue && (
          <div className="no-print glass-3d p-5 space-y-3">
            <div className="text-sm font-extrabold text-navy">Universal 5-Category Document Catalogue ({DOCUMENT_CATALOGUE.length} Core Types)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {DOCUMENT_CATALOGUE.map((doc) => (
                <Link
                  key={doc.code}
                  href={doc.workflowRoute}
                  className="rounded-xl border border-slate-200 bg-white p-3 hover:border-emerald-brand flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold text-emerald-brand">{doc.code} • {doc.group.replace(/_/g, " ")}</div>
                    <div className="font-extrabold text-navy truncate">{lang === "hi" ? doc.titleHi : doc.title}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-navy">
                    {doc.requiresProfessionalSignOff ? "Sign-Off" : doc.status}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Dual-Logo Config + Template Picker */}
          <div className="no-print lg:col-span-4 space-y-4">
            {/* Live Global Co-Brand Configurator */}
            <div className="glass-3d p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-navy flex items-center gap-1.5">
                  <Palette className="h-4 w-4 text-emerald-brand" /> Global Dual-Logo Settings
                </span>
                <label className="inline-flex items-center gap-1.5 font-bold text-emerald-brand cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.partnerEnabled}
                    onChange={(e) => updateConfig({ partnerEnabled: e.target.checked })}
                    className="accent-emerald-brand"
                  />
                  Show in Headers
                </label>
              </div>
              <div className="flex items-center gap-3">
                <PartnerLogoBadge config={config} size="md" />
                <div className="space-y-1 flex-1 min-w-0">
                  <label className="btn-secondary py-1 px-2.5 text-[10px] cursor-pointer w-fit">
                    <Upload className="h-3 w-3" /> Upload Partner Logo
                    <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" className="hidden" onChange={handleLogoUpload} />
                  </label>
                  {config.partnerLogoDataUrl && (
                    <button onClick={() => updateConfig({ partnerLogoDataUrl: null })} className="block text-[10px] font-bold text-rose-600 hover:underline">
                      Remove uploaded logo
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2"><label className="label">Partner Brand Name</label><input className="input text-xs" value={config.partnerName} onChange={(e) => updateConfig({ partnerName: e.target.value })} /></div>
                <div><label className="label">Partner Code</label><input className="input text-xs font-mono" value={config.partnerCode} onChange={(e) => updateConfig({ partnerCode: e.target.value })} /></div>
                <div><label className="label">City / State</label><input className="input text-xs" value={config.partnerCity} onChange={(e) => updateConfig({ partnerCity: e.target.value })} /></div>
                <div><label className="label">Accent Color</label><input type="color" className="h-9 w-full rounded-xl border border-slate-200 p-1 bg-white cursor-pointer" value={config.partnerColor} onChange={(e) => updateConfig({ partnerColor: e.target.value, brandKitPreset: "CUSTOM" })} /></div>
                <div><label className="label">Licence Ref (Demo)</label><input className="input text-xs font-mono" value={config.partnerLicenceRef} onChange={(e) => updateConfig({ partnerLicenceRef: e.target.value })} /></div>
              </div>
              <div className="pt-1">
                <label className="label">Brand Color Kit Preset</label>
                <div className="grid grid-cols-2 gap-1.5 mt-1">
                  {BRAND_COLOR_KITS.map((kit) => (
                    <button
                      key={kit.preset}
                      type="button"
                      onClick={() =>
                        updateConfig({
                          brandKitPreset: kit.preset,
                          partnerColor: kit.primary,
                          partnerDarkColor: kit.dark,
                          partnerGoldColor: kit.gold,
                        })
                      }
                      className={`rounded-lg border px-2 py-1 text-[10px] font-bold flex items-center gap-1.5 ${
                        config.brandKitPreset === kit.preset
                          ? "border-emerald-brand bg-emerald-50 text-emerald-900"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: kit.primary }} />
                      <span className="truncate">{kit.name.split(" ")[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Recipient Details */}
            <div className="glass-3d p-4 space-y-2.5 text-xs">
              <div className="font-extrabold text-navy">Document Details</div>
              <div><label className="label">Recipient / Staff Name</label><input className="input text-xs" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} /></div>
              <div><label className="label">Designation / Role</label><input className="input text-xs" value={recipientRole} onChange={(e) => setRecipientRole(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="label">ID / Ref Code</label><input className="input text-xs font-mono" value={empCode} onChange={(e) => setEmpCode(e.target.value)} /></div>
                <div><label className="label">Valid Until</label><input type="date" className="input text-xs" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} /></div>
              </div>
              <div><label className="label">Extra Line / Slab</label><input className="input text-xs" value={extraLine} onChange={(e) => setExtraLine(e.target.value)} /></div>
              <div><label className="label">Authorised Signatory</label><input className="input text-xs" value={signatory} onChange={(e) => setSignatory(e.target.value)} /></div>
              <div className="pt-2 border-t border-slate-200 space-y-2">
                <div className="font-extrabold text-[11px] text-navy">Salary &amp; Payment Slip Calculator</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="label">Role Salary Preset</label>
                    <select
                      className="input text-xs"
                      value={monthlyGrossInr}
                      onChange={(e) => setMonthlyGrossInr(Number(e.target.value))}
                    >
                      <option value={18000}>Rider / Counter (₹18,000)</option>
                      <option value={28000}>R.Ph Pharmacist (₹28,000)</option>
                      <option value={32000}>Pharmacy / Ops Lead (₹32,000)</option>
                      <option value={45000}>Outlet / Clinic Mgr (₹45,000)</option>
                      <option value={85000}>Doctor / Consultant (₹85,000)</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Monthly Gross (₹)</label>
                    <input type="number" min={5000} className="input text-xs font-mono" value={monthlyGrossInr} onChange={(e) => setMonthlyGrossInr(Number(e.target.value) || 0)} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="label">Receipt Base (₹)</label>
                    <input type="number" min={0} className="input text-xs font-mono" value={paymentBaseInr} onChange={(e) => setPaymentBaseInr(Number(e.target.value) || 0)} />
                  </div>
                  <div>
                    <label className="label">CareShield %</label>
                    <select className="input text-xs" value={careShieldPct} onChange={(e) => setCareShieldPct(Number(e.target.value))}>
                      <option value={0}>0% Standard</option>
                      <option value={50}>50% Aid</option>
                      <option value={75}>75% Aid</option>
                      <option value={100}>100% Aid</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Mode</label>
                    <select className="input text-xs" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as "UPI_QR" | "RAZORPAY" | "SOUPAY" | "BANK_NEFT")}>
                      <option value="UPI_QR">UPI QR</option>
                      <option value="RAZORPAY">Razorpay</option>
                      <option value="SOUPAY">Soupay</option>
                      <option value="BANK_NEFT">NEFT/IMPS</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-3d p-4 space-y-2">
              <div className="font-extrabold text-xs text-navy mb-1">All 21 Dual-Logo Templates, Slips &amp; Posters</div>
              <div className="max-h-96 overflow-y-auto space-y-1.5 pr-1">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full text-left rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2 transition-all ${
                      selectedId === t.id
                        ? "bg-navy text-[#F3D37A] border-[#D49B27] shadow-sm font-bold"
                        : "bg-white/90 text-navy border-slate-200 hover:border-gold-brand"
                    }`}
                  >
                    <span className="truncate flex items-center gap-1.5">
                      {t.kind === "CERTIFICATE" ? <Award className="h-3.5 w-3.5 shrink-0" /> : t.kind === "ID_CARD" || t.kind === "VISITING_CARD" ? <IdCard className="h-3.5 w-3.5 shrink-0" /> : t.kind === "POSTER" ? <Store className="h-3.5 w-3.5 shrink-0" /> : <FileText className="h-3.5 w-3.5 shrink-0" />}
                      {lang === "hi" ? t.nameHi : t.name}
                    </span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${selectedId === t.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                      {t.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel: Live Printable Dual-Logo Canvas */}
          <div className="lg:col-span-8 space-y-4">
            {tpl.kind === "POSTER" ? (
              <div className="rounded-3xl bg-white shadow-2xl overflow-hidden border-2 border-amber-300">
                <div
                  className="p-6 sm:p-8 text-white space-y-5"
                  style={{
                    background: `linear-gradient(135deg, ${config.partnerDarkColor || "#062447"}, ${config.partnerColor || "#0D9488"})`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="rounded-2xl bg-white/95 px-3.5 py-2 shadow">
                      <BrandLogo subtitle="Care Beyond Boundaries." />
                    </div>
                    <div className="rounded-2xl bg-white/95 px-3.5 py-2 shadow flex items-center gap-2.5">
                      <div className="text-right">
                        <div className="text-xs font-extrabold text-navy">{config.partnerName}</div>
                        <div className="text-[10px] font-bold text-emerald-brand">{config.partnerCity}</div>
                      </div>
                      <PartnerLogoBadge config={config} size="sm" />
                    </div>
                  </div>
                  <div className="space-y-2 pt-2">
                    <span
                      className="inline-block rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-navy"
                      style={{ backgroundColor: config.partnerGoldColor || "#C99622" }}
                    >
                      {tpl.badge} • Dual-Logo Authorised Partner Signage
                    </span>
                    <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">{tpl.defaultTitle}</h2>
                    <p className="text-sm text-emerald-50/95 max-w-2xl leading-relaxed">
                      {lang === "hi" ? tpl.defaultBodyHi : tpl.defaultBodyEn}
                    </p>
                  </div>
                </div>
                <div className="p-6 sm:p-8 bg-slate-50 flex flex-wrap items-center justify-between gap-6">
                  <div className="space-y-1.5 text-xs text-slate-700">
                    <div className="text-base font-extrabold text-navy">{config.partnerName}</div>
                    <div><strong>Helpline / WhatsApp:</strong> {config.partnerPhone}</div>
                    <div><strong>Location:</strong> {config.partnerCity} • <strong>Partner Code:</strong> {config.partnerCode}</div>
                    <div><strong>Licence Ref:</strong> {config.partnerLicenceRef}</div>
                    <div className="text-[10px] text-slate-500 pt-1">
                      Schedule H/H1/X medicines dispensed strictly against valid Rx &amp; R.Ph verification. Emergency: Call 108 / 112.
                    </div>
                  </div>
                  <div className="text-center space-y-1">
                    <img
                      src={`/api/v1/qr?data=${encodeURIComponent(`POSTER:${tpl.id}|PARTNER:${config.partnerCode}|PHONE:${config.partnerPhone}`)}`}
                      alt="Shopfront Poster QR"
                      className="h-28 w-28 rounded-2xl border-2 border-amber-300 bg-white p-1.5 shadow"
                    />
                    <div className="text-[10px] font-extrabold text-navy">Scan to Book / Order</div>
                  </div>
                </div>
              </div>
            ) : tpl.kind === "ID_CARD" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 justify-items-center">
                {/* FRONT ID */}
                <div className="w-[310px] rounded-3xl overflow-hidden border-2 border-amber-300 bg-white shadow-2xl">
                  <div className="p-4 text-white" style={{ background: `linear-gradient(135deg, #062447, ${config.partnerColor})` }}>
                    <div className="flex items-center justify-between gap-2">
                      <BrandLogo dark subtitle="HQ Platform" />
                      <PartnerLogoBadge config={config} size="sm" />
                    </div>
                  </div>
                  <div className="p-5 text-center space-y-2">
                    <div className="h-20 w-20 mx-auto rounded-2xl border-2 border-emerald-border bg-emerald-light flex items-center justify-center text-2xl font-extrabold text-emerald-brand">
                      {recipientName.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                    </div>
                    <div className="text-lg font-extrabold text-navy">{recipientName}</div>
                    <div className="text-xs font-bold text-emerald-brand uppercase">{recipientRole}</div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 py-1.5 px-3 font-mono text-xs font-bold text-navy">{empCode}</div>
                    <div className="text-[11px] text-slate-500">{config.partnerName} • {config.partnerCity}</div>
                  </div>
                  <div className="bg-amber-50 border-t border-amber-200 px-4 py-2 text-[9px] text-center text-amber-900 font-bold">
                    Valid Until: {validUntil} • Internal Company ID Only
                  </div>
                </div>

                {/* BACK ID */}
                <div className="w-[310px] rounded-3xl overflow-hidden border-2 border-slate-200 bg-white shadow-2xl flex flex-col justify-between p-5 text-center space-y-4">
                  <div className="space-y-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-brand">Verify Identity Online</div>
                    <div className="text-xs font-bold text-navy">{config.partnerLegalName}</div>
                  </div>
                  <img
                    src={`/api/v1/qr?data=${encodeURIComponent(`ID:${empCode}|PARTNER:${config.partnerCode}`)}`}
                    alt="ID QR"
                    className="h-28 w-28 mx-auto rounded-xl border border-slate-200 p-1"
                  />
                  <div className="text-[10px] text-slate-600 space-y-1">
                    <div><strong>Licence Ref:</strong> {config.partnerLicenceRef}</div>
                    <div><strong>Support:</strong> {config.partnerPhone}</div>
                    <div className="text-[9px] text-rose-700 bg-rose-50 rounded p-2 mt-2">
                      NOT a government ID, drug licence, or professional registration.
                    </div>
                  </div>
                </div>
              </div>
            ) : tpl.kind === "VISITING_CARD" ? (
              <div className="space-y-6 flex flex-col items-center">
                {/* FRONT */}
                <div className="w-full max-w-[480px] aspect-[1.75/1] rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-white via-emerald-50/40 to-amber-50/40 shadow-2xl p-6 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <BrandLogo subtitle="Care Beyond Boundaries." />
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <div className="text-[11px] font-extrabold text-navy">{config.partnerName}</div>
                        <div className="text-[9px] font-bold text-emerald-brand uppercase">Powered by AUREVIA</div>
                      </div>
                      <PartnerLogoBadge config={config} size="sm" />
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <div className="text-xl font-extrabold text-navy">{recipientName}</div>
                      <div className="text-xs font-bold text-emerald-brand">{recipientRole}</div>
                      <div className="mt-2 text-[11px] text-slate-600 space-y-0.5">
                        <div>{config.partnerPhone} • {config.partnerEmail}</div>
                        <div>{config.partnerCity} • Ref: {config.partnerCode}</div>
                      </div>
                    </div>
                    <img
                      src={`/api/v1/qr?data=${encodeURIComponent(`CARD:${empCode}|${config.partnerCode}`)}`}
                      alt="Card QR"
                      className="h-16 w-16 rounded-lg border border-slate-200 bg-white p-1 shrink-0"
                    />
                  </div>
                </div>
              </div>
            ) : tpl.kind === "PAYMENT_SLIP" ? (
              /* 3D ROYAL NAVY & GOLD PAYMENT / SALARY SLIP (DUAL LOGO) */
              <div className="rounded-3xl bg-white shadow-[0_24px_60px_-20px_rgba(4,30,66,0.35)] overflow-hidden border-2 border-[#D49B27]/70">
                <div className="bg-gradient-to-r from-[#041E42] via-[#0A2E66] to-[#041E42] text-white p-6 sm:p-8 border-b-4 border-[#D49B27]">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <BrandLogo dark subtitle="AUREVIA HEALTH • Verified Ledger" />
                    <div className="flex items-center gap-3 rounded-2xl bg-white/10 backdrop-blur-md border border-[#D49B27]/50 px-4 py-2">
                      <div className="text-right">
                        <div className="text-xs font-extrabold text-[#F3D37A]">{config.partnerName}</div>
                        <div className="text-[10px] text-slate-200">Franchise / Doctor / Clinic Partner • {config.partnerCity}</div>
                        <div className="text-[9px] font-mono text-slate-300">{config.partnerCode}</div>
                      </div>
                      <PartnerLogoBadge config={config} size="sm" />
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full bg-[#D49B27] text-navy px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-widest">
                        {tpl.badge} • v{templateVersion}.0
                      </span>
                      <h2 className="mt-2 text-2xl font-extrabold text-white">{tpl.defaultTitle}</h2>
                    </div>
                    <div className="text-right text-xs font-mono text-[#F3D37A]">
                      <div>Slip Ref: {empCode}</div>
                      <div className="text-slate-300">Date: {new Date().toISOString().slice(0, 10)}</div>
                    </div>
                  </div>
                </div>

                <div className="p-6 sm:p-8 space-y-5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-slate-50 border border-slate-200 p-4">
                    <div>
                      <div className="text-[10px] font-extrabold uppercase text-slate-500">Payee / Recipient</div>
                      <div className="text-sm font-extrabold text-navy mt-0.5">{recipientName}</div>
                      <div className="text-slate-600">{recipientRole}</div>
                    </div>
                    <div className="sm:text-right">
                      <div className="text-[10px] font-extrabold uppercase text-slate-500">Issuing Partner &amp; Licence</div>
                      <div className="font-bold text-navy mt-0.5">{config.partnerLegalName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{config.partnerLicenceRef}</div>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-slate-200">
                    <table className="w-full text-left">
                      <thead className="bg-navy text-[#F3D37A] text-[10px] uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-2.5">Line Item / Description</th>
                          <th className="px-4 py-2.5 text-right">Amount (INR)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-navy">
                        {tpl.id === "salary-slip" ? (
                          <>
                            <tr>
                              <td className="px-4 py-2 font-semibold">Basic Pay (50% of Gross)</td>
                              <td className="px-4 py-2 text-right font-mono font-bold">₹{salaryCalc.basic.toLocaleString("en-IN")}.00</td>
                            </tr>
                            <tr>
                              <td className="px-4 py-2 font-semibold">House Rent Allowance — HRA (25%)</td>
                              <td className="px-4 py-2 text-right font-mono font-bold">₹{salaryCalc.hra.toLocaleString("en-IN")}.00</td>
                            </tr>
                            <tr>
                              <td className="px-4 py-2 font-semibold">Non-Clinical SLA / Special Allowance (25%)</td>
                              <td className="px-4 py-2 text-right font-mono font-bold">₹{salaryCalc.allowance.toLocaleString("en-IN")}.00</td>
                            </tr>
                            <tr className="bg-rose-50/50 text-rose-900">
                              <td className="px-4 py-2 font-semibold">Statutory Deductions (PF ₹{salaryCalc.pf} + ESIC ₹{salaryCalc.esic} + PT ₹{salaryCalc.profTax})</td>
                              <td className="px-4 py-2 text-right font-mono font-bold">- ₹{salaryCalc.totalDeductions.toLocaleString("en-IN")}.00</td>
                            </tr>
                            <tr className="bg-gold-soft font-extrabold text-sm">
                              <td className="px-4 py-3">Net In-Hand Salary (Annual CTC: ₹{salaryCalc.annualCtc.toLocaleString("en-IN")})</td>
                              <td className="px-4 py-3 text-right font-mono text-navy">₹{salaryCalc.netInHand.toLocaleString("en-IN")}.00</td>
                            </tr>
                          </>
                        ) : (
                          <>
                            <tr>
                              <td className="px-4 py-2.5 font-semibold">Base Consultation / Platform / Service Fee ({paymentMode})</td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold">₹{paymentBaseInr.toLocaleString("en-IN")}.00</td>
                            </tr>
                            <tr>
                              <td className="px-4 py-2.5 font-semibold">CGST + SGST (18% Statutory Tax)</td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold">₹{receiptCalc.gst.toLocaleString("en-IN")}.00</td>
                            </tr>
                            <tr className="bg-emerald-light/40">
                              <td className="px-4 py-2.5 font-semibold text-emerald-brand">AUREVIA CareShield Company Subsidy ({careShieldPct}%)</td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-brand">- ₹{receiptCalc.subsidy.toLocaleString("en-IN")}.00</td>
                            </tr>
                            <tr className="bg-gold-soft font-extrabold text-sm">
                              <td className="px-4 py-3">Net Settled / Paid Total ({paymentMode})</td>
                              <td className="px-4 py-3 text-right font-mono text-navy">₹{receiptCalc.netPaid.toLocaleString("en-IN")}.00</td>
                            </tr>
                          </>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed">{lang === "hi" ? tpl.defaultBodyHi : tpl.defaultBodyEn}</p>

                  <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-[10px] font-extrabold uppercase text-emerald-brand">Payment Status: VERIFIED &amp; SETTLED</div>
                      <div className="text-xs font-bold text-navy">{signatory} • {config.partnerName}</div>
                      <div className="text-[10px] text-slate-400">{extraLine}</div>
                    </div>
                    <img
                      src={`/api/v1/qr?data=${encodeURIComponent(`SLIP:${empCode}|PARTNER:${config.partnerCode}|TPL:${tpl.id}`)}`}
                      alt="Payment Slip QR"
                      className="h-20 w-20 rounded-xl border-2 border-[#D49B27]/60 p-1 bg-white shadow"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* 3D LETTER & GOLD-FRAMED CERTIFICATE (DUAL LOGO) */
              <div className={`rounded-3xl bg-white shadow-[0_24px_60px_-20px_rgba(4,30,66,0.30)] overflow-hidden ${tpl.kind === "CERTIFICATE" ? "border-4 border-[#D49B27]" : "border-2 border-[#D49B27]/40"}`}>
                <div
                  className="h-3"
                  style={{
                    background: `linear-gradient(90deg, #041E42, #D49B27, #127A4B)`,
                  }}
                />
                <div className="p-8 sm:p-10 space-y-6 bg-gradient-to-b from-white via-[#F8FAFF]/40 to-[#FFF9E8]/30">
                  {/* DUAL-LOGO OFFICIAL HEADER: COMPANY + FRANCHISE/DOCTOR/HOSPITAL/CLINIC */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#D49B27]/30 pb-5">
                    <BrandLogo subtitle="Company: AUREVIA HEALTH" />
                    <div className="flex items-center gap-3 rounded-2xl border border-[#D49B27]/40 bg-white/95 px-3.5 py-2 shadow-sm">
                      <div className="text-right">
                        <div className="text-sm font-extrabold text-navy">{config.partnerName}</div>
                        <div className="text-[10px] font-bold text-emerald-brand uppercase">Franchise / Doctor / Clinic • {config.partnerCity}</div>
                        <div className="text-[9px] font-mono text-slate-500">Code: {config.partnerCode}</div>
                      </div>
                      <PartnerLogoBadge config={config} size="md" />
                    </div>
                  </div>

                  {/* Body */}
                  <div className={tpl.kind === "CERTIFICATE" ? "text-center py-4 space-y-4" : "space-y-4"}>
                    <div className="inline-flex items-center gap-2 rounded-full bg-navy text-[#F3D37A] px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em]">
                      {tpl.kind === "CERTIFICATE" ? "★ AUREVIA HEALTH NETWORK • OFFICIAL CERTIFICATE ★" : `Ref: ${empCode} • Date: ${new Date().toISOString().slice(0, 10)}`}
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-navy">{tpl.defaultTitle}</h2>
                    {tpl.kind === "CERTIFICATE" && (
                      <div className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-[#041E42] via-[#127A4B] to-[#C48C19] bg-clip-text text-transparent">
                        {recipientName}
                      </div>
                    )}
                    {tpl.kind === "LETTER" && (
                      <div className="text-sm font-bold text-navy">
                        To: {recipientName} — <span className="text-emerald-brand">{recipientRole}</span>
                      </div>
                    )}
                    <p className="text-sm text-slate-700 leading-relaxed max-w-2xl mx-auto">
                      {lang === "hi" ? tpl.defaultBodyHi : tpl.defaultBodyEn}
                    </p>
                    {(tpl.id === "offer-letter" || tpl.id === "appointment-letter" || tpl.id === "pharmacist-engagement") && (
                      <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 bg-white/90 p-4 text-left text-xs space-y-2 shadow-sm">
                        <div className="font-extrabold text-navy uppercase tracking-wider text-[10px]">
                          Structured Compensation &amp; Statutory Rules (Monthly Gross: ₹{monthlyGrossInr.toLocaleString("en-IN")})
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                          <div className="rounded-lg bg-slate-50 p-2"><strong>Basic (50%):</strong> ₹{salaryCalc.basic.toLocaleString("en-IN")}</div>
                          <div className="rounded-lg bg-slate-50 p-2"><strong>HRA (25%):</strong> ₹{salaryCalc.hra.toLocaleString("en-IN")}</div>
                          <div className="rounded-lg bg-slate-50 p-2"><strong>Allowance:</strong> ₹{salaryCalc.allowance.toLocaleString("en-IN")}</div>
                          <div className="rounded-lg bg-emerald-light p-2 text-emerald-brand"><strong>Net Take-Home:</strong> ₹{salaryCalc.netInHand.toLocaleString("en-IN")}</div>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Deductions: PF ₹{salaryCalc.pf} + ESIC ₹{salaryCalc.esic} + PT ₹{salaryCalc.profTax}. Annual CTC: ₹{salaryCalc.annualCtc.toLocaleString("en-IN")}. Zero NMC 6.4 clinical kickbacks.
                        </div>
                      </div>
                    )}
                    <div className="inline-block rounded-xl bg-gold-soft border border-[#D49B27]/50 px-4 py-2 text-xs font-extrabold text-navy shadow-sm">
                      {extraLine} • Valid Until: {validUntil}
                    </div>
                  </div>

                  {/* Footer + Gold Seal + QR + Signatures */}
                  <div className="pt-6 border-t border-[#D49B27]/30 flex flex-wrap items-end justify-between gap-6">
                    <div className="space-y-1">
                      <div className="h-0.5 w-44 bg-navy/50" />
                      <div className="text-xs font-extrabold text-navy">{signatory}</div>
                      <div className="text-[10px] text-slate-500">AUREVIA HEALTH HQ &amp; {config.partnerName}</div>
                    </div>
                    <div className="hidden sm:flex h-16 w-16 rounded-full border-2 border-[#D49B27] bg-gradient-to-br from-[#FFF9E8] to-[#F3D37A] items-center justify-center text-center shadow-md">
                      <span className="text-[8px] font-extrabold uppercase leading-tight text-navy px-1">Dual-Logo Verified Seal</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right text-[9px] text-slate-400 max-w-[180px]">
                        Company-issued internal document. NOT a government licence, degree, or statutory registration.
                      </div>
                      <img
                        src={`/api/v1/qr?data=${encodeURIComponent(`DOC:${empCode}|PARTNER:${config.partnerCode}|TPL:${tpl.id}`)}`}
                        alt="Verification QR"
                        className="h-20 w-20 rounded-xl border-2 border-[#D49B27]/60 p-1 bg-white shadow"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="no-print flex flex-wrap justify-between items-center gap-2 text-xs text-slate-500">
              <span>Tip: Click <strong>Print / Save PDF</strong> to export crisp 3D Dual-Logo A4 / Payment Slip / ID / Card PDFs.</span>
              <div className="flex flex-wrap gap-2">
                <Link href="/training-kit" className="btn-gold py-1.5 px-3 text-[11px]">
                  Training Kit &amp; 8-Slide PPT
                </Link>
                <Link href="/merchandise" className="btn-secondary py-1.5 px-3 text-[11px]">
                  Branding &amp; Merchandise Kit
                </Link>
                <Link href="/brand-studio" className="btn-secondary py-1.5 px-3 text-[11px]">
                  <Download className="h-3 w-3" /> T-Shirts &amp; Banners
                </Link>
                <Link href="/compliance" className="btn-navy py-1.5 px-3 text-[11px]">
                  Issue Persistent QR Record
                </Link>
              </div>
            </div>

            {/* End-to-End Rules, Required Documents & Workflow Reference */}
            <div className="no-print glass-3d p-5 space-y-4 text-xs">
              <div className="font-extrabold text-navy text-sm">End-to-End Rules, Required Onboarding Documents &amp; Approval Workflow</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5">
                  <div className="font-extrabold text-emerald-brand">1. Required Documents Checklist</div>
                  <ul className="list-disc pl-4 text-[11px] text-slate-600 space-y-1">
                    <li><strong>Doctor:</strong> NMC / State Medical Council Reg, Degree, Indemnity</li>
                    <li><strong>Pharmacist:</strong> Active State Pharmacy Council Reg + Form 20/21</li>
                    <li><strong>Rider / Staff:</strong> Aadhaar/PAN, Driving Licence, Police Verification</li>
                    <li><strong>Franchise:</strong> Drug Licence, GST, CEA, Fire/BMW NOC &amp; Bank</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5">
                  <div className="font-extrabold text-navy">2. Maker-Checker Workflow</div>
                  <ul className="list-disc pl-4 text-[11px] text-slate-600 space-y-1">
                    <li><strong>Step 1:</strong> Draft with Dual-Logo &amp; Salary/Fee Structure</li>
                    <li><strong>Step 2:</strong> Legal / Admin Review &amp; Approval</li>
                    <li><strong>Step 3:</strong> Issue QR Token (`/verify/[token]`)</li>
                    <li><strong>Step 4:</strong> Print PDF / Activate Role Access</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5">
                  <div className="font-extrabold text-gold-dark">3. Statutory Rules &amp; Compliance</div>
                  <ul className="list-disc pl-4 text-[11px] text-slate-600 space-y-1">
                    <li>Drugs Rules 1945 (Schedule H/H1/X R.Ph Gate)</li>
                    <li>NMC Clause 6.4 (Zero Physician Referral Kickbacks)</li>
                    <li>DPDP Act 2023/2025 (Consent &amp; Vault Encryption)</li>
                    <li>PF / ESIC / PT &amp; 18% GST Transparent Ledger</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
