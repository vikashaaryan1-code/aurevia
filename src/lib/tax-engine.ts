export type TaxCategory = "TAXABLE" | "EXEMPT" | "NIL_RATED" | "NON_GST";

export interface TaxLineInput {
  description: string;
  hsnSacCode: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  discountPercent?: number;
  gstPercent: number;
  taxCategory?: TaxCategory;
  cessPercent?: number;
}

export interface ComputedTaxLine {
  description: string;
  hsnSacCode: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  grossAmount: number;
  discountAmount: number;
  taxableValue: number;
  taxCategory: TaxCategory;
  gstPercent: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  cessAmount: number;
  lineTotal: number;
}

export interface ComputedInvoiceTax {
  supplyType: "INTRA_STATE" | "INTER_STATE";
  sellerStateCode: string;
  placeOfSupplyStateCode: string;
  lines: ComputedTaxLine[];
  grossTotal: number;
  totalDiscount: number;
  totalTaxableValue: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalCess: number;
  totalTax: number;
  otherCharges: number;
  rawTotal: number;
  roundOff: number;
  grandTotal: number;
  amountInWords: string;
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ""}`;
}

function integerToIndianWords(num: number): string {
  if (num === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(num / 10_000_000);
  const lakh = Math.floor((num % 10_000_000) / 100_000);
  const thousand = Math.floor((num % 100_000) / 1000);
  const hundred = Math.floor((num % 1000) / 100);
  const rest = num % 100;

  if (crore > 0) parts.push(`${integerToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(twoDigitsToWords(rest));
  return parts.join(" ").trim();
}

export function amountInIndianWords(amount: number): string {
  const safe = Math.max(0, Number(amount.toFixed(2)));
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);
  const rupeeWords = integerToIndianWords(rupees);
  if (paise > 0) {
    return `Rupees ${rupeeWords} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `Rupees ${rupeeWords} Only`;
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

/**
 * Centralized Indian GST & Tax Calculation Engine.
 * Supports Intra-State (CGST + SGST), Inter-State (IGST), Exempt, Nil-Rated, and Non-GST supplies.
 */
export function computeGstInvoice(params: {
  sellerStateCode: string;
  placeOfSupplyStateCode: string;
  lines: TaxLineInput[];
  otherCharges?: number;
  enableRoundOff?: boolean;
}): ComputedInvoiceTax {
  const sellerCode = params.sellerStateCode.trim().toUpperCase();
  const posCode = params.placeOfSupplyStateCode.trim().toUpperCase();
  const isInterState = sellerCode !== posCode;
  const supplyType = isInterState ? "INTER_STATE" : "INTRA_STATE";

  const computedLines: ComputedTaxLine[] = params.lines.map((item) => {
    const qty = Math.max(0, item.quantity);
    const price = Math.max(0, item.unitPrice);
    const discPct = Math.min(100, Math.max(0, item.discountPercent ?? 0));
    const category: TaxCategory = item.taxCategory ?? (item.gstPercent <= 0 ? "EXEMPT" : "TAXABLE");
    const effectiveGst = category === "TAXABLE" ? Math.max(0, item.gstPercent) : 0;
    const effectiveCess = category === "TAXABLE" ? Math.max(0, item.cessPercent ?? 0) : 0;

    const grossAmount = round2(qty * price);
    const discountAmount = round2((grossAmount * discPct) / 100);
    const taxableValue = round2(grossAmount - discountAmount);

    let cgstRate = 0;
    let cgstAmount = 0;
    let sgstRate = 0;
    let sgstAmount = 0;
    let igstRate = 0;
    let igstAmount = 0;

    if (isInterState) {
      igstRate = effectiveGst;
      igstAmount = round2((taxableValue * igstRate) / 100);
    } else {
      cgstRate = round2(effectiveGst / 2);
      sgstRate = round2(effectiveGst / 2);
      cgstAmount = round2((taxableValue * cgstRate) / 100);
      sgstAmount = round2((taxableValue * sgstRate) / 100);
    }

    const cessAmount = round2((taxableValue * effectiveCess) / 100);
    const lineTotal = round2(taxableValue + cgstAmount + sgstAmount + igstAmount + cessAmount);

    return {
      description: item.description,
      hsnSacCode: item.hsnSacCode || "3004",
      quantity: qty,
      unit: item.unit || "Unit",
      unitPrice: price,
      grossAmount,
      discountAmount,
      taxableValue,
      taxCategory: category,
      gstPercent: effectiveGst,
      cgstRate,
      cgstAmount,
      sgstRate,
      sgstAmount,
      igstRate,
      igstAmount,
      cessAmount,
      lineTotal,
    };
  });

  const grossTotal = round2(computedLines.reduce((s, l) => s + l.grossAmount, 0));
  const totalDiscount = round2(computedLines.reduce((s, l) => s + l.discountAmount, 0));
  const totalTaxableValue = round2(computedLines.reduce((s, l) => s + l.taxableValue, 0));
  const totalCgst = round2(computedLines.reduce((s, l) => s + l.cgstAmount, 0));
  const totalSgst = round2(computedLines.reduce((s, l) => s + l.sgstAmount, 0));
  const totalIgst = round2(computedLines.reduce((s, l) => s + l.igstAmount, 0));
  const totalCess = round2(computedLines.reduce((s, l) => s + l.cessAmount, 0));
  const totalTax = round2(totalCgst + totalSgst + totalIgst + totalCess);
  const otherCharges = round2(Math.max(0, params.otherCharges ?? 0));
  const rawTotal = round2(totalTaxableValue + totalTax + otherCharges);
  const grandTotal = params.enableRoundOff ? Math.round(rawTotal) : rawTotal;
  const roundOff = round2(grandTotal - rawTotal);

  return {
    supplyType,
    sellerStateCode: sellerCode,
    placeOfSupplyStateCode: posCode,
    lines: computedLines,
    grossTotal,
    totalDiscount,
    totalTaxableValue,
    totalCgst,
    totalSgst,
    totalIgst,
    totalCess,
    totalTax,
    otherCharges,
    rawTotal,
    roundOff,
    grandTotal,
    amountInWords: amountInIndianWords(grandTotal),
  };
}
