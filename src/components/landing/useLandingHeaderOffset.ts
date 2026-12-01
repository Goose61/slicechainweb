"use client";

import { useEffect } from "react";

/** Keeps scroll padding and hero offset in sync with fixed header height (banner + nav). */
export function useLandingHeaderOffset(headerId = "landing-header") {
  useEffect(() => {
    const el = document.getElementById(headerId);
    if (!el) return;

    const apply = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      document.documentElement.style.setProperty("--landing-header-h", `${h}px`);
    };

    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    window.addEventListener("resize", apply, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, [headerId]);
}