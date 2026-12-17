"use client";

import { useEffect, useState } from "react";
import { businessApi, getBusinessToken, type BusinessProfile } from "@/lib/api";
import { XagoRampWidget } from "@/components/business/XagoRampWidget";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface XagoCheckoutRampSectionProps {
  /** Checkout session business id — widget only loads when token business matches */
  businessId?: string;
  multichainDepositId?: string | null;
  amountUsd?: number;
}

/**
 * Staff-assisted Xago ramps at checkout (tablet / POS). Requires merchant login on the same device.
 */
export function XagoCheckoutRampSection({
  businessId,
  multichainDepositId,
  amountUsd,
}: XagoCheckoutRampSectionProps) {
  const [token, setToken] = useState<string | null>(null);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [mismatch, setMismatch] = useState(false);

  useEffect(() => {
    setToken(getBusinessToken());
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoading(true);
    businessApi
      .getProfile(token)
      .then((res) => {
        if (cancelled) return;
        const profile = res.business;
        if (businessId && profile?._id && String(profile._id) !== String(businessId)) {
          setMismatch(true);
          setBusiness(null);
          return;
        }
        setBusiness({ ...profile, fiatSettlement: res.fiatSettlement ?? profile.fiatSettlement });
        setMismatch(false);
      })
      .catch(() => {
        if (!cancelled) setBusiness(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, businessId]);

  if (!token) {
    return (
      <Card className="border-dashed border-slate-600 bg-slate-900/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-slate-100">Pay with local fiat (Xago)</CardTitle>
          <CardDescription className="text-slate-400">
            Merchants can sign in on this device to quote fiat→USDC deposits or trigger bank settlement.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 text-slate-400 text-sm gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading Xago…
      </div>
    );
  }

  if (mismatch) {
    return (
      <Card className="border-amber-700/50 bg-amber-950/20">
        <CardContent className="pt-4 text-sm text-amber-100">
          Signed-in merchant does not match this checkout. Log in with the correct business account.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      {amountUsd != null && (
        <p className="text-xs text-slate-400">
          Checkout total: <strong className="text-slate-200">${amountUsd.toFixed(2)} USD</strong>
        </p>
      )}
      <XagoRampWidget
        token={token}
        business={business}
        compact
        context="checkout"
        linkedInvoiceId={multichainDepositId || undefined}
      />
    </div>
  );
}