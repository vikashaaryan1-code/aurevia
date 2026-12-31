"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Megaphone, Sparkles } from "lucide-react";

interface ShowcaseBanner {
  id: string;
  advertiserName: string;
  campaignName: string;
  destinationUrl: string;
  creativeImageUrl: string;
  placementSlot: string;
  sponsoredLabel: string;
}

interface Announcement {
  id: string;
  badge: string;
  title: string;
  ctaLabel: string;
  href: string;
}

export function DynamicBannerStrip() {
  const [banners, setBanners] = useState<ShowcaseBanner[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    fetch("/api/v1/public/showcase?slot=HOMEPAGE&track=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.ok && json.data) {
          setBanners(json.data.banners || []);
          setAnnouncements(json.data.announcements || []);
        }
      })
      .catch(() => {});
  }, []);

  function trackClick(placementId: string) {
    fetch("/api/v1/public/showcase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TRACK_CLICK", placementId }),
    }).catch(() => {});
  }

  if (banners.length === 0 && announcements.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 space-y-4">
      {announcements.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {announcements.map((a) => (
            <Link
              key={a.id}
              href={a.href}
              className="glass-3d px-4 py-3 flex items-center justify-between gap-3 border-emerald-border/80 hover:border-emerald-brand transition-all"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0 rounded-full bg-[#041E42] text-[#D49B27] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider">
                  {a.badge}
                </span>
                <span className="text-xs font-bold text-navy truncate">{a.title}</span>
              </div>
              <span className="shrink-0 text-[11px] font-extrabold text-emerald-brand flex items-center gap-1">
                {a.ctaLabel} <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </div>
      )}

      {banners.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {banners.slice(0, 3).map((b) => (
            <a
              key={b.id}
              href={b.destinationUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackClick(b.id)}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm hover:shadow-lg transition-all"
            >
              <div className="relative h-32 overflow-hidden">
                <img
                  src={b.creativeImageUrl || "/images/banner-franchise-cobrand.jpg"}
                  alt={b.campaignName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#041E42]/85 via-[#041E42]/30 to-transparent" />
                <span className="absolute top-2.5 right-2.5 rounded-full bg-white/90 text-[#041E42] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <Megaphone className="h-2.5 w-2.5 text-[#D49B27]" /> {b.sponsoredLabel || "Sponsored"}
                </span>
                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <div className="text-[10px] font-bold text-[#D49B27] uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> {b.advertiserName}
                  </div>
                  <div className="text-xs font-extrabold truncate">{b.campaignName}</div>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
