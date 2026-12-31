"use client";

import React, { useEffect, useState } from "react";
import { CloudOff, RefreshCw, Wifi } from "lucide-react";

/**
 * Registers the Offline-First PWA Service Worker, displays live Online/Offline status,
 * and shows queued offline action count per PRD v2.0 §5.3 (stale data notice + safe sync).
 */
export function PwaManager() {
  const [online, setOnline] = useState(true);
  const [justRestored, setJustRestored] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);

  useEffect(() => {
    setOnline(navigator.onLine);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const readQueue = () => {
      try {
        const raw = localStorage.getItem("adph_offline_queue");
        const arr = raw ? JSON.parse(raw) : [];
        setQueuedCount(Array.isArray(arr) ? arr.length : 0);
      } catch {
        setQueuedCount(0);
      }
    };
    readQueue();

    const onOnline = () => {
      setOnline(true);
      setJustRestored(true);
      readQueue();
      setTimeout(() => setJustRestored(false), 3500);
    };
    const onOffline = () => {
      setOnline(false);
      readQueue();
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("storage", readQueue);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("storage", readQueue);
    };
  }, []);

  if (online && !justRestored && queuedCount === 0) return null;

  return (
    <div className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-2xl backdrop-blur-xl transition-all"
      style={{
        background: online ? "rgba(8, 127, 104, 0.92)" : "rgba(7, 26, 36, 0.94)",
        borderColor: online ? "rgba(255,255,255,0.28)" : "rgba(213, 180, 90, 0.5)",
        color: "#ffffff",
      }}
    >
      {online ? <Wifi className="h-4 w-4 text-gold-brand" /> : <CloudOff className="h-4 w-4 text-gold-brand" />}
      <span>
        {!online
          ? "Offline Mode — Cached catalogue active (stock/pricing may be stale; Rx ops paused)"
          : justRestored
          ? "Back online! Live data synced."
          : `${queuedCount} local offline draft(s) — resubmit online`}
      </span>
      {online && queuedCount > 0 && (
        <button
          onClick={() => {
            localStorage.removeItem("adph_offline_queue");
            setQueuedCount(0);
          }}
          title="Clears local browser drafts only; does not auto-submit to server."
          className="inline-flex items-center gap-1 rounded-lg bg-gold-brand px-2.5 py-1 text-[10px] font-extrabold text-navy"
        >
          <RefreshCw className="h-3 w-3" /> Discard Drafts
        </button>
      )}
    </div>
  );
}
