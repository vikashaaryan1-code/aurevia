export interface MerchandiseSku {
  skuCode: string;
  kitName: string;
  category:
    | "CLINIC_LAUNCH_KIT"
    | "DOCTOR_KIT"
    | "PATIENT_WELCOME_KIT"
    | "EMPLOYEE_UNIFORM"
    | "SUITCASE_KIT"
    | "DOCTOR_FLEX_BANNER"
    | "MARKETING_EVENT_KIT";
  dimensionsSpec: string;
  materialSpec: string;
  printMethod: "EMBROIDERY" | "SCREEN_PRINT" | "HEAT_TRANSFER" | "ECO_SOLVENT_FLEX" | "UV_FLATBED";
  logoPlacementZone: string;
  unitPriceInr: number;
  gstPercent: number;
  includesSummary: string;
}

export const MERCHANDISE_SKUS: MerchandiseSku[] = [
  {
    skuCode: "MCH-CLK-001",
    kitName: "Clinic & Franchise Launch Starter Kit",
    category: "CLINIC_LAUNCH_KIT",
    dimensionsSpec: "45×32×18 cm Master Box • QR Stand A5",
    materialSpec: "Rigid Laminated Kit + Acrylic QR Stand + 300 GSM Stationery",
    printMethod: "UV_FLATBED",
    logoPlacementZone: "TOP_COVER_DUAL_LOGO (180×45 mm)",
    unitPriceInr: 4999,
    gstPercent: 18,
    includesSummary: "Reception signage, QR desk stand, 50 folders, 5 staff ID lanyards, patient welcome cards.",
  },
  {
    skuCode: "MCH-DOC-002",
    kitName: "Doctor Clinical Coat & Chamber Pack",
    category: "DOCTOR_KIT",
    dimensionsSpec: "Sizes S–3XL • Coat + A4 Parchi Pad + Desk Plate",
    materialSpec: "240 GSM Breathable Cotton-Polyester Lab Coat",
    printMethod: "EMBROIDERY",
    logoPlacementZone: "LEFT_CHEST_DUAL_LOGO (85×28 mm) + NAME_EMBROIDERY",
    unitPriceInr: 2299,
    gstPercent: 12,
    includesSummary: "White doctor coat with embroidered Dual-Logo + NMC badge, 5 Parchi pads, acrylic desk nameplate.",
  },
  {
    skuCode: "MCH-PAT-003",
    kitName: "Patient Welcome & Health Record Kit",
    category: "PATIENT_WELCOME_KIT",
    dimensionsSpec: "34×26 cm Carry Folder + A5 Guide",
    materialSpec: "Non-Woven Eco Tote + 350 GSM Matte Folder",
    printMethod: "SCREEN_PRINT",
    logoPlacementZone: "FRONT_CENTER_DUAL_LOGO (160×50 mm)",
    unitPriceInr: 185,
    gstPercent: 12,
    includesSummary: "Branded carry pouch, health-record folder, follow-up & emergency 108/112 contact card.",
  },
  {
    skuCode: "MCH-UNI-004",
    kitName: "Employee & Rider Branded Uniform Set",
    category: "EMPLOYEE_UNIFORM",
    dimensionsSpec: "Sizes S–3XL • Chest 36–48 in",
    materialSpec: "220 GSM Honeycomb Pique Polo / High-Vis Rider Jacket",
    printMethod: "EMBROIDERY",
    logoPlacementZone: "LEFT_CHEST (80×26 mm) + UPPER_BACK_REFLECTIVE (220×70 mm)",
    unitPriceInr: 799,
    gstPercent: 5,
    includesSummary: "Role-coloured polo/jacket, Dual-Logo chest embroidery, reflective back mark, QR ID lanyard.",
  },
  {
    skuCode: "MCH-STC-005",
    kitName: "Suitcase Homecare Hard-Shell Portable Kit",
    category: "SUITCASE_KIT",
    dimensionsSpec: "42×30×16 cm • Interior 6-Slot EVA Foam",
    materialSpec: "ABS/Polycarbonate Shell + Custom EVA Compartments",
    printMethod: "UV_FLATBED",
    logoPlacementZone: "FRONT_SHELL_PLATE (150×45 mm) + LUGGAGE_TAG",
    unitPriceInr: 3899,
    gstPercent: 18,
    includesSummary: "Hard-shell branded case, interior kit checklist QR, handle & luggage tag, QC seal.",
  },
  {
    skuCode: "MCH-EVT-006",
    kitName: "Marketing Roll-Up Standee & Event Kit",
    category: "MARKETING_EVENT_KIT",
    dimensionsSpec: "3×6 ft (914×1828 mm) + 5mm Bleed",
    materialSpec: "Star-Flex 440 GSM + Aluminium Retractable Base",
    printMethod: "ECO_SOLVENT_FLEX",
    logoPlacementZone: "TOP_HEADER_DUAL_LOGO (800×160 mm)",
    unitPriceInr: 1850,
    gstPercent: 18,
    includesSummary: "3×6 ft roll-up standee, carrying bag, Dual-Logo header, QR booking CTA.",
  },
];

export const BANNER_PRESETS = [
  { id: "doc-header", label: "Doctor-Room Header (4 × 1.5 ft)", widthIn: 48, heightIn: 18, material: "3mm Sunboard + Matte Vinyl", bleedMm: 5 },
  { id: "clinic-fascia", label: "Clinic Main Fascia (10 × 3 ft)", widthIn: 120, heightIn: 36, material: "Backlit Star-Flex 440 GSM + Eyelets", bleedMm: 10 },
  { id: "rollup-standee", label: "Flagship Roll-Up Standee (3 × 6 ft)", widthIn: 36, heightIn: 72, material: "PP Synthetic Tear-Free + Stand", bleedMm: 5 },
  { id: "reception-backdrop", label: "Reception Backdrop (8 × 4 ft)", widthIn: 96, heightIn: 48, material: "Non-Glare Matte Vinyl + Frame", bleedMm: 10 },
  { id: "door-plate", label: "Cabin Door Plate (12 × 6 in)", widthIn: 12, heightIn: 6, material: "Brushed ACP + UV Flatbed", bleedMm: 3 },
];

export const SUPPLIER_MILESTONES = [
  "PO_ISSUED",
  "ARTWORK_PROOF",
  "PROOF_APPROVED",
  "PRODUCTION",
  "QC_PASSED",
  "PACKED",
  "DISPATCHED",
  "DELIVERED",
  "ACCEPTED",
  "CLOSED",
] as const;
