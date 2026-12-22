"use client";

import { useEffect } from "react";
import type { BrowserModelContext } from "@/lib/webmcp";

export default function AgentTools({ language }: { language: "fr" | "en" }) {
  useEffect(() => {
    const context =
      (document as Document & { modelContext?: BrowserModelContext })
        .modelContext ??
      (navigator as Navigator & { modelContext?: BrowserModelContext })
        .modelContext;
    if (typeof context?.registerTool !== "function") return;
    let disposed = false;
    let release: (() => void) | undefined;
    import("@/lib/webmcp")
      .then(({ registerPublicBrowserTools }) => {
        if (!disposed) release = registerPublicBrowserTools(context, language);
      })
      .catch(() => {}); // This optional feature must not block shop navigation.
    return () => {
      disposed = true;
      release?.();
    };
  }, [language]);
  return null;
}
