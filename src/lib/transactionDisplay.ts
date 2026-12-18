import type { Transaction } from "./api";

function parseTxNotes(tx: Transaction): Record<string, unknown> {
  const raw = (tx as Transaction & { notes?: string }).notes;
  if (!raw || typeof raw !== "string") return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** Merchant payout after platform + employee fees (uses settlement when present). */
export function transactionNetUsd(tx: Transaction): number {
  const net = tx.settlement?.netAmount;
  if (net != null && Number.isFinite(net) && net >= 0) return net;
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
  const meta = parseTxNotes(tx);
  const customerTotal = meta.customerTotalUsd;
  if (typeof customerTotal === "number" && customerTotal > 0) return customerTotal;
  return tx.amount || 0;
}

/** Invoice face value (merchant menu price), not customer bridge total. */
export function transactionInvoiceUsd(tx: Transaction): number {
  const inv = tx.settlement?.invoiceUsd;
  if (inv != null && Number.isFinite(inv) && inv > 0) return inv;
  return tx.amount || 0;
}

export function transactionSettlementBaseUsd(tx: Transaction): number | null {
  const base = tx.settlement?.settlementBaseUsd;
  if (base != null && Number.isFinite(base) && base > 0) return base;
  const meta = parseTxNotes(tx);
  const fromNotes = meta.settlementBaseUsd;
  if (typeof fromNotes === "number" && fromNotes > 0) return fromNotes;
  const landed = meta.landedUsd ?? tx.settlement?.landedUsd;
  if (typeof landed === "number" && landed > 0) return landed;
  return null;
}

export function transactionUsedLandedSettlement(tx: Transaction): boolean {
  const meta = parseTxNotes(tx);
  if (meta.usedLandedSettlement === true) return true;
  const base = transactionSettlementBaseUsd(tx);
  const invoice = transactionInvoiceUsd(tx);
  return base != null && base < invoice - 0.000_001;
}