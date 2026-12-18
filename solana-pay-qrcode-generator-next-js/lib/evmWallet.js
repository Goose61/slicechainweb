/**
 * Discover injected EVM providers (EIP-6963 + legacy window.ethereum).
 * Read-only connect — never requests transactions.
 */

const discovered = new Map();

function providerKey(provider, detail) {
  if (detail?.info?.uuid) return detail.info.uuid;
  if (provider?.isMetaMask) return 'metamask';
  if (provider?.isCoinbaseWallet) return 'coinbase';
  if (provider?.isTrust) return 'trust';
  return String(provider);
}

export function discoverEvmProviders(timeoutMs = 400) {
  if (typeof window === 'undefined') return Promise.resolve([]);

  return new Promise((resolve) => {
    discovered.clear();

    const onAnnounce = (event) => {
      const { provider, info } = event.detail || {};
      if (!provider) return;
      const key = providerKey(provider, event.detail);
      discovered.set(key, {
        provider,
        name: info?.name || 'Wallet',
        icon: info?.icon || null,
        rdns: info?.rdns || null
      });
    };

    window.addEventListener('eip6963:announceProvider', onAnnounce);
    window.dispatchEvent(new Event('eip6963:requestProvider'));

    if (window.ethereum) {
      const legacy = window.ethereum;
      const providers = legacy.providers?.length ? legacy.providers : [legacy];
      for (const p of providers) {
        const name = p.isMetaMask
          ? 'MetaMask'
          : p.isCoinbaseWallet
            ? 'Coinbase Wallet'
            : p.isTrust
              ? 'Trust Wallet'
              : 'Browser wallet';
        discovered.set(providerKey(p), { provider: p, name, icon: null, rdns: null });
      }
    }

    setTimeout(() => {
      window.removeEventListener('eip6963:announceProvider', onAnnounce);
      resolve([...discovered.values()]);
    }, timeoutMs);
  });
}

export async function getPrimaryEvmProvider() {
  const list = await discoverEvmProviders();
  return list[0]?.provider || null;
}

/**
 * Read-only account access: silent eth_accounts first, then eth_requestAccounts.
 */
export async function connectEvmReadOnly(provider = null) {
  const p = provider || (await getPrimaryEvmProvider());
  if (!p) {
    return { ok: false, error: 'no_provider' };
  }

  try {
    let accounts = await p.request({ method: 'eth_accounts' });
    if (!accounts?.length) {
      accounts = await p.request({ method: 'eth_requestAccounts' });
    }
    const address = accounts?.[0];
    if (!address) {
      return { ok: false, error: 'cancelled' };
    }
    return { ok: true, address, provider: p };
  } catch (err) {
    return { ok: false, error: err?.message || 'connect_failed' };
  }
}

/** host + path without scheme, e.g. qr.slicechain.io/slice-balance */
export function dappHostPath(pageUrl) {
  if (!pageUrl) return '';
  return pageUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

/**
 * Open a URL in MetaMask mobile in-app browser.
 * dapp:// opens the app directly when installed (no Play Store round-trip).
 * link.metamask.io is the current universal-link fallback for install flow.
 */
export function openMetaMaskDapp(pageUrl) {
  if (typeof window === 'undefined' || !pageUrl) return;
  const hostPath = dappHostPath(pageUrl);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  // dapp:// opens installed MetaMask directly (avoids Play Store false negatives).
  // link.metamask.io is the current universal link for desktop / install flow.
  const href = isMobile
    ? `dapp://${hostPath}`
    : `https://link.metamask.io/dapp/${hostPath}`;

  const a = document.createElement('a');
  a.href = href;
  a.target = '_self';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Deep links to reopen this page inside popular wallet in-app browsers. */
export function getWalletDeepLinks(pageUrl) {
  if (!pageUrl) return [];
  const encoded = encodeURIComponent(pageUrl);
  const hostPath = dappHostPath(pageUrl);

  return [
    {
      id: 'metamask',
      label: 'MetaMask',
      href: `https://link.metamask.io/dapp/${hostPath}`,
      nativeHref: `dapp://${hostPath}`,
      openViaHandler: true
    },
    {
      id: 'trust',
      label: 'Trust Wallet',
      href: `https://link.trustwallet.com/open_url?coin_id=60&url=${encoded}`
    },
    {
      id: 'coinbase',
      label: 'Coinbase Wallet',
      href: `https://go.cb-w.com/dapp?cb_url=${encoded}`
    },
    {
      id: 'rainbow',
      label: 'Rainbow',
      href: `https://rnbwapp.com/dapp?url=${encoded}`
    }
  ];
}

export function isInWalletBrowser() {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return !!(
    window.ethereum
    || /MetaMaskMobile/i.test(ua)
    || /Trust/i.test(ua)
    || /CoinbaseWallet/i.test(ua)
  );
}
