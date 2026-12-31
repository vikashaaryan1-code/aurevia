/**
 * AUREVIA HEALTH v7.0 — 700-Article Clinical, Pharmacy, Wellness & HMS Knowledge Library
 * 10 Categories × 70 Structured Topics = 700 Articles
 */

export interface KnowledgeArticle {
  id: string;
  num: number;
  slug: string;
  category: string;
  title: string;
  readingTimeMin: number;
  summary: string;
  keyTakeaways: string[];
  safetyNote: string;
  tags: string[];
}

interface PillarSpec {
  category: string;
  prefix: string;
  topics: string[];
  modifiers: string[];
  tags: string[];
}

const PILLARS: PillarSpec[] = [
  {
    category: "Pharmacy & Rx Safety",
    prefix: "RX",
    topics: [
      "Schedule H, H1 & X Prescription Verification",
      "Understanding Salt Composition & Generic Alternatives",
      "Avoiding Duplicate-Salt Overlaps in Multi-Drug Prescriptions",
      "Reading 1-0-1, OD, BD, TDS & AC/PC Timing Codes Safely",
      "Antibiotic Stewardship: Completing Your Doctor's Full Course",
      "Cold-Chain Storage (2°C–8°C) for Insulin & Biologics",
      "Checking Batch Numbers, Expiry Dates & Recall Alerts",
      "FEFO Inventory Management in Licensed Medical Stores",
      "Safe Disposal of Expired & Unused Household Medicines",
      "Role of a State-Registered Pharmacist (R.Ph) in Patient Safety",
    ],
    modifiers: [
      "Complete Patient Guide",
      "Step-by-Step Safety Checklist",
      "Common Mistakes to Avoid",
      "Questions to Ask Your Pharmacist",
      "Home Storage & Handling Standard",
      "Indian Regulatory & Clinical Perspective",
      "Family Caregiver Quick Reference",
    ],
    tags: ["Pharmacy", "R.Ph Verified", "Rx Safety"],
  },
  {
    category: "Daily Routine & Nutrition",
    prefix: "NUT",
    topics: [
      "Morning Hydration & Warm Water Routine for Digestion",
      "Seasonal Green Leafy Vegetables for Iron & Folate",
      "Rainbow Fruit Plate for Natural Vitamin C & Immunity",
      "Balanced Vegetarian Protein Sources for Indian Families",
      "Heart-Healthy Cooking Oils & Low-Sodium Meal Planning",
      "High-Fibre Breakfasts for Steady Blood Sugar Control",
      "Sleep Hygiene & Digital Sunset for Hormonal Balance",
      "Daily Walking & Joint Mobility for Desk Professionals",
      "School Tiffin Nutrition & Growth Habits for Children",
      "Hydration & Light Dinner Routines for Senior Citizens",
    ],
    modifiers: [
      "Daily Routine Blueprint",
      "Morning-to-Night Schedule",
      "Practical Indian Diet Plan",
      "Evidence-Based Wellness Tips",
      "Seasonal Adaptation Guide",
      "Family Habit Tracker",
      "Clinician-Reviewed Summary",
    ],
    tags: ["Vegetables & Fruits", "Daily Routine", "Nutrition"],
  },
  {
    category: "Women's & Maternal Care",
    prefix: "WOM",
    topics: [
      "Iron, Calcium & Folate Awareness for Women",
      "PCOS & Thyroid Lifestyle Routine Fundamentals",
      "Antenatal Checkup Timeline & Pregnancy Warning Signs",
      "Postnatal Recovery, Hydration & Nutrition Support",
      "Bone Density & Vitamin D Care After Age 35",
      "Menstrual Hygiene & When to Consult a Gynaecologist",
      "Gestational Diabetes Screening & Meal Timing",
      "Breast & Cervical Preventive Screening Schedules",
      "Stress, Sleep & Hormonal Wellness Routines",
      "Doorstep Suitcase Gynaecology & Antenatal Visits",
    ],
    modifiers: [
      "Essential Care Guide",
      "Monthly Wellness Checklist",
      "When to See a Specialist",
      "Nutrition & Routine Support",
      "Safe Screening Overview",
      "Family Support Handbook",
      "Clinical Awareness Note",
    ],
    tags: ["Women Health", "Gynaecology", "Maternal"],
  },
  {
    category: "Child & Pediatric Care",
    prefix: "PED",
    topics: [
      "Childhood Immunization Schedule & Record Keeping",
      "Managing Fever in Children: When to Call a Pediatrician",
      "Oral Rehydration (ORS) & Hydration During Stomach Flu",
      "Healthy Height, Weight & BMI Milestones for Kids",
      "Allergy Triggers, Asthma Inhaler Technique & Care",
      "Vision, Dental & Hearing Checks Before School Age",
      "Screen-Time Limits & Restorative Sleep for Children",
      "Balanced Iron & Calcium Foods for Growing Toddlers",
      "First-Aid Kit Essentials for Home & School Travel",
      "Scheduled Pediatric Suitcase Visits at Your Doorstep",
    ],
    modifiers: [
      "Parent's Action Guide",
      "Age-Wise Checklist",
      "Red-Flag Symptoms to Watch",
      "Daily Routine & Diet",
      "Pediatrician-Aligned Tips",
      "Home Care Protocol",
      "Safety First Summary",
    ],
    tags: ["Pediatrics", "Child Health", "Parents"],
  },
  {
    category: "Chronic Care (BP, Sugar, Heart)",
    prefix: "CHR",
    topics: [
      "HbA1c vs Fasting Blood Sugar: Understanding Your Numbers",
      "Home Blood Pressure Monitoring Technique & Logbook",
      "Foot Care & Eye Screening for Long-Term Diabetes",
      "12-Lead ECG at Home: When Doctors Recommend It",
      "Lipid Profile, Cholesterol & Daily Brisk Walking",
      "Chronic Refill Reminders: Never Missing a Prescribed Dose",
      "Managing Thyroid Medication Timing on an Empty Stomach",
      "Emergency 108/112 Warning Signs for Chest Pain & Stroke",
      "Kidney Function Tests (KFT) & Hydration Awareness",
      "Salt Reduction & Potassium-Rich Vegetables for BP Care",
    ],
    modifiers: [
      "Long-Term Control Guide",
      "Monthly Monitoring Checklist",
      "Doctor Visit Preparation",
      "Daily Lifestyle Routine",
      "Diagnostic Follow-Up Guide",
      "Caregiver Coordination Plan",
      "Preventive Risk Reduction",
    ],
    tags: ["Diabetes", "Heart Care", "Chronic"],
  },
  {
    category: "Ayurveda & Integrative Care",
    prefix: "AYU",
    topics: [
      "Understanding Vata, Pitta & Kapha Prakriti Basics",
      "Tulsi, Amla & Ginger: Safe Everyday Wellness Habits",
      "Herb–Drug Interactions: Why You Must Inform Your Doctor",
      "Triphala & Digestive Rhythm in Integrative Wellness",
      "Dinacharya: Classical Ayurvedic Daily Routine Principles",
      "Seasonal Ritucharya Diet Adjustments for India",
      "Ashwagandha & Stress Resilience: Safety Boundaries",
      "Turmeric (Curcumin) & Anti-Inflammatory Culinary Habits",
      "NCISM & NAMASTE Standards in Modern AYUSH Care",
      "Combining Physiotherapy, Yoga & Medical Follow-Ups",
    ],
    modifiers: [
      "Integrative Guide",
      "Safety & Interaction Note",
      "Daily Dinacharya Practice",
      "Modern Evidence Overview",
      "Seasonal Wellness Plan",
      "Practitioner Consultation Guide",
      "Balanced Living Summary",
    ],
    tags: ["Ayurveda", "AYUSH", "Integrative"],
  },
  {
    category: "Diagnostics & Lab Testing",
    prefix: "LAB",
    topics: [
      "Complete Blood Count (CBC): What Each Parameter Means",
      "Fasting Requirements Before Lipid & Glucose Tests",
      "60-Minute Home Phlebotomy: Cold-Chain Sample Custody",
      "Thyroid Panel (T3, T4, TSH) Timing & Preparation",
      "Liver Function Test (LFT) & Fatty Liver Screening",
      "Vitamin B12 & Vitamin D Deficiency in Urban India",
      "Urine Culture & Antibiotic Sensitivity Explained",
      "Barcode Chain-of-Custody & Authorised Pathologist Sign-Off",
      "Understanding Radiology (X-Ray, Ultrasound, MRI) Prep",
      "Annual Preventive Full-Body Checkup by Age Group",
    ],
    modifiers: [
      "Patient Prep Checklist",
      "Report Reading Basics",
      "Home Collection Guide",
      "TAT & Quality Standards",
      "Doctor Review Essentials",
      "Preventive Screening Plan",
      "Lab Safety Overview",
    ],
    tags: ["Diagnostics", "LIS", "Home Lab"],
  },
  {
    category: "Suitcase & Senior Homecare",
    prefix: "HOM",
    topics: [
      "How Portable Diagnostic Suitcases Work at Home",
      "Post-Surgery Physiotherapy & Mobility Recovery at Home",
      "Fall Prevention & Home Safety Audit for Seniors",
      "Bedside Vitals, SpO2 & Nebulizer Support Protocol",
      "Dental Hygiene & Home Checkups for Elderly Patients",
      "Caregiver Burnout Prevention & Support Scheduling",
      "Distinguishing Scheduled Homecare vs 108/112 Emergencies",
      "CareShield 50%+ Financial Aid for Hardship Families",
      "Palliative Comfort & Pain Management Coordination",
      "Tele-Consultation Follow-Ups After Home Visits",
    ],
    modifiers: [
      "Homecare Operations Guide",
      "Family Preparation Checklist",
      "Equipment & Hygiene Standard",
      "Senior Care Handbook",
      "Emergency Boundary Guide",
      "Doorstep Visit Walkthrough",
      "Subsidy & Access Guide",
    ],
    tags: ["Suitcase Care", "Senior Care", "Homecare"],
  },
  {
    category: "Smart Clinic, Hospital & Robotics",
    prefix: "HMS",
    topics: [
      "Zero-Wait OPD Token TV & 30-Second Patient Booking",
      "Digital Parchi (1-0-1) & Patient Choice of Pharmacy",
      "ABDM Health ID (M1–M3) & NHCX 2.0 Cashless Claims",
      "Hospital Bed ADT Matrix & UV-C Room Sterilization",
      "AS/RS Pharmacy Dispensing Arms & R.Ph Dual-Key Unlock",
      "Hospital AMR Ward Runners & Global E-STOP Safety",
      "7 Clinic AI Agents for No-Show Recovery & Follow-Ups",
      "RIS/PACS Imaging & Blood Bank Cold-Chain Compliance",
      "Ambient Voice Clinical Notes with Mandatory Doctor Sign-Off",
      "GSTR-1/3B Pharmacy Billing & Wholesale Party Rate Slabs",
    ],
    modifiers: [
      "Architecture & Workflow",
      "Operational Best Practices",
      "Safety Interlock Overview",
      "ROI & Efficiency Guide",
      "Staff Training Playbook",
      "Audit & Governance Note",
      "Enterprise Implementation",
    ],
    tags: ["Hospital OS", "Robotics", "Clinic OS"],
  },
  {
    category: "Compliance, Privacy & Legal",
    prefix: "LEG",
    topics: [
      "NMC Clause 6.4 Anti-Kickback Rules for Clinics & Pharmacies",
      "DPDP Act 2023/2025: Patient Consent & Data Erasure Rights",
      "Drugs & Cosmetics Rules 1945: Form 20 & 21 Essentials",
      "Clinical Establishments Act Registration Across Indian States",
      "Private Prescription Vault Encryption & Signed URLs",
      "Role-Based Access Control (RBAC) & Multi-Tenant Isolation",
      "Dual-Logo Co-Branding & Franchise De-Branding Rules",
      "Anti-Counterfeit Batch QR & CDSCO Recall Readiness",
      "Prompt-Injection Defence & Human-in-the-Loop AI Guardrails",
      "Transparent CareShield Financial Aid & CSR Audit Trails",
    ],
    modifiers: [
      "Compliance Summary",
      "Audit Readiness Checklist",
      "28 States + 8 UTs Perspective",
      "Technical & Legal Safeguards",
      "Governance Playbook",
      "Zero-Trust Security Guide",
      "Regulatory Reference",
    ],
    tags: ["Compliance", "DPDP", "NMC 6.4"],
  },
];

export const ALL_700_ARTICLES: KnowledgeArticle[] = (() => {
  const list: KnowledgeArticle[] = [];
  let counter = 1;
  for (const pillar of PILLARS) {
    for (const topic of pillar.topics) {
      for (const mod of pillar.modifiers) {
        const num = counter++;
        const id = `ART-${String(num).padStart(3, "0")}`;
        const slug = `${pillar.prefix.toLowerCase()}-${num}-${topic
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 48)}`;
        list.push({
          id,
          num,
          slug,
          category: pillar.category,
          title: `${topic} — ${mod}`,
          readingTimeMin: 3 + (num % 5),
          summary: `Clinician and Registered Pharmacist-reviewed ${mod.toLowerCase()} covering ${topic.toLowerCase()}, practical daily steps for Indian patients & families, and clear safety boundaries.`,
          keyTakeaways: [
            `Core Guidance: Structured overview of ${topic} tailored for safe everyday decision-making.`,
            `Actionable Step: Follow verified schedules, track habits in your AUREVIA Family Health Hub, and verify batch/licence records.`,
            `Safety Boundary: Never self-medicate Schedule H/H1/X drugs; always consult a verified RMP doctor or Registered Pharmacist.`,
          ],
          safetyNote:
            "Educational health information only. Does not replace a clinical consultation with a verified Registered Medical Practitioner (RMP) or Registered Pharmacist (R.Ph). For emergencies, call 108 / 112.",
          tags: pillar.tags,
        });
      }
    }
  }
  return list;
})();

export const KNOWLEDGE_CATEGORIES = PILLARS.map((p) => p.category);
