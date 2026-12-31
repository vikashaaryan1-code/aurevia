import { describe, expect, it } from "vitest";
import { amountInIndianWords, computeGstInvoice } from "@/lib/tax-engine";
import { DOCUMENT_CATALOGUE } from "@/lib/document-catalogue";
import { BANNER_PRESETS, MERCHANDISE_SKUS, SUPPLIER_MILESTONES } from "@/lib/merchandise-catalog";

describe("AUREVIA Universal Document Studio & GST Engine", () => {
  it("computes Intra-State CGST + SGST accurately with post-discount taxable value and round-off", () => {
    const res = computeGstInvoice({
      sellerStateCode: "10",
      placeOfSupplyStateCode: "10",
      enableRoundOff: true,
      lines: [
        {
          description: "Asthalin 100mcg Inhaler",
          hsnSacCode: "3004",
          quantity: 2,
          unitPrice: 158,
          discountPercent: 10,
          gstPercent: 12,
          taxCategory: "TAXABLE",
        },
      ],
    });

    expect(res.supplyType).toBe("INTRA_STATE");
    expect(res.grossTotal).toBe(316);
    expect(res.totalDiscount).toBe(31.6);
    expect(res.totalTaxableValue).toBe(284.4);
    expect(res.totalCgst).toBe(17.06);
    expect(res.totalSgst).toBe(17.06);
    expect(res.totalIgst).toBe(0);
    expect(res.rawTotal).toBe(318.52);
    expect(res.grandTotal).toBe(319);
    expect(res.roundOff).toBe(0.48);
    expect(res.amountInWords).toBe("Rupees Three Hundred Nineteen Only");
  });

  it("computes Inter-State IGST and handles EXEMPT / NON_GST items with zero tax", () => {
    const res = computeGstInvoice({
      sellerStateCode: "10",
      placeOfSupplyStateCode: "27",
      lines: [
        {
          description: "OPD Clinical Consultation",
          hsnSacCode: "9993",
          quantity: 1,
          unitPrice: 500,
          gstPercent: 18,
          taxCategory: "EXEMPT",
        },
        {
          description: "Accu-Chek Strips",
          hsnSacCode: "3822",
          quantity: 1,
          unitPrice: 1000,
          gstPercent: 12,
          taxCategory: "TAXABLE",
        },
      ],
    });

    expect(res.supplyType).toBe("INTER_STATE");
    expect(res.totalCgst).toBe(0);
    expect(res.totalSgst).toBe(0);
    expect(res.totalIgst).toBe(120);
    expect(res.grandTotal).toBe(1620);
    expect(amountInIndianWords(1620.5)).toBe("Rupees One Thousand Six Hundred Twenty and Fifty Paise Only");
  });

  it("maintains all 5 document catalogue groups with clinical sign-off gates", () => {
    const groups = new Set(DOCUMENT_CATALOGUE.map((d) => d.group));
    expect(groups.has("BILLING_FINANCIAL")).toBe(true);
    expect(groups.has("MEDICAL_CLINICAL")).toBe(true);
    expect(groups.has("BUSINESS_ADMIN")).toBe(true);
    expect(groups.has("OPERATIONAL")).toBe(true);
    expect(groups.has("MARKETING_CUSTOMER")).toBe(true);

    const rx = DOCUMENT_CATALOGUE.find((d) => d.code === "DOC-MED-01");
    expect(rx?.requiresProfessionalSignOff).toBe(true);
  });

  it("exposes SKU merchandise catalogue, banner presets with bleed, and supplier milestones", () => {
    expect(MERCHANDISE_SKUS.length).toBeGreaterThanOrEqual(6);
    expect(BANNER_PRESETS.every((p) => p.bleedMm > 0 && p.widthIn > 0 && p.heightIn > 0)).toBe(true);
    expect(SUPPLIER_MILESTONES).toContain("PROOF_APPROVED");
    expect(SUPPLIER_MILESTONES).toContain("QC_PASSED");
    expect(SUPPLIER_MILESTONES).toContain("DISPATCHED");
  });
});
