import Head from 'next/head';
import { useEffect, useState, useCallback, useRef } from 'react';
import { resolveApiUrl } from '../lib/apiBase';
import { fetchJson } from '../lib/fetchJson';
import {
  discoverEvmProviders,
  connectEvmReadOnly,
  getWalletDeepLinks,
  isInWalletBrowser,
  openMetaMaskDapp
} from '../lib/evmWallet';

function shortAddress(addr) {
  if (!addr || addr.length < 12) return addr || '';
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export default function SliceBalancePage() {
  const [walletAddress, setWalletAddress] = useState(null);
  const [balance, setBalance] = useState(null);
  const [connecting, setConnecting] = useState(true);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [error, setError] = useState(null);
  const [hasProvider, setHasProvider] = useState(false);
  const [walletOptions, setWalletOptions] = useState([]);
  const [deepLinks, setDeepLinks] = useState([]);
  const autoTried = useRef(false);

  const loadBalance = useCallback(async (address) => {
    if (!address) return;
    setLoadingBalance(true);
    setError(null);
    try {
      const data = await fetchJson(
        resolveApiUrl(`/api/multichain/slice-balance/${address}`)
      );
      setBalance(data);
    } catch (err) {
      setError(err.message || 'Could not load SLICE balance');
      setBalance(null);
    } finally {
      setLoadingBalance(false);
    }
  }, []);

  useEffect(() => {
    if (walletAddress) {
      loadBalance(walletAddress);
    }
  }, [walletAddress, loadBalance]);

  const connectWithProvider = useCallback(async (provider) => {
    setConnecting(true);
    setError(null);
    const result = await connectEvmReadOnly(provider);
    if (result.ok) {
      setWalletAddress(result.address);
    } else if (result.error !== 'cancelled') {
      setError(
        result.error === 'no_provider'
          ? 'No wallet detected in this browser.'
          : result.error
      );
    }
    setConnecting(false);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || autoTried.current) return;
    autoTried.current = true;

    setDeepLinks(getWalletDeepLinks(window.location.href));

    (async () => {
      const providers = await discoverEvmProviders();
      setWalletOptions(providers);
      setHasProvider(providers.length > 0);

      if (providers.length > 0) {
        await connectWithProvider(providers[0].provider);
      } else {
        setConnecting(false);
      }
    })();
  }, [connectWithProvider]);

  function disconnect() {
    setWalletAddress(null);
    setBalance(null);
    setError(null);
  }

  const inWallet = typeof window !== 'undefined' && isInWalletBrowser();

  return (
    <>
      <Head>
        <title>SLICE Balance · SlicePay</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Check your SlicePay SLICE loyalty balance (read-only)" />
      </Head>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex flex-col items-center px-4 py-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-5">
            <p className="text-white font-semibold text-xl">SLICE Rewards</p>
            <p className="text-slate-400 text-sm mt-1">Multichain loyalty balance</p>
          </div>

          <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 mb-5 text-sm text-emerald-100">
            <p className="font-semibold text-emerald-300 mb-1">100% safe - read-only</p>
            <p className="text-emerald-100/90 leading-relaxed text-xs sm:text-sm">
              We only read your public wallet address to look up rewards. Private keys never
              leave your wallet app. No payments or transactions are requested.
            </p>
          </div>

          <div className="bg-slate-800/90 border border-slate-700 rounded-xl shadow-2xl p-5 sm:p-6 space-y-4">
            {connecting && !walletAddress && (
              <div className="text-center py-6 space-y-2">
                <div className="w-8 h-8 border-2 border-violet-400 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-slate-300 text-sm">Connecting to your wallet…</p>
              </div>
            )}

            {!connecting && !walletAddress && !hasProvider && (
              <div className="space-y-4">
                <p className="text-slate-300 text-sm text-center leading-relaxed">
                  Your phone opened this page in a regular browser, which cannot see your wallet.
                  Tap your wallet below to reopen this page <strong>inside the wallet app</strong> - your
                  SLICE balance will load automatically.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {deepLinks.map((link) =>
                    link.openViaHandler ? (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => openMetaMaskDapp(window.location.href)}
                        className="text-center py-3 px-2 rounded-lg text-sm font-medium text-white bg-slate-700 hover:bg-slate-600 border border-slate-600 transition-colors"
                      >
                        {link.label}
                      </button>
                    ) : (
                      <a
                        key={link.id}
                        href={link.href}
                        className="text-center py-3 px-2 rounded-lg text-sm font-medium text-white bg-slate-700 hover:bg-slate-600 border border-slate-600 transition-colors"
                      >
                        {link.label}
                      </a>
                    )
                  )}
                </div>
              </div>
            )}

            {!connecting && !walletAddress && hasProvider && walletOptions.length > 1 && (
              <div className="space-y-2">
                <p className="text-slate-400 text-xs text-center">Choose wallet</p>
                {walletOptions.map((w) => (
                  <button
                    key={w.name + (w.rdns || '')}
                    type="button"
                    onClick={() => connectWithProvider(w.provider)}
                    className="w-full py-2.5 px-4 rounded-lg text-sm font-medium text-white bg-violet-600 hover:bg-violet-500"
                  >
                    {w.name}
                  </button>
                ))}
              </div>
            )}

            {!connecting && !walletAddress && hasProvider && walletOptions.length === 1 && (
              <button
                type="button"
                onClick={() => connectWithProvider(walletOptions[0].provider)}
                className="w-full py-3 px-4 rounded-lg font-semibold text-white bg-gradient-to-r from-blue-500 to-violet-600"
              >
                Connect {walletOptions[0].name}
              </button>
            )}

            {walletAddress && (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Wallet</span>
                  <span className="font-mono text-slate-200 text-xs">{shortAddress(walletAddress)}</span>
                </div>

                {loadingBalance && (
                  <p className="text-center text-slate-400 text-sm animate-pulse py-4">Loading SLICE…</p>
                )}

                {!loadingBalance && balance && (
                  <div className="space-y-4">
                    <div className="text-center py-5 rounded-xl bg-slate-900/60 border border-violet-500/30">
                      <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">Available SLICE</p>
                      <p className="text-5xl font-bold text-white">
                        {Number(balance.sliceAvailable).toFixed(2)}
                      </p>
                      <p className="text-sm text-violet-300 mt-2">
                        ≈ ${Number(balance.discountValueUsd).toFixed(2)} discount at partners
                      </p>
                      <p className="text-xs text-slate-500 mt-1">1 SLICE = $0.10 off</p>
                    </div>

                    {!balance.hasHistory && (
                      <p className="text-sm text-slate-400 text-center">
                        No SlicePay payments on this wallet yet. Pay once to start earning SLICE.
                      </p>
                    )}

                    {balance.breakdown?.length > 1 && (
                      <div>
                        <p className="text-xs uppercase tracking-wide text-slate-400 mb-2">By chain</p>
                        <ul className="space-y-1 text-sm">
                          {balance.breakdown.map((row) => (
                            <li
                              key={row.chain}
                              className="flex justify-between text-slate-300 border-b border-slate-700/50 pb-1"
                            >
                              <span>{row.chain}</span>
                              <span className="font-mono">{Number(row.available).toFixed(2)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={disconnect}
                      className="w-full py-2 text-xs text-slate-500 hover:text-slate-300"
                    >
                      Check a different wallet
                    </button>
                  </div>
                )}
              </>
            )}

            {error && (
              <p className="text-red-400 text-sm text-center">{error}</p>
            )}
          </div>

          {inWallet && walletAddress && balance && (
            <p className="text-center text-xs text-emerald-400/80 mt-4">
              Connected via your wallet app · read-only
            </p>
          )}
        </div>
      </div>
    </>
  );
}
