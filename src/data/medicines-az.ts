/**
 * Curated A–Z Indian Pharmaceutical & Wellness Master Catalogue Reference List
 * Spanning major manufacturers: Cipla, Sun Pharma, Dr. Reddy's, Lupin, Alkem,
 * Mankind, Abbott, GSK, Torrent, Glenmark, Zydus, Intas, Micro Labs, Macleods,
 * Aristo, FDC, Himalaya, Dabur, Pfizer, Sanofi, Novo Nordisk, Galderma, Omron, Accu-Chek.
 *
 * IMPORTANT: Prices and pack metadata are synthetic reference/demo values for
 * pilot cataloguing ONLY. Live MRP, HSN, GST, and schedule classification MUST
 * be verified by a licensed pharmacist/distributor before real dispensing.
 */

export interface MasterMedicineEntry {
  sku: string;
  slug: string;
  categorySlug: string;
  name: string;
  generic: string;
  manufacturer: string;
  packSize: string;
  mrp: number;
  sellingPrice: number;
  gstPercent: number;
  drugSchedule: "OTC" | "FMCG" | "RX" | "H" | "H1";
  prescriptionReq: boolean;
  coldChain?: boolean;
  hsnCode?: string;
  reorderLevel?: number;
}

export const EXTRA_CATEGORIES = [
  { slug: "respiratory-asthma", name: "Respiratory & Asthma", nameHi: "श्वसन और अस्थमा", sortOrder: 9 },
  { slug: "ayurvedic-herbal", name: "Ayurvedic & Herbal", nameHi: "आयुर्वेदिक और हर्बल", sortOrder: 10 },
  { slug: "eye-ent-care", name: "Eye, Ear & Nasal Care", nameHi: "आँख, कान व नाक देखभाल", sortOrder: 11 },
  { slug: "ortho-first-aid", name: "Ortho & First Aid", nameHi: "ऑर्थो और प्राथमिक उपचार", sortOrder: 12 },
];

export const INDIAN_PHARMA_AZ_CATALOGUE: MasterMedicineEntry[] = [
  // === A ===
  { sku: "AD-AZ-001", slug: "allegra-120-sanofi", categorySlug: "respiratory-asthma", name: "Allegra 120mg Tablet", generic: "Fexofenadine (120mg)", manufacturer: "Sanofi India Ltd.", packSize: "Strip of 10 tablets", mrp: 242, sellingPrice: 215, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-002", slug: "asthalin-inhaler-cipla", categorySlug: "respiratory-asthma", name: "Asthalin 100mcg Inhaler", generic: "Salbutamol (100mcg)", manufacturer: "Cipla Ltd.", packSize: "200 MDI Inhaler", mrp: 175, sellingPrice: 158, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-003", slug: "amoxyclav-625-mankind", categorySlug: "antibiotics-rx", name: "Moxikind-CV 625 Tablet", generic: "Amoxycillin (500mg) + Clavulanic Acid (125mg)", manufacturer: "Mankind Pharma", packSize: "Strip of 10 tablets", mrp: 199, sellingPrice: 175, gstPercent: 12, drugSchedule: "H1", prescriptionReq: true },
  { sku: "AD-AZ-004", slug: "atorva-10-zydus", categorySlug: "diabetes-cardiac", name: "Atorva 10mg Tablet", generic: "Atorvastatin (10mg)", manufacturer: "Zydus Healthcare", packSize: "Strip of 15 tablets", mrp: 112, sellingPrice: 98, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-005", slug: "azee-500-cipla", categorySlug: "antibiotics-rx", name: "Azee 500 Tablet", generic: "Azithromycin (500mg)", manufacturer: "Cipla Ltd.", packSize: "Strip of 5 tablets", mrp: 132, sellingPrice: 116, gstPercent: 12, drugSchedule: "H1", prescriptionReq: true },
  { sku: "AD-AZ-006", slug: "accu-chek-active-strips", categorySlug: "devices-diagnostics", name: "Accu-Chek Active Test Strips", generic: "Blood Glucose Test Strips", manufacturer: "Roche Diabetes Care", packSize: "Box of 50 strips", mrp: 1099, sellingPrice: 969, gstPercent: 12, drugSchedule: "FMCG", prescriptionReq: false, hsnCode: "3822" },
  { sku: "AD-AZ-007", slug: "ashwagandha-himalaya", categorySlug: "ayurvedic-herbal", name: "Himalaya Ashwagandha Tablet", generic: "Withania Somnifera Root Extract (250mg)", manufacturer: "Himalaya Wellness", packSize: "Bottle of 60 tablets", mrp: 240, sellingPrice: 215, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-008", slug: "ascoril-d-plus-glenmark", categorySlug: "respiratory-asthma", name: "Ascoril D Plus Syrup", generic: "Phenylephrine + Chlorpheniramine + Dextromethorphan", manufacturer: "Glenmark Pharma", packSize: "Bottle of 100ml", mrp: 146, sellingPrice: 130, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },

  // === B ===
  { sku: "AD-AZ-009", slug: "budecort-200-cipla", categorySlug: "respiratory-asthma", name: "Budecort 200 Inhaler", generic: "Budesonide (200mcg)", manufacturer: "Cipla Ltd.", packSize: "200 MDI Inhaler", mrp: 398, sellingPrice: 356, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-010", slug: "betadine-ointment-win", categorySlug: "ortho-first-aid", name: "Betadine 5% Antiseptic Ointment", generic: "Povidone-Iodine (5% w/w)", manufacturer: "Win-Medicare", packSize: "Tube of 20g", mrp: 135, sellingPrice: 120, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-011", slug: "band-aid-washproof", categorySlug: "ortho-first-aid", name: "Band-Aid Washproof Plaster Pack", generic: "Sterile Adhesive Wound Strips", manufacturer: "Johnson & Johnson", packSize: "Pack of 100 strips", mrp: 255, sellingPrice: 229, gstPercent: 12, drugSchedule: "FMCG", prescriptionReq: false, hsnCode: "3005" },
  { sku: "AD-AZ-012", slug: "benadryl-cough-syrup", categorySlug: "respiratory-asthma", name: "Benadryl Cough Formula Syrup", generic: "Diphenhydramine + Ammonium Chloride + Sodium Citrate", manufacturer: "Johnson & Johnson", packSize: "Bottle of 150ml", mrp: 145, sellingPrice: 132, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === C ===
  { sku: "AD-AZ-013", slug: "calpol-650-gsk", categorySlug: "fever-pain", name: "Calpol 650+ Tablet", generic: "Paracetamol (650mg)", manufacturer: "GlaxoSmithKline", packSize: "Strip of 15 tablets", mrp: 33, sellingPrice: 29, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-014", slug: "crocin-advance-gsk", categorySlug: "fever-pain", name: "Crocin Advance 500mg Tablet", generic: "Paracetamol Optizorb (500mg)", manufacturer: "Haleon / GSK", packSize: "Strip of 20 tablets", mrp: 24, sellingPrice: 21, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-015", slug: "ciplox-500-cipla", categorySlug: "antibiotics-rx", name: "Ciplox 500 Tablet", generic: "Ciprofloxacin (500mg)", manufacturer: "Cipla Ltd.", packSize: "Strip of 10 tablets", mrp: 49, sellingPrice: 43, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-016", slug: "ciplox-eye-ear-drops", categorySlug: "eye-ent-care", name: "Ciplox Eye/Ear Drops", generic: "Ciprofloxacin (0.3% w/v)", manufacturer: "Cipla Ltd.", packSize: "Dropper Bottle 10ml", mrp: 21, sellingPrice: 19, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-017", slug: "combiflam-sanofi", categorySlug: "fever-pain", name: "Combiflam Tablet", generic: "Ibuprofen (400mg) + Paracetamol (325mg)", manufacturer: "Sanofi India Ltd.", packSize: "Strip of 20 tablets", mrp: 49, sellingPrice: 44, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-018", slug: "cheston-cold-cipla", categorySlug: "respiratory-asthma", name: "Cheston Cold Tablet", generic: "Cetirizine + Paracetamol + Phenylephrine", manufacturer: "Cipla Ltd.", packSize: "Strip of 10 tablets", mrp: 49, sellingPrice: 43, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-019", slug: "chyawanprash-dabur", categorySlug: "ayurvedic-herbal", name: "Dabur Chyawanprash Awaleha", generic: "Traditional Ayurvedic Herbal Formulation (Amla Base)", manufacturer: "Dabur India Ltd.", packSize: "Jar of 500g", mrp: 235, sellingPrice: 210, gstPercent: 12, drugSchedule: "FMCG", prescriptionReq: false },
  { sku: "AD-AZ-020", slug: "candid-b-cream-glenmark", categorySlug: "derma-personal", name: "Candid-B Cream", generic: "Clotrimazole (1%) + Beclometasone (0.025%)", manufacturer: "Glenmark Pharma", packSize: "Tube of 20g", mrp: 162, sellingPrice: 145, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-021", slug: "clavam-625-alkem", categorySlug: "antibiotics-rx", name: "Clavam 625 Tablet", generic: "Amoxycillin (500mg) + Clavulanic Acid (125mg)", manufacturer: "Alkem Laboratories", packSize: "Strip of 10 tablets", mrp: 204, sellingPrice: 181, gstPercent: 12, drugSchedule: "H1", prescriptionReq: true },

  // === D ===
  { sku: "AD-AZ-022", slug: "disprin-reckitt", categorySlug: "fever-pain", name: "Disprin Regular Tablet", generic: "Aspirin (325mg) Dispersible", manufacturer: "Reckitt Benckiser", packSize: "Strip of 10 tablets", mrp: 14, sellingPrice: 13, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-023", slug: "duolin-inhaler-cipla", categorySlug: "respiratory-asthma", name: "Duolin Inhaler", generic: "Levosalbutamol (50mcg) + Ipratropium (20mcg)", manufacturer: "Cipla Ltd.", packSize: "200 MDI Inhaler", mrp: 318, sellingPrice: 286, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-024", slug: "dr-morepen-oximeter", categorySlug: "devices-diagnostics", name: "Dr. Morepen Pulse Oximeter", generic: "Fingertip SpO2 & Heart Rate Monitor", manufacturer: "Morepen Laboratories", packSize: "1 Unit", mrp: 1699, sellingPrice: 1099, gstPercent: 12, drugSchedule: "FMCG", prescriptionReq: false, hsnCode: "9018" },
  { sku: "AD-AZ-025", slug: "dexorange-syrup-franco", categorySlug: "vitamins-wellness", name: "Dexorange Hematinic Syrup", generic: "Ferric Ammonium Citrate + Cyanocobalamin + Folic Acid", manufacturer: "Franco-Indian Pharma", packSize: "Bottle of 200ml", mrp: 182, sellingPrice: 163, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === E ===
  { sku: "AD-AZ-026", slug: "ecosprin-75-usv", categorySlug: "diabetes-cardiac", name: "Ecosprin 75 Tablet", generic: "Aspirin (75mg) Delayed Release", manufacturer: "USV Pvt. Ltd.", packSize: "Strip of 14 tablets", mrp: 6, sellingPrice: 5.5, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-027", slug: "ecosprin-av-75-usv", categorySlug: "diabetes-cardiac", name: "Ecosprin AV 75 Capsule", generic: "Aspirin (75mg) + Atorvastatin (10mg)", manufacturer: "USV Pvt. Ltd.", packSize: "Strip of 15 capsules", mrp: 62, sellingPrice: 56, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-028", slug: "evion-400-merck", categorySlug: "vitamins-wellness", name: "Evion 400 Capsule", generic: "Vitamin E (Tocopheryl Acetate 400mg)", manufacturer: "Procter & Gamble Health", packSize: "Strip of 10 capsules", mrp: 41, sellingPrice: 37, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-029", slug: "eno-lemon-haleon", categorySlug: "digestive-care", name: "ENO Lemon Fruit Salt", generic: "Svarjiksara + Nimbukamlam", manufacturer: "Haleon India", packSize: "Bottle of 100g", mrp: 185, sellingPrice: 169, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-030", slug: "econorm-drl", categorySlug: "digestive-care", name: "Econorm Probiotic Sachet", generic: "Saccharomyces Boulardii (250mg)", manufacturer: "Dr. Reddy's Labs", packSize: "Sachet of 0.76g", mrp: 62, sellingPrice: 55, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === F ===
  { sku: "AD-AZ-031", slug: "foracort-200-cipla", categorySlug: "respiratory-asthma", name: "Foracort 200 Inhaler", generic: "Formoterol (6mcg) + Budesonide (200mcg)", manufacturer: "Cipla Ltd.", packSize: "120 MDI Inhaler", mrp: 465, sellingPrice: 418, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-032", slug: "febrex-plus-indoco", categorySlug: "respiratory-asthma", name: "Febrex Plus Tablet", generic: "Paracetamol + Phenylephrine + Chlorpheniramine", manufacturer: "Indoco Remedies", packSize: "Strip of 15 tablets", mrp: 68, sellingPrice: 60, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },

  // === G ===
  { sku: "AD-AZ-033", slug: "gelusil-mps-pfizer", categorySlug: "digestive-care", name: "Gelusil MPS Original Mint Liquid", generic: "Aluminium Hydroxide + Magnesium Hydroxide + Simethicone", manufacturer: "Pfizer Ltd.", packSize: "Bottle of 200ml", mrp: 158, sellingPrice: 142, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-034", slug: "gasex-himalaya", categorySlug: "ayurvedic-herbal", name: "Himalaya Gasex Tablet", generic: "Prativisha + Cowrie Bhasma Herbal Blend", manufacturer: "Himalaya Wellness", packSize: "Bottle of 100 tablets", mrp: 180, sellingPrice: 162, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-035", slug: "glucon-d-tangy-orange", categorySlug: "vitamins-wellness", name: "Glucon-D Tangy Orange", generic: "Dextrose Monohydrate + Vitamin C + Minerals", manufacturer: "Zydus Wellness", packSize: "Refill Pack 500g", mrp: 175, sellingPrice: 159, gstPercent: 18, drugSchedule: "FMCG", prescriptionReq: false },

  // === H ===
  { sku: "AD-AZ-036", slug: "honitus-dabur", categorySlug: "ayurvedic-herbal", name: "Dabur Honitus Herbal Cough Syrup", generic: "Tulsi + Mulethi + Banaphsa + Honey", manufacturer: "Dabur India Ltd.", packSize: "Bottle of 100ml", mrp: 115, sellingPrice: 105, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === I ===
  { sku: "AD-AZ-037", slug: "iodex-rapid-action-gel", categorySlug: "ortho-first-aid", name: "Iodex Rapid Action Pain Gel", generic: "Diclofenac + Methyl Salicylate + Menthol", manufacturer: "Haleon India", packSize: "Tube of 30g", mrp: 150, sellingPrice: 135, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === K ===
  { sku: "AD-AZ-038", slug: "ketorol-dt-drl", categorySlug: "fever-pain", name: "Ketorol-DT Tablet", generic: "Ketorolac Tromethamine (10mg) Dispersible", manufacturer: "Dr. Reddy's Labs", packSize: "Strip of 15 tablets", mrp: 168, sellingPrice: 151, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-039", slug: "koflet-lozenges-himalaya", categorySlug: "ayurvedic-herbal", name: "Himalaya Koflet Lozenges", generic: "Trikatu + Lavanga + Honey Herbal", manufacturer: "Himalaya Wellness", packSize: "Strip of 10 lozenges", mrp: 40, sellingPrice: 36, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === L ===
  { sku: "AD-AZ-040", slug: "liv-52-ds-himalaya", categorySlug: "ayurvedic-herbal", name: "Himalaya Liv.52 DS Tablet", generic: "Himsra + Kasani Ayurvedic Liver Support", manufacturer: "Himalaya Wellness", packSize: "Bottle of 60 tablets", mrp: 205, sellingPrice: 184, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-041", slug: "lantus-solostar-sanofi", categorySlug: "diabetes-cardiac", name: "Lantus SoloStar Insulin Pen", generic: "Insulin Glargine (100 IU/ml) — Cold Chain", manufacturer: "Sanofi India Ltd.", packSize: "3ml Pre-filled Pen", mrp: 680, sellingPrice: 615, gstPercent: 5, drugSchedule: "H", prescriptionReq: true, coldChain: true },
  { sku: "AD-AZ-042", slug: "la-shield-spf40-glenmark", categorySlug: "derma-personal", name: "La Shield Sunscreen Gel SPF 40", generic: "Broad Spectrum Oil-Free Sunscreen PA+++", manufacturer: "Glenmark Pharma", packSize: "Tube of 50g", mrp: 750, sellingPrice: 649, gstPercent: 18, drugSchedule: "FMCG", prescriptionReq: false },

  // === M ===
  { sku: "AD-AZ-043", slug: "montair-lc-cipla", categorySlug: "respiratory-asthma", name: "Montair-LC Tablet", generic: "Montelukast (10mg) + Levocetirizine (5mg)", manufacturer: "Cipla Ltd.", packSize: "Strip of 15 tablets", mrp: 326, sellingPrice: 289, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-044", slug: "meftal-spas-bluecross", categorySlug: "fever-pain", name: "Meftal-Spas Tablet", generic: "Mefenamic Acid (250mg) + Dicyclomine (10mg)", manufacturer: "Blue Cross Labs", packSize: "Strip of 10 tablets", mrp: 56, sellingPrice: 50, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-045", slug: "metrogyl-400-jb", categorySlug: "antibiotics-rx", name: "Metrogyl 400 Tablet", generic: "Metronidazole (400mg)", manufacturer: "J.B. Chemicals", packSize: "Strip of 15 tablets", mrp: 25, sellingPrice: 22, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-046", slug: "moov-pain-cream-reckitt", categorySlug: "ortho-first-aid", name: "Moov Pain Relief Cream", generic: "Wintergreen Oil + Pudina + Turpentine Oil", manufacturer: "Reckitt Benckiser", packSize: "Tube of 50g", mrp: 215, sellingPrice: 193, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === N ===
  { sku: "AD-AZ-047", slug: "neurobion-forte-pg", categorySlug: "vitamins-wellness", name: "Neurobion Forte Tablet", generic: "Vitamin B1 + B2 + B3 + B5 + B6 + B12", manufacturer: "Procter & Gamble Health", packSize: "Strip of 30 tablets", mrp: 45, sellingPrice: 41, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-048", slug: "nexpro-rd-40-torrent", categorySlug: "digestive-care", name: "Nexpro RD 40 Capsule", generic: "Esomeprazole (40mg) + Domperidone (30mg)", manufacturer: "Torrent Pharma", packSize: "Strip of 15 capsules", mrp: 235, sellingPrice: 208, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-049", slug: "nasivion-classic-pg", categorySlug: "eye-ent-care", name: "Nasivion Classic Adult Nasal Spray", generic: "Oxymetazoline Hydrochloride (0.05%)", manufacturer: "Procter & Gamble Health", packSize: "Bottle of 10ml", mrp: 109, sellingPrice: 98, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === O ===
  { sku: "AD-AZ-050", slug: "omez-20-drl", categorySlug: "digestive-care", name: "Omez 20 Capsule", generic: "Omeprazole (20mg)", manufacturer: "Dr. Reddy's Labs", packSize: "Strip of 20 capsules", mrp: 61, sellingPrice: 54, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-051", slug: "otrivin-oxy-fast-relief", categorySlug: "eye-ent-care", name: "Otrivin Oxy Fast Relief Nasal Spray", generic: "Oxymetazoline (0.05%)", manufacturer: "Haleon India", packSize: "Bottle of 10ml", mrp: 112, sellingPrice: 101, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-052", slug: "omron-thermometer-mc246", categorySlug: "devices-diagnostics", name: "Omron MC-246 Digital Thermometer", generic: "Water-Resistant Clinical Digital Thermometer", manufacturer: "Omron Healthcare", packSize: "1 Unit", mrp: 270, sellingPrice: 229, gstPercent: 12, drugSchedule: "FMCG", prescriptionReq: false, hsnCode: "9025" },

  // === P ===
  { sku: "AD-AZ-053", slug: "pan-d-alkem", categorySlug: "digestive-care", name: "Pan-D Capsule PR", generic: "Pantoprazole (40mg) + Domperidone (30mg)", manufacturer: "Alkem Laboratories", packSize: "Strip of 15 capsules", mrp: 215, sellingPrice: 191, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-054", slug: "pan-40-alkem", categorySlug: "digestive-care", name: "Pan 40 Tablet", generic: "Pantoprazole (40mg)", manufacturer: "Alkem Laboratories", packSize: "Strip of 15 tablets", mrp: 165, sellingPrice: 147, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-055", slug: "pudin-hara-pearls-dabur", categorySlug: "ayurvedic-herbal", name: "Dabur Pudin Hara Pearls", generic: "Mentha Piperita Mint Oil Softgels", manufacturer: "Dabur India Ltd.", packSize: "Strip of 10 capsules", mrp: 35, sellingPrice: 32, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === R ===
  { sku: "AD-AZ-056", slug: "rosulip-10-cipla", categorySlug: "diabetes-cardiac", name: "Rosulip 10mg Tablet", generic: "Rosuvastatin (10mg)", manufacturer: "Cipla Ltd.", packSize: "Strip of 15 tablets", mrp: 228, sellingPrice: 204, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-057", slug: "refresh-tears-allergan", categorySlug: "eye-ent-care", name: "Refresh Tears Lubricant Eye Drops", generic: "Carboxymethylcellulose Sodium (0.5%)", manufacturer: "Allergan India", packSize: "Bottle of 10ml", mrp: 162, sellingPrice: 146, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-058", slug: "revital-h-sunpharma", categorySlug: "vitamins-wellness", name: "Revital H Men Multivitamin", generic: "Ginseng + Multivitamins + Minerals", manufacturer: "Sun Pharma", packSize: "Bottle of 30 capsules", mrp: 330, sellingPrice: 289, gstPercent: 18, drugSchedule: "FMCG", prescriptionReq: false },

  // === S ===
  { sku: "AD-AZ-059", slug: "saridon-bayer", categorySlug: "fever-pain", name: "Saridon Advance Headache Tablet", generic: "Propyphenazone + Paracetamol + Caffeine", manufacturer: "Bayer Zydus Pharma", packSize: "Strip of 10 tablets", mrp: 48, sellingPrice: 43, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-060", slug: "septilin-himalaya", categorySlug: "ayurvedic-herbal", name: "Himalaya Septilin Tablet", generic: "Guggulu + Guduchi Herbal Immunity Formula", manufacturer: "Himalaya Wellness", packSize: "Bottle of 60 tablets", mrp: 200, sellingPrice: 180, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-061", slug: "sinarest-new-centaur", categorySlug: "respiratory-asthma", name: "Sinarest New Tablet", generic: "Paracetamol + Phenylephrine + Chlorpheniramine", manufacturer: "Centaur Pharma", packSize: "Strip of 15 tablets", mrp: 98, sellingPrice: 87, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-062", slug: "soframycin-skin-cream", categorySlug: "ortho-first-aid", name: "Soframycin Skin Cream", generic: "Framycetin Sulphate (1% w/w)", manufacturer: "Sanofi / Encube", packSize: "Tube of 30g", mrp: 61, sellingPrice: 55, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },

  // === T ===
  { sku: "AD-AZ-063", slug: "thyronorm-50-abbott", categorySlug: "diabetes-cardiac", name: "Thyronorm 50mcg Tablet", generic: "Thyroxine Sodium (50mcg)", manufacturer: "Abbott India", packSize: "Bottle of 120 tablets", mrp: 132, sellingPrice: 118, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-064", slug: "taxim-o-200-alkem", categorySlug: "antibiotics-rx", name: "Taxim-O 200 Tablet", generic: "Cefixime (200mg)", manufacturer: "Alkem Laboratories", packSize: "Strip of 10 tablets", mrp: 122, sellingPrice: 109, gstPercent: 12, drugSchedule: "H1", prescriptionReq: true },
  { sku: "AD-AZ-065", slug: "tetmosol-soap-piramal", categorySlug: "derma-personal", name: "Tetmosol Medicated Soap", generic: "Monosulfiram (5% w/w)", manufacturer: "Piramal Pharma", packSize: "Bar of 100g", mrp: 99, sellingPrice: 89, gstPercent: 18, drugSchedule: "OTC", prescriptionReq: false },

  // === U ===
  { sku: "AD-AZ-066", slug: "udiliv-300-abbott", categorySlug: "digestive-care", name: "Udiliv 300 Tablet", generic: "Ursodeoxycholic Acid (300mg)", manufacturer: "Abbott India", packSize: "Strip of 15 tablets", mrp: 678, sellingPrice: 605, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },

  // === V ===
  { sku: "AD-AZ-067", slug: "vicks-vaporub-pg", categorySlug: "respiratory-asthma", name: "Vicks VapoRub Cold Balm", generic: "Camphor + Menthol + Eucalyptus Oil", manufacturer: "Procter & Gamble", packSize: "Jar of 50ml", mrp: 170, sellingPrice: 155, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-068", slug: "voveran-emulgel-novartis", categorySlug: "ortho-first-aid", name: "Voveran Emulgel", generic: "Diclofenac Diethylamine (1.16% w/w)", manufacturer: "Dr. Reddy's / Novartis", packSize: "Tube of 30g", mrp: 159, sellingPrice: 142, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },

  // === Z ===
  { sku: "AD-AZ-069", slug: "zerodol-sp-ipca", categorySlug: "fever-pain", name: "Zerodol-SP Tablet", generic: "Aceclofenac (100mg) + Paracetamol (325mg) + Serratiopeptidase (15mg)", manufacturer: "IPCA Laboratories", packSize: "Strip of 10 tablets", mrp: 136, sellingPrice: 121, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-070", slug: "zincovit-tablet-apex", categorySlug: "vitamins-wellness", name: "Zincovit Multivitamin Tablet", generic: "Multivitamins + Minerals + Grape Seed Extract", manufacturer: "Apex Laboratories", packSize: "Strip of 15 tablets", mrp: 110, sellingPrice: 98, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-071", slug: "zandu-balm-ultra", categorySlug: "ortho-first-aid", name: "Zandu Balm Ultra Power", generic: "Menthol + Gaultheria + Eucalyptus", manufacturer: "Emami Ltd.", packSize: "Bottle of 25ml", mrp: 115, sellingPrice: 104, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-072", slug: "zyrcet-tablet-ucb", categorySlug: "respiratory-asthma", name: "Zyrtec 10mg Tablet", generic: "Cetirizine Hydrochloride (10mg)", manufacturer: "Dr. Reddy's / UCB", packSize: "Strip of 10 tablets", mrp: 20, sellingPrice: 18, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },

  // === Additional Major Brands (Lupin, Torrent, Intas, Macleods, Aristo, FDC, Baby & Derma) ===
  { sku: "AD-AZ-073", slug: "mono-cef-o-200-aristo", categorySlug: "antibiotics-rx", name: "Monocef-O 200 Tablet", generic: "Cefixime (200mg)", manufacturer: "Aristo Pharma", packSize: "Strip of 10 tablets", mrp: 115, sellingPrice: 102, gstPercent: 12, drugSchedule: "H1", prescriptionReq: true },
  { sku: "AD-AZ-074", slug: "lupin-gluconorm-g1", categorySlug: "diabetes-cardiac", name: "Gluconorm-G1 Tablet", generic: "Glimepiride (1mg) + Metformin (500mg)", manufacturer: "Lupin Ltd.", packSize: "Strip of 15 tablets", mrp: 158, sellingPrice: 141, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-075", slug: "intas-gabapin-nt", categorySlug: "fever-pain", name: "Gabapin NT Tablet", generic: "Gabapentin (400mg) + Nortriptyline (10mg)", manufacturer: "Intas Pharmaceuticals", packSize: "Strip of 10 tablets", mrp: 279, sellingPrice: 249, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-076", slug: "macleods-thyrox-50", categorySlug: "diabetes-cardiac", name: "Thyrox 50 Tablet", generic: "Levothyroxine Sodium (50mcg)", manufacturer: "Macleods Pharma", packSize: "Bottle of 100 tablets", mrp: 112, sellingPrice: 99, gstPercent: 12, drugSchedule: "H", prescriptionReq: true },
  { sku: "AD-AZ-077", slug: "shelcal-hd-torrent", categorySlug: "vitamins-wellness", name: "Shelcal HD Tablet", generic: "Calcium Carbonate (500mg) + Vitamin D3 (500 IU)", manufacturer: "Torrent Pharma", packSize: "Strip of 15 tablets", mrp: 162, sellingPrice: 144, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
  { sku: "AD-AZ-078", slug: "zifi-200-fdc", categorySlug: "antibiotics-rx", name: "Zifi 200 Tablet", generic: "Cefixime (200mg)", manufacturer: "FDC Ltd.", packSize: "Strip of 10 tablets", mrp: 112, sellingPrice: 99, gstPercent: 12, drugSchedule: "H1", prescriptionReq: true },
  { sku: "AD-AZ-079", slug: "cetaphil-moisturising-lotion", categorySlug: "derma-personal", name: "Cetaphil Moisturising Lotion", generic: "Avocado Oil + Niacinamide + Panthenol", manufacturer: "Galderma India", packSize: "Bottle of 100ml", mrp: 565, sellingPrice: 499, gstPercent: 18, drugSchedule: "FMCG", prescriptionReq: false },
  { sku: "AD-AZ-080", slug: "seba-med-baby-wash", categorySlug: "baby-mother", name: "Sebamed Baby Gentle Wash", generic: "pH 5.5 Dermatological Baby Cleanser", manufacturer: "USV / Sebamed", packSize: "Bottle of 200ml", mrp: 680, sellingPrice: 599, gstPercent: 18, drugSchedule: "FMCG", prescriptionReq: false },
  { sku: "AD-AZ-081", slug: "himalaya-baby-lotion", categorySlug: "baby-mother", name: "Himalaya Baby Lotion", generic: "Almond Oil + Olive Oil Gentle Lotion", manufacturer: "Himalaya Wellness", packSize: "Bottle of 400ml", mrp: 315, sellingPrice: 279, gstPercent: 18, drugSchedule: "FMCG", prescriptionReq: false },
  { sku: "AD-AZ-082", slug: "humalog-mix-25-kwikpen", categorySlug: "diabetes-cardiac", name: "Humalog Mix 25 KwikPen", generic: "Insulin Lispro (25%) + Lispro Protamine (75%)", manufacturer: "Eli Lilly India", packSize: "3ml Pen — Cold Chain", mrp: 1090, sellingPrice: 995, gstPercent: 5, drugSchedule: "H", prescriptionReq: true, coldChain: true },
  { sku: "AD-AZ-083", slug: "dettol-antiseptic-liquid", categorySlug: "ortho-first-aid", name: "Dettol Antiseptic Disinfectant Liquid", generic: "Chloroxylenol (4.8% w/v)", manufacturer: "Reckitt Benckiser", packSize: "Bottle of 250ml", mrp: 145, sellingPrice: 132, gstPercent: 18, drugSchedule: "FMCG", prescriptionReq: false },
  { sku: "AD-AZ-084", slug: "savlon-antiseptic-liquid", categorySlug: "ortho-first-aid", name: "Savlon Antiseptic Liquid", generic: "Chlorhexidine Gluconate + Cetrimide", manufacturer: "ITC Ltd.", packSize: "Bottle of 200ml", mrp: 120, sellingPrice: 109, gstPercent: 18, drugSchedule: "FMCG", prescriptionReq: false },
  { sku: "AD-AZ-085", slug: "cipla-nicotex-2mg-gum", categorySlug: "vitamins-wellness", name: "Cipla Nicotex 2mg Mint Gum", generic: "Nicotine Polacrilex (2mg)", manufacturer: "Cipla Health", packSize: "Pack of 9 gums", mrp: 112, sellingPrice: 99, gstPercent: 12, drugSchedule: "OTC", prescriptionReq: false },
];
