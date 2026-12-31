export type DocumentCategoryGroup =
  | "BILLING_FINANCIAL"
  | "MEDICAL_CLINICAL"
  | "BUSINESS_ADMIN"
  | "OPERATIONAL"
  | "MARKETING_CUSTOMER";

export type PageSizeFormat = "A4_PORTRAIT" | "A4_LANDSCAPE" | "A5" | "THERMAL_80MM" | "THERMAL_58MM" | "ID_CARD" | "VISITING_CARD";

export interface DocumentCatalogueEntry {
  code: string;
  title: string;
  titleHi: string;
  group: DocumentCategoryGroup;
  defaultPageSize: PageSizeFormat;
  requiresProfessionalSignOff: boolean;
  studioTemplateId?: string;
  workflowRoute: string;
  status: "LIVE" | "WORKFLOW_BOUND";
}

export const DOCUMENT_CATALOGUE: DocumentCatalogueEntry[] = [
  // A. Billing & Financial
  { code: "DOC-FIN-01", title: "GST Tax Invoice", titleHi: "GST टैक्स इनवॉइस", group: "BILLING_FINANCIAL", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, workflowRoute: "/app/pos", status: "LIVE" },
  { code: "DOC-FIN-02", title: "Retail POS Receipt (58mm/80mm)", titleHi: "रिटेल POS रसीद", group: "BILLING_FINANCIAL", defaultPageSize: "THERMAL_80MM", requiresProfessionalSignOff: false, workflowRoute: "/app/pos", status: "LIVE" },
  { code: "DOC-FIN-03", title: "Hospital / Consultation / Lab Invoice", titleHi: "हॉस्पिटल व लैब इनवॉइस", group: "BILLING_FINANCIAL", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, workflowRoute: "/hms-suite", status: "WORKFLOW_BOUND" },
  { code: "DOC-FIN-04", title: "Proforma Payment Slip", titleHi: "प्रोफ़ॉर्मा पेमेंट स्लिप", group: "BILLING_FINANCIAL", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, workflowRoute: "/app/dialer", status: "LIVE" },
  { code: "DOC-FIN-05", title: "Credit / Debit / Refund Receipt", titleHi: "क्रेडिट/रिफंड रसीद", group: "BILLING_FINANCIAL", defaultPageSize: "A5", requiresProfessionalSignOff: false, workflowRoute: "/platform/finance", status: "WORKFLOW_BOUND" },
  { code: "DOC-FIN-06", title: "Non-Clinical Settlement Statement", titleHi: "सेटलमेंट स्टेटमेंट", group: "BILLING_FINANCIAL", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, studioTemplateId: "settlement-statement", workflowRoute: "/documents-studio?tpl=settlement-statement", status: "LIVE" },

  // B. Medical & Clinical (Strictly Authorized Workflows)
  { code: "DOC-MED-01", title: "Doctor Digital Parchi / Prescription", titleHi: "डॉक्टर डिजिटल पर्ची", group: "MEDICAL_CLINICAL", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: true, workflowRoute: "/doctor", status: "WORKFLOW_BOUND" },
  { code: "DOC-MED-02", title: "Diagnostics Lab / Radiology Report", titleHi: "लैब व रेडियोलॉजी रिपोर्ट", group: "MEDICAL_CLINICAL", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: true, workflowRoute: "/lab", status: "WORKFLOW_BOUND" },
  { code: "DOC-MED-03", title: "IPD Admission & Discharge Summary", titleHi: "IPD एडमिशन व डिस्चार्ज सारांश", group: "MEDICAL_CLINICAL", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: true, workflowRoute: "/hospital", status: "WORKFLOW_BOUND" },
  { code: "DOC-MED-04", title: "Patient & Procedure Consent Form", titleHi: "मरीज़ सहमति पत्र", group: "MEDICAL_CLINICAL", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: true, workflowRoute: "/account", status: "WORKFLOW_BOUND" },

  // C. Official Business & Administrative
  { code: "DOC-ADM-01", title: "Offer Letter", titleHi: "ऑफ़र लेटर", group: "BUSINESS_ADMIN", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, studioTemplateId: "offer-letter", workflowRoute: "/documents-studio?tpl=offer-letter", status: "LIVE" },
  { code: "DOC-ADM-02", title: "Appointment Letter", titleHi: "नियुक्ति पत्र", group: "BUSINESS_ADMIN", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, studioTemplateId: "appointment-letter", workflowRoute: "/documents-studio?tpl=appointment-letter", status: "LIVE" },
  { code: "DOC-ADM-03", title: "Monthly Salary Slip", titleHi: "मासिक सैलरी स्लिप", group: "BUSINESS_ADMIN", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, studioTemplateId: "salary-slip", workflowRoute: "/documents-studio?tpl=salary-slip", status: "LIVE" },
  { code: "DOC-ADM-04", title: "Employee / Rider ID Badge", titleHi: "कर्मचारी व राइडर ID कार्ड", group: "BUSINESS_ADMIN", defaultPageSize: "ID_CARD", requiresProfessionalSignOff: false, studioTemplateId: "employee-id", workflowRoute: "/documents-studio?tpl=employee-id", status: "LIVE" },
  { code: "DOC-ADM-05", title: "Partner & Training Certificates", titleHi: "पार्टनर व ट्रेनिंग सर्टिफिकेट", group: "BUSINESS_ADMIN", defaultPageSize: "A4_LANDSCAPE", requiresProfessionalSignOff: false, studioTemplateId: "partner-cert", workflowRoute: "/documents-studio?tpl=partner-cert", status: "LIVE" },
  { code: "DOC-ADM-06", title: "Dual-Logo Visiting Card", titleHi: "विजिटिंग कार्ड", group: "BUSINESS_ADMIN", defaultPageSize: "VISITING_CARD", requiresProfessionalSignOff: false, studioTemplateId: "visiting-card", workflowRoute: "/documents-studio?tpl=visiting-card", status: "LIVE" },

  // D. Operational
  { code: "DOC-OPS-01", title: "OPD Token & Queue Slip", titleHi: "OPD टोकन स्लिप", group: "OPERATIONAL", defaultPageSize: "THERMAL_58MM", requiresProfessionalSignOff: false, workflowRoute: "/clinic", status: "WORKFLOW_BOUND" },
  { code: "DOC-OPS-02", title: "Pharmacy Dispensing & Recall Alert", titleHi: "डिस्पेंसिंग व बैच रिकॉल", group: "OPERATIONAL", defaultPageSize: "THERMAL_80MM", requiresProfessionalSignOff: true, workflowRoute: "/pharmacy-pro", status: "WORKFLOW_BOUND" },
  { code: "DOC-OPS-03", title: "Uniform & Dress Code Poster", titleHi: "यूनिफॉर्म ड्रेस कोड पोस्टर", group: "OPERATIONAL", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, studioTemplateId: "uniform-poster", workflowRoute: "/documents-studio?tpl=uniform-poster", status: "LIVE" },

  // E. Marketing & Customer
  { code: "DOC-MKT-01", title: "Shopfront Hero Poster", titleHi: "शॉपफ्रंट मुख्य पोस्टर", group: "MARKETING_CUSTOMER", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, studioTemplateId: "shopfront-hero-poster", workflowRoute: "/documents-studio?tpl=shopfront-hero-poster", status: "LIVE" },
  { code: "DOC-MKT-02", title: "Doorstep Suitcase & Lab Poster", titleHi: "होमकेयर व लैब पोस्टर", group: "MARKETING_CUSTOMER", defaultPageSize: "A4_PORTRAIT", requiresProfessionalSignOff: false, studioTemplateId: "homecare-lab-poster", workflowRoute: "/documents-studio?tpl=homecare-lab-poster", status: "LIVE" },
];
