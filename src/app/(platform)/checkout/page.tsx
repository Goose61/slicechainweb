"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import TravelRuleCheckoutClient from "@/components/checkout/TravelRuleCheckoutClient";
import { resolveTravelRuleCheckoutSessionId } from "@/lib/travelRuleCheckoutSession";

function TravelRuleCheckoutFromQuery() {
  const searchParams = useSearchParams();
  const sessionId = resolveTravelRuleCheckoutSessionId(searchParams);
  return <TravelRuleCheckoutClient sessionId={sessionId} />;
}

export default function TravelRuleCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200">
          Loading checkout…
        </div>
      }
    >
      <TravelRuleCheckoutFromQuery />
    </Suspense>
  );
}