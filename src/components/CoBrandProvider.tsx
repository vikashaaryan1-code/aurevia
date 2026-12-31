"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type BrandKitPreset =
  | "AUREVIA_EMERALD"
  | "ROYAL_NAVY"
  | "CLINICAL_TEAL"
  | "PRESTIGE_GOLD"
  | "CUSTOM";

export interface CoBrandConfig {
  partnerEnabled: boolean;
  partnerName: string;
  partnerLegalName: string;
  partnerCity: string;
  partnerTagline: string;
  partnerCode: string;
  partnerColor: string;
  partnerDarkColor: string;
  partnerGoldColor: string;
  brandKitPreset: BrandKitPreset;
  partnerLogoDataUrl: string | null; // Optional PNG/SVG uploaded logo
  partnerPhone: string;
  partnerEmail: string;
  partnerLicenceRef: string;
  activePlanName: string;
  activePlanExpiry: string; // YYYY-MM-DD
}

export const DEFAULT_COBRAND: CoBrandConfig = {
  partnerEnabled: true,
  partnerName: "Makkah Smart Pharmacy",
  partnerLegalName: "Makkah Pharmacy Retail Pvt. Ltd.",
  partnerCity: "F1-01 Noida Sec 15, Noida, UP 201301",
  partnerTagline: "Authorised Network Partner",
  partnerCode: "ADPH-FR-000123",
  partnerColor: "#0D9488",
  partnerDarkColor: "#03265A",
  partnerGoldColor: "#D49B27",
  brandKitPreset: "AUREVIA_EMERALD",
  partnerLogoDataUrl: null,
  partnerPhone: "+91-98765-43210",
  partnerEmail: "contact@aurevia.akuldravin.com",
  partnerLicenceRef: "DL-BR-PAT-20/21-DEMO",
  activePlanName: "Franchise Network",
  activePlanExpiry: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
};

const STORAGE_KEY = "aurevia_cobrand_v7";

interface CoBrandContextValue {
  config: CoBrandConfig;
  updateConfig: (patch: Partial<CoBrandConfig>) => void;
  resetConfig: () => void;
}

const CoBrandContext = createContext<CoBrandContextValue>({
  config: DEFAULT_COBRAND,
  updateConfig: () => {},
  resetConfig: () => {},
});

export function CoBrandProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<CoBrandConfig>(DEFAULT_COBRAND);
  const [canSyncDb, setCanSyncDb] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CoBrandConfig>;
        setConfig((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore corrupted storage
    }

    // Synchronize with tenant DB when authenticated (DB takes precedence)
    fetch("/api/v1/tenant/cobrand")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.ok && json.data?.cobrand) {
          setCanSyncDb(Boolean(json.data.canEdit));
          setConfig((prev) => {
            const merged = { ...prev, ...json.data.cobrand };
            try {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            } catch {
              // ignore quota errors
            }
            return merged;
          });
        }
      })
      .catch(() => {
        // Offline / guest fallback retains localStorage
      });
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.style.setProperty("--cobrand-primary", config.partnerColor || "#0D9488");
    root.style.setProperty("--cobrand-dark", config.partnerDarkColor || "#062447");
    root.style.setProperty("--cobrand-gold", config.partnerGoldColor || "#C99622");
  }, [config.partnerColor, config.partnerDarkColor, config.partnerGoldColor]);

  function updateConfig(patch: Partial<CoBrandConfig>) {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      if (canSyncDb) {
        fetch("/api/v1/tenant/cobrand", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            partnerEnabled: next.partnerEnabled,
            partnerName: next.partnerName,
            partnerLegalName: next.partnerLegalName,
            partnerCity: next.partnerCity,
            partnerTagline: next.partnerTagline,
            partnerCode: next.partnerCode,
            partnerColor: next.partnerColor,
            partnerDarkColor: next.partnerDarkColor,
            partnerGoldColor: next.partnerGoldColor,
            brandKitPreset: next.brandKitPreset,
            partnerLogoDataUrl: next.partnerLogoDataUrl,
            partnerPhone: next.partnerPhone,
            partnerEmail: next.partnerEmail,
            partnerLicenceRef: next.partnerLicenceRef,
          }),
        }).catch(() => {});
      }
      return next;
    });
  }

  function resetConfig() {
    setConfig(DEFAULT_COBRAND);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  return (
    <CoBrandContext.Provider value={{ config, updateConfig, resetConfig }}>
      {children}
    </CoBrandContext.Provider>
  );
}

export function useCoBrand() {
  return useContext(CoBrandContext);
}

/**
 * Dual-Logo Partner Mark — renders uploaded PNG/SVG logo or a crisp vector monogram crest.
 */
export function PartnerLogoBadge({
  config,
  size = "sm",
}: {
  config: CoBrandConfig;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const initials = (config.partnerName || "PR")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  const boxClass =
    size === "xs"
      ? "h-7 w-7 rounded-lg text-[10px]"
      : size === "md"
      ? "h-11 w-11 rounded-xl text-sm"
      : size === "lg"
      ? "h-14 w-14 rounded-2xl text-base"
      : "h-9 w-9 rounded-xl text-xs";

  if (config.partnerLogoDataUrl) {
    return (
      <img
        src={config.partnerLogoDataUrl}
        alt={config.partnerName}
        className={`${boxClass} shrink-0 object-contain bg-white border border-slate-200 p-0.5 shadow-sm`}
      />
    );
  }

  return (
    <div
      className={`${boxClass} shrink-0 flex items-center justify-center font-extrabold text-white border border-white/60 shadow-sm`}
      style={{
        background: `linear-gradient(135deg, ${config.partnerColor || "#087F68"}, #062447)`,
      }}
      title={config.partnerName}
    >
      {initials || "P"}
    </div>
  );
}

/**
 * Reusable Dual-Logo Lockup (HQ Master Brand + Franchise Partner Logo)
 * Strictly follows PRD v2.0 §2 Co-Brand Governance ("Powered by AUREVIA HEALTH").
 */
export function DualBrandLockup({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { config } = useCoBrand();

  if (!config.partnerEnabled) {
    return null;
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-xl border border-amber-200/80 bg-gradient-to-r from-white/95 to-emerald-light/60 px-2 py-1 shadow-sm ${
        compact ? "max-w-[180px]" : "max-w-[260px]"
      }`}
      title={`Partner: ${config.partnerName} (${config.partnerCode}) • Powered by Akul Dravin Pvt Ltd`}
    >
      <PartnerLogoBadge config={config} size="xs" />
      <div className="min-w-0 leading-tight">
        <div className="text-[10px] font-extrabold text-navy truncate">
          {config.partnerName}
        </div>
        <div className="text-[8.5px] font-bold text-emerald-brand uppercase tracking-wider truncate">
          {compact ? "Powered by Akul Dravin" : `Powered by Akul Dravin Pvt Ltd • ${config.partnerCity}`}
        </div>
      </div>
    </div>
  );
}
