/**
 * Structured Data (JSON-LD) builders for SEO, Google Rich Results & AEO/GEO Answer Engines.
 */

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://aurevia.akuldravin.com").replace(/\/$/, "");

export function buildGlobalJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "AUREVIA HEALTH",
      alternateName: "AUREVIA HEALTH AI + Robotics Operating System",
      url: BASE_URL,
      description:
        "Multi-tenant Healthcare, Pharmacy, Clinic, Hospital HMS/EMR, Diagnostics LIS/RIS/PACS, Suitcase Care, 10-Min Dark-Store, Franchise Co-Branding & Medical Robotics OS.",
      potentialAction: {
        "@type": "SearchAction",
        target: `${BASE_URL}/store/makkah-pharmacy?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalOrganization",
      name: "AUREVIA HEALTH — Akul Dravin Digitify Solutions",
      url: BASE_URL,
      email: "info@aurevia.akuldravin.com",
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "contact@aurevia.akuldravin.com",
        areaServed: "IN",
        availableLanguage: ["English", "Hindi"],
      },
      slogan: "Care Beyond Boundaries.",
      areaServed: "IN",
      medicalSpecialty: [
        "Pharmacy",
        "PrimaryCare",
        "DiagnosticLab",
        "Cardiology",
        "Pediatrics",
        "Physiotherapy",
        "Dentistry",
        "Ayurvedic",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "AUREVIA HEALTH OS v7.0",
      applicationCategory: "HealthApplication",
      operatingSystem: "Web, PWA, Android/iOS Browser",
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "INR",
        lowPrice: "999",
        highPrice: "49999",
        offerCount: "6",
      },
      featureList: [
        "AUREVIA Nexus Robotics OS (AS/RS, AMR, UV-C, Cold-Chain)",
        "Hospital HMS/EMR with ABDM M1-M3 & NHCX 2.0 Readiness",
        "Smart Clinic OS, Live Token TV & 7 AI Agents",
        "Pharmacy Pro Wholesale A/B/C/W, 10+1 Schemes & GSTR-1/3B JSON",
        "Dual-Logo Co-Branding & 16-Template Document/ID/Card Studio",
        "Monthly SaaS Plans with Automated T-30/T-15/T-7 Renewal Alerts",
        "Non-Clinical Employee & Delivery Rider Commission Slab Engine",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What makes AUREVIA HEALTH different from standard HMS or pharmacy software?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "AUREVIA HEALTH combines HMS/EMR/OPD/IPD, ABDM/NHCX readiness, AYUSH support, diagnostics LIS/RIS, retail and wholesale pharmacy billing, 10-minute dark-store dispatch, doorstep suitcase care, Dual-Logo franchise co-branding, and an AI + Robotics Command Center in one unified multi-tenant platform.",
          },
        },
        {
          "@type": "Question",
          name: "Does AUREVIA HEALTH allow AI or robots to prescribe or approve controlled medicines?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Clinical diagnosis, prescribing, lab report release, and Schedule H/H1/X dispensing always remain under verified human clinicians and Registered Pharmacists with mandatory dual-key unlock and global E-STOP safety controls.",
          },
        },
        {
          "@type": "Question",
          name: "Are doctor referral commissions or prescription kickbacks permitted on the platform?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. In compliance with NMC Code of Medical Ethics Clause 6.4, the platform enforces an automated firewall blocking doctor referral commissions, prescription-linked incentives, and diagnostic specimen referral payouts.",
          },
        },
        {
          "@type": "Question",
          name: "Does the platform include automated monthly plan expiry and renewal notifications?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. The Renewal Command Center tracks SaaS subscriptions, premises drug licences, and franchise agreements with automated T-30, T-15, and T-7 day WhatsApp/Email reminders and 1-click GST renewal invoices.",
          },
        },
        {
          "@type": "Question",
          name: "How fast can a patient book a doctor appointment or diagnostic test on AUREVIA HEALTH?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Patients can complete a 3-step appointment booking (specialty, verified doctor, and server-confirmed time slot) or schedule 60-minute home sample collection in under 30 seconds via the mobile-first Patient PWA, with live OPD queue token tracking and WhatsApp reminders.",
          },
        },
        {
          "@type": "Question",
          name: "Does the mobile app support emergency calling and verified hospital directions without login?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. The red Emergency SOS action (108/112 direct dial and verified facility directions) is always visible without login, accompanied by a clear notice that the app is not an emergency response service.",
          },
        },
      ],
    },
  ];
}
