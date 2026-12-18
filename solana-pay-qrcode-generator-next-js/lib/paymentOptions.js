/** Split payment-options catalog into USDC chains and pay-with options (native + ERC-20). */

export function isAvailablePaymentOption(opt) {
  return opt?.available !== false;
}

export function splitPaymentCatalog(options = []) {
  const available = options.filter(isAvailablePaymentOption);
  const usdcOptions = available.filter(o =>
    (o.symbol === 'USDC' || o.paymentKind === 'stablecoin') && o.isPrimary !== false
  );
  const nativeOptions = available.filter(o =>
    o.paymentKind === 'native' || o.paymentKind === 'token'
  );
  return { usdcOptions, nativeOptions };
}

export function getPaymentOptionKindLabel(opt) {
  if (!opt) return 'Token';
    if (opt.chainKey === 'BTC_LN') return 'Lightning';
    if (opt.chainKey === 'ton') return 'Native';
    if (opt.chainKey === 'tron') return opt.symbol === 'USDT' ? 'Stablecoin' : 'Native';
    if (opt.paymentKind === 'native') return 'Native';
  if (opt.symbol === 'WBTC' || opt.symbol === 'WETH') return 'Wrapped';
  if (opt.paymentKind === 'token') return 'Token';
  return 'Token';
}

export function filterNativeOptions(nativeOptions, query) {
  const ql = (query || '').trim().toLowerCase();
  const rank = (opt) => {
    if (!ql) return 0;
    let score = 0;
    if (opt.symbol.toLowerCase() === ql) score += 100;
    else if (opt.symbol.toLowerCase().startsWith(ql)) score += 50;
    else if (`${opt.symbol} ${opt.name} ${opt.chainName}`.toLowerCase().includes(ql)) score += 10;
    // Prefer native BTC over wrapped BTC when user searches "btc"
    if (ql === 'btc' || ql === 'bitcoin') {
      if (opt.chainKey === 'BTC_LN') score += 200;
      if (opt.symbol === 'WBTC') score -= 50;
    }
    if (ql === 'wbtc' || ql.includes('wrapped bitcoin') || ql.includes('wrapped btc')) {
      if (opt.symbol === 'WBTC') score += 200;
    }
    if (ql === 'ton' || ql.includes('toncoin')) {
      if (opt.chainKey === 'ton') score += 200;
    }
    if (ql === 'trx' || ql === 'tron' || ql.includes('trc20')) {
      if (opt.chainKey === 'tron') score += 200;
    }
    if ((ql === 'usdt' || ql.includes('tether')) && opt.chainKey === 'tron') score += 80;
    return score;
  };

  const filtered = (ql
    ? nativeOptions.filter(o => rank(o) > 0)
    : nativeOptions.filter(o => o.isPrimary !== false)
  ).filter(isAvailablePaymentOption);

  return filtered
    .sort((a, b) => {
      const diff = rank(b) - rank(a);
      if (diff !== 0) return diff;
      return (a.chainName || '').localeCompare(b.chainName || '');
    })
    .slice(0, ql ? 50 : undefined);
}

export function isSolanaUsdc(option) {
  return option?.chainKey === 'solana' && option?.symbol === 'USDC';
}

export function usesCrossChainInvoice(paymentCurrency, selectedUsdcChain, selectedNativeOption) {
  if (paymentCurrency === 'NATIVE') return !!selectedNativeOption;
  if (paymentCurrency === 'USDC') return selectedUsdcChain && !isSolanaUsdc(selectedUsdcChain);
  return false;
}

export function getCrossChainOption(paymentCurrency, selectedUsdcChain, selectedNativeOption) {
  if (paymentCurrency === 'NATIVE' && selectedNativeOption) return selectedNativeOption;
  if (paymentCurrency === 'USDC' && selectedUsdcChain && !isSolanaUsdc(selectedUsdcChain)) {
    return selectedUsdcChain;
  }
  return null;
}
