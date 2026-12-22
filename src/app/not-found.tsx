"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const LOGO = "/landing-assets/images/pizza/pizzaimages/main_logo.png";
const MARKETING_HOME = "https://slicechain.io/";
const HEALTH_URL = "https://api.slicechain.io/api/health";

type Mode = "checking" | "missing" | "restricted";

export default function NotFound() {
  const [mode, setMode] = useState<Mode>("checking");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);

    fetch(HEALTH_URL, { signal: controller.signal, cache: "no-store" })
      .then((res) => setMode(res.ok ? "missing" : "restricted"))
      .catch(() => setMode("restricted"))
      .finally(() => window.clearTimeout(timer));

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  const restricted = mode === "restricted";

  return (
    <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-lg text-center">
        <Image
          src={LOGO}
          alt="SlicePay"
          width={72}
          height={72}
          className="mx-auto mb-8 h-16 w-16 object-contain"
          priority
        />
        {mode === "checking" ? (
          <p className="text-sm text-slate-400">Checking SlicePay status…</p>
        ) : restricted ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-300/90">
              Attack mode
            </p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              SlicePay is temporarily restricted
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              We are under attack mode. Services have been restricted until it is safe to use SlicePay again.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Payments, sign-in, and dashboards are unavailable during this restriction. Please try again later.
            </p>
          </>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">404</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight">Page not found</h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              That address is not on SlicePay.
            </p>
            <a
              href={MARKETING_HOME}
              className="mt-8 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-900"
            >
              Back to SlicePay
            </a>
          </>
        )}
      </div>
    </main>
  );
}
