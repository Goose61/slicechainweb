"use client";

import { useEffect, useRef, useCallback } from "react";

export function useReducedMotion(): boolean {
  const ref = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      ref.current = mq.matches;
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function usePageMotion(sectionRef: React.RefObject<HTMLElement | null>, activeKey: string) {
  const reduced =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    section.classList.remove("page-enter");
    void section.offsetWidth;
    section.classList.add("page-enter");

    const reveals = section.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)");
    if (reduced || !("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    reveals.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeKey, reduced, sectionRef]);
}

export function useTiltCard(containerRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const cards = root.querySelectorAll<HTMLElement>(".tilt-card");
    const cleanups: (() => void)[] = [];

    cards.forEach((card) => {
      let lastX = 0;
      let lastY = 0;
      let velocity = 0;
      let raf = 0;

      const onMove = (e: PointerEvent) => {
        if (reduced || e.pointerType === "touch") return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        velocity = Math.min(1.6, Math.hypot(x - lastX, y - lastY) * 18);
        lastX = x;
        lastY = y;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.setProperty("--tilt-x", `${(0.5 - y) * 4.2 * velocity}deg`);
          card.style.setProperty("--tilt-y", `${(x - 0.5) * 5.2 * velocity}deg`);
          card.style.setProperty("--tilt-lx", `${x * 100}%`);
          card.style.setProperty("--tilt-ly", `${y * 100}%`);
          card.classList.add("is-tilting");
        });
      };

      const onLeave = () => {
        cancelAnimationFrame(raf);
        card.classList.remove("is-tilting");
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      };

      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", onLeave);
        cancelAnimationFrame(raf);
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, [containerRef]);
}

export function useMerchantTheme(storageKey = "blueTheme") {
  const apply = useCallback((dark: boolean) => {
    const el = document.querySelector<HTMLElement>(".slice-merchant");
    if (!el) return;
    el.classList.toggle("dark", dark);
    try {
      localStorage.setItem(storageKey, dark ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      apply(stored !== "light");
    } catch {
      apply(true);
    }
  }, [apply, storageKey]);

  const toggle = useCallback(() => {
    const el = document.querySelector<HTMLElement>(".slice-merchant");
    if (!el) return;
    apply(!el.classList.contains("dark"));
  }, [apply]);

  return { toggle, apply };
}