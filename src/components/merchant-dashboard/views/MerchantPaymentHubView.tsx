"use client";

import { QrCode, Monitor, Smartphone, Globe, ExternalLink, Loader2, AlertTriangle } from "lucide-react";
import { shortAddress } from "@/lib/api";
import { StaticStablecoinQrList } from "@/components/business/StaticStablecoinQrList";
import { XagoRampWidget } from "@/components/business/XagoRampWidget";
import type { BusinessProfile } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  business: BusinessProfile | null;
  token: string;
  demoMode: boolean;
  onOpenVendorQr: () => void;
  onViewTransactions: () => void;
  gatewayTestAmount: string;
  setGatewayTestAmount: (v: string) => void;
  gatewayTestOrderId: string;
  setGatewayTestOrderId: (v: string) => void;
  gatewayTestLoading: boolean;
  onGatewayTest: () => void;
  onProfileRefresh: () => void;
};

export function MerchantPaymentHubView({
  business,
  token,
  demoMode,
  onOpenVendorQr,
  onViewTransactions,
  gatewayTestAmount,
  setGatewayTestAmount,
  gatewayTestOrderId,
  setGatewayTestOrderId,
  gatewayTestLoading,
  onGatewayTest,
  onProfileRefresh,
}: Props) {
  const wallet = business?.businessWallet?.publicKey || business?.walletAddress || "";
  const hasWallet = Boolean(wallet);

  return (
    <>
      <div className="payment-hub-intro card reveal">
        <div>
          <span className="eyebrow">PAYMENT WORKSPACE</span>
          <h2>One place to create, route and track payments.</h2>
          <p>In-person QR checkout is the primary flow. Online gateway pricing and other payment paths stay clearly separated.</p>
        </div>
        <button type="button" className="btn primary magnetic" onClick={onOpenVendorQr}>
          <QrCode size={17} />
          Open QR generator
        </button>
      </div>

      <div className="grid payment-hub-grid">
        {[
          {
            title: "In-person QR",
            icon: QrCode,
            text: "Create a customer invoice with USDC, SPL tokens, native and wrapped payment options.",
            action: onOpenVendorQr,
            label: "Open QR generator",
          },
          {
            title: "Online checkout",
            icon: Monitor,
            text: "Accept online crypto checkout through a hosted gateway. Published gateway rate: 1.6%.",
            action: onViewTransactions,
            label: "View transactions",
          },
          {
            title: "Reusable QR",
            icon: Smartphone,
            text: "Create reusable in-store QR experiences via the static stablecoin list below.",
            action: onOpenVendorQr,
            label: "Open QR generator",
          },
        ].map((card, k) => {
          const Icon = card.icon;
          return (
            <div className="card tilt-card reveal" key={card.title}>
              <span className="box">
                <Icon size={20} />
              </span>
              <span className="eyebrow">0{k + 1}</span>
              <h2>{card.title}</h2>
              <p>{card.text}</p>
              <button type="button" className="btn" onClick={card.action}>
                <Icon size={16} />
                {card.label}
              </button>
            </div>
          );
        })}
      </div>

      <div className="card reveal" style={{ padding: 21 }}>
        <div className="row between" style={{ marginBottom: 16 }}>
          <div className="row" style={{ gap: 12 }}>
            <span className="box">
              <QrCode size={22} />
            </span>
            <div>
              <h2 style={{ margin: 0 }}>In-Person QR Generator</h2>
              <p style={{ margin: "4px 0 0" }}>
                Business wallet:{" "}
                <span style={{ fontFamily: "monospace", fontSize: 12 }}>
                  {hasWallet ? shortAddress(wallet) : "Not set"}
                </span>
              </p>
            </div>
          </div>
          <button type="button" className="btn primary" onClick={onOpenVendorQr}>
            <ExternalLink size={16} />
            Open QR Generator
          </button>
        </div>
      </div>

      <div className="card reveal merchant-embedded-panel">
        <div className="row" style={{ gap: 12, marginBottom: 16 }}>
          <span className="box">
            <Globe size={22} />
          </span>
          <div>
            <h2>Online Payment Gateway</h2>
            <p>Test SlicePay checkout at pay.slicechain.io (1.6% fee)</p>
          </div>
        </div>
        <div className="row wrap" style={{ gap: 12 }}>
          <div style={{ flex: 1, minWidth: 140 }}>
            <Label className="text-xs">Amount (USD)</Label>
            <div className="amount-input" style={{ marginTop: 6 }}>
              <span>$</span>
              <input
                type="number"
                min={1}
                step={0.01}
                value={gatewayTestAmount}
                onChange={(e) => setGatewayTestAmount(e.target.value)}
                placeholder="25.00"
              />
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 140 }}>
            <Label className="text-xs">Order ID</Label>
            <Input
              value={gatewayTestOrderId}
              onChange={(e) => setGatewayTestOrderId(e.target.value)}
              className="font-mono text-xs"
              style={{ marginTop: 6 }}
            />
          </div>
        </div>
        <button
          type="button"
          className="btn primary"
          style={{ width: "100%", marginTop: 16 }}
          onClick={onGatewayTest}
          disabled={gatewayTestLoading || !hasWallet}
        >
          {gatewayTestLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Opening checkout…
            </>
          ) : (
            <>
              <ExternalLink size={16} />
              Launch Test Checkout
            </>
          )}
        </button>
        {!hasWallet && (
          <p style={{ fontSize: 12, color: "var(--o)", marginTop: 8, display: "flex", alignItems: "center", gap: 6 }}>
            <AlertTriangle size={14} />
            Set a wallet address in Settings to test the gateway.
          </p>
        )}
      </div>

      <div className="merchant-embedded-panel">
        <StaticStablecoinQrList
          token={token}
          businessId={business?._id}
          businessName={business?.businessName}
          businessWallet={wallet || undefined}
        />
      </div>

      <div className="merchant-embedded-panel">
        <XagoRampWidget
          token={token}
          business={business}
          compact
          context="pos"
          demoMode={demoMode}
          onProfileRefresh={onProfileRefresh}
        />
      </div>
    </>
  );
}