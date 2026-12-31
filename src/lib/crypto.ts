import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const DEV_FALLBACK_SECRET = "akul-dravin-dev-secret-change-in-prod-9f8e7d6c";

function resolveSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET;
  const isProdMode = process.env.APP_MODE === "PRODUCTION" || process.env.NODE_ENV === "production";
  if (isProdMode && (!envSecret || envSecret.length < 24 || envSecret === DEV_FALLBACK_SECRET)) {
    throw new Error("SECURITY CONFIG ERROR: Set a strong SESSION_SECRET (>= 24 chars) in production.");
  }
  return envSecret || DEV_FALLBACK_SECRET;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, key] = parts;
  const keyBuf = Buffer.from(key, "hex");
  const derivedBuf = scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return timingSafeEqual(keyBuf, derivedBuf);
}

export function sha256(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

export function hmacSign(payload: string): string {
  return createHmac("sha256", resolveSessionSecret()).update(payload).digest("hex");
}

export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export function generateOpaqueCode(prefix: string, bytes = 4): string {
  return `${prefix}-${randomBytes(bytes).toString("hex").toUpperCase()}`;
}

export function generateOtp(): string {
  const n = (randomBytes(2).readUInt16BE(0) % 9000) + 1000;
  return String(n);
}

export function createSignedFileToken(prescriptionId: string, userId: string, ttlSeconds = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${prescriptionId}.${userId}.${exp}`;
  const sig = hmacSign(payload);
  return Buffer.from(`${payload}.${sig}`).toString("base64url");
}

export function verifySignedFileToken(token: string): { prescriptionId: string; userId: string } | null {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split(".");
    if (parts.length !== 4) return null;
    const [prescriptionId, userId, expStr, sig] = parts;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() / 1000 > exp) return null;
    const expectedSig = hmacSign(`${prescriptionId}.${userId}.${expStr}`);
    const sigBuf = Buffer.from(sig, "hex");
    const expBuf = Buffer.from(expectedSig, "hex");
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;
    return { prescriptionId, userId };
  } catch {
    return null;
  }
}

export function createOrderTrackToken(orderRef: string, ttlSeconds = 60 * 60 * 24 * 7): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `ORDTRACK.${orderRef.toUpperCase()}.${exp}`;
  const sig = hmacSign(payload);
  return Buffer.from(`${payload}.${sig}`).toString("base64url");
}

export function verifyOrderTrackToken(token: string, expectedOrderRef: string): boolean {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split(".");
    if (parts.length !== 4) return false;
    const [prefix, ref, expStr, sig] = parts;
    if (prefix !== "ORDTRACK" || ref !== expectedOrderRef.toUpperCase()) return false;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() / 1000 > exp) return false;
    const expectedSig = hmacSign(`${prefix}.${ref}.${expStr}`);
    const sigBuf = Buffer.from(sig, "hex");
    const expBuf = Buffer.from(expectedSig, "hex");
    return sigBuf.length === expBuf.length && timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}

/**
 * Prevent CSV formula injection (Excel/Calc executing cells starting with =, +, -, @, \t, \r).
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "").replace(/"/g, '""');
  const needsPrefix = /^\s*[=+\-@\t\r]/.test(str);
  const safe = needsPrefix ? `'${str}` : str;
  return `"${safe}"`;
}

/**
 * Lightweight magic-byte check for uploaded prescription files.
 */
export function detectFileSignature(buf: Buffer): "jpeg" | "png" | "webp" | "pdf" | "unknown" {
  if (buf.length < 12) return "unknown";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  if (buf.subarray(0, 4).toString("ascii") === "%PDF") return "pdf";
  return "unknown";
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "****";
  return `******${digits.slice(-4)}`;
}

export function maskCustomerName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return `${parts[0][0]}***`;
  return `${parts[0]} ${parts[1][0]}.`;
}
