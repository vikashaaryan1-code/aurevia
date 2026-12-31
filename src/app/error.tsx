"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function GlobalSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[AUREVIA_CLIENT_ERROR]", error);
  }, [error]);

  async function clearCacheAndReload() {
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // ignore
    }
    window.location.reload();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4fbfa] p-6">
      <div className="max-w-md w-full rounded-3xl border border-slate-200 bg-white p-6 shadow-xl space-y-4 text-center">
        <div className="text-xs font-extrabold uppercase tracking-wider text-rose-600">
          Client Recovery Mode
        </div>
        <h2 className="text-xl font-extrabold text-navy">Something went wrong loading this view</h2>
        <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 font-mono break-words">
          {error?.message || "Unexpected client exception"}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button onClick={() => reset()} className="btn-primary text-xs py-2 px-4">
            Try Again
          </button>
          <button onClick={clearCacheAndReload} className="btn-gold text-xs py-2 px-4">
            Clear Cache &amp; Reload
          </button>
          <Link href="/" className="btn-secondary text-xs py-2 px-4">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
