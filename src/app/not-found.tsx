"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ServiceRestricted } from "@/components/ServiceRestricted";
import { isApiReachable } from "@/lib/apiHealth";

const LOGO = "/landing-assets/images/pizza/pizzaimages/main_logo.png";
const MARKETING_HOME = "https://slicechain.io/";

type Mode = "checking" | "missing" | "restricted";

export default function NotFound() {
  const [mode, setMode] = useState<Mode>("checking");

  useEffect(() => {
    let cancelled = false;
    isApiReachable().then((up) => {
      if (!cancelled) setMode(up ? "missing" : "restricted");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (mode === "restricted") return <ServiceRestricted />;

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
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">404</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight">Page not found</h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300">That address is not on SlicePay.</p>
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
