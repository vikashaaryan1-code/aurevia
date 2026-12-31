/**
 * Honest Reference Dataset — 34 Global & Indian HMS/EMR/Clinic Platforms
 * Source: User-provided market comparison list + public positioning (Dec 2026).
 *
 * All competitor prices, ratings, and trial details are INDICATIVE REFERENCE FIGURES
 * supplied for product benchmarking only — verify directly on each vendor's official site.
 * Zero trademarks, private screens, or proprietary code are copied.
 */

export interface HmsBenchmarkItem {
  rank: number;
  name: string;
  vendor: string;
  ratingLabel: string;
  startingPriceInr: number;
  startingPriceLabel: string;
  trialLabel: string;
  indiaAvailable: boolean;
  focusTag: string;
  standoutPattern: string;
}

export const HMS_34_BENCHMARKS: HmsBenchmarkItem[] = [
  { rank: 1, name: "MEDITECH", vendor: "Medical Information Technology Inc", ratingLabel: "4.5/5", startingPriceInr: 8500, startingPriceLabel: "₹8,500", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Enterprise EHR", standoutPattern: "Longitudinal EHR workflows & clinical order sets" },
  { rank: 2, name: "Cerner", vendor: "Oracle Health / Cerner", ratingLabel: "4.5/5", startingPriceInr: 9500, startingPriceLabel: "₹9,500", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Enterprise HIS", standoutPattern: "Multi-facility interoperability & ICU telemetry" },
  { rank: 3, name: "Insta HMS", vendor: "Practo Insta Healthcare", ratingLabel: "Pending", startingPriceInr: 4500, startingPriceLabel: "₹4,500", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Cloud HMS", standoutPattern: "OPD/IPD billing, multi-location sync & permissions" },
  { rank: 4, name: "PathoGold", vendor: "Birlamedisoft PathoGold", ratingLabel: "4.5/5", startingPriceInr: 2500, startingPriceLabel: "₹2,500", trialLabel: "14 Days", indiaAvailable: true, focusTag: "LIS + Pharmacy", standoutPattern: "Diagnostic lab barcodes, QC & pharmacy integration" },
  { rank: 5, name: "Sanjeevani HMS", vendor: "Sanjeevani Ayurvedic HMS", ratingLabel: "4.7/5", startingPriceInr: 2800, startingPriceLabel: "₹2,800", trialLabel: "14 Days", indiaAvailable: true, focusTag: "AYUSH / Ayurveda", standoutPattern: "NCISM/CCIM-aligned Ayurvedic patient & panchakarma records" },
  { rank: 6, name: "TatvaCare", vendor: "TatvaCare (TatvaPractice)", ratingLabel: "Pending", startingPriceInr: 2699, startingPriceLabel: "₹2,699", trialLabel: "14 Days", indiaAvailable: true, focusTag: "AI EMR + ABDM", standoutPattern: "AI voice/OCR draft scribing & ABDM readiness" },
  { rank: 7, name: "MyOPD ZIP", vendor: "Catalyze Systems Pvt Ltd", ratingLabel: "Pending", startingPriceInr: 2999, startingPriceLabel: "₹2,999", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Clinic Suite", standoutPattern: "Fast OPD prescribing & cross-platform sync" },
  { rank: 8, name: "DocPulse HMS", vendor: "DocPulse Technologies", ratingLabel: "4.8/5", startingPriceInr: 2999, startingPriceLabel: "₹2,999", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Multi-Clinic HMS", standoutPattern: "Appointment queues, lab, pharmacy & billing" },
  { rank: 9, name: "DoctorsApp EMR", vendor: "DoctorsApp HealthTech Pvt Ltd", ratingLabel: "Pending", startingPriceInr: 3499, startingPriceLabel: "₹3,499", trialLabel: "14 Days", indiaAvailable: true, focusTag: "ABDM HMIS", standoutPattern: "ABDM consent-led record exchange workflows" },
  { rank: 10, name: "Suvarna Technosoft", vendor: "Suvarna Technosoft Pvt. Ltd.", ratingLabel: "4.5/5", startingPriceInr: 5200, startingPriceLabel: "₹5,200", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Hospital HIMS", standoutPattern: "Full hospital compliance & corporate billing" },
  { rank: 11, name: "Akhil Miracle HMS", vendor: "Akhil Systems Pvt Ltd", ratingLabel: "Pending", startingPriceInr: 4400, startingPriceLabel: "₹4,400", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Hospital HMS", standoutPattern: "Hospital admin, ADT & departmental workflows" },
  { rank: 12, name: "MediXcel Hospital", vendor: "Plus91 Technologies", ratingLabel: "4.5/5", startingPriceInr: 4200, startingPriceLabel: "₹4,200", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Cloud Hospital", standoutPattern: "Integrated EMR, nursing & insurance claims" },
  { rank: 13, name: "Remedi HMS", vendor: "Remedi Electronic Medical Systems", ratingLabel: "Pending", startingPriceInr: 3999, startingPriceLabel: "₹3,999", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Hospital HMS", standoutPattern: "Automated clinical & billing documentation" },
  { rank: 14, name: "Medibest HMIS", vendor: "Gajdhan Techskills LLP", ratingLabel: "4.2/5", startingPriceInr: 6000, startingPriceLabel: "₹6,000", trialLabel: "No trial", indiaAvailable: true, focusTag: "ABDM + PACS", standoutPattern: "Unified OPD/IPD, lab, pharmacy & PACS imaging" },
  { rank: 15, name: "KareXpert", vendor: "KareXpert Technologies", ratingLabel: "4.6/5", startingPriceInr: 20000, startingPriceLabel: "₹20,000", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Cloud HIMS + ICU", standoutPattern: "LIMS, RIS/PACS, telemed & central ICU monitoring" },
  { rank: 16, name: "Healcard HMIS", vendor: "Medionce Solutions Pvt Ltd", ratingLabel: "Pending", startingPriceInr: 3499, startingPriceLabel: "₹3,499", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Doctor HMIS", standoutPattern: "Doctor EMR & patient health card linking" },
  { rank: 17, name: "EQUILYM HMIS", vendor: "EQUILYM Technologies Pvt Ltd", ratingLabel: "Pending", startingPriceInr: 3299, startingPriceLabel: "₹3,299", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Doctor Suite", standoutPattern: "Digital practice workflows & analytics" },
  { rank: 18, name: "Attune HIMS", vendor: "Attune Technologies", ratingLabel: "4.6/5", startingPriceInr: 5500, startingPriceLabel: "₹5,500", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Multi-Site HIMS", standoutPattern: "Multi-location OPD/IPD/LIS/RIS/Pharmacy chain" },
  { rank: 19, name: "CliniqWise", vendor: "Tridev Technologies", ratingLabel: "Pending", startingPriceInr: 10000, startingPriceLabel: "₹10,000", trialLabel: "No trial", indiaAvailable: true, focusTag: "ABDM + NHCX 2.0", standoutPattern: "Native ABDM M1–M3 & NHCX 2.0 cashless claims" },
  { rank: 20, name: "Epic", vendor: "Epic Systems", ratingLabel: "4.3/5", startingPriceInr: 500000, startingPriceLabel: "₹5,00,000", trialLabel: "No trial", indiaAvailable: false, focusTag: "US/EU EHR", standoutPattern: "Large hospital EHR standard (Not sold in India)" },
  { rank: 21, name: "Qmarksoft HMS", vendor: "Qmarksoft Solutions", ratingLabel: "4.8/5", startingPriceInr: 2500, startingPriceLabel: "₹2,500", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Hospital HMS", standoutPattern: "Budget-friendly multi-user HMS automation" },
  { rank: 22, name: "Dedalus HIS", vendor: "Dedalus Global Healthcare", ratingLabel: "Pending", startingPriceInr: 8200, startingPriceLabel: "₹8,200", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Global HIS", standoutPattern: "International hospital & diagnostics suite" },
  { rank: 23, name: "Mednet HMS", vendor: "Mednet Healthcare Systems", ratingLabel: "4.5/5", startingPriceInr: 3400, startingPriceLabel: "₹3,400", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Hospital HMS", standoutPattern: "Configurable permissions & hospital billing" },
  { rank: 24, name: "TrioTree Tech", vendor: "TrioTree Technologies Pvt Ltd", ratingLabel: "Pending", startingPriceInr: 7999, startingPriceLabel: "₹7,999", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Enterprise HIS", standoutPattern: "End-to-end hospital ERP & nursing modules" },
  { rank: 25, name: "Clinic-eOpd", vendor: "KeyStroke Developers", ratingLabel: "Pending", startingPriceInr: 1999, startingPriceLabel: "₹1,999", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Live OPD Queue", standoutPattern: "Real-time waiting-room token & queue flow" },
  { rank: 26, name: "NextGen Healthcare", vendor: "NextGen Healthcare", ratingLabel: "4.2/5", startingPriceInr: 33200, startingPriceLabel: "₹33,200", trialLabel: "No trial", indiaAvailable: false, focusTag: "US HIPAA EHR", standoutPattern: "US ambulatory EHR (Not sold in India)" },
  { rank: 27, name: "MocDoc Hospital", vendor: "MocDoc Healthcare Solutions", ratingLabel: "4.8/5", startingPriceInr: 3800, startingPriceLabel: "₹3,800", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Cloud HMS + LIMS", standoutPattern: "Modular HMS, pharmacy, lab, clinic & telemed" },
  { rank: 28, name: "CareCloud", vendor: "CareCloud Inc", ratingLabel: "4.5/5", startingPriceInr: 5800, startingPriceLabel: "₹5,800", trialLabel: "14 Days", indiaAvailable: true, focusTag: "RCM + EHR", standoutPattern: "Revenue cycle management & digital intake" },
  { rank: 29, name: "SoftClinic GenX", vendor: "JVS Group", ratingLabel: "4.4/5", startingPriceInr: 3500, startingPriceLabel: "₹3,500", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Clinic + HMS", standoutPattern: "Established Indian clinic & hospital suite" },
  { rank: 30, name: "Medinous", vendor: "BlueTree Systems Pvt Ltd", ratingLabel: "Pending", startingPriceInr: 9999, startingPriceLabel: "₹9,999", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Hospital HIS", standoutPattern: "Multi-specialty enterprise HIS & inventory" },
  { rank: 31, name: "Medixcel Clinic", vendor: "Plus91 Tech Clinic Suite", ratingLabel: "4.6/5", startingPriceInr: 1999, startingPriceLabel: "₹1,999", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Clinic EMR", standoutPattern: "Lightweight outpatient EMR & follow-ups" },
  { rank: 32, name: "Simplex HIMES", vendor: "Simplex Technologies Pvt Ltd", ratingLabel: "4.5/5", startingPriceInr: 4999, startingPriceLabel: "₹4,999", trialLabel: "14 Days", indiaAvailable: true, focusTag: "HIMES Suite", standoutPattern: "Hospital admin, EMR & analytics" },
  { rank: 33, name: "Altera Digital Health", vendor: "Altera Digital Health Inc", ratingLabel: "4.5/5", startingPriceInr: 7800, startingPriceLabel: "₹7,800", trialLabel: "14 Days", indiaAvailable: true, focusTag: "Global EHR", standoutPattern: "Large-scale clinical interoperability" },
  { rank: 34, name: "AUREVIA HEALTH v7.0", vendor: "Akul Dravin Digitify Solutions", ratingLabel: "Pilot", startingPriceInr: 999, startingPriceLabel: "₹999", trialLabel: "Demo Live", indiaAvailable: true, focusTag: "AI + Robotics OS", standoutPattern: "Unified HMS + Pharmacy + 10-Min + Dual-Logo + Robotics + NMC 6.4" },
];

export const ABDM_MILESTONES = [
  { id: "M1", title: "ABDM Milestone 1 — ABHA Creation & Verification", status: "READY_FOR_SANDBOX", desc: "Consent-led patient health ID capture & Aadhaar/mobile linking flow (requires official ABDM sandbox onboarding before live claim)." },
  { id: "M2", title: "ABDM Milestone 2 — HIP Care Context Linking", status: "ARCHITECTURE_READY", desc: "FHIR R4 prescription, discharge summary, and diagnostic report care-context packaging." },
  { id: "M3", title: "ABDM Milestone 3 — HIU Consent-Led Record Fetch", status: "ARCHITECTURE_READY", desc: "Time-bound, revocable consent artefacts before displaying external records to verified RMPs." },
  { id: "NHCX", title: "NHCX 2.0 — Cashless Insurance Pre-Auth & Claims", status: "WORKFLOW_READY", desc: "Async FHIR R4 ClaimBundle flow (POST /v1/claim/submit → 202 Accepted → POST /v1/claim/on_submit callback with JWE encryption) for TPA/insurer pre-authorisation." },
];

export const RIS_PACS_QUEUE = [
  { studyId: "RAD-2026-401", modality: "CT-CHEST", patientMask: "Patient #401", ward: "ICU-01", priority: "STAT", status: "REPORTING" },
  { studyId: "RAD-2026-402", modality: "MRI-BRAIN", patientMask: "Patient #214", ward: "OPD", priority: "HIGH", status: "ACQUIRED" },
  { studyId: "RAD-2026-403", modality: "XRAY-ORTHO", patientMask: "Patient #108", ward: "GEN-102", priority: "ROUTINE", status: "SIGNED_OFF" },
  { studyId: "RAD-2026-404", modality: "USG-ABD", patientMask: "Patient #509", ward: "EMR-01", priority: "HIGH", status: "SCHEDULED" },
];

export const OT_AND_BLOOD_BANK = [
  { code: "OT-01", name: "Modular OT 01 (Ortho)", status: "IN_SURGERY", note: "Airflow & HEPA nominal" },
  { code: "OT-02", name: "Modular OT 02 (General)", status: "CLEANING_UVC", note: "LumenShield UV-C cycle scheduled" },
  { code: "BB-OPOS", name: "Blood Bank — O+ Whole Blood", status: "AVAILABLE", note: "14 units • 2–6°C verified" },
  { code: "BB-ONEG", name: "Blood Bank — O− Packed Cells", status: "WARNING", note: "3 units • Low reserve alert" },
  { code: "BB-ABPOS", name: "Blood Bank — AB+ Plasma", status: "AVAILABLE", note: "9 units • Cross-match ready" },
];

export const AYUSH_CARE_MODULES = [
  { title: "Prakriti & Dosha Intake Card", desc: "Vata / Pitta / Kapha structured baseline notes with NAMASTE / ICD-11 morbidity codes aligned with NCISM (formerly CCIM) standards." },
  { title: "Panchakarma Therapy Scheduler", desc: "Multi-day room, therapist, herbal oil inventory & follow-up session tracking." },
  { title: "Classical Formulations Catalogue", desc: "Churna, Vati, Asava, Arishta, Taila batch/expiry & FSSAI/AYUSH licence tags." },
  { title: "Integrative Safety Check", desc: "Reminder banner prompting clinicians to review herb–drug interactions with modern prescriptions." },
];

export const MARKETING_CAMPAIGN_TEMPLATES = [
  {
    id: "mk-robotics",
    channel: "LinkedIn / Enterprise Ad",
    title: "Next-Gen Pharmacy & Hospital Robotics",
    banner: "/images/hero-aurevia-robotics.jpg",
    copyEn: "Upgrade your pharmacy or hospital with AUREVIA HEALTH v7.0 — uniting HMS/EMR, FEFO pharmacy billing, 10-min dispatch & human-supervised AS/RS + AMR robotics. Book a live demo today. T&C apply.",
    copyHi: "अपनी फ़ार्मेसी या हॉस्पिटल को AUREVIA HEALTH v7.0 से अपग्रेड करें — HMS/EMR, GST बिलिंग, 10-मिनट डिलीवरी और सुरक्षित रोबोटिक्स कंट्रोल एक ही प्लेटफ़ॉर्म पर। नियम व शर्तें लागू।",
    tag: "Brand Promo",
  },
  {
    id: "mk-clinic",
    channel: "WhatsApp / Instagram Post",
    title: "Stop Clinic No-Shows with Smart Token TV",
    banner: "/images/banner-smart-clinic.jpg",
    copyEn: "Running a busy clinic? Give patients instant slot booking, live waiting-room token updates, digital parchi on WhatsApp, and automated follow-up reminders. Zero clutter, built for Indian OPDs. T&C apply.",
    copyHi: "अब मरीज़ों का इंतज़ार और नो-शो कम करें! ऑनलाइन अपॉइंटमेंट, लाइव टोकन टीवी और डिजिटल पर्ची सीधे WhatsApp पर। आज ही डेमो बुक करें। नियम व शर्तें लागू।",
    tag: "Clinic Growth",
  },
  {
    id: "mk-hms",
    channel: "Hospital Executive Deck / Ad",
    title: "Unified HMS, ABDM Readiness & NHCX Claims",
    banner: "/images/banner-hospital-amr.jpg",
    copyEn: "One platform for OPD, IPD, ICU beds, LIS lab, RIS/PACS imaging, OT scheduling, blood bank, and NHCX 2.0 cashless claim workflows — with full audit trails and Dual-Logo branding. T&C apply.",
    copyHi: "OPD, IPD, ICU बेड, लैब, रेडियोलॉजी, OT और कैशलेस क्लेम वर्कफ़्लो अब एक ही सुरक्षित हॉस्पिटल सिस्टम में। ड्यूल-लोगो ब्रांडिंग सहित। नियम व शर्तें लागू।",
    tag: "Hospital HMS",
  },
  {
    id: "mk-franchise",
    channel: "Franchise Partner Campaign",
    title: "Launch Your Co-Branded Healthcare Network",
    banner: "/images/banner-franchise-cobrand.jpg",
    copyEn: "Partner with AUREVIA HEALTH and keep your own legal brand identity. Get Dual-Logo headers, 16-template Document/ID/Card Studio, monthly plan auto-renewals & transparent fixed fees (no hidden commissions). Subject to eligibility & T&C.",
    copyHi: "AUREVIA HEALTH से जुड़ें और अपनी खुद की ब्रांड पहचान बनाए रखें — ड्यूल-लोगो हेडर, 16 टेम्पलेट डॉक्यूमेंट स्टूडियो और पारदर्शी प्लान। पात्रता व शर्तें लागू।",
    tag: "Franchise B2B",
  },
  {
    id: "mk-ayush",
    channel: "Instagram / Local Print Flyer",
    title: "Modern Ayurveda & Integrative Wellness",
    banner: "/images/banner-ayush-wellness.jpg",
    copyEn: "Explore trusted wellness, classical Ayurvedic formulations, and modern diagnostic care under one roof. Always consult a qualified practitioner for personalised advice. Subject to availability; T&C apply.",
    copyHi: "विश्वसनीय आयुर्वेदिक व आधुनिक वेलनेस उत्पाद एक ही छत के नीचे। व्यक्तिगत सलाह हेतु योग्य चिकित्सक से परामर्श लें। उपलब्धता व शर्तें लागू।",
    tag: "AYUSH & Wellness",
  },
  {
    id: "mk-abdm",
    channel: "Doctor & Diagnostics Outreach",
    title: "AI-Assisted Ambient Voice & Smart Diagnostics",
    banner: "/images/banner-abdm-ai-hms.jpg",
    copyEn: "Save hours on documentation with clinician-reviewed ambient voice drafts, handwriting capture, barcode lab custody, and instant patient report sharing — while clinicians retain 100% control over every diagnosis & prescription. T&C apply.",
    copyHi: "डॉक्टर-समीक्षित एम्बिएंट वॉइस ड्राफ्ट, हैंडराइटिंग कैप्चर, बारकोड लैब ट्रैकिंग और तेज़ रिपोर्ट शेयरिंग के साथ समय बचाएँ — हर क्लिनिकल निर्णय हमेशा डॉक्टर के हाथ में। नियम व शर्तें लागू।",
    tag: "AI EMR & Lab",
  },
  {
    id: "mk-cinematic-brand",
    channel: "Hero / Hoarding / Digital Launch",
    title: "AUREVIA HEALTH — Care Beyond Boundaries",
    banner: "/images/banner-cinematic-marketing.jpg",
    copyEn: "Experience India's boldest connected-care ecosystem: verified doctors, 10-min pharmacy delivery, doorstep Suitcase care, and enterprise Hospital OS — all unified under one trusted Dual-Logo platform. T&C apply.",
    copyHi: "भारत का सबसे शक्तिशाली हेल्थकेयर और रोबोटिक्स प्लेटफॉर्म — वेरिफाइड डॉक्टर, 10-मिनट फ़ार्मेसी डिलीवरी, सूटकेस होमकेयर और हॉस्पिटल OS अब एक साथ। नियम व शर्तें लागू।",
    tag: "Cinematic Brand",
  },
  {
    id: "mk-suitcase-home",
    channel: "WhatsApp / Family Care Campaign",
    title: "Doctor with Diagnostic Suitcase at Your Doorstep",
    banner: "/images/doctor-patient-home-visit.jpg",
    copyEn: "Need a doctor or ECG checkup at home? Book a scheduled AUREVIA Suitcase Care visit for Pediatrics, Senior Care, Diabetes, Physio, or Dental — delivered by credential-verified clinicians. For emergencies call 108/112. T&C apply.",
    copyHi: "घर पर डॉक्टर या ECG जांच चाहिए? AUREVIA सूटकेस केयर से वेरिफाइड डॉक्टर को घर बुलाएँ — पीडियाट्रिक्स, सीनियर केयर, डायबिटीज़ व फिजियो सेवाएँ। आपातकाल में 108/112 कॉल करें। नियम व शर्तें लागू।",
    tag: "Suitcase Homecare",
  },
];
