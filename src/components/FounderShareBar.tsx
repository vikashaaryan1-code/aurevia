"use client";

import React, { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function FounderShareBar({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard && url) {
      await navigator.clipboard.writeText(url).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <button type="button" onClick={handleShare} className="btn-secondary py-2 px-4 text-xs">
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-brand" /> : <Share2 className="h-3.5 w-3.5" />}
      {copied ? "Profile Link Copied" : "Share Executive Profile"}
    </button>
  );
}
