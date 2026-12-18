/** 1 SLICE = $0.10 off the customer's payment (matches Solana USDC payment route). */
export const SLICE_DISCOUNT_USD = 0.1;

export function getSliceDiscountUsd(useSliceDiscount, sliceAmount) {
  if (!useSliceDiscount || sliceAmount === '' || sliceAmount == null) return 0;
  const slices = parseFloat(sliceAmount);
  if (Number.isNaN(slices) || slices <= 0) return 0;
  return parseFloat((slices * SLICE_DISCOUNT_USD).toFixed(2));
}

export function hasActiveSliceDiscount(useSliceDiscount, sliceAmount) {
  return getSliceDiscountUsd(useSliceDiscount, sliceAmount) > 0;
}

/**
 * USD amount the customer must pay/send after SLICE redemption.
 * @param {number} min — floor (0.01 Solana; 0.50 cross-chain quote API)
 */
export function getChargeAmountUsd(paymentAmount, useSliceDiscount, sliceAmount, min = 0.01) {
  const gross = parseFloat(paymentAmount);
  if (Number.isNaN(gross) || gross <= 0) return 0;
  const discount = getSliceDiscountUsd(useSliceDiscount, sliceAmount);
  return Math.max(min, parseFloat((gross - discount).toFixed(2)));
}
