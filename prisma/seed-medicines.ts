import { PrismaClient } from "@prisma/client";
import { EXTRA_CATEGORIES, INDIAN_PHARMA_AZ_CATALOGUE } from "../src/data/medicines-az";

const prisma = new PrismaClient();

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function main() {
  console.log("Seeding curated A–Z Indian Pharma Master Catalogue...");

  const makkah = await prisma.tenant.findUnique({ where: { slug: "makkah-pharmacy" } });
  const patna = await prisma.outlet.findUnique({ where: { outletCode: "ADPH-OT-000123-01" } });
  const boring = await prisma.outlet.findUnique({ where: { outletCode: "ADPH-OT-000123-02" } });
  const invUser = await prisma.user.findUnique({ where: { email: "inventory@makkah.demo" } });

  if (!makkah || !patna || !invUser) {
    throw new Error("Base seed missing. Run `npm run db:seed` first.");
  }

  for (const cat of EXTRA_CATEGORIES) {
    await prisma.category.upsert({ where: { slug: cat.slug }, update: {}, create: cat });
  }

  const allCats = await prisma.category.findMany();
  const catBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < INDIAN_PHARMA_AZ_CATALOGUE.length; i++) {
    const m = INDIAN_PHARMA_AZ_CATALOGUE[i];
    const catId = catBySlug.get(m.categorySlug);
    if (!catId) continue;

    const existing = await prisma.product.findUnique({
      where: { tenantId_sku: { tenantId: makkah.id, sku: m.sku } },
    });
    if (existing) {
      skipped++;
      continue;
    }

    const imageUrl =
      m.categorySlug === "ayurvedic-herbal"
        ? "/images/banner-ayurveda.jpg"
        : m.categorySlug === "devices-diagnostics"
        ? "/images/banner-diagnostics.jpg"
        : m.categorySlug === "derma-personal"
        ? "/images/cat-derma.jpg"
        : m.categorySlug === "vitamins-wellness"
        ? "/images/banner-otc-wellness.jpg"
        : m.coldChain
        ? "/images/banner-cold-chain.jpg"
        : "/images/cat-tablets.jpg";

    const prod = await prisma.product.create({
      data: {
        tenantId: makkah.id,
        categoryId: catId,
        sku: m.sku,
        slug: m.slug,
        barcode: `89099${String(1000000 + i).slice(-7)}`,
        name: m.name,
        genericComposition: m.generic,
        manufacturer: m.manufacturer,
        packSize: m.packSize,
        hsnCode: m.hsnCode || "3004",
        gstPercent: m.gstPercent,
        mrp: m.mrp,
        sellingPrice: m.sellingPrice,
        drugSchedule: m.drugSchedule,
        prescriptionReq: m.prescriptionReq,
        coldChain: Boolean(m.coldChain),
        storageCondition: m.coldChain
          ? "Store refrigerated at 2°C – 8°C (Do not freeze)"
          : "Store below 25°C in a cool dry place",
        reorderLevel: m.reorderLevel ?? 20,
        imageUrl,
        description: `${m.name} (${m.generic}) by ${m.manufacturer}. ${
          m.prescriptionReq
            ? `Schedule ${m.drugSchedule} medicine — valid prescription & Registered Pharmacist sign-off required.`
            : "Eligible OTC / wellness product. Synthetic pilot reference pricing."
        }`,
      },
    });

    const batchNo = `AZ26-${String(i + 1).padStart(3, "0")}`;
    const lowStock = i % 11 === 0;
    const nearExpiry = i % 13 === 0;
    const qty = lowStock ? 8 : 50;

    const batch = await prisma.stockBatch.create({
      data: {
        tenantId: makkah.id,
        outletId: patna.id,
        productId: prod.id,
        batchNumber: batchNo,
        expiryDate: nearExpiry ? daysFromNow(42) : daysFromNow(360 + (i % 180)),
        purchaseCost: Number((m.sellingPrice * 0.72).toFixed(2)),
        mrp: m.mrp,
        rackBin: m.coldChain ? "FRIDGE-02" : `AZ-${m.name[0]}`,
        onHandQty: qty,
        status: "SELLABLE",
        supplierInvoice: "GRN-AZ-MASTER-2026",
      },
    });

    await prisma.stockLedger.create({
      data: {
        tenantId: makkah.id,
        outletId: patna.id,
        productId: prod.id,
        batchId: batch.id,
        eventType: "GOODS_RECEIVED",
        quantityDelta: qty,
        balanceAfter: qty,
        sourceRef: "GRN-AZ-MASTER-2026",
        reason: `Master A–Z catalogue seed (${m.manufacturer})`,
        actorId: invUser.id,
      },
    });

    if (boring) {
      await prisma.stockBatch.upsert({
        where: {
          outletId_productId_batchNumber: {
            outletId: boring.id,
            productId: prod.id,
            batchNumber: `BR-${batchNo}`,
          },
        },
        update: {},
        create: {
          tenantId: makkah.id,
          outletId: boring.id,
          productId: prod.id,
          batchNumber: `BR-${batchNo}`,
          expiryDate: daysFromNow(320),
          purchaseCost: Number((m.sellingPrice * 0.72).toFixed(2)),
          mrp: m.mrp,
          rackBin: `BR-${m.name[0]}`,
          onHandQty: 15,
          status: "SELLABLE",
        },
      });
    }

    inserted++;
  }

  console.log(`✅ A–Z Master Catalogue seed complete! Inserted: ${inserted}, Skipped (existing): ${skipped}`);
}

main()
  .catch((e) => {
    console.error("A–Z seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
