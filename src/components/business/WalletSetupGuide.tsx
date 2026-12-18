"use client";

import { ExternalLink } from "lucide-react";

/** Recommend Bitget Wallet — single 0x address for Avalanche USDC payouts (Solana checkout auto-settles). */
export function WalletSetupGuide({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-lg border border-blue-200 bg-blue-50/80 p-4 text-sm text-blue-950 ${className}`}>
      <p className="font-medium mb-2">Payout wallet (recommended: Bitget Wallet)</p>
      <ol className="list-decimal list-inside space-y-1.5 text-blue-900/90">
        <li>
          Install{" "}
          <a
            href="https://web3.bitget.com/en/wallet-download"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline inline-flex items-center gap-0.5"
          >
            Bitget Wallet <ExternalLink className="w-3 h-3" />
          </a>{" "}
          (mobile or browser extension).
        </li>
        <li>
          Create or import a wallet. Copy your <strong>0x address</strong> — this is your Avalanche USDC payout address.
        </li>
        <li>
          In Bitget, add the <strong>Avalanche C-Chain</strong> network so you can see USDC after payouts settle.
        </li>
      </ol>
      <p className="mt-2 text-xs text-blue-800/80">
        Customers can still pay with Solana Pay; we settle your share to this Avalanche address automatically.
      </p>
    </div>
  );
}