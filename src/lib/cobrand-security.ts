import { ROLES } from "@/lib/constants";

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;

export function isSafeLogoUrl(val: string | null | undefined): boolean {
  if (val === null || val === undefined || val === "") return true;
  if (val.length > 2_000_000) return false;
  if (SAFE_DATA_IMAGE_RE.test(val)) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const COBRAND_EDIT_ROLES = new Set<string>([
  ROLES.PLATFORM_SUPER_ADMIN,
  ROLES.BRAND_HQ_ADMIN,
  ROLES.FRANCHISE_OWNER,
  ROLES.OUTLET_MANAGER,
]);
