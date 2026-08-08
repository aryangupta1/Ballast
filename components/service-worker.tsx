"use client";

import { useEffect } from "react";

/** Registers the offline worker in production only, so development stays fresh. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    // the build stamp gives each deploy its own worker and its own cache
    const build = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
    const register = () => {
      navigator.serviceWorker.register(`/sw.js?v=${build}`).catch(() => {
        // offline support is a nicety; the app works without it
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
