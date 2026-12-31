import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const dbPath = path.resolve(process.cwd(), "prisma/dev.db");
const backupDir = path.resolve(process.cwd(), "storage/backups");

if (!fs.existsSync(dbPath)) {
  console.error("Database file not found at:", dbPath);
  process.exit(1);
}

fs.mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = path.join(backupDir, `dev-${stamp}.db`);
const manifest = path.join(backupDir, `dev-${stamp}.sha256.json`);

fs.copyFileSync(dbPath, target);
const bytes = fs.readFileSync(target);
const sha256 = createHash("sha256").update(bytes).digest("hex");

fs.writeFileSync(
  manifest,
  JSON.stringify(
    {
      backupFile: path.basename(target),
      sizeBytes: bytes.length,
      sha256,
      createdAt: new Date().toISOString(),
    },
    null,
    2
  )
);

console.log(`✅ Backup created: ${target}`);
console.log(`🔐 SHA-256: ${sha256}`);
