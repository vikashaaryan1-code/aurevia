import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";

interface ParsedRow {
  rowNum: number;
  sku: string;
  name: string;
  genericComposition: string;
  manufacturer: string;
  categorySlug: string;
  packSize: string;
  mrp: number;
  sellingPrice: number;
  gstPercent: number;
  drugSchedule: string;
  valid: boolean;
  errors: string[];
}

function splitCsvRow(line: string): string[] {
  const cells: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function parseCsvLines(raw: string): string[][] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(splitCsvRow);
}

/**
 * Product CSV Bulk Import with Dry-Run Validation Preview & Duplicate Detection (PRD v2.0 §5.2).
 * Expected header: sku,name,genericComposition,manufacturer,categorySlug,packSize,mrp,sellingPrice,gstPercent,drugSchedule
 */
export async function POST(req: NextRequest) {
  const requestId = makeRequestId();
  const { auth, error } = await requireApiAuth(req, {
    roles: ["PLATFORM_SUPER_ADMIN", "BRAND_HQ_ADMIN", "OUTLET_MANAGER", "INVENTORY_MANAGER"],
    requireMutation: true,
  });
  if (error) return error;

  let rawBody: { csv?: unknown; dryRun?: unknown };
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", 400, undefined, requestId);
  }
  const { csv, dryRun = true } = rawBody;
  if (!csv || typeof csv !== "string") {
    return apiError("VALIDATION_ERROR", "Provide CSV text payload.", 400, undefined, requestId);
  }

  const lines = parseCsvLines(csv);
  if (lines.length < 2) {
    return apiError("VALIDATION_ERROR", "CSV must contain a header row and at least one data row.", 400, undefined, requestId);
  }

  const [existingProducts, categories] = await Promise.all([
    prisma.product.findMany({ where: { tenantId: auth.tenantId }, select: { sku: true } }),
    prisma.category.findMany(),
  ]);
  const existingSkus = new Set(existingProducts.map((p) => p.sku.toUpperCase()));
  const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));
  const seenInBatch = new Set<string>();

  const rows: ParsedRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i];
    const errors: string[] = [];
    const sku = (cols[0] || "").toUpperCase();
    const name = cols[1] || "";
    const genericComposition = cols[2] || "";
    const manufacturer = cols[3] || "";
    const categorySlug = cols[4] || "vitamins-wellness";
    const packSize = cols[5] || "1 Pack";
    const mrp = Number(cols[6]);
    const sellingPrice = Number(cols[7]);
    const gstPercent = Number(cols[8] || 12);
    const drugSchedule = (cols[9] || "OTC").toUpperCase();

    if (!sku || sku.length < 2) errors.push("SKU required");
    if (existingSkus.has(sku)) errors.push(`Duplicate SKU in DB: ${sku}`);
    if (seenInBatch.has(sku)) errors.push(`Duplicate SKU in CSV: ${sku}`);
    seenInBatch.add(sku);
    if (!name) errors.push("Name required");
    if (!genericComposition) errors.push("Generic composition required");
    if (!Number.isFinite(mrp) || mrp <= 0) errors.push("Invalid MRP");
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) errors.push("Invalid sellingPrice");
    if (sellingPrice > mrp) errors.push("sellingPrice exceeds MRP");
    if (!["OTC", "FMCG", "RX", "H", "H1", "X"].includes(drugSchedule)) errors.push(`Invalid schedule: ${drugSchedule}`);
    if (!catBySlug.has(categorySlug)) errors.push(`Unknown categorySlug: ${categorySlug}`);

    rows.push({
      rowNum: i + 1,
      sku,
      name,
      genericComposition,
      manufacturer,
      categorySlug,
      packSize,
      mrp,
      sellingPrice,
      gstPercent,
      drugSchedule,
      valid: errors.length === 0,
      errors,
    });
  }

  const validRows = rows.filter((r) => r.valid);
  const invalidCount = rows.length - validRows.length;

  if (dryRun) {
    return apiOk({ dryRun: true, total: rows.length, validCount: validRows.length, invalidCount, rows }, 200, requestId);
  }

  if (invalidCount > 0) {
    return apiError(
      "IMPORT_VALIDATION_FAILED",
      `Import aborted (rollback): ${invalidCount} row(s) have validation errors. Fix and re-preview.`,
      400,
      undefined,
      requestId
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const out = [];
    for (const r of validRows) {
      const isRx = ["RX", "H", "H1", "X"].includes(r.drugSchedule);
      const slug = `${r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${r.sku.toLowerCase()}`;
      const p = await tx.product.create({
        data: {
          tenantId: auth.tenantId,
          categoryId: catBySlug.get(r.categorySlug)!,
          sku: r.sku,
          slug,
          name: r.name,
          genericComposition: r.genericComposition,
          manufacturer: r.manufacturer,
          packSize: r.packSize,
          mrp: r.mrp,
          sellingPrice: r.sellingPrice,
          gstPercent: r.gstPercent,
          drugSchedule: r.drugSchedule,
          prescriptionReq: isRx,
          approvalStatus: isRx && auth.role !== "BRAND_HQ_ADMIN" ? "PENDING_APPROVAL" : "APPROVED",
        },
      });
      out.push(p.sku);
    }
    return out;
  });

  await logAudit({
    requestId,
    tenantId: auth.tenantId,
    actorId: auth.userId,
    actorRole: auth.role,
    action: "PRODUCT_BULK_IMPORT",
    entityType: "Product",
    entityId: `BATCH-${created.length}`,
    after: { importedSkus: created },
  });

  return apiOk({ dryRun: false, importedCount: created.length, importedSkus: created }, 201, requestId);
}
