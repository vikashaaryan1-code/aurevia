import type { BrandKitPreset } from "@/components/CoBrandProvider";

export interface BrandKitPalette {
  preset: BrandKitPreset;
  name: string;
  primary: string;
  dark: string;
  gold: string;
  surface: string;
  usage: string;
}

export const BRAND_COLOR_KITS: BrandKitPalette[] = [
  {
    preset: "AUREVIA_EMERALD",
    name: "AUREVIA Official Royal Navy, Gold & Leaf",
    primary: "#2F8F2F",
    dark: "#03265A",
    gold: "#D49B27",
    surface: "#F8FBFF",
    usage: "Official Master Logo Color Kit — Royal Navy (#03265A), Prestige Gold (#D49B27) & Botanical Leaf Green (#2F8F2F) on Light 3D Glass.",
  },
  {
    preset: "ROYAL_NAVY",
    name: "Royal Hospital Navy & Sapphire",
    primary: "#0F4C81",
    dark: "#041B33",
    gold: "#D4AF37",
    surface: "#F1F5F9",
    usage: "Multi-Specialty Hospitals, Diagnostics & Enterprise HQ Dashboards.",
  },
  {
    preset: "CLINICAL_TEAL",
    name: "Emerald Pharmacy & Dark-Store",
    primary: "#087F68",
    dark: "#062E2B",
    gold: "#C99622",
    surface: "#ECFDF5",
    usage: "Retail Medical Stores, 10-Min Dark-Stores & Cold-Chain Delivery Fleet.",
  },
  {
    preset: "PRESTIGE_GOLD",
    name: "Franchise Prestige & AYUSH Gold",
    primary: "#0D9488",
    dark: "#1E293B",
    gold: "#B88619",
    surface: "#FFFBEB",
    usage: "Franchise Certificates, Partner Signage, AYUSH Wellness & Executive Visiting Cards.",
  },
];

export interface UniformSpec {
  id: string;
  roleTitle: string;
  roleTitleHi: string;
  garment: string;
  primaryColorHex: string;
  accentColorHex: string;
  logoPlacement: string;
  mandatoryGear: string[];
  hygieneRule: string;
}

export const UNIFORM_DRESS_CODES: UniformSpec[] = [
  {
    id: "pharmacist",
    roleTitle: "Registered Pharmacist (R.Ph)",
    roleTitleHi: "पंजीकृत फार्मासिस्ट",
    garment: "Crisp White Clinical Lab Coat over Deep Navy / Teal Formal Shirt",
    primaryColorHex: "#FFFFFF",
    accentColorHex: "#062447",
    logoPlacement: "Left Chest: AUREVIA HEALTH Master Crest • Right Chest: Partner Pharmacy Logo + R.Ph Reg Badge",
    mandatoryGear: ["QR-Verified Company ID Lanyard", "State Pharmacy Council Reg Display", "Barcode Scanner Holster"],
    hygieneRule: "Clean pressed coat daily; closed-toe shoes; sanitise hands before Schedule H/H1/X dispensing.",
  },
  {
    id: "delivery-rider",
    roleTitle: "10-Min & Cold-Chain Delivery Rider",
    roleTitleHi: "डिलीवरी राइडर (कोल्ड-चेन व 10-मिनट)",
    garment: "High-Visibility Clinical Teal & Navy Reflective Polo / Jacket + Branded Cap",
    primaryColorHex: "#0D9488",
    accentColorHex: "#062447",
    logoPlacement: "Front Left: AUREVIA + Partner Dual-Logo • Back: Large Reflective Dual-Logo + 'Verified Care Delivery'",
    mandatoryGear: ["Insulated 2–8°C Delivery Bag (Dual-Logo)", "Tamper-Evident Seal Pouch", "BIS Helmet & QR Rider Badge"],
    hygieneRule: "Never open sealed Rx packets; collect mandatory 4-digit customer OTP before handover.",
  },
  {
    id: "suitcase-clinician",
    roleTitle: "Suitcase Homecare Clinician / Nurse / Physio",
    roleTitleHi: "सूटकेस होमकेयर क्लिनिशियन / नर्स / फिजियो",
    garment: "Antimicrobial Clinical Teal Scrubs (#0D9488) with Navy Trim & Nameplate",
    primaryColorHex: "#0D9488",
    accentColorHex: "#062447",
    logoPlacement: "Left Sleeve: AUREVIA HEALTH • Left Chest: Partner Hospital/Clinic Logo • Hard-Shell Suitcase Top: Dual-Logo",
    mandatoryGear: ["Calibrated Portable Suitcase Kit", "Disposable Gloves, Mask & Shoe Covers", "Mobile EMR Tablet + QR ID"],
    hygieneRule: "Fresh PPE & shoe covers before entering every patient home; sanitise ECG leads/probes after each visit.",
  },
  {
    id: "outlet-staff",
    roleTitle: "Outlet Manager, Cashier & Inventory Staff",
    roleTitleHi: "आउटलेट मैनेजर, कैशियर व इन्वेंटरी स्टाफ",
    garment: "Deep Navy (#062447) Collared Polo / Formal Shirt with Teal Collar Piping",
    primaryColorHex: "#062447",
    accentColorHex: "#0D9488",
    logoPlacement: "Left Chest: AUREVIA × Partner Co-Brand Lockup • Lanyard: Gold/Teal Branded Strap",
    mandatoryGear: ["QR Staff Identity Card", "FEFO Expiry Scanner / POS Terminal", "Visitor & Customer Etiquette Badge"],
    hygieneRule: "Clean counter desk; greet every patient politely; escalate all Rx questions strictly to the on-duty R.Ph.",
  },
  {
    id: "doctor",
    roleTitle: "Doctor & Specialist (OPD / IPD)",
    roleTitleHi: "डॉक्टर व विशेषज्ञ",
    garment: "Tailored White Doctor Apron over Formal Attire",
    primaryColorHex: "#FFFFFF",
    accentColorHex: "#0D9488",
    logoPlacement: "Left Pocket: AUREVIA + Partner Clinic/Hospital Dual-Logo • NMC Registration Badge",
    mandatoryGear: ["Verified NMC ID Badge", "Digital Parchi Tablet / Stethoscope", "Hand Sanitizer Pocket Clip"],
    hygieneRule: "Zero forced pharmacy steering (NMC Clause 6.4); sign every Digital Parchi & AI draft personally.",
  },
  {
    id: "lab-phlebotomist",
    roleTitle: "Diagnostics Phlebotomist & Lab Tech",
    roleTitleHi: "डायग्नोस्टिक्स फ्लेबोटोमिस्ट व लैब टेक",
    garment: "Teal/Slate Protective Lab Coat / Scrubs with Bio-Safety Apron",
    primaryColorHex: "#0F766E",
    accentColorHex: "#1E293B",
    logoPlacement: "Left Chest: AUREVIA Diagnostics + Partner Lab Dual-Logo • Specimen Box: Dual-Logo + Barcode",
    mandatoryGear: ["2–8°C Barcode Specimen Carrier", "Vacutainer & Sharps Disposal Box", "Nitrile Gloves & QR ID"],
    hygieneRule: "Scan patient barcode before draw; never release unverified lab values without Authorised Signatory.",
  },
];

export interface PositionTrainingModule {
  roleKey: string;
  title: string;
  titleHi: string;
  badge: string;
  portalHref: string;
  portalLabel: string;
  summaryEn: string;
  summaryHi: string;
  sopSteps: string[];
  safetyGate: string;
  kpiTarget: string;
}

export const POSITION_TRAINING_KITS: PositionTrainingModule[] = [
  {
    roleKey: "REGISTERED_PHARMACIST",
    title: "Registered Pharmacist (R.Ph)",
    titleHi: "पंजीकृत फार्मासिस्ट",
    badge: "Clinical Gatekeeper",
    portalHref: "/app/prescriptions",
    portalLabel: "Open Rx Review Queue",
    summaryEn: "Master Schedule H/H1/X verification, R.Ph Dual-Key Robot Unlock, FEFO batch checks, and patient counselling.",
    summaryHi: "Schedule H/H1/X पर्ची सत्यापन, रोबोट Dual-Key अनलॉक, FEFO बैच जांच और मरीज़ परामर्श।",
    sopSteps: [
      "Verify active State Pharmacy Council Registration before opening Rx Queue.",
      "Inspect uploaded prescription clarity, doctor NMC details, date & dosage.",
      "Approve/Reject Rx with mandatory reason code; unlock AS/RS Robotics only via Dual-Key.",
      "Verify cold-chain (2–8°C) insulation & counsel patient on exact doctor-prescribed timing.",
    ],
    safetyGate: "Zero dispensing of Schedule H/H1/X without named R.Ph approval & valid Rx.",
    kpiTarget: "< 5 min Rx review SLA • 100% FEFO accuracy • 0 expired dispatches",
  },
  {
    roleKey: "DELIVERY_RIDER",
    title: "Delivery Rider (10-Min & Cold-Chain)",
    titleHi: "डिलीवरी राइडर",
    badge: "Last-Mile Hero",
    portalHref: "/rider",
    portalLabel: "Open Rider App",
    summaryEn: "Tamper-evident sealed pickup, 2–8°C insulated bag handling, masked-number privacy, and OTP Proof of Delivery.",
    summaryHi: "सील पैक पिकअप, कोल्ड-चेन बैग सुरक्षा, मास्क्ड कॉलिंग और अनिवार्य OTP डिलीवरी प्रमाण।",
    sopSteps: [
      "Wear branded Teal/Navy uniform, BIS helmet, and QR Rider ID before shift check-in.",
      "Verify order seal & cold-chain ice-pack temperature before leaving Dark-Store/Outlet.",
      "Use only masked call/WhatsApp links in Rider App — never save patient phone numbers.",
      "Collect 4-digit customer OTP at doorstep and mark Delivered in Rider App.",
    ],
    safetyGate: "Never open medicine seals or hand over orders without verified OTP.",
    kpiTarget: "< 10 min Dark-Store SLA • 99% On-Time OTP POD • Zero seal breaches",
  },
  {
    roleKey: "SUITCASE_HOMECARE",
    title: "Suitcase Homecare Clinician / Nurse",
    titleHi: "सूटकेस होमकेयर टीम",
    badge: "Doorstep Care",
    portalHref: "/suitcase",
    portalLabel: "Open Suitcase Portal",
    summaryEn: "8-specialty portable kit calibration, home visit hygiene protocol, ECG/vitals cloud sync, and 108/112 escalation.",
    summaryHi: "पोर्टेबल किट कैलिब्रेशन, होम विजिट स्वच्छता, ECG/वाइटल्स सिंक और इमरजेंसी 108/112 नियम।",
    sopSteps: [
      "Inspect calibrated ECG, BP cuff, glucometer, and sterile consumables before departure.",
      "Wear Teal Scrubs, Dual-Logo ID, and put on fresh mask & shoe covers at patient door.",
      "Capture vitals/12-lead ECG and upload to doctor review queue immediately.",
      "For chest pain, severe bleeding, or unconsciousness, escalate to 108 / 112 immediately.",
    ],
    safetyGate: "Non-emergency scheduled visits only; never diagnose or prescribe independently.",
    kpiTarget: "On-time arrival within window • 100% kit sterilization log",
  },
  {
    roleKey: "OUTLET_MANAGER",
    title: "Outlet Manager",
    titleHi: "आउटलेट मैनेजर",
    badge: "Store Command",
    portalHref: "/app/dashboard",
    portalLabel: "Open Outlet Dashboard",
    summaryEn: "Daily store open/hours control, GST billing supervision, expiry risk reduction, staff roster & customer recovery.",
    summaryHi: "स्टोर ओपनिंग/टाइमिंग, GST बिलिंग निगरानी, एक्सपायरी नियंत्रण और स्टाफ प्रबंधन।",
    sopSteps: [
      "Verify Drug Licence & Pharmacist presence before toggling Store Open in /app/settings.",
      "Review 30/60/90-day expiring batches daily and initiate supplier returns or FEFO priority.",
      "Monitor POS & online order queues, open support tickets, and rider dispatch SLAs.",
      "Audit daily FinancialLedger totals against Cash/UPI/Razorpay/Soupay settlements.",
    ],
    safetyGate: "Store cannot dispense Rx medicines if Drug Licence or R.Ph duty is inactive.",
    kpiTarget: "< 0.5% expiry loss • > 98% order fulfilment • 100% GST reconciliation",
  },
  {
    roleKey: "CASHIER_POS",
    title: "Cashier / POS Operator",
    titleHi: "कैशियर / POS ऑपरेटर",
    badge: "Counter Billing",
    portalHref: "/app/pos",
    portalLabel: "Open POS Billing",
    summaryEn: "Fast FEFO barcode billing, Party Rate Slabs (Retail/A/B/C/W), 10+1 scheme, UPI QR & GST invoice printing.",
    summaryHi: "FEFO बारकोड बिलिंग, पार्टी रेट स्लैब (A/B/C/W), 10+1 स्कीम, UPI QR और GST इनवॉइस।",
    sopSteps: [
      "Greet patient warmly; scan product barcode to auto-pick earliest-expiry FEFO batch.",
      "Route any Schedule H/H1/X item to the on-duty R.Ph before completing POS sale.",
      "Apply correct Party Rate Slab (Retail/A/B/C/W) and collect payment via Cash/UPI/Card.",
      "Hand over printed GST invoice & verify customer copy matches Dual-Logo branding.",
    ],
    safetyGate: "POS blocks Schedule H/H1/X checkout without R.Ph verification.",
    kpiTarget: "< 45 sec counter checkout • Zero cash variance • 100% GST invoice issuance",
  },
  {
    roleKey: "INVENTORY_MANAGER",
    title: "Inventory & Purchase (GRN) Manager",
    titleHi: "इन्वेंटरी और परचेज़ मैनेजर",
    badge: "Stock & Cold-Chain",
    portalHref: "/app/inventory",
    portalLabel: "Open Batch & Stock",
    summaryEn: "GRN inward verification, batch/expiry entry, 2–8°C cold-chain logging, recall quarantine, and reorder automation.",
    summaryHi: "GRN माल जांच, बैच/एक्सपायरी एंट्री, कोल्ड-चेन लॉगिंग, रिकॉल होल्ड और रीऑर्डर।",
    sopSteps: [
      "Inspect supplier invoice, batch number, MRP, and expiry (> 90 days) during GRN receive.",
      "Immediately log 2–8°C cold-chain products into monitored refrigeration zones.",
      "Quarantine any Batch Recall or damaged stock to RECALL_HOLD / DAMAGE immediately.",
      "Review AI reorder suggestions and raise Purchase Orders before stockout.",
    ],
    safetyGate: "Expired or recalled batches are strictly blocked from sellable transfers & POS.",
    kpiTarget: "100% batch traceability • Zero stockouts on top-50 SKUs",
  },
  {
    roleKey: "DOCTOR",
    title: "Doctor / Specialist",
    titleHi: "डॉक्टर / विशेषज्ञ",
    badge: "Clinical Authority",
    portalHref: "/doctor",
    portalLabel: "Open Doctor Desk",
    summaryEn: "Zero-wait OPD token flow, Digital Parchi (1-0-1), AI voice-draft review, and NMC Clause 6.4 ethics.",
    summaryHi: "जीरो-वेट OPD टोकन, डिजिटल पर्ची (1-0-1), AI ड्राफ्ट समीक्षा और NMC नियम 6.4।",
    sopSteps: [
      "Verify NMC registration & clinic schedule; call next waiting token from Token TV.",
      "Review patient allergies, vitals, and lab history before issuing Digital Parchi.",
      "Personally review and sign any AI-assisted clinical summary or voice-to-parchi draft.",
      "Respect patient's free choice of pharmacy & lab — zero referral kickbacks.",
    ],
    safetyGate: "100% clinician sign-off required; NMC Clause 6.4 anti-kickback strictly enforced.",
    kpiTarget: "Zero wrong-patient Parchi • < 15 min average OPD wait",
  },
  {
    roleKey: "LAB_TECHNICIAN",
    title: "Diagnostics & Lab Specialist",
    titleHi: "डायग्नोस्टिक्स लैब टीम",
    badge: "NABL / Chain of Custody",
    portalHref: "/lab",
    portalLabel: "Open Diagnostics Lab",
    summaryEn: "Barcode sample tracking, home phlebotomy dispatch, analyser QC, and Authorised Signatory report release.",
    summaryHi: "बारकोड सैंपल ट्रैकिंग, होम कलेक्शन, एनालाइजर QC और अधिकृत रिपोर्ट रिलीज़।",
    sopSteps: [
      "Match sample barcode to patient ID & test order before collection or processing.",
      "Maintain 2–8°C transport logs for home-collected & AMR-delivered specimens.",
      "Upload analyser values and flag critical results for pathologist verification.",
      "Release PDF/WhatsApp report ONLY after Authorised Signatory sign-off.",
    ],
    safetyGate: "Unverified lab drafts can never be released to patients.",
    kpiTarget: "100% barcode custody • < 6 hr routine TAT",
  },
  {
    roleKey: "FRANCHISE_OWNER",
    title: "Franchise Owner / Partner",
    titleHi: "फ्रेंचाइज़ी मालिक",
    badge: "Network Owner",
    portalHref: "/franchise",
    portalLabel: "Open Franchise Portal",
    summaryEn: "Dual-Logo branding, shopfront poster rollout, staff uniform compliance, WhatsApp API desk, and auto-renewal.",
    summaryHi: "ड्यूल-लोगो ब्रांडिंग, शॉपफ्रंट पोस्टर, स्टाफ यूनिफॉर्म, WhatsApp API और प्लान रिन्यूअल।",
    sopSteps: [
      "Upload Partner Logo & Brand Color Kit in /documents-studio and print shopfront posters.",
      "Configure dedicated Franchise WhatsApp number & welcome message in /platform/whatsapp.",
      "Ensure every staff member & rider completes Training Kit & wears Dual-Logo uniform.",
      "Monitor T-30/T-15/T-7 plan & licence alerts in /renewals to prevent service interruption.",
    ],
    safetyGate: "Active subscription + verified Drug/CEA licences required for live operations.",
    kpiTarget: "100% staff certified • Active WhatsApp Bot • On-time renewals",
  },
  {
    roleKey: "MARKETING_MANAGER",
    title: "Marketing & Growth Manager",
    titleHi: "मार्केटिंग और ग्रोथ मैनेजर",
    badge: "Ethical Growth",
    portalHref: "/marketing-hub",
    portalLabel: "Open Marketing Hub",
    summaryEn: "Dual-logo poster/WhatsApp campaigns, CRM lead follow-ups, review recovery, and NMC-compliant ad copy.",
    summaryHi: "ड्यूल-लोगो पोस्टर/WhatsApp अभियान, CRM लीड फॉलो-अप और NMC-अनुपालित विज्ञापन।",
    sopSteps: [
      "Use Dual-Logo banners & verified EN/HI copy from /marketing-hub and /documents-studio.",
      "Follow up CRM leads within 15 minutes using deduplicated pipeline stages.",
      "Never publish miracle cure claims, Schedule H/X ads, or guaranteed income promises.",
      "Ensure every sponsored placement carries a clear 'Sponsored' label and Legal approval.",
    ],
    safetyGate: "Zero PHI targeting; zero Schedule H/H1/X advertising; Legal sign-off required.",
    kpiTarget: "> 25% lead-to-demo conversion • 100% policy-compliant creatives",
  },
  {
    roleKey: "HR_SUPERVISOR",
    title: "HR & Workforce Supervisor",
    titleHi: "HR व वर्कफोर्स सुपरवाइजर",
    badge: "People & Docs",
    portalHref: "/app/workforce",
    portalLabel: "Open Workforce & HR",
    summaryEn: "Single-use onboarding links, DMS credential verification, Dual-Logo ID cards, uniform issue & training certs.",
    summaryHi: "सिंगल-यूज़ ऑनबोर्डिंग लिंक, DMS दस्तावेज़ जांच, ड्यूल-लोगो ID कार्ड और ट्रेनिंग सर्टिफिकेट।",
    sopSteps: [
      "Issue 72-hour single-use onboarding link instead of collecting Aadhaar/docs on WhatsApp.",
      "Verify uploaded credentials in /dms and track 90/60/30-day expiry alerts.",
      "Print Dual-Logo Offer/Appointment Letter, ID Card & Uniform Kit from /documents-studio.",
      "Issue Training Completion Certificate once staff passes role SOP checklist.",
    ],
    safetyGate: "Zero PII in URLs; mandatory human review on all DMS uploads.",
    kpiTarget: "100% verified staff IDs • Zero expired staff credentials",
  },
  {
    roleKey: "LEGAL_COMPLIANCE",
    title: "Legal, Compliance & SOC Officer",
    titleHi: "लीगल, अनुपालन व SOC अधिकारी",
    badge: "Governance",
    portalHref: "/compliance",
    portalLabel: "Open Legal & SOC",
    summaryEn: "28+8 State rules, NMC Clause 6.4 firewall, DPDP consent audits, Security Ops Centre & QR document registry.",
    summaryHi: "28+8 राज्य नियम, NMC 6.4 फ़ायरवॉल, DPDP सहमति ऑडिट और SOC सुरक्षा।",
    sopSteps: [
      "Review /platform/security SOC incidents and resolve PROMPT_INJECTION / auth alerts.",
      "Audit Franchise Agreements & Sponsored Placements against NMC Clause 6.4.",
      "Maintain persistent QR verification records without imitating government seals.",
      "Verify immutable Audit Trail & SHA-256 backup manifests regularly.",
    ],
    safetyGate: "Zero replica government seals; strict tenant & DPDP data protection.",
    kpiTarget: "0 unresolved CRITICAL SOC alerts • 100% audit trail integrity",
  },
];
