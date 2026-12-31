// Pure TypeScript Vector SVG Generator for AD VITALORA Brand Kit, T-Shirts, Banners, Standees, Certificates, ID & Visiting Cards
// Compliant with Master PRD v6.0 §2, §15, §16 & §31 (includes mandatory non-government disclaimers on internal certificates/IDs).

export type BrandPalette = "light" | "navy" | "teal" | "mono";

export interface BrandConfig {
  brandName: string;
  subLabel: string;
  tagline: string;
  partnerName: string;
  phone: string;
  website: string;
  address: string;
  recipientName: string;
  roleTitle: string;
  docCode: string;
  issueDate: string;
  palette: BrandPalette;
  garmentSize: "S" | "M" | "L" | "XL" | "XXL" | "3XL";
}

export interface PaletteTokens {
  bg1: string;
  bg2: string;
  cardBg: string;
  primary: string;
  accent: string;
  gold: string;
  goldLight: string;
  leaf: string;
  textMain: string;
  textSub: string;
  border: string;
}

export function getPalette(mode: BrandPalette): PaletteTokens {
  if (mode === "navy") {
    return {
      bg1: "#041E42",
      bg2: "#0A2E66",
      cardBg: "#062447",
      primary: "#127A4B",
      accent: "#38BDF8",
      gold: "#D49B27",
      goldLight: "#F3D37A",
      leaf: "#4ADE80",
      textMain: "#FFFFFF",
      textSub: "#CBD5E1",
      border: "rgba(212,155,39,0.55)",
    };
  }
  if (mode === "teal") {
    return {
      bg1: "#074F47",
      bg2: "#0A7B6D",
      cardBg: "#08665B",
      primary: "#14B8A6",
      accent: "#F5E2A0",
      gold: "#E4C466",
      goldLight: "#F8EAC0",
      leaf: "#86EFAC",
      textMain: "#FFFFFF",
      textSub: "#D1FAE5",
      border: "rgba(255,255,255,0.35)",
    };
  }
  if (mode === "mono") {
    return {
      bg1: "#FFFFFF",
      bg2: "#F8FAFC",
      cardBg: "#FFFFFF",
      primary: "#0F172A",
      accent: "#334155",
      gold: "#0F172A",
      goldLight: "#475569",
      leaf: "#0F172A",
      textMain: "#0F172A",
      textSub: "#475569",
      border: "#0F172A",
    };
  }
  // AUREVIA Royal Light (Default)
  return {
    bg1: "#FFFFFF",
    bg2: "#F3F7FF",
    cardBg: "#FFFFFF",
    primary: "#127A4B",
    accent: "#041E42",
    gold: "#D49B27",
    goldLight: "#F3D37A",
    leaf: "#16A34A",
    textMain: "#041E42",
    textSub: "#475569",
    border: "#D49B27",
  };
}

function esc(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function crestMarkup(cx: number, cy: number, scale: number, p: PaletteTokens, idPrefix: string): string {
  return `
  <g transform="translate(${cx},${cy}) scale(${scale})">
    <defs>
      <linearGradient id="${idPrefix}-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#F8E49E"/>
        <stop offset="50%" stop-color="${p.gold}"/>
        <stop offset="100%" stop-color="#8F6510"/>
      </linearGradient>
      <linearGradient id="${idPrefix}-navy" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0D4F94"/>
        <stop offset="100%" stop-color="#051F42"/>
      </linearGradient>
      <linearGradient id="${idPrefix}-leaf" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#65D638"/>
        <stop offset="100%" stop-color="${p.leaf}"/>
      </linearGradient>
    </defs>
    <!-- Outer sweeping gold orbital ring + inner filigree halo -->
    <circle cx="0" cy="0" r="47" fill="none" stroke="url(#${idPrefix}-gold)" stroke-width="4.5" stroke-dasharray="232 42" stroke-linecap="round"/>
    <circle cx="0" cy="0" r="42" fill="none" stroke="url(#${idPrefix}-gold)" stroke-width="1.1" stroke-dasharray="4 3" opacity="0.72"/>
    <!-- Inner clean crystal backing -->
    <circle cx="0" cy="0" r="39.5" fill="${p.cardBg}" opacity="0.97"/>
    <!-- Royal Navy metallic 'A' monogram -->
    <path d="M-28 28 L-2 -34 L24 28 L12 28 L-2 -6 L-16 28 Z" fill="${p.bg1 === "#FFFFFF" ? `url(#${idPrefix}-navy)` : "#F8FAFC"}" stroke="url(#${idPrefix}-gold)" stroke-width="2.4" stroke-linejoin="round"/>
    <!-- Gold orbital ribbon swooping across A -->
    <path d="M-38 10 C-14 -12 18 -12 40 8" fill="none" stroke="url(#${idPrefix}-gold)" stroke-width="6.5" stroke-linecap="round"/>
    <!-- Gold medical cross inside A -->
    <rect x="-5.5" y="4" width="7" height="20" rx="1.6" fill="url(#${idPrefix}-gold)"/>
    <rect x="-12" y="10.5" width="20" height="7" rx="1.6" fill="url(#${idPrefix}-gold)"/>
    <!-- Twin green botanical leaves -->
    <path d="M18 -18 C25 -34 40 -36 46 -26 C38 -15 26 -14 18 -18 Z" fill="url(#${idPrefix}-leaf)"/>
    <path d="M24 -10 C34 -20 46 -17 48 -8 C38 -2 29 -4 24 -10 Z" fill="url(#${idPrefix}-leaf)"/>
    <!-- Globe accent -->
    <circle cx="28" cy="-34" r="6.5" fill="#1D67A8" stroke="url(#${idPrefix}-gold)" stroke-width="1.8"/>
    <path d="M23 -34 H33 M28 -40 C25 -37 25 -31 28 -28 M28 -40 C31 -37 31 -31 28 -28" fill="none" stroke="#E2E8F0" stroke-width="0.9"/>
  </g>`;
}

export const TSHIRT_SIZE_CHART: Record<BrandConfig["garmentSize"], { chest: string; length: string; printFront: string; printBack: string }> = {
  S: { chest: '38"', length: '26"', printFront: '3.5" × 3.5"', printBack: '10" × 12"' },
  M: { chest: '40"', length: '27"', printFront: '3.5" × 3.5"', printBack: '10.5" × 12.5"' },
  L: { chest: '42"', length: '28"', printFront: '4" × 4"', printBack: '11" × 13"' },
  XL: { chest: '44"', length: '29"', printFront: '4" × 4"', printBack: '11.5" × 13.5"' },
  XXL: { chest: '46"', length: '30"', printFront: '4.2" × 4.2"', printBack: '12" × 14"' },
  "3XL": { chest: '48"', length: '31"', printFront: '4.5" × 4.5"', printBack: '12.5" × 14.5"' },
};

export function generateLogoSvg(cfg: BrandConfig, variant: "icon" | "horizontal" | "mono"): string {
  const p = variant === "mono" ? getPalette("mono") : getPalette(cfg.palette);
  if (variant === "icon") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="lbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p.bg1}"/>
      <stop offset="100%" stop-color="${p.bg2}"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" rx="180" fill="url(#lbg)"/>
  <rect x="28" y="28" width="968" height="968" rx="156" fill="none" stroke="${p.gold}" stroke-width="6" opacity="0.45"/>
  ${crestMarkup(512, 470, 6.2, p, "ico")}
  <text x="512" y="880" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="78" letter-spacing="6" fill="${p.textMain}">${esc(cfg.brandName)}</text>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 720" width="2000" height="720">
  <defs>
    <linearGradient id="hbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p.bg1}"/>
      <stop offset="100%" stop-color="${p.bg2}"/>
    </linearGradient>
  </defs>
  <rect width="2000" height="720" rx="44" fill="url(#hbg)"/>
  <rect x="18" y="18" width="1964" height="684" rx="34" fill="none" stroke="${p.gold}" stroke-width="4" opacity="0.5"/>
  ${crestMarkup(340, 360, 4.4, p, "hor")}
  <text x="640" y="340" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="146" letter-spacing="4" fill="${p.textMain}">${esc(cfg.brandName)}</text>
  <rect x="640" y="376" width="840" height="58" rx="29" fill="${p.primary}"/>
  <text x="1060" y="416" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="28" letter-spacing="9" fill="#FFFFFF">${esc(cfg.subLabel.toUpperCase())}</text>
  <text x="640" y="502" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="40" fill="${p.textSub}">${esc(cfg.tagline)}</text>
</svg>`;
}

export function generateTshirtSvg(
  cfg: BrandConfig,
  style: "POLO_STAFF" | "PHARMACIST_COAT" | "RIDER_JERSEY" | "EVENT_CREW"
): string {
  const p =
    style === "RIDER_JERSEY"
      ? getPalette("navy")
      : style === "PHARMACIST_COAT"
      ? getPalette("light")
      : getPalette(cfg.palette);
  const sz = TSHIRT_SIZE_CHART[cfg.garmentSize];
  const shirtFill =
    style === "RIDER_JERSEY"
      ? "#072035"
      : style === "PHARMACIST_COAT"
      ? "#FFFFFF"
      : style === "EVENT_CREW"
      ? "#087F68"
      : p.bg1 === "#FFFFFF"
      ? "#F1F5F9"
      : "#0A2A43";
  const ink = shirtFill === "#FFFFFF" || shirtFill === "#F1F5F9" ? "#072035" : "#FFFFFF";
  const stripe = style === "RIDER_JERSEY" ? "#D5B45A" : "#087F68";
  const roleLabel =
    style === "RIDER_JERSEY"
      ? "EXPRESS DELIVERY PARTNER"
      : style === "PHARMACIST_COAT"
      ? "REGISTERED PHARMACIST UNIFORM"
      : style === "EVENT_CREW"
      ? "FRANCHISE & WELLNESS TEAM"
      : "STORE TEAM POLO UNIFORM";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1050" width="1800" height="1050">
  <defs>
    <linearGradient id="tbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FBFC"/>
      <stop offset="100%" stop-color="#EAF5F3"/>
    </linearGradient>
    <filter id="shd" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#072035" flood-opacity="0.16"/>
    </filter>
  </defs>
  <rect width="1800" height="1050" fill="url(#tbg)"/>
  <text x="80" y="76" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="36" fill="#072035">${esc(cfg.brandName)} — ${esc(roleLabel)}</text>
  <text x="80" y="114" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="22" fill="#475569">SIZE ${esc(cfg.garmentSize)}  •  Chest ${sz.chest}  •  Length ${sz.length}  •  Front Print ${sz.printFront}  •  Back Print ${sz.printBack}</text>

  <!-- FRONT VIEW -->
  <g transform="translate(170,175)" filter="url(#shd)">
    <text x="290" y="-16" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="20" letter-spacing="4" fill="#087F68">FRONT VIEW</text>
    <path d="M165 20 L290 65 L415 20 L545 100 L495 235 L430 198 L430 695 L150 695 L150 198 L85 235 L35 100 Z" fill="${shirtFill}" stroke="#94A3B8" stroke-width="3" stroke-linejoin="round"/>
    <!-- Collar & placket -->
    <path d="M225 42 L290 120 L355 42" fill="none" stroke="${stripe}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="282" y="108" width="16" height="105" rx="6" fill="${stripe}" opacity="0.85"/>
    ${style === "RIDER_JERSEY" ? `<rect x="150" y="510" width="280" height="22" fill="#FDE047" opacity="0.9"/><rect x="150" y="550" width="280" height="12" fill="#D5B45A" opacity="0.9"/>` : ""}
    <!-- Left chest crest -->
    ${crestMarkup(360, 225, 0.9, p, "tf")}
    <text x="360" y="292" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="16" letter-spacing="1.5" fill="${ink}">${esc(cfg.brandName.slice(0, 14))}</text>
    ${style === "PHARMACIST_COAT" ? `<rect x="190" y="220" width="90" height="28" rx="6" fill="#087F68"/><text x="235" y="239" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="11" fill="#FFFFFF">R.Ph STAFF</text>` : ""}
    <!-- Sleeve accent -->
    <line x1="65" y1="168" x2="108" y2="195" stroke="${stripe}" stroke-width="10" stroke-linecap="round"/>
    <line x1="472" y1="195" x2="515" y2="168" stroke="${stripe}" stroke-width="10" stroke-linecap="round"/>
  </g>

  <!-- BACK VIEW -->
  <g transform="translate(1010,175)" filter="url(#shd)">
    <text x="290" y="-16" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="20" letter-spacing="4" fill="#087F68">BACK VIEW</text>
    <path d="M165 20 Q290 54 415 20 L545 100 L495 235 L430 198 L430 695 L150 695 L150 198 L85 235 L35 100 Z" fill="${shirtFill}" stroke="#94A3B8" stroke-width="3" stroke-linejoin="round"/>
    ${style === "RIDER_JERSEY" ? `<rect x="150" y="510" width="280" height="22" fill="#FDE047" opacity="0.9"/><rect x="150" y="550" width="280" height="12" fill="#D5B45A" opacity="0.9"/>` : ""}
    ${crestMarkup(290, 210, 1.55, p, "tb")}
    <text x="290" y="330" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="34" letter-spacing="2" fill="${ink}">${esc(cfg.brandName)}</text>
    <rect x="175" y="352" width="230" height="32" rx="16" fill="${stripe}"/>
    <text x="290" y="373" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="13" letter-spacing="2" fill="${style === "RIDER_JERSEY" ? "#041E42" : "#FFFFFF"}">${esc(style === "RIDER_JERSEY" ? "SAFE OTP DELIVERY" : style === "PHARMACIST_COAT" ? "TRUSTED PHARMACY" : "CARE BEYOND BOUNDARIES")}</text>
    <text x="290" y="424" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="16" fill="${ink}" opacity="0.88">${esc(cfg.phone)}</text>
    <text x="290" y="452" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="14" fill="${ink}" opacity="0.72">${esc(cfg.website)}</text>
  </g>

  <!-- Spec Footer -->
  <rect x="80" y="948" width="1640" height="62" rx="16" fill="#FFFFFF" stroke="#CBE5DF" stroke-width="2"/>
  <text x="112" y="986" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="18" fill="#072035">PRINT-READY CONCEPT SPEC • Size ${esc(cfg.garmentSize)} • Fabric: 220 GSM Breathable Cotton/Dry-Fit • Trademark clearance recommended prior to mass production.</text>
</svg>`;
}

export function generateBannerSvg(
  cfg: BrandConfig,
  sizeLabel: string,
  width: number,
  height: number,
  headline: string
): string {
  const p = getPalette(cfg.palette);
  const isSquare = Math.abs(width / height - 1) < 0.25;
  const isTall = height > width;

  if (isTall) {
    // Standee / Story layout
    const scale = Math.min(width, height) / 1000;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="stbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p.bg1}"/>
      <stop offset="60%" stop-color="${p.bg2}"/>
      <stop offset="100%" stop-color="${p.bg1}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#stbg)"/>
  <rect x="${Math.round(width * 0.04)}" y="${Math.round(height * 0.025)}" width="${Math.round(width * 0.92)}" height="${Math.round(height * 0.95)}" rx="${Math.round(32 * scale)}" fill="none" stroke="${p.gold}" stroke-width="${Math.round(6 * scale)}" opacity="0.65"/>
  <circle cx="${width * 0.85}" cy="${height * 0.14}" r="${width * 0.35}" fill="${p.primary}" opacity="0.12"/>
  <circle cx="${width * 0.15}" cy="${height * 0.86}" r="${width * 0.3}" fill="${p.gold}" opacity="0.12"/>
  ${crestMarkup(width / 2, height * 0.19, scale * 2.1, p, "std")}
  <text x="${width / 2}" y="${height * 0.34}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="${Math.round(78 * scale)}" fill="${p.textMain}">${esc(cfg.brandName)}</text>
  <rect x="${width * 0.16}" y="${height * 0.365}" width="${width * 0.68}" height="${Math.round(52 * scale)}" rx="${Math.round(26 * scale)}" fill="${p.primary}"/>
  <text x="${width / 2}" y="${height * 0.365 + Math.round(34 * scale)}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="${Math.round(24 * scale)}" letter-spacing="4" fill="#FFFFFF">${esc(cfg.subLabel.toUpperCase())}</text>
  <text x="${width / 2}" y="${height * 0.47}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="${Math.round(56 * scale)}" fill="${p.textMain}">${esc(headline)}</text>
  <text x="${width / 2}" y="${height * 0.52}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="${Math.round(30 * scale)}" fill="${p.textSub}">${esc(cfg.tagline)}</text>
  <!-- Feature pills -->
  ${["Verified Medicines & OTC", "Registered Pharmacist Check", "Express OTP Home Delivery", "Smart Diagnostics & Wellness"]
    .map((txt, idx) => {
      const y = height * (0.58 + idx * 0.068);
      return `<rect x="${width * 0.12}" y="${y}" width="${width * 0.76}" height="${Math.round(86 * scale)}" rx="${Math.round(24 * scale)}" fill="${p.cardBg}" stroke="${p.border}" stroke-width="${Math.round(3 * scale)}" opacity="0.95"/>
  <circle cx="${width * 0.18}" cy="${y + Math.round(43 * scale)}" r="${Math.round(18 * scale)}" fill="${p.primary}"/>
  <text x="${width * 0.18}" y="${y + Math.round(50 * scale)}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="${Math.round(22 * scale)}" fill="#FFFFFF">✓</text>
  <text x="${width * 0.24}" y="${y + Math.round(51 * scale)}" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="${Math.round(30 * scale)}" fill="${p.textMain}">${esc(txt)}</text>`;
    })
    .join("")}
  <!-- Footer Contact Block -->
  <rect x="0" y="${height * 0.88}" width="${width}" height="${height * 0.12}" fill="${p.primary}"/>
  <text x="${width / 2}" y="${height * 0.922}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="${Math.round(34 * scale)}" fill="#FFFFFF">${esc(cfg.partnerName)}</text>
  <text x="${width / 2}" y="${height * 0.956}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="${Math.round(26 * scale)}" fill="#F5E2A0">${esc(cfg.phone)}  •  ${esc(cfg.website)}</text>
  <text x="${width / 2}" y="${height * 0.982}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="${Math.round(18 * scale)}" fill="#FFFFFF" opacity="0.88">Size Spec: ${esc(sizeLabel)} • ${esc(cfg.address)}</text>
</svg>`;
  }

  // Landscape / Square / Fascia Front Banner
  const unit = Math.min(width, height);
  const logoCx = isSquare ? width / 2 : width * 0.13;
  const logoCy = isSquare ? height * 0.24 : height * 0.48;
  const logoScale = isSquare ? unit / 520 : unit / 310;
  const textX = isSquare ? width / 2 : width * 0.25;
  const anchor = isSquare ? "middle" : "start";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p.bg1}"/>
      <stop offset="65%" stop-color="${p.bg2}"/>
      <stop offset="100%" stop-color="${p.bg1}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bbg)"/>
  <circle cx="${width * 0.9}" cy="${height * 0.15}" r="${unit * 0.65}" fill="${p.primary}" opacity="0.10"/>
  <circle cx="${width * 0.78}" cy="${height * 0.95}" r="${unit * 0.48}" fill="${p.gold}" opacity="0.12"/>
  <rect x="${Math.round(unit * 0.025)}" y="${Math.round(unit * 0.025)}" width="${width - Math.round(unit * 0.05)}" height="${height - Math.round(unit * 0.05)}" rx="${Math.round(unit * 0.04)}" fill="none" stroke="${p.gold}" stroke-width="${Math.max(4, Math.round(unit * 0.008))}" opacity="0.65"/>
  ${crestMarkup(logoCx, logoCy, logoScale, p, "bnr")}
  <text x="${textX}" y="${isSquare ? height * 0.48 : height * 0.36}" text-anchor="${anchor}" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="${Math.round(unit * (isSquare ? 0.085 : 0.145))}" letter-spacing="2" fill="${p.textMain}">${esc(cfg.brandName)}</text>
  <text x="${textX}" y="${isSquare ? height * 0.56 : height * 0.49}" text-anchor="${anchor}" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="${Math.round(unit * (isSquare ? 0.04 : 0.068))}" fill="${p.primary}">${esc(headline)}</text>
  <text x="${textX}" y="${isSquare ? height * 0.63 : height * 0.60}" text-anchor="${anchor}" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="${Math.round(unit * (isSquare ? 0.028 : 0.048))}" fill="${p.textSub}">${esc(cfg.tagline)} • ${esc(cfg.partnerName)}</text>
  <rect x="${isSquare ? width * 0.12 : textX}" y="${isSquare ? height * 0.72 : height * 0.70}" width="${isSquare ? width * 0.76 : width * 0.55}" height="${Math.round(unit * (isSquare ? 0.095 : 0.14))}" rx="${Math.round(unit * 0.05)}" fill="${p.primary}"/>
  <text x="${isSquare ? width / 2 : textX + width * 0.275}" y="${isSquare ? height * 0.778 : height * 0.785}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="${Math.round(unit * (isSquare ? 0.03 : 0.05))}" fill="#FFFFFF">ORDER &amp; CALL: ${esc(cfg.phone)}  •  ${esc(cfg.website)}</text>
  <text x="${width - Math.round(unit * 0.05)}" y="${height - Math.round(unit * 0.05)}" text-anchor="end" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="${Math.max(18, Math.round(unit * 0.026))}" fill="${p.textSub}" opacity="0.8">Size: ${esc(sizeLabel)} • ${esc(cfg.address)}</text>
</svg>`;
}

export function generateCertificateSvg(
  cfg: BrandConfig,
  certType: "FRANCHISE_CERT" | "TRAINING_CERT" | "READINESS_CERT" | "ROLE_LETTER"
): string {
  const p = getPalette(cfg.palette === "mono" ? "mono" : "light");
  const titleMap = {
    FRANCHISE_CERT: "FRANCHISE ONBOARDING CERTIFICATE",
    TRAINING_CERT: "TRAINING & SOP COMPLETION CERTIFICATE",
    READINESS_CERT: "OUTLET READINESS ASSESSMENT REPORT",
    ROLE_LETTER: "PHARMACIST / STAFF ENGAGEMENT LETTER",
  };
  const bodyMap = {
    FRANCHISE_CERT: `This certifies that the partner listed below has completed company onboarding under the ${cfg.brandName} Partner Pharmacy programme.`,
    TRAINING_CERT: `This acknowledges completion of internal pharmacy SOP, GDP handling, and customer-safety training modules.`,
    READINESS_CERT: `Internal operational readiness checklist reviewed for launch preparation. Statutory drug licence verification remains separate.`,
    ROLE_LETTER: `Confirms internal role engagement under the legal employer subject to verified State Pharmacy Council registration where required.`,
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1754 1240" width="1754" height="1240">
  <rect width="1754" height="1240" fill="${p.bg1}"/>
  <rect x="28" y="28" width="1698" height="1184" rx="22" fill="none" stroke="${p.gold}" stroke-width="10"/>
  <rect x="48" y="48" width="1658" height="1144" rx="16" fill="none" stroke="${p.primary}" stroke-width="3" opacity="0.65"/>
  <!-- Corner accents -->
  <path d="M48 130 L130 48 M1624 48 L1706 130 M48 1110 L130 1192 M1624 1192 L1706 1110" stroke="${p.gold}" stroke-width="6"/>
  ${crestMarkup(877, 190, 1.85, p, "crt")}
  <text x="877" y="325" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="30" letter-spacing="8" fill="${p.primary}">${esc(cfg.brandName)} • ${esc(cfg.subLabel.toUpperCase())}</text>
  <text x="877" y="410" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="52" fill="${p.textMain}">${esc(titleMap[certType])}</text>
  <line x1="480" y1="442" x2="1274" y2="442" stroke="${p.gold}" stroke-width="4"/>
  <text x="877" y="510" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="26" fill="${p.textSub}">PROUDLY ISSUED BY COMPANY TO</text>
  <text x="877" y="610" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="74" fill="${p.textMain}">${esc(cfg.recipientName)}</text>
  <text x="877" y="662" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="24" letter-spacing="3" fill="${p.primary}">${esc(cfg.roleTitle.toUpperCase())}  •  ${esc(cfg.partnerName)}</text>
  <text x="877" y="742" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="500" font-size="24" fill="${p.textSub}">${esc(bodyMap[certType])}</text>

  <!-- Signature & QR row -->
  <line x1="190" y1="935" x2="570" y2="935" stroke="${p.textSub}" stroke-width="2.5"/>
  <text x="380" y="972" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="20" fill="${p.textMain}">Authorised Company Signatory</text>
  <text x="380" y="1002" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="18" fill="${p.textSub}">Date: ${esc(cfg.issueDate)}</text>

  <rect x="777" y="838" width="200" height="200" rx="16" fill="#F8FAFC" stroke="${p.border}" stroke-width="3"/>
  <text x="877" y="928" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="18" fill="${p.primary}">QR VERIFY</text>
  <text x="877" y="958" text-anchor="middle" font-family="monospace" font-weight="700" font-size="15" fill="${p.textMain}">${esc(cfg.docCode)}</text>
  <text x="877" y="988" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="13" fill="${p.textSub}">/verify/token</text>

  <line x1="1184" y1="935" x2="1564" y2="935" stroke="${p.textSub}" stroke-width="2.5"/>
  <text x="1374" y="972" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="20" fill="${p.textMain}">Doc Ref: ${esc(cfg.docCode)}</text>
  <text x="1374" y="1002" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="18" fill="${p.textSub}">Format: A4 Landscape (300 DPI ready)</text>

  <!-- Mandatory Non-Government Disclaimer (PRD v6.0 §16 & §31) -->
  <rect x="110" y="1078" width="1534" height="72" rx="12" fill="#FFFBEB" stroke="#F59E0B" stroke-width="2"/>
  <text x="877" y="1109" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="16" fill="#78350F">MANDATORY DISCLAIMER: COMPANY-ISSUED INTERNAL DOCUMENT — NOT A GOVERNMENT LICENCE OR STATUTORY REGISTRATION</text>
  <text x="877" y="1133" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="14" fill="#92400E">Verify statutory drug licences &amp; State Pharmacy Council registrations directly with the competent government authority. • Akul Dravin Digitify Solutions</text>
</svg>`;
}

export function generateIdCardSvg(cfg: BrandConfig): string {
  const p = getPalette(cfg.palette);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 1012" width="640" height="1012">
  <rect width="640" height="1012" rx="34" fill="${p.bg1}"/>
  <rect x="0" y="0" width="640" height="235" rx="34" fill="${p.primary}"/>
  <rect x="0" y="190" width="640" height="45" fill="${p.primary}"/>
  <rect x="28" y="28" width="584" height="956" rx="26" fill="none" stroke="${p.gold}" stroke-width="4" opacity="0.6"/>
  ${crestMarkup(320, 128, 1.35, getPalette("light"), "idc")}
  <text x="320" y="295" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="38" fill="${p.textMain}">${esc(cfg.brandName)}</text>
  <circle cx="320" cy="435" r="96" fill="#E6F5F1" stroke="${p.gold}" stroke-width="6"/>
  <text x="320" y="452" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="54" fill="${p.primary}">${esc(cfg.recipientName.slice(0, 2).toUpperCase())}</text>
  <text x="320" y="590" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="38" fill="${p.textMain}">${esc(cfg.recipientName)}</text>
  <rect x="115" y="618" width="410" height="44" rx="22" fill="${p.primary}"/>
  <text x="320" y="647" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="18" letter-spacing="2" fill="#FFFFFF">${esc(cfg.roleTitle.toUpperCase())}</text>
  <text x="320" y="716" text-anchor="middle" font-family="monospace" font-weight="800" font-size="24" fill="${p.textMain}">ID: ${esc(cfg.docCode)}</text>
  <text x="320" y="756" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="18" fill="${p.textSub}">${esc(cfg.partnerName)}</text>
  <rect x="235" y="790" width="170" height="110" rx="12" fill="#F8FAFC" stroke="${p.border}" stroke-width="2"/>
  <text x="320" y="844" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="16" fill="${p.primary}">QR VERIFY</text>
  <text x="320" y="870" text-anchor="middle" font-family="monospace" font-size="13" fill="${p.textSub}">CR80 • 2.13×3.38 in</text>
  <text x="320" y="948" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="12" fill="${p.textSub}">Company ID Only — Not a Government Licence</text>
</svg>`;
}

export function generateVisitingCardSvg(cfg: BrandConfig): string {
  const p = getPalette(cfg.palette);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1050 600" width="1050" height="600">
  <rect width="1050" height="600" rx="28" fill="${p.bg1}"/>
  <rect x="0" y="0" width="18" height="600" fill="${p.primary}"/>
  <rect x="18" y="0" width="8" height="600" fill="${p.gold}"/>
  <circle cx="960" cy="110" r="220" fill="${p.primary}" opacity="0.09"/>
  ${crestMarkup(145, 165, 1.45, p, "vc")}
  <text x="245" y="155" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="48" fill="${p.textMain}">${esc(cfg.brandName)}</text>
  <text x="245" y="200" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="22" fill="${p.primary}">${esc(cfg.tagline)}</text>
  <line x1="80" y1="275" x2="970" y2="275" stroke="${p.border}" stroke-width="2.5"/>
  <text x="80" y="348" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="38" fill="${p.textMain}">${esc(cfg.recipientName)}</text>
  <text x="80" y="392" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="22" letter-spacing="1.5" fill="${p.primary}">${esc(cfg.roleTitle.toUpperCase())}  •  ${esc(cfg.partnerName)}</text>
  <text x="80" y="468" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="24" fill="${p.textMain}">📞  ${esc(cfg.phone)}     🌐  ${esc(cfg.website)}</text>
  <text x="80" y="516" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="20" fill="${p.textSub}">📍  ${esc(cfg.address)}</text>
  <text x="970" y="562" text-anchor="end" font-family="Inter,Arial,sans-serif" font-weight="600" font-size="14" fill="${p.textSub}">Standard Print Card • 3.5 × 2 in</text>
</svg>`;
}
