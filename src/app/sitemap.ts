import type { MetadataRoute } from "next";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://aurevia.akuldravin.com").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes: Array<{ path: string; priority: number; freq: "daily" | "weekly" | "monthly" }> = [
    { path: "/", priority: 1.0, freq: "daily" },
    { path: "/explore/robotics", priority: 0.95, freq: "weekly" },
    { path: "/explore/hms-suite", priority: 0.95, freq: "weekly" },
    { path: "/explore/clinic", priority: 0.9, freq: "weekly" },
    { path: "/explore/hospital", priority: 0.9, freq: "weekly" },
    { path: "/explore/pharmacy", priority: 0.9, freq: "weekly" },
    { path: "/explore/diagnostics", priority: 0.9, freq: "weekly" },
    { path: "/explore/darkstore", priority: 0.85, freq: "weekly" },
    { path: "/explore/suitcase", priority: 0.85, freq: "weekly" },
    { path: "/explore/documents-studio", priority: 0.85, freq: "weekly" },
    { path: "/explore/marketing-hub", priority: 0.85, freq: "weekly" },
    { path: "/explore/commissions", priority: 0.8, freq: "weekly" },
    { path: "/explore/whatsapp-bot", priority: 0.9, freq: "weekly" },
    { path: "/explore/franchise", priority: 0.9, freq: "weekly" },
    { path: "/explore/mobile-pwa", priority: 0.9, freq: "weekly" },
    { path: "/explore/super-care", priority: 0.95, freq: "weekly" },
    { path: "/explore/compliance", priority: 0.85, freq: "weekly" },
    { path: "/explore/training-kit", priority: 0.85, freq: "weekly" },
    { path: "/explore/merchandise", priority: 0.85, freq: "weekly" },
    { path: "/directory", priority: 0.95, freq: "daily" },
    { path: "/patient", priority: 0.95, freq: "daily" },
    { path: "/knowledge", priority: 0.95, freq: "daily" },
    { path: "/brand-studio", priority: 0.85, freq: "weekly" },
    { path: "/pricing", priority: 0.95, freq: "weekly" },
    { path: "/register", priority: 0.85, freq: "monthly" },
    { path: "/subscribe", priority: 0.8, freq: "monthly" },
    { path: "/compliance-public", priority: 0.8, freq: "weekly" },
    { path: "/verify-batch", priority: 0.75, freq: "weekly" },
    { path: "/about", priority: 0.7, freq: "monthly" },
    { path: "/founder", priority: 0.9, freq: "monthly" },
    { path: "/leadership", priority: 0.85, freq: "monthly" },
    { path: "/contact", priority: 0.7, freq: "monthly" },
    { path: "/privacy", priority: 0.5, freq: "monthly" },
    { path: "/terms", priority: 0.5, freq: "monthly" },
  ];

  return routes.map((r) => ({
    url: `${BASE_URL}${r.path}`,
    lastModified: now,
    changeFrequency: r.freq,
    priority: r.priority,
  }));
}
