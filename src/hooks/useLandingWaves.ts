"use client";

import { useEffect } from "react";

type WaveField = {
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  host: HTMLElement;
  w: number;
  h: number;
  on: boolean;
  mx: number;
  my: number;
  tm: number;
  rips: { x: number; y: number; t: number }[];
  amp: number;
  lines: number;
  by: number;
  org: boolean;
  draw: (t: number) => void;
};

export function useLandingWaves(root: Element | null) {
  useEffect(() => {
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvases = [...root.querySelectorAll("canvas.waves")] as HTMLCanvasElement[];
    if (!canvases.length) return;

    const waveFields: WaveField[] = canvases.map((cv) => {
      const ctx = cv.getContext("2d");
      if (!ctx) throw new Error("canvas 2d");
      const host = cv.parentElement!;
      const amp = +cv.dataset.amp! || 1;
      const lines = +cv.dataset.lines! || 7;
      const by = +cv.dataset.y! || 0.6;
      const org = cv.dataset.hue === "org";
      const f: WaveField = {
        cv,
        ctx,
        host,
        w: 0,
        h: 0,
        on: false,
        mx: -9999,
        my: 0,
        tm: 0,
        rips: [],
        amp,
        lines,
        by,
        org,
        draw: () => {},
      };

      const size = () => {
        const r = host.getBoundingClientRect();
        const d = Math.min(devicePixelRatio || 1, 2);
        f.w = r.width;
        f.h = r.height;
        cv.width = r.width * d;
        cv.height = r.height * d;
        ctx.setTransform(d, 0, 0, d, 0, 0);
        if (reduce) f.draw(0);
      };

      f.draw = (t) => {
        const { w, h } = f;
        ctx.clearRect(0, 0, w, h);
        f.tm += ((f.mx > -999 ? 1 : 0) - f.tm) * 0.05;
        for (let i = 0; i < lines; i++) {
          const k = i / (lines - 1 || 1);
          const base = h * by + (k - 0.5) * h * 0.32;
          const a = (14 + 26 * Math.sin(k * Math.PI)) * amp;
          const ph = i * 0.55;
          const sp = 0.00022 + k * 0.00012;
          const g = ctx.createLinearGradient(0, 0, w, 0);
          const c = org ? "245,179,107" : i % 3 === 0 ? "143,174,255" : "91,130,255";
          g.addColorStop(0, `rgba(${c},0)`);
          g.addColorStop(0.3, `rgba(${c},${0.16 + k * 0.14})`);
          g.addColorStop(0.75, `rgba(${c},${0.26 + k * 0.12})`);
          g.addColorStop(1, `rgba(${c},0)`);
          ctx.beginPath();
          ctx.lineWidth = i % 3 === 0 ? 1.4 : 1;
          ctx.strokeStyle = g;
          for (let x = 0; x <= w + 8; x += 8) {
            let y =
              base +
              Math.sin(x * 0.0042 + t * sp * 6 + ph) * a +
              Math.sin(x * 0.011 - t * sp * 4 + ph * 1.7) * a * 0.35;
            const dx = x - f.mx;
            y += Math.exp(-(dx * dx) / 36000) * (f.my - base) * 0.12 * f.tm;
            for (const r of f.rips) {
              const age = (t - r.t) / 1000;
              const dd = Math.hypot(x - r.x, y - r.y) - age * 420;
              if (age < 1.6)
                y += Math.exp(-(dd * dd) / 900) * 10 * (1 - age / 1.6) * Math.sin(dd * 0.08);
            }
            x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
        f.rips = f.rips.filter((r) => t - r.t < 1600);
        for (const r of f.rips) {
          const age = (t - r.t) / 1600;
          ctx.beginPath();
          ctx.arc(r.x, r.y, age * 260, 0, 7);
          ctx.strokeStyle = `rgba(${org ? "245,179,107" : "143,174,255"},${0.35 * (1 - age)})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      };

      const ro = new ResizeObserver(size);
      ro.observe(host);
      size();
      (f as WaveField & { ro?: ResizeObserver }).ro = ro;
      host.addEventListener(
        "pointermove",
        (e) => {
          const r = host.getBoundingClientRect();
          f.mx = e.clientX - r.left;
          f.my = e.clientY - r.top;
        },
        { passive: true }
      );
      host.addEventListener("pointerleave", () => {
        f.mx = -9999;
      });
      host.addEventListener("pointerdown", (e) => {
        if (reduce) return;
        const r = host.getBoundingClientRect();
        f.rips.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() });
      });

      return f;
    });

    const wvIO = new IntersectionObserver((es) => {
      es.forEach((e) => {
        const field = waveFields.find((x) => x.host === e.target);
        if (field) field.on = e.isIntersecting;
      });
    });
    waveFields.forEach((f) => {
      wvIO.observe(f.host);
      // Fixed full-page backdrop should always animate
      if (f.host.classList.contains("landing-backdrop")) f.on = true;
    });

    let raf = 0;
    if (!reduce) {
      const loop = (t: number) => {
        if (!document.hidden) waveFields.forEach((f) => f.on && f.draw(t));
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else {
      waveFields.forEach((f) => f.draw(0));
    }

    return () => {
      cancelAnimationFrame(raf);
      wvIO.disconnect();
      waveFields.forEach((f) => (f as WaveField & { ro?: ResizeObserver }).ro?.disconnect());
    };
  }, [root]);
}