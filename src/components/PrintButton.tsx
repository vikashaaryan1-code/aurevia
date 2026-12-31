"use client";

import React, { useEffect } from "react";
import { Printer } from "lucide-react";

export function PrintButton({
  label = "Print / Save PDF",
  autoPrint = false,
  className = "btn-navy py-2 text-xs",
}: {
  label?: string;
  autoPrint?: boolean;
  className?: string;
}) {
  useEffect(() => {
    if (autoPrint && typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("print") === "1") {
        const timer = setTimeout(() => window.print(), 450);
        return () => clearTimeout(timer);
      }
    }
  }, [autoPrint]);

  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={`no-print ${className}`}
    >
      <Printer className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
