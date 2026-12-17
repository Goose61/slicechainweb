import type { Transaction } from "./api";

/** Merchant payout after platform + employee fees (uses settlement when present). */
export function transactionNetUsd(tx: Transaction): number {
  const net = tx.settlement?.netAmount;
  if (net != null && Number.isFinite(net) && net > 0) return net;
  const gross = tx.amount || 0;
  const fees = tx.fees?.totalFees;
  if (fees != null && fees >= 0) return Math.max(0, gross - fees);
  const platform = tx.fees?.platformFee || 0;
  const vault = tx.fees?.vaultContribution || 0;
  return Math.max(0, gross - platform - vault);
}

export function transactionEmployeeFeeUsd(tx: Transaction): number {
  const total = tx.fees?.totalFees;
  const platform = tx.fees?.platformFee || 0;
  if (total != null && total >= platform) return Math.max(0, total - platform);
  return Math.max(0, (tx.amount || 0) * 0.003);
}

export function transactionTotalFeesUsd(tx: Transaction): number {
  if (tx.fees?.totalFees != null && tx.fees.totalFees >= 0) return tx.fees.totalFees;
  return (tx.fees?.platformFee || 0) + transactionEmployeeFeeUsd(tx) + (tx.fees?.vaultContribution || 0);
}

export function transactionGrossUsd(tx: Transaction): number {
  return tx.amount || 0;
}