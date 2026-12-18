/** Keep in sync with app/backend/src/config/chainLogos.js */

const CHAIN_LOGO_FILE = {
  solana: 'solana.png',
  stellar: 'stellar.png',
  tron: 'tron.png',
  ton: 'ton.png',
  BTC_LN: 'bitcoin.png',
  ethereum: 'ethereum.png',
  avalanche: 'avalanche.png',
  arbitrum: 'arbitrum.png',
  base: 'base.png',
  polygon: 'polygon.png',
  optimism: 'optimism.png',
  linea: 'linea.png',
  bnb: 'bnb.png',
  hyperevm: 'hyperevm.png',
  monad: 'monad.png',
  sonic: 'sonic.png',
  worldchain: 'worldchain.png',
  sei: 'sei.png',
  xdc: 'xdc.png',
  mantle: 'mantle.png',
  zksync: 'zksync.png',
  scroll: 'scroll.png',
  blast: 'blast.png',
  fantom: 'fantom.png',
  gnosis: 'gnosis.png',
  megaeth: 'megaeth.png',
  edge: 'edge.png',
  unichain: 'ethereum.png',
  plume: 'ethereum.png',
  ink: 'ethereum.png',
  morph: 'ethereum.png',
  codex: 'ethereum.png',
  pharos: 'ethereum.png',
};

export function getChainLogoUrl(chainKey, basePath = '/chain-logos') {
  if (!chainKey) return null;
  const file = CHAIN_LOGO_FILE[chainKey];
  return file ? `${basePath}/${file}` : null;
}

export function resolveOptionLogoUrl(opt) {
  if (!opt) return null;
  return opt.logoUrl || getChainLogoUrl(opt.chainKey);
}
