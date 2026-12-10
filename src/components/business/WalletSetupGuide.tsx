"use client";

import { ExternalLink } from "lucide-react";

/** MetaMask supports Solana + EVM in one app; link to official install docs. */
export function WalletSetupGuide({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-lg border border-blue-200 bg-blue-50/80 p-4 text-sm text-blue-950 ${className}`}>
      <p className="font-medium mb-2">Get your payout addresses (recommended: MetaMask)</p>
      <ol className="list-decimal list-inside space-y-1.5 text-blue-900/90">
        <li>
          Install{" "}
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline inline-flex items-center gap-0.5"
          >
            MetaMask <ExternalLink className="w-3 h-3" />
          </a>{" "}
          (browser extension or mobile).
        </li>
        <li>
          Create or import a wallet. Your <strong>0x address</strong> is your EVM / Avalanche USDC payout address.
        </li>
        <li>
          In MetaMask, enable <strong>Solana</strong> in the network list and copy your Solana address for Solana USDC payouts.
        </li>
        <li>
          Or install{" "}
          <a
            href="https://solflare.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline inline-flex items-center gap-0.5"
          >
            Solflare <ExternalLink className="w-3 h-3" />
          </a>{" "}
          for Solana payouts (SlicePay checkout) and MetaMask for EVM, then paste both addresses below.
        </li>
      </ol>
      <p className="mt-2 text-xs text-blue-800/80">
        Solana checkout → Solana wallet; Avalanche USDC checkout → 0x wallet (no bridge fee on those chains).
      </p>
    </div>
  );
}