import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const backupArg = process.argv[2];
const backupDir = path.resolve(process.cwd(), "storage/backups");
const dbPath = path.resolve(process.cwd(), "prisma/dev.db");

if (!backupArg) {
  console.error("Usage: node scripts/restore-db.mjs <backup-filename.db> [--verify-only]");
  process.exit(1);
}

const verifyOnly = process.argv.includes("--verify-only");
const backupPath = path.resolve(backupDir, path.basename(backupArg));
const manifestPath = backupPath.replace(/\.db$/, ".sha256.json");

if (!backupPath.startsWith(backupDir) || !fs.existsSync(backupPath)) {
  console.error("Backup file not found inside storage/backups:", backupPath);
  process.exit(1);
}

const bytes = fs.readFileSync(backupPath);
const actualHash = createHash("sha256").update(bytes).digest("hex");

if (fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (manifest.sha256 !== actualHash) {
    console.error(`CHECKSUM MISMATCH! Expected ${manifest.sha256}, got ${actualHash}`);
    process.exit(1);
  }
  console.log(`✅ SHA-256 checksum verified: ${actualHash}`);
} else if (process.argv.includes("--allow-unsigned")) {
  console.warn("⚠️  No .sha256.json manifest found; proceeding due to explicit --allow-unsigned flag.");
} else {
  console.error("REFUSING RESTORE: Missing .sha256.json checksum manifest. Pass --allow-unsigned to override explicitly.");
  process.exit(1);
}

if (verifyOnly) {
  console.log(`✅ Verify-only mode complete (${bytes.length} bytes). Live DB untouched.`);
  process.exit(0);
}

fs.copyFileSync(backupPath, dbPath);
console.log(`✅ Restored ${path.basename(backupPath)} -> prisma/dev.db`);
