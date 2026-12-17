"use client";

import type { BusinessProfile } from "@/lib/api";
import { XagoRampWidget } from "@/components/business/XagoRampWidget";

interface XagoSettlementPanelProps {
  token: string;
  business: BusinessProfile | null;
  demoMode?: boolean;
  onProfileRefresh?: () => void;
}

/** Full-width dashboard panel for Xago on/off-ramp configuration. */
export function XagoSettlementPanel({
  token,
  business,
  demoMode,
  onProfileRefresh,
}: XagoSettlementPanelProps) {
  return (
    <XagoRampWidget
      token={token}
      business={business}
      context="dashboard"
      demoMode={demoMode}
      onProfileRefresh={onProfileRefresh}
    />
  );
}