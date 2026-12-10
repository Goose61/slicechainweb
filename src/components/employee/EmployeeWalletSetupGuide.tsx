"use client";

import { WalletSetupGuide } from "@/components/business/WalletSetupGuide";

/** Commission-specific copy wraps the merchant wallet guide. */
export function EmployeeWalletSetupGuide({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <WalletSetupGuide />
      <p className="mt-2 text-xs text-slate-400">
        Solana POS commissions go to your Solana address; Avalanche USDC POS commissions go to your 0x address.
      </p>
    </div>
  );
}