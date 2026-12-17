"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { businessApi } from "@/lib/api";
import { homeUrl } from "@/lib/siteUrl";
import { Pizza, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { useTurnstile } from "@/hooks/useTurnstile";

const DEMO_STORAGE_KEYS = ["businessToken", "businessEmail", "businessType", "businessId", "demoMode"] as const;

export default function BusinessDemoPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { siteKey, loading: turnstileLoading, loadError, turnstileRequired, widgetRef, getToken, onVerify, onExpire, onError, resetToken } = useTurnstile();

  async function startDemo() {
    const turnstileToken = getToken();
    if (turnstileRequired && !turnstileToken) {
      toast.error("Complete the security check to open the demo.");
      return;
    }
    DEMO_STORAGE_KEYS.forEach((key) => sessionStorage.removeItem(key));
    setLoading(true);
    setError(null);
    try {
      const data = await businessApi.demoLogin(turnstileToken || "");
      sessionStorage.setItem("businessToken", data.token);
      sessionStorage.setItem("businessId", data.businessId);
      sessionStorage.setItem("businessType", data.businessType);
      sessionStorage.setItem("businessEmail", "demo@doughpalooza.com");
      sessionStorage.setItem("demoMode", "true");
      router.replace("/business/demo/dashboard");
    } catch (err: unknown) {
      resetToken();
      const message = err instanceof Error ? err.message : "Could not start demo";
      setError(message);
      toast.error(message);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center mx-auto">
          <Pizza className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-xl font-semibold text-white">Preview the merchant dashboard</h1>
        <p className="text-slate-400 text-sm">Confirm you are a person, then we open Aseem&apos;s Dough Palooza.</p>
        {turnstileLoading ? (
          <p className="text-slate-400 text-sm">Loading security check…</p>
        ) : siteKey ? (
          <TurnstileWidget ref={widgetRef} siteKey={siteKey} onVerify={onVerify} onExpire={onExpire} onError={onError} />
        ) : loadError ? (
          <p className="text-rose-400 text-sm">Security check unavailable. Refresh and try again.</p>
        ) : null}
        {error ? <p className="text-rose-300 text-sm">{error}</p> : null}
        <Button
          className="w-full bg-gradient-to-r from-orange-500 to-rose-500 text-white border-0"
          disabled={loading || turnstileLoading}
          onClick={startDemo}
        >
          {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Opening demo…</> : "Open demo"}
        </Button>
        <a href={homeUrl()} className="text-xs text-slate-500 hover:text-slate-300 block">Back to home</a>
      </div>
    </div>
  );
}
