/** Suggested ISO 3166-1 alpha-2 bank country for a fiat currency (merchant can override). */
export const SUGGESTED_BANK_COUNTRY: Record<string, string> = {
  ZAR: "ZA",
  USD: "US",
  GBP: "GB",
  EUR: "DE",
  AUD: "AU",
  AED: "AE",
  CAD: "CA",
  BWP: "BW",
  MWK: "MW",
  MZN: "MZ",
  MXN: "MX",
  GHS: "GH",
};

export function feeClassLabel(feeClass?: string, rail?: string): string {
  if (feeClass === "otc_1pct" || rail === "otc") {
    return "OTC (~1% partner fee — quote includes spread)";
  }
  return "On-platform (standard Xago bank rails)";
}

export function isBeneficiaryApproved(status?: string | null): boolean {
  const s = String(status || "").toLowerCase();
  return s === "approved" || s === "active" || s === "success";
}

export function depositFieldLabel(field: { field?: string; label?: string; name?: string }) {
  return field.label || field.name || field.field || "Field";
}

export function depositFieldKey(field: { field?: string; label?: string; name?: string }, index: number) {
  return field.field || field.name || `field_${index}`;
}