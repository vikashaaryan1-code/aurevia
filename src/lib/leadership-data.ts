export interface JourneyMilestone {
  phase: string;
  title: string;
  summary: string;
}

export const DEFAULT_FOUNDER_PROFILE = {
  slug: "vikash-kumar",
  fullName: "Vikash Kumar",
  designation: "Founder | Director | Chief Executive Officer (CEO)",
  companyName: "AUREVIA HEALTH",
  parentTechBrand: "Akul Dravin Digitify Solutions",
  portraitUrl: "/images/founder-vikash-kumar.jpg",
  linkedinUrl: null as string | null,
  introCopy:
    "Vikash Kumar is the Founder, Director and Chief Executive Officer of AUREVIA HEALTH (built by Akul Dravin Digitify Solutions), an AI-driven healthcare, pharmacy, digital transformation and automation organization focused on helping clinics, pharmacies, hospitals and care networks build, operate and scale responsibly.",
  aboutCopy:
    "With a vision to bring together artificial intelligence, healthcare operations, digital marketing, technology and business automation, he is building an integrated ecosystem designed to simplify complex operations and accelerate sustainable growth.\n\nHis leadership philosophy focuses on innovation, intelligent automation, customer success, transparency and long-term business relationships.",
  visionHeadline: "Building a Smarter Digital World with AI & Innovation.",
  visionCopy:
    "Our vision is to empower businesses with intelligent digital solutions, advanced automation and innovative technology that create measurable business value and sustainable growth.",
  missionCopy:
    "Make enterprise-grade healthcare operations, clinical safety workflows, digital transformation and bounded AI automation accessible to independent medical stores, clinics, diagnostic labs, hospitals and franchise networks — without compromising patient safety, data privacy or regulatory integrity.",
  founderMessage:
    "At AUREVIA HEALTH and Akul Dravin Digitify Solutions, we believe that the future of business belongs to organizations that embrace innovation, technology and intelligent automation.\n\nOur mission is to make advanced digital capabilities accessible to organizations, helping them transform ideas into opportunities and opportunities into sustainable success.\n\nWe are committed to building meaningful partnerships, delivering quality-driven solutions and creating long-term value for our clients worldwide.",
  businessStrategy:
    "Unify fragmented point tools — OPD token queues, pharmacy FEFO inventory, GST invoicing, diagnostics custody, doorstep Suitcase care, Dual-Logo branding and multi-gateway payments — into one compliant, auditable operating system.",
  aiAutomationVision:
    "Deploy governed AI across 5 bounded autonomy tiers (Observe → Recommend → Prepare Draft → Bounded Execute → Human Approval), ensuring AI accelerates operations and patient guidance while licensed clinicians and Registered Pharmacists retain 100% authority over clinical decisions.",
  internationalExpansion:
    "Engineered first for India's 28 States and 8 Union Territories (ABDM/NHCX, DPDP, CDSCO, NMC Clause 6.4), with a modular multi-tenant, multi-currency and international payment architecture designed for global healthcare and digital transformation partners.",
  journeyMilestones: [
    {
      phase: "Phase 1 — Foundation",
      title: "Technical Blueprint & Multi-Tenant Architecture",
      summary: "Established zero-trust RBAC, tenant isolation, FEFO batch ledger and immutable audit trails.",
    },
    {
      phase: "Phase 2 — Compliance",
      title: "Pan-India Regulatory & Safety Gates",
      summary: "Integrated 36-jurisdiction rules, R.Ph prescription verification, NMC Clause 6.4 anti-kickback firewall and DPDP consent records.",
    },
    {
      phase: "Phase 3 — Connected Care",
      title: "Clinic, Hospital, Lab, Mobile PWA & Suitcase OS",
      summary: "Unified 30-second doctor booking, OPD Token TV, Diagnostics LIS, doorstep Suitcase Care and ABDM/NHCX workflows.",
    },
    {
      phase: "Phase 4 — AI, Robotics & Brand Ecosystem",
      title: "AUREVIA HEALTH v7.0 Super-Platform",
      summary: "Launched Nexus Robotics digital twin, Universal Document & Merchandise Studio, multi-gateway payments and bilingual Care Bot.",
    },
  ] satisfies JourneyMilestone[],
};

export interface DefaultLeadershipRole {
  roleCode: string;
  roleTitle: string;
  department: string;
  holderName: string | null;
  status: "APPOINTED" | "VACANT" | "HIDDEN";
  bioSummary: string;
  displayOrder: number;
}

/**
 * Corporate Leadership structure.
 * Only Vikash Kumar is confirmed as Founder & CEO.
 * All other executive & department-head positions remain VACANT until real appointments are made.
 */
export const DEFAULT_LEADERSHIP_ROLES: DefaultLeadershipRole[] = [
  {
    roleCode: "ROLE_FOUNDER_CEO",
    roleTitle: "Founder & Chief Executive Officer (CEO)",
    department: "Executive Board",
    holderName: "Vikash Kumar",
    status: "APPOINTED",
    bioSummary: "Founder, Director & CEO leading platform architecture, AI automation vision, corporate governance and strategic partnerships.",
    displayOrder: 1,
  },
  {
    roleCode: "ROLE_DIRECTOR_EXEC",
    roleTitle: "Director / Executive Leadership",
    department: "Executive Board",
    holderName: null,
    status: "VACANT",
    bioSummary: "Board oversight, corporate governance and strategic growth.",
    displayOrder: 2,
  },
  {
    roleCode: "ROLE_CTO",
    roleTitle: "Chief Technology Officer (CTO)",
    department: "Technology & Security",
    holderName: null,
    status: "VACANT",
    bioSummary: "Cloud architecture, cybersecurity, ABDM/NHCX integrations and platform reliability.",
    displayOrder: 3,
  },
  {
    roleCode: "ROLE_COO",
    roleTitle: "Chief Operating Officer (COO)",
    department: "Operations",
    holderName: null,
    status: "VACANT",
    bioSummary: "Multi-facility operations, pharmacy/clinic onboarding and SLA governance.",
    displayOrder: 4,
  },
  {
    roleCode: "ROLE_CMO",
    roleTitle: "Chief Marketing Officer (CMO)",
    department: "Brand & Growth",
    holderName: null,
    status: "VACANT",
    bioSummary: "Global brand positioning, ethical healthcare marketing and franchise growth.",
    displayOrder: 5,
  },
  {
    roleCode: "ROLE_HEAD_AI",
    roleTitle: "Head of AI & Automation",
    department: "AI & Robotics",
    holderName: null,
    status: "VACANT",
    bioSummary: "Bounded AI agents, clinical safety guardrails and workflow automation.",
    displayOrder: 6,
  },
  {
    roleCode: "ROLE_HEAD_DIGITAL_MKT",
    roleTitle: "Head of Digital Marketing",
    department: "Brand & Growth",
    holderName: null,
    status: "VACANT",
    bioSummary: "SEO/AEO/GEO strategy, performance campaigns and partner acquisition.",
    displayOrder: 7,
  },
  {
    roleCode: "ROLE_HEAD_BD",
    roleTitle: "Head of Business Development",
    department: "Partnerships",
    holderName: null,
    status: "VACANT",
    bioSummary: "Hospital, clinic, lab and franchise network expansion.",
    displayOrder: 8,
  },
  {
    roleCode: "ROLE_HEAD_OPS",
    roleTitle: "Head of Operations",
    department: "Operations",
    holderName: null,
    status: "VACANT",
    bioSummary: "Supply chain, supplier QA, dark-store dispatch and field execution.",
    displayOrder: 9,
  },
  {
    roleCode: "ROLE_CLIENT_SUCCESS",
    roleTitle: "Client Success Leadership",
    department: "Customer Success",
    holderName: null,
    status: "VACANT",
    bioSummary: "Partner onboarding, training certification and immediate ticket resolution.",
    displayOrder: 10,
  },
];
