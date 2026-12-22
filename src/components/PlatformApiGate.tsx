"use client";

import { useEffect, useState } from "react";
import { ServiceRestricted } from "@/components/ServiceRestricted";
import { isApiReachable } from "@/lib/apiHealth";

type Mode = "checking" | "up" | "down";

export function PlatformApiGate({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("checking");

  useEffect(() => {
    let cancelled = false;
    isApiReachable().then((up) => {
      if (!cancelled) setMode(up ? "up" : "down");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (mode === "down") return <ServiceRestricted />;
  if (mode === "checking") {
    return (
      <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center px-6">
        <p className="text-sm text-slate-400">Checking SlicePay status…</p>
      </main>
    );
  }
  return <>{children}</>;
}
