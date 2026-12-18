import Head from 'next/head';
import Image from 'next/image';
import { useEffect, useState, useRef, useLayoutEffect } from 'react';
import Form from '../components/form';
import GeneratedContext from '../context/data';
import BigNumber from 'bignumber.js';

import {
  Cluster,
  clusterApiUrl,
  PublicKey,
  Keypair,
  Connection,
  Transaction,
  Message,
} from '@solana/web3.js';
import {
  encodeURL,
  findReference,
  validateTransfer,
  FindReferenceError,
  ValidateTransferError,
  createQR,
} from '@solana/pay';
import { getApiBase, resolveApiUrl } from '../lib/apiBase';
import { fetchJson, getAuthToken } from '../lib/fetchJson';
import {
  splitPaymentCatalog,
  filterNativeOptions,
  getPaymentOptionKindLabel,
  usesCrossChainInvoice,
  getCrossChainOption,
  isSolanaUsdc
} from '../lib/paymentOptions';
import PaymentOptionIcon from '../components/PaymentOptionIcon';
import { getChainLogoUrl } from '../lib/chainLogos';
import {
  getSliceDiscountUsd,
  getChargeAmountUsd,
  hasActiveSliceDiscount
} from '../lib/sliceDiscount';

function withChainLogo(option) {
  if (!option) return option;
  return { ...option, logoUrl: option.logoUrl || getChainLogoUrl(option.chainKey) };
}

// useRef / useLayoutEffect already imported above

function owedAmountLines({ quote, invoice, paymentAmount }) {
  const symbol = invoice?.payAsset || quote?.srcTokenSymbol || 'USDC';
  if (quote?.srcAmountHuman) {
    const sub = quote.srcAmountDisplay?.includes('≈')
      ? quote.srcAmountDisplay.slice(quote.srcAmountDisplay.indexOf('(')).replace(/^\(/, '').replace(/\)$/, '')
      : (invoice?.expectedAmountUSD != null ? `≈$${Number(invoice.expectedAmountUSD).toFixed(2)} USD invoice` : null);
    return { main: `${quote.srcAmountHuman} ${symbol}`, sub };
  }
  const display = quote?.srcAmountDisplay || invoice?.srcAmountDisplay;
  if (display) {
    const main = display.includes('(') ? display.split(' (')[0].trim() : display;
    const paren = display.match(/\(([^)]+)\)/);
    return { main, sub: paren ? paren[1] : null };
  }
  if (symbol === 'USDC') {
    return { main: `${Number(paymentAmount).toFixed(2)} USDC`, sub: null };
  }
  return {
    main: `$${Number(paymentAmount).toFixed(2)}`,
    sub: invoice?.expectedAmountUSD != null ? `Invoice total · ${symbol} on ${invoice?.chainName || 'chain'}` : null
  };
}

export default function Home() {
  const [storeName, setStoreName] = useState('');
  const [description, setDescription] = useState('');
  const [storeAdress, setStoreAdress] = useState('');
  const [paymentAmount, setPaymentAmount] = useState(15);
  const [paymentCurrency, setPaymentCurrency] = useState('USDC');
  const [useSliceDiscount, setUseSliceDiscount] = useState(false);
  const [sliceAmount, setSliceAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [isGenerated, setIsGenerated] = useState(false);
  const [businessId, setBusinessId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [paymentReference, setPaymentReference] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState('waiting'); // waiting, confirmed, failed
  const [transactionSignature, setTransactionSignature] = useState(null);
  const [quoteData, setQuoteData] = useState(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [showQuote, setShowQuote] = useState(false);
  const [actualPaymentAmount, setActualPaymentAmount] = useState(null);
  // SOL→USDC flow: track which step of the two-step QR sequence we're on
  // 'swap' = Orca swap QR, 'pay' = USDC business payment QR (existing flow)
  const [solFlowStep, setSolFlowStep] = useState('swap');
  // Cross-chain / multichain payment state
  const [usdcChainOptions, setUsdcChainOptions] = useState([]);
  const [selectedUsdcChain, setSelectedUsdcChain] = useState(null);
  const [nativeOptions, setNativeOptions] = useState([]);
  const [selectedNativeOption, setSelectedNativeOption] = useState(null);
  const [nativeSearch, setNativeSearch] = useState('');
  const [showNativeDropdown, setShowNativeDropdown] = useState(false);
  const [showUsdcDropdown, setShowUsdcDropdown] = useState(false);
  const [crossChainQuote, setCrossChainQuote] = useState(null);
  const [crossChainLoading, setCrossChainLoading] = useState(false);
  const [crossChainError, setCrossChainError] = useState(null);
  const [quoteLoadingStage, setQuoteLoadingStage] = useState('');
  const [quoteLoadingProgress, setQuoteLoadingProgress] = useState(0);
  const [quoteTimer, setQuoteTimer] = useState(0);
  const [quoteExpired, setQuoteExpired] = useState(false);
  const [crossChainInvoice, setCrossChainInvoice] = useState(null);
  const [crossChainStatus, setCrossChainStatus] = useState('waiting');
  const [crossChainCustomerMessage, setCrossChainCustomerMessage] = useState('');
  const [crossChainVendorMessage, setCrossChainVendorMessage] = useState('');
  const [activeCrossChainOption, setActiveCrossChainOption] = useState(null);
  // SPL Token payment state (memecoins / any Solana token via Jupiter swap)
  const [selectedSplToken, setSelectedSplToken] = useState(null);        // { symbol, name, mint, priceUsd, ... }
  const [splTokenSearch, setSplTokenSearch] = useState('');
  const [splTokenResults, setSplTokenResults] = useState([]);
  const [splTokenLoading, setSplTokenLoading] = useState(false);
  const [splTokenSearchError, setSplTokenSearchError] = useState(null);
  const [splTokenCatalog, setSplTokenCatalog] = useState([]);           // static Solana tokens from payment-options
  const [apiBase, setApiBase] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [showSliceBalanceQr, setShowSliceBalanceQr] = useState(false);
  const [sliceBalanceQrDataUrl, setSliceBalanceQrDataUrl] = useState('');
  let ref = useRef(null);
  const quoteAbortRef = useRef(null);
  const quoteStageTimerRef = useRef(null);

  const sliceDiscountUsd = getSliceDiscountUsd(useSliceDiscount, sliceAmount);
  const chargeAmountUsd = getChargeAmountUsd(paymentAmount, useSliceDiscount, sliceAmount);
  const activeSliceDiscount = hasActiveSliceDiscount(useSliceDiscount, sliceAmount);

  // Cross-chain invoices are immutable — require regeneration when SLICE discount changes.
  useEffect(() => {
    if (!isGenerated || !isCrossChain) return;
    setCrossChainInvoice(null);
    setIsGenerated(false);
    setCrossChainStatus('waiting');
  }, [useSliceDiscount, sliceAmount]);

  // Resolve API host on client — qr.slicechain.io must call api.slicechain.io, not localhost
  useEffect(() => {
    const base = getApiBase();
    console.log('🔗 API base:', base || '(same-origin)');
    setApiBase(base);
  }, []);

  function getSliceBalancePageUrl() {
    if (typeof window === 'undefined') return '/slice-balance';
    return `${window.location.origin}/slice-balance`;
  }

  useEffect(() => {
    if (!showSliceBalanceQr || typeof window === 'undefined') return;
    let cancelled = false;
    (async () => {
      try {
        const QRCode = (await import('qrcode')).default;
        const dataUrl = await QRCode.toDataURL(getSliceBalancePageUrl(), {
          width: 280,
          margin: 2,
          color: { dark: '#000000', light: '#ffffff' }
        });
        if (!cancelled) setSliceBalanceQrDataUrl(dataUrl);
      } catch (err) {
        console.error('SLICE balance QR generation failed:', err);
        if (!cancelled) setSliceBalanceQrDataUrl('');
      }
    })();
    return () => { cancelled = true; };
  }, [showSliceBalanceQr]);

  // Mainnet production configuration
  // NOTE: Use backend proxy for RPC calls to avoid browser CORS/403 issues
  const NETWORK = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'mainnet-beta';
  // For browser-based RPC calls, we'll use a backend proxy endpoint
  // The connection will only be used for non-critical operations
  // Transaction monitoring should be handled server-side
  const RPC_ENDPOINT = NETWORK === 'devnet' 
    ? 'https://api.devnet.solana.com' 
    : 'https://api.mainnet-beta.solana.com';
  const connection = new Connection(RPC_ENDPOINT, {
    commitment: 'confirmed',
    // Disable transaction monitoring from browser due to RPC limitations
    // Monitoring will be handled server-side or via backend API
  });

  // USDC SPL Token mint addresses
  // Mainnet: EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v (Circle official USDC)
  // Devnet: 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU (Circle devnet USDC)
  // IMPORTANT: Using official Circle USDC mainnet mint
  const USDC_MINT = new PublicKey(
    NETWORK === 'devnet' 
      ? '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'  // Devnet USDC
      : 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'  // Mainnet USDC (Circle official)
  );

  // Auto-fill business data from URL params or localStorage
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const businessIdParam = urlParams.get('businessId') || localStorage.getItem('currentBusinessId');
    const businessNameParam = urlParams.get('businessName') || localStorage.getItem('currentBusinessName');
    const businessWalletParam = urlParams.get('businessWallet') || localStorage.getItem('currentBusinessWallet');
    const employeeIdParam = urlParams.get('employeeId') || localStorage.getItem('currentEmployeeId');
    const tokenParam = urlParams.get('token');
    const demoParam = urlParams.get('demo') === 'true';
    const amountUsdParam = urlParams.get('amountUsd');

    if (demoParam) {
      setIsDemo(true);
    }

    if (amountUsdParam) {
      const parsed = parseFloat(amountUsdParam);
      if (!Number.isNaN(parsed) && parsed > 0) {
        setPaymentAmount(parsed);
      }
    }

    console.log('Loading business data from URL/localStorage:', {
      businessName: businessNameParam,
      businessWallet: businessWalletParam,
      businessId: businessIdParam,
      employeeId: employeeIdParam,
      hasToken: !!tokenParam,
      urlSearch: window.location.search,
      localStorageId: localStorage.getItem('currentBusinessId')
    });

    // Store token in localStorage for this session (cross-origin access)
    if (tokenParam) {
      localStorage.setItem('businessToken', tokenParam);
      console.log('✅ Authentication token stored from URL parameter');
    }

    // Always set businessId first so we can fetch if needed
    if (businessIdParam) {
      setBusinessId(businessIdParam);
      localStorage.setItem('currentBusinessId', businessIdParam);
      console.log('BusinessId set to:', businessIdParam);
    } else {
      console.error('⚠️ No businessId found in URL params or localStorage!');
    }

    // Store employee ID so it gets attached to every transaction
    if (employeeIdParam) {
      setEmployeeId(employeeIdParam);
      localStorage.setItem('currentEmployeeId', employeeIdParam);
      console.log('EmployeeId set to:', employeeIdParam);
    }

    // If name and wallet are already present, use them and stop
    if (businessNameParam && businessWalletParam) {
      setStoreName(businessNameParam);
      setStoreAdress(businessWalletParam);
      return;
    }

    // Fallback: if we have only businessId, fetch public business info from API
    if (businessIdParam && (!businessNameParam || !businessWalletParam)) {
      console.log('Fetching business info from API for QR generator...');
      fetch(`${apiBase}/api/business/info/${businessIdParam}`)
        .then((res) => res.json())
        .then((data) => {
          if (!data || data.error) {
            console.error('Failed to load business info for QR:', data && data.error);
            return;
          }

          const name = data.businessName || businessNameParam;
          const wallet = data.businessWallet || businessWalletParam;

          if (name) {
            setStoreName(name);
            localStorage.setItem('currentBusinessName', name);
          }
          if (wallet) {
            setStoreAdress(wallet);
            localStorage.setItem('currentBusinessWallet', wallet);
          }

          console.log('✅ Business info loaded for QR generator:', {
            businessId: data.businessId,
            businessName: name,
            businessWallet: wallet
          });
        })
        .catch((err) => {
          console.error('Error fetching business info for QR:', err);
        });
    } else {
      // If URL/localStorage already had both values, set them
      if (businessNameParam) setStoreName(businessNameParam);
      if (businessWalletParam) setStoreAdress(businessWalletParam);
    }
  }, []);

  // Fetch quote for SOL→USDC (Orca) or SPL Token→USDC (Jupiter)
  const fetchQuote = async () => {
    const isSOL = paymentCurrency === 'SOL';
    const isSPL = paymentCurrency === 'SPL_TOKEN';

    if (!isSOL && !isSPL) { setShowQuote(false); return; }
    if (!chargeAmountUsd || chargeAmountUsd <= 0) { setShowQuote(false); return; }
    if (isSPL && !selectedSplToken) { setShowQuote(false); return; }

    setIsLoadingQuote(true);
    setShowQuote(true);

    try {
      const token = localStorage.getItem('businessToken') || localStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };

      const body = isSOL
        ? { amountUsd: chargeAmountUsd, currency: 'SOL' }
        : { amountUsd: chargeAmountUsd, currency: 'SPL_TOKEN', tokenMint: selectedSplToken.mint, tokenSymbol: selectedSplToken.symbol };

      const response = await fetch(`${apiBase}/api/blockchain/get-payment-quote`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setQuoteData(result);
          console.log('✅ Quote loaded:', result);
        } else {
          console.error('Quote failed:', result.error);
          setQuoteData(null);
        }
      } else {
        const errBody = await response.json().catch(() => ({}));
        console.error('Quote HTTP error:', response.status, errBody);
        setQuoteData(null);
      }
    } catch (error) {
      console.error('Error fetching quote:', error);
      setQuoteData(null);
    } finally {
      setIsLoadingQuote(false);
    }
  };

  // Fetch quote when currency, amount, or selected SPL token changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchQuote();
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [paymentCurrency, paymentAmount, selectedSplToken, useSliceDiscount, sliceAmount, chargeAmountUsd]);

  // ── SPL token catalog + search ──────────────────────────────────────────────

  const normalizeSplToken = (t) => ({
    symbol: t.symbol,
    name: t.name || t.label || t.symbol,
    mint: t.mint || t.tokenAddress,
    priceUsd: t.priceUsd || 0,
    liquidityUsd: t.liquidityUsd || 0,
    iconUrl: t.iconUrl || null,
    chainKey: t.chainKey || 'solana',
    id: t.id || `solana:${t.symbol}:${(t.mint || t.tokenAddress || '').toLowerCase()}`
  });

  // Load static payment catalog (SPL tokens + USDC chains + native tokens)
  useEffect(() => {
    if (apiBase === null) return;
    const url = `${apiBase}/api/multichain/payment-options`;
    fetchJson(url)
      .then(d => {
        const options = d.options || [];
        const solana = options
          .filter(o => o.chainKey === 'solana' && o.symbol !== 'USDC' && o.available !== false)
          .map(normalizeSplToken);
        console.log(`📋 SPL catalog loaded: ${solana.length} tokens`);
        setSplTokenCatalog(solana);

        const { usdcOptions, nativeOptions: natives } = splitPaymentCatalog(options);
        setUsdcChainOptions(usdcOptions.map(withChainLogo));
        setNativeOptions(natives.map(withChainLogo));
        const defaultUsdc = usdcOptions.find(o => o.chainKey === 'solana') || usdcOptions[0];
        if (defaultUsdc) setSelectedUsdcChain(defaultUsdc);
      })
      .catch(err => console.error('Failed to load payment catalog:', err.message));
  }, [apiBase]);

  useEffect(() => {
    if (paymentCurrency !== 'SPL_TOKEN') {
      setSplTokenResults([]);
      setSplTokenSearchError(null);
      return;
    }
    if (apiBase === null) return;

    const q = splTokenSearch.trim();
    if (q.length < 1) {
      setSplTokenResults(splTokenCatalog.slice(0, 10));
      setSplTokenSearchError(null);
      return;
    }

    const ql = q.toLowerCase();
    const localMatches = splTokenCatalog.filter(t => {
      const hay = `${t.symbol} ${t.name} ${t.mint}`.toLowerCase();
      return hay.includes(ql);
    });

    if (q.length < 2) {
      setSplTokenResults(localMatches.slice(0, 10));
      setSplTokenSearchError(localMatches.length ? null : 'Type at least 2 characters for live search');
      return;
    }

    // Show local matches immediately while live search runs
    setSplTokenResults(localMatches.slice(0, 10));
    setSplTokenSearchError(null);

    const tid = setTimeout(async () => {
      setSplTokenLoading(true);
      const searchUrl = `${apiBase}/api/blockchain/search-token?q=${encodeURIComponent(q)}&memecoins=1&chains=solana&debug=1`;
      try {
        const r = await fetch(searchUrl);
        const d = await r.json().catch(() => ({}));
        console.log('🔍 Token search response:', { url: searchUrl, status: r.status, debug: d.debug, tokenCount: (d.tokens || []).length });
        if (!r.ok) {
          console.error('Token search failed:', r.status, d);
          if (localMatches.length > 0) {
            setSplTokenSearchError('Live search unavailable - showing catalog matches only.');
          } else {
            setSplTokenResults([]);
            setSplTokenSearchError(d.error || `Search failed (${r.status})`);
          }
          return;
        }
        const live = (d.tokens || [])
          .filter(t => t.chainKey === 'solana')
          .map(normalizeSplToken);

        const merged = new Map();
        for (const t of [...localMatches, ...live]) {
          if (t.mint) merged.set(t.mint, t);
        }
        const tokens = [...merged.values()].slice(0, 15);
        console.log(`✅ Token search "${q}": ${tokens.length} results (${localMatches.length} local, ${live.length} live)`);
        setSplTokenResults(tokens);
        if (tokens.length === 0) {
          setSplTokenSearchError('No tokens found with enough liquidity. Try a different name or symbol.');
        }
      } catch (e) {
        console.error('Token search error:', e);
        if (localMatches.length > 0) {
          setSplTokenSearchError('Live search unavailable - showing catalog matches only.');
        } else {
          setSplTokenResults([]);
          setSplTokenSearchError('Could not reach search service. Check your connection.');
        }
      } finally {
        setSplTokenLoading(false);
      }
    }, 400);
    return () => clearTimeout(tid);
  }, [splTokenSearch, paymentCurrency, splTokenCatalog, apiBase]);

  // ── Cross-chain helpers (USDC on EVM/Stellar + native tokens) ───────────────

  const crossChainTarget = getCrossChainOption(
    paymentCurrency, selectedUsdcChain, selectedNativeOption
  );
  const isCrossChain = usesCrossChainInvoice(
    paymentCurrency, selectedUsdcChain, selectedNativeOption
  );
  const crossChainReady = isCrossChain && crossChainTarget && chargeAmountUsd >= 0.5 && (
    (paymentCurrency === 'USDC' && crossChainTarget.symbol === 'USDC')
    || (crossChainQuote && !quoteExpired)
  );

  // 60-second quote countdown timer
  useEffect(() => {
    if (!crossChainQuote) return;
    setQuoteTimer(60);
    setQuoteExpired(false);

    const interval = setInterval(() => {
      setQuoteTimer(t => {
        if (t <= 1) {
          clearInterval(interval);
          setQuoteExpired(true);
          setCrossChainQuote(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [crossChainQuote]);

  const fetchCrossChainQuote = async () => {
    const opt = getCrossChainOption(paymentCurrency, selectedUsdcChain, selectedNativeOption);
    if (!opt || !chargeAmountUsd || chargeAmountUsd < 0.5 || apiBase === null) {
      if (chargeAmountUsd > 0 && chargeAmountUsd < 0.5) {
        setCrossChainError('Amount after SLICE discount must be at least $0.50');
      }
      return;
    }
    const token = getAuthToken();
    if (!token) { setCrossChainError('Session expired - please log in again'); return; }

    // Cancel any in-flight quote so providers are never queried simultaneously
    quoteAbortRef.current?.abort();
    const controller = new AbortController();
    quoteAbortRef.current = controller;

    setCrossChainLoading(true);
    setCrossChainError(null);
    setCrossChainQuote(null);
    setQuoteExpired(false);
    setActiveCrossChainOption(opt);
    setQuoteLoadingProgress(2);
    setQuoteLoadingStage('Fetching live quote from deBridge…');

    const started = Date.now();
    clearInterval(quoteStageTimerRef.current);
    quoteStageTimerRef.current = setInterval(() => {
      const elapsed = (Date.now() - started) / 1000;
      if (elapsed < 26) {
        setQuoteLoadingStage('Fetching live quote from deBridge…');
        setQuoteLoadingProgress(Math.min(50, 2 + (elapsed / 26) * 48));
      } else if (elapsed < 43) {
        setQuoteLoadingStage('deBridge unavailable - trying Li.Fi…');
        setQuoteLoadingProgress(50 + Math.min(35, ((elapsed - 26) / 17) * 35));
      } else {
        setQuoteLoadingStage('Calculating spot price estimate…');
        setQuoteLoadingProgress(85 + Math.min(12, (elapsed - 43) * 1.5));
      }
    }, 400);

    try {
      const data = await fetchJson(`${apiBase}/api/multichain/quote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          chainKey: opt.chainKey,
          tokenAddress: opt.tokenAddress || null,
          srcTokenSymbol: opt.symbol,
          targetUsdcAmount: chargeAmountUsd
        }),
        signal: controller.signal,
        timeoutMs: 60000
      });
      setQuoteLoadingProgress(100);
      setCrossChainQuote(data);
    } catch (err) {
      if (err.name !== 'AbortError' && !controller.signal.aborted) {
        setCrossChainError(err.message);
      }
    } finally {
      clearInterval(quoteStageTimerRef.current);
      setCrossChainLoading(false);
      if (!controller.signal.aborted) {
        setTimeout(() => {
          setQuoteLoadingProgress(0);
          setQuoteLoadingStage('');
        }, 300);
      }
    }
  };

  // Re-fetch quote when chain/token or amount changes (debounced)
  useEffect(() => {
    if (!isCrossChain || apiBase === null) return;
    const id = setTimeout(fetchCrossChainQuote, 600);
    return () => {
      clearTimeout(id);
      quoteAbortRef.current?.abort();
      clearInterval(quoteStageTimerRef.current);
    };
  }, [selectedUsdcChain, selectedNativeOption, paymentAmount, paymentCurrency, apiBase, useSliceDiscount, sliceAmount, chargeAmountUsd]);

  const generateCrossChainQR = async (e) => {
    e.preventDefault();
    const opt = activeCrossChainOption || crossChainTarget;
    const isUsdcCctpRail = paymentCurrency === 'USDC' && opt?.symbol === 'USDC' && opt?.cctpUsdc === true;
    if (!opt) return;
    if (!isUsdcCctpRail && (quoteExpired || !crossChainQuote)) return;
    const token = getAuthToken();
    if (!token) { setCrossChainError('Session expired - please log in again'); return; }

    setCrossChainLoading(true);
    setCrossChainError(null);

    try {
      const invoice = await fetchJson(`${apiBase}/api/multichain/create-invoice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          chainKey: opt.chainKey,
          amountUSD: chargeAmountUsd,
          tokenAddress: opt.tokenAddress || null,
          srcAmountRaw: isUsdcCctpRail
            ? (opt.tokenDecimals === 18
              ? String(BigInt(Math.floor(chargeAmountUsd * 1e18)))
              : String(Math.floor(chargeAmountUsd * 1_000_000)))
            : crossChainQuote?.srcAmountRaw,
          bridgeSrcAmountRaw: crossChainQuote?.bridgeSrcAmountRaw || null,
          srcAmountHuman: isUsdcCctpRail
            ? chargeAmountUsd.toFixed(2)
            : crossChainQuote?.srcAmountHuman,
          srcAmountDisplay: isUsdcCctpRail
            ? `${chargeAmountUsd.toFixed(2)} USDC`
            : crossChainQuote?.srcAmountDisplay,
          srcTokenSymbol: opt.symbol,
          swapMethod: isUsdcCctpRail ? 'cctp' : crossChainQuote?.swapMethod,
          qrType: opt.qrType || null,
          ...(employeeId ? { employeeId } : {})
        })
      });

      setCrossChainInvoice(invoice);
      setCrossChainStatus('waiting');
      setIsGenerated(true);
      _pollCrossChainInvoice(invoice.invoiceId, token, invoice);
    } catch (err) {
      setCrossChainError(err.message);
    } finally {
      setCrossChainLoading(false);
    }
  };

  const _pollCrossChainInvoice = (invoiceId, token, initialInvoice = null) => {
    const POLL_SCHEDULE = [2000, 3000, 5000, 8000, 12000, 20000, 30000];
    let idx = 0;
    let stopped = false;
    const MAX_MS = 45 * 60 * 1000;
    let elapsed = 0;
    let customerDoneAt = null;

    const poll = async () => {
      if (stopped) return;
      try {
        const res = await fetch(`${apiBase}/api/multichain/invoice/${invoiceId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const {
            customerPhase,
            vendorPhase,
            customerMessage,
            vendorMessage
          } = data;

          if (customerMessage) setCrossChainCustomerMessage(customerMessage);
          if (vendorMessage) setCrossChainVendorMessage(vendorMessage);

          if (data.travelRule?.complianceComplete && data.qrUri) {
            setCrossChainInvoice((prev) => ({
              ...(prev || initialInvoice || {}),
              ...data,
            }));
          }

          if (customerPhase === 'complete') {
            if (!customerDoneAt) customerDoneAt = Date.now();
            setCrossChainStatus('customerComplete');
          } else if (customerPhase === 'confirmed') {
            if (!customerDoneAt) customerDoneAt = Date.now();
            setCrossChainStatus('paymentConfirmed');
          } else if (customerPhase === 'processing') {
            setCrossChainStatus('processing');
          } else if (customerPhase === 'expired') {
            setCrossChainStatus('expired');
            stopped = true;
            return;
          } else if (customerPhase === 'awaiting_payment') {
            setCrossChainStatus('waiting');
          }

          if (vendorPhase === 'settled') {
            setCrossChainStatus('vendorSettled');
            stopped = true;
            return;
          }

          if (customerPhase === 'complete' && customerDoneAt
            && Date.now() - customerDoneAt > 3 * 60 * 1000) {
            stopped = true;
            return;
          }
        }
      } catch { /* swallow */ }

      const delay = POLL_SCHEDULE[Math.min(idx, POLL_SCHEDULE.length - 1)];
      elapsed += delay;
      idx++;
      if (elapsed >= MAX_MS) return;
      setTimeout(poll, delay);
    };

    setTimeout(poll, POLL_SCHEDULE[0]);
  };

  // (MoonPay Commerce removed — replaced by direct CCTP V2 / deBridge integration)

  const showQR = (e) => {
    e.preventDefault();
    // When starting a new SOL flow, always begin at the swap step
    if (paymentCurrency === 'SOL') {
      setSolFlowStep('swap');
    }
    setIsGenerated(true);
  };

  const showForm = (e) => {
    e.preventDefault();
    setIsGenerated(false);
    setShowQuote(false);
    setQuoteData(null);
    setCrossChainQuote(null);
    setCrossChainInvoice(null);
    setCrossChainStatus('waiting');
    setCrossChainError(null);
    setQuoteExpired(false);
    setSolFlowStep('swap');
    setSelectedSplToken(null);
    setSplTokenSearch('');
    setSplTokenResults([]);
    setSplTokenSearchError(null);
    setSelectedNativeOption(null);
    setNativeSearch('');
    setShowNativeDropdown(false);
    setActiveCrossChainOption(null);
    setPaymentReference(null);
    setPaymentStatus('waiting');
    setTransactionSignature(null);
    ref.current.innerHTML = '';
  };

  useEffect(() => {
    if (isGenerated) {
      // Cross-chain (Avalanche, Ethereum, Stellar, etc.) QR codes are handled
      // entirely by the generateCrossChainQR flow — skip Solana Pay generation.
      if (isCrossChain || paymentCurrency === 'NATIVE') return;

      const generateQR = async () => {
        // Solana USDC only — EVM/Stellar USDC uses cross-chain invoice flow
        if (paymentCurrency === 'USDC' && selectedUsdcChain && !isSolanaUsdc(selectedUsdcChain)) {
          return;
        }
        const payment_recipient = new PublicKey(storeAdress);
        const payment_reference = new Keypair().publicKey;
        const payment_label = storeName;
        const payment_message = description;
        let r = (Math.random() + 1).toString(36).substring(7);
        const payment_memo = '#' + r;

        // Save payment reference for monitoring
        setPaymentReference(payment_reference);
        setMemo(payment_memo);
        setPaymentStatus('waiting');

        let url;

        // SOL / SPL token swap requires a quote — bail out cleanly if missing
        if ((paymentCurrency === 'SOL' || paymentCurrency === 'SPL_TOKEN') && solFlowStep === 'swap' && !quoteData) {
          setIsGenerated(false);
          return;
        }

        // Clear any previous QR when regenerating
        if (ref.current) {
          ref.current.innerHTML = '';
        }

        // Optional SLICE discount parameter
        const hasSliceDiscount =
          useSliceDiscount && sliceAmount && !Number.isNaN(parseFloat(sliceAmount)) && parseFloat(sliceAmount) > 0;
        const sliceQuery = hasSliceDiscount
          ? `&sliceToRedeem=${encodeURIComponent(sliceAmount)}`
          : '';

      if (paymentCurrency === 'SOL' && quoteData && solFlowStep === 'swap') {
        // For SOL payments: Use Transaction Request pattern with Orca swap
        // Extract SOL amount from quote
        const solAmountMatch = quoteData.inputAmountDisplay.match(/([\d.]+)/);
        const payment_amount = solAmountMatch ? new BigNumber(solAmountMatch[1]) : new BigNumber(paymentAmount);
        
        setActualPaymentAmount(payment_amount);

        console.log('🔄 Generating Orca Swap Transaction Request QR');
        console.log('Payment Details:', {
          customer: 'Will be provided by wallet',
          business: payment_recipient.toString(),
          reference: payment_reference.toString(),
          amountUsd: paymentAmount,
          solAmount: payment_amount.toString(),
          businessId: businessId
        });

        // Build Transaction Request URL that points to our Orca swap endpoint
        // NOTE: Transaction Requests REQUIRE HTTPS! Use ngrok/cloudflare tunnel for mobile testing
        // For local testing, use USDC (Transfer Request) instead of SOL (Transaction Request)
        // apiBase is already defined at component level (line 49)
        const apiUrl = resolveApiUrl(apiBase, `/api/jupiter-swap-transaction?reference=${encodeURIComponent(payment_reference.toString())}&amountUsd=${encodeURIComponent(paymentAmount)}&businessId=${encodeURIComponent(businessId)}${sliceQuery}`);
        
        console.log('⚠️ NOTE: SOL payments require HTTPS for mobile wallets. Use USDC for localhost testing or set up ngrok/cloudflare tunnel.');
        
        console.log('🔗 Transaction Request URL:', apiUrl);

        url = encodeURL({
          link: new URL(apiUrl),
          label: payment_label,
          message: `Swap ${quoteData.inputAmountDisplay} to ${quoteData.outputAmountDisplay}`
        });

      } else if (paymentCurrency === 'SPL_TOKEN' && quoteData && solFlowStep === 'swap') {
        // SPL Token (memecoin) → USDC via Jupiter swap (Step 1 of 2)
        const apiUrl = resolveApiUrl(apiBase, `/api/jupiter-swap-transaction?reference=${encodeURIComponent(payment_reference.toString())}&amountUsd=${encodeURIComponent(paymentAmount)}&businessId=${encodeURIComponent(businessId)}&inputMint=${encodeURIComponent(selectedSplToken.mint)}${sliceQuery}`);
        console.log('🪙 Generating SPL Token Swap Transaction Request QR');
        url = encodeURL({
          link: new URL(apiUrl),
          label: payment_label,
          message: `Swap ${quoteData.inputAmountDisplay} for $${chargeAmountUsd} USDC`,
        });

      } else if (
        (paymentCurrency === 'USDC' && isSolanaUsdc(selectedUsdcChain)) ||
        ((paymentCurrency === 'SOL' || paymentCurrency === 'SPL_TOKEN') && solFlowStep === 'pay')
      ) {
        // For USDC and for SOL/SPL step 2: Transaction Request with fee splitting + SLICE rewards (integrated)
        const payment_amount = new BigNumber(paymentAmount);
        setActualPaymentAmount(payment_amount);

        // Calculate expected SLICE rewards (0.2 per $1 above $15)
        const expectedRewards = chargeAmountUsd >= 15 ? ((chargeAmountUsd - 15) * 0.2).toFixed(2) : '0';

        console.log('💵 Generating USDC Transaction Request QR (with fee splitting + SLICE rewards)');

        // Build URL for backend Transaction Request endpoint (rewards integrated)
        // Include reference and employeeId for payment tracking and commission routing
        const employeeQuery = employeeId ? `&employeeId=${encodeURIComponent(employeeId)}` : '';
        const apiUrl = resolveApiUrl(apiBase, `/api/usdc-payment-rewards?amountUsdc=${paymentAmount}&businessWallet=${storeAdress}&businessId=${businessId}&reference=${encodeURIComponent(payment_reference.toString())}${sliceQuery}${employeeQuery}`);

        console.log('Payment Details:', {
          business: storeAdress,
          businessId: businessId,
          amountUsdc: paymentAmount,
          employeeId: employeeId || 'none',
          expectedRewards: expectedRewards + ' SLICE'
        });
        console.log('🔗 Transaction Request URL:', apiUrl);

        // Create Solana Pay Transaction Request URL
        url = encodeURL({
          link: new URL(apiUrl),
          label: payment_label,
          message: expectedRewards > 0 
            ? `Pay $${chargeAmountUsd} USDC → Earn ${expectedRewards} SLICE`
            : `Pay $${chargeAmountUsd} USDC`
        });

      } else if (paymentCurrency === 'NATIVE_SOL' && quoteData) {
        // Native SOL: same Orca two-step chain as SOL (swap → USDC splitter)
        console.log('◎ Generating Native SOL swap Transaction Request QR');
        const apiUrl = resolveApiUrl(apiBase, `/api/jupiter-swap-transaction?reference=${encodeURIComponent(payment_reference.toString())}&amountUsd=${encodeURIComponent(paymentAmount)}&businessId=${encodeURIComponent(businessId)}${sliceQuery}${employeeId ? `&employeeId=${encodeURIComponent(employeeId)}` : ''}`);
        console.log('🔗 Transaction Request URL:', apiUrl);
        url = encodeURL({
          link: new URL(apiUrl),
          label: payment_label,
          message: `Swap ${quoteData.inputAmountDisplay} to ${quoteData.outputAmountDisplay}`,
        });
      }

      console.log('✅ Generated Solana Pay URL:', url.toString());
      
      // Generate QR code using Solana Pay's built-in createQR (uses @solana/qr-code-styling)
      const qrCode = createQR(url, 360, 'white', '#000000');
      
      // Add custom Pizza Platform logo in center of QR code
      // Using local path served from Next.js public folder
      qrCode.update({
        image: '/pizza-logo.png',
        imageOptions: {
          hideBackgroundDots: true,
          imageSize: 0.2,
          margin: 4
        }
      });
      
      if (ref.current) {
        qrCode.append(ref.current);
      }
      };
      
      // Call the async function
      generateQR();
    }
  }, [isGenerated, quoteData, solFlowStep, selectedUsdcChain, apiBase, useSliceDiscount, sliceAmount, chargeAmountUsd]);

  // Render cross-chain QR after React mounts the ref div.
  // Must be a separate useEffect because setIsGenerated(true) only schedules
  // a re-render — ref.current is null until that render completes.
  useEffect(() => {
    const travelHeld = crossChainInvoice?.travelRule?.paymentDetailsHeld
      && !crossChainInvoice?.travelRule?.complianceComplete;
    const qrPayload = travelHeld
      ? crossChainInvoice?.travelRule?.checkoutUrl
      : crossChainInvoice?.qrUri;
    if (!isGenerated || !isCrossChain || !qrPayload || !ref.current) return;

    let cancelled = false;
    const renderQR = async () => {
      ref.current.innerHTML = '';
      const QRCode = (await import('qrcode')).default;
      const canvas = document.createElement('canvas');
      await QRCode.toCanvas(canvas, qrPayload, { width: 360, margin: 2 });
      if (!cancelled && ref.current) ref.current.appendChild(canvas);
    };
    renderQR();
    return () => { cancelled = true; };
  }, [isGenerated, crossChainInvoice, paymentCurrency]);

  // Transaction monitoring via backend API with exponential backoff.
  // Backoff schedule (seconds): 3, 5, 8, 13, 20, 30, 30, 30, ...
  // This cuts API calls by ~75% vs fixed 5s polling while staying responsive.
  useEffect(() => {
    if (!paymentReference || paymentStatus !== 'waiting') return;

    console.log('💡 Payment QR generated — monitoring with exponential backoff');
    console.log('📝 Reference:', paymentReference.toString());

    // Fibonacci-ish backoff capped at 30s
    const BACKOFF_SCHEDULE = [3000, 5000, 8000, 13000, 20000, 30000];
    const MAX_WAIT_MS = 5 * 60 * 1000; // 5 minutes total
    let pollIndex = 0;
    let elapsed = 0;
    let timeoutId = null;
    let stopped = false;

    const checkPaymentStatus = async () => {
      if (stopped) return;

      try {
        const response = await fetch(
          `${apiBase}/api/blockchain/payment-status/${paymentReference.toString()}`
        );

        if (response.ok) {
          const statusResult = await response.json();

          if (statusResult.status === 'completed' && statusResult.signature) {
            console.log('✅ Payment confirmed! Signature:', statusResult.signature);
            setPaymentStatus('confirmed');
            setTransactionSignature(statusResult.signature);
            stopped = true;
            return;
          }

          if (statusResult.status === 'error') {
            console.error('❌ Payment error:', statusResult.error);
            setPaymentStatus('failed');
            stopped = true;
            return;
          }
        }
      } catch (error) {
        console.warn('Poll error (will retry):', error.message);
      }

      if (stopped) return;

      // Advance to next backoff interval (stay at max once reached)
      const delay = BACKOFF_SCHEDULE[Math.min(pollIndex, BACKOFF_SCHEDULE.length - 1)];
      elapsed += delay;
      pollIndex++;

      if (elapsed >= MAX_WAIT_MS) {
        console.log('⏱️ Payment monitoring timeout — transaction may still be processing');
        return;
      }

      console.log(`🔄 Next payment check in ${delay / 1000}s (${Math.round((MAX_WAIT_MS - elapsed) / 1000)}s remaining)`);
      timeoutId = setTimeout(checkPaymentStatus, delay);
    };

    // First check after 3 seconds
    timeoutId = setTimeout(checkPaymentStatus, BACKOFF_SCHEDULE[0]);

    return () => {
      stopped = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [paymentReference, paymentStatus, businessId, apiBase]);

  // Function to save transaction to database
  const saveTransactionToDatabase = async (transactionData) => {
    try {
      console.log('Saving transaction with data:', transactionData);

      // Validate required fields before sending
      if (!transactionData.businessId) {
        console.error('Cannot save transaction: businessId is missing');
        return;
      }

      const response = await fetch(`${apiBase}/api/blockchain/save-qr-transaction`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(transactionData),
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Transaction saved to database successfully:', result);
      } else {
        const errorData = await response.json();
        console.error('Failed to save transaction to database:', errorData);
      }
    } catch (error) {
      console.error('Error saving transaction:', error);
    }
  };

  return (
    <GeneratedContext.Provider value={isGenerated}>
      <div className='slice-qr-terminal dark min-h-screen'>
        <header className='row between' style={{ padding: '0 3%', height: 72 }}>
          <a className='brand' href='/' onClick={(e) => e.preventDefault()}>
            <img src='/merchant/slicepay.webp' width={33} height={37} alt='' />
            SlicePay
          </a>
          <div>
            {storeName && <small>{storeName}</small>}
            <span className='qr-status-pill' style={{ marginLeft: 12 }}>
              <span className='pulse-dot' />
              QR terminal
            </span>
          </div>
        </header>
        <section style={{ maxWidth: 1580, margin: '0 auto', padding: '24px 3% 48px' }}>
        {!isGenerated ? (
          <div>
                <div className='qr-page-intro reveal'>
                  <div>
                    <span className='eyebrow'>SLICEPAY · IN-PERSON CHECKOUT</span>
                    <h2>Payment QR, <span className='shimmer-text'>without the friction.</span></h2>
                    <p>Configure the invoice once, then let customers choose a compatible way to pay.</p>
                  </div>
                  <div className='qr-status-pill'>
                    <span className='pulse-dot' />
                    Terminal flow
                  </div>
                </div>
                <div className='qr-workspace'>
                <div className='card qr-builder-card tilt-card reveal'>
                <form className='qr-form w-full'>
                  <div className='qr-form-intro'>
                    <div>
                      <span className='eyebrow'>PAYMENT REQUEST</span>
                      <h2>Build a checkout QR</h2>
                      <p>One payment request. Multiple ways to pay.</p>
                    </div>
                    {isDemo && <span className='badge preview-badge'>Demo</span>}
                  </div>
                  <div className='qr-form-section'>
                  <div className='section-kicker'>01 <span>Merchant details</span></div>
                  <div className='flex flex-wrap -mx-3 mb-6'>
                    <div className='w-full md:w-1/2 px-3 mb-6 md:mb-0'>
                      <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                        Store Name*
                      </label>
                      <input
                        className='appearance-none block w-full bg-slate-700 text-white border border-slate-600 rounded py-3 px-4 mb-3 leading-tight focus:outline-none focus:bg-slate-600 focus:border-blue-500 placeholder-slate-400'
                        type='text'
                        placeholder='Cheezy Chips'
                        onChange={(e) => setStoreName(e.target.value)}
                        value={storeName}
                      />
                      {storeName.length < 1 ? (
                        <p className='text-red-500 text-xs italic'>
                          Please fill out this field.
                        </p>
                      ) : null}
                    </div>
                    <div className='w-full md:w-1/2 px-3'>
                      <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                        Description
                      </label>
                      <input
                        className='appearance-none block w-full bg-slate-700 text-white border border-slate-600 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-slate-600 focus:border-blue-500 placeholder-slate-400'
                        type='text'
                        placeholder='French Fries, Coke'
                        onChange={(e) => setDescription(e.target.value)}
                        value={description}
                      />
                    </div>
                  </div>
                  <div className='flex flex-wrap -mx-3 mb-6'>
                    <div className='w-full px-3'>
                      <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                        Business ID*
                      </label>
                      <input
                        className={`appearance-none block w-full text-gray-700 border rounded py-3 px-4 mb-3 leading-tight focus:outline-none focus:bg-white ${
                          businessId && businessId.length === 24
                            ? 'bg-green-50 border-green-300'
                            : 'bg-blue-50 border-blue-200'
                        }`}
                        type='text'
                        placeholder='Auto-filled from business dashboard or enter manually'
                        onChange={(e) => setBusinessId(e.target.value)}
                        value={businessId}
                      />
                      {businessId && businessId.length === 24 ? (
                        <p className='text-green-600 text-xs italic'>
                          ✓ Valid business ID - transactions will be saved to database
                        </p>
                      ) : businessId ? (
                        <p className='text-orange-600 text-xs italic'>
                          Invalid format - must be 24 characters (MongoDB ObjectId)
                        </p>
                      ) : (
                        <p className='text-blue-600 text-xs italic'>
                          Open from Business Dashboard to auto-fill, or enter manually
                        </p>
                      )}
                    </div>
                  </div>
                  <div className='flex flex-wrap -mx-3 mb-6'>
                    <div className='w-full px-3'>
                      <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                        Wallet Address*
                      </label>
                      <input
                        className='appearance-none block w-full bg-slate-700 text-white border border-slate-600 rounded py-3 px-4 mb-3 leading-tight focus:outline-none focus:bg-slate-600 focus:border-blue-500 placeholder-slate-400'
                        type='text'
                        placeholder='0x0000000000000000000000000000000000000000'
                        onChange={(e) => setStoreAdress(e.target.value)}
                        value={storeAdress}
                        readOnly={businessId ? true : false}
                      />
                      {businessId && storeAdress ? (
                        <p className='text-green-600 text-xs italic'>
                          ✓ Auto-filled from your business account
                        </p>
                      ) : storeAdress.length <= 43 ? (
                        <p className='text-red-500 text-xs italic'>
                          Please enter a valid Solana address
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className='flex flex-wrap -mx-3 mb-6'>
                    <div className='w-full px-3 mb-6'>
                      <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                        Payment Amount*
                      </label>
                      <input
                        className={
                          paymentAmount <= 0
                            ? 'appearance-none block w-full bg-slate-700 text-white border border-red-500 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-slate-600 placeholder-slate-400'
                            : 'appearance-none block w-full bg-slate-700 text-white border border-slate-600 rounded py-3 px-4 leading-tight focus:outline-none focus:bg-slate-600 focus:border-blue-500 placeholder-slate-400'
                        }
                        type='number'
                        placeholder='15.00'
                        step='0.01'
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        value={paymentAmount}
                      />
                    </div>
                  </div>

                  {/* SLICE Discount */}
                  <div className='flex flex-wrap -mx-3 mb-6'>
                    <div className='w-full px-3'>
                      <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                        SLICE Discount (Optional)
                      </label>
                      <div className='flex items-center space-x-3'>
                        <input
                          id='use-slice-discount'
                          type='checkbox'
                          className='h-4 w-4 text-purple-600 border-gray-300 rounded'
                          checked={useSliceDiscount}
                          onChange={(e) => {
                            setUseSliceDiscount(e.target.checked);
                            if (!e.target.checked) setShowSliceBalanceQr(false);
                          }}
                        />
                        <label htmlFor='use-slice-discount' className='text-sm text-gray-700'>
                          Use $SLICE to reduce the USDC total (1 SLICE = $0.10 discount)
                        </label>
                      </div>
                      {useSliceDiscount && (
                        <div className='mt-3 space-y-3'>
                          <div>
                            <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                              SLICE to Redeem
                            </label>
                            <input
                              className='appearance-none block w-full bg-slate-700 text-white border border-slate-600 rounded py-2 px-3 leading-tight focus:outline-none focus:bg-slate-600 focus:border-blue-500 placeholder-slate-400'
                              type='number'
                              min='0'
                              step='0.01'
                              placeholder='e.g. 10'
                              value={sliceAmount}
                              onChange={(e) => setSliceAmount(e.target.value)}
                            />
                            {activeSliceDiscount && (
                              <p className='text-xs text-violet-300 mt-2'>
                                Customer pays <strong>${chargeAmountUsd.toFixed(2)}</strong> after −${sliceDiscountUsd.toFixed(2)} SLICE discount - quotes update automatically.
                              </p>
                            )}
                          </div>
                          <button
                            type='button'
                            onClick={() => setShowSliceBalanceQr(true)}
                            className='w-full py-2.5 px-4 rounded-lg font-semibold text-sm text-violet-100 border border-violet-500/60 bg-violet-500/10 hover:bg-violet-500/25 transition-colors'
                          >
                            Show customer SLICE balance QR
                          </button>
                          <p className='text-xs text-slate-400 leading-relaxed'>
                            Works with MetaMask, Trust, Coinbase Wallet, Rainbow, and other EVM wallets. Read-only - no keys shared.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Currency Selector Cards */}
                  <div className='flex flex-wrap -mx-3 mb-6'>
                    <div className='w-full px-3'>
                      <label className='block uppercase tracking-wide text-gray-700 text-xs font-bold mb-3'>
                        <span className='text-slate-200'>Accept Payment In</span>
                      </label>
                      <div className='grid grid-cols-2 gap-3'>
                        {/* USDC Card */}
                        <div
                          className={`relative cursor-pointer rounded-xl p-4 transition-all ${
                            paymentCurrency === 'USDC'
                              ? 'bg-gradient-to-br from-blue-600 to-violet-700 border-2 border-blue-400 shadow-lg shadow-blue-900/30'
                              : 'bg-slate-700 border-2 border-slate-600 hover:border-slate-400 hover:shadow-md'
                          }`}
                          onClick={() => {
                            setPaymentCurrency('USDC');
                            setCrossChainQuote(null);
                            setSelectedNativeOption(null);
                          }}
                        >
                          {paymentCurrency === 'USDC' && (
                            <div className='absolute top-2 right-2 bg-white text-blue-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold'>✓</div>
                          )}
                          <div className='flex flex-col items-center text-center'>
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${paymentCurrency === 'USDC' ? 'bg-white/20' : 'bg-slate-600'}`}>
                              <span className='text-xl' style={{color: paymentCurrency === 'USDC' ? '#fff' : '#2775ca'}}>●</span>
                            </div>
                            <div className={`font-bold text-sm ${paymentCurrency === 'USDC' ? 'text-white' : 'text-slate-200'}`}>USDC</div>
                            <div className={`text-xs mt-0.5 ${paymentCurrency === 'USDC' ? 'text-blue-100' : 'text-slate-400'}`}>Any chain</div>
                          </div>
                        </div>

                        {/* SPL Token Card (memecoins / any Solana token) */}
                        <div
                          className={`relative cursor-pointer rounded-xl p-4 transition-all ${
                            paymentCurrency === 'SPL_TOKEN'
                              ? 'bg-gradient-to-br from-yellow-500 to-orange-600 border-2 border-yellow-400 shadow-lg shadow-yellow-900/30'
                              : 'bg-slate-700 border-2 border-slate-600 hover:border-slate-400 hover:shadow-md'
                          }`}
                          onClick={() => { setPaymentCurrency('SPL_TOKEN'); setSolFlowStep('swap'); setQuoteData(null); }}
                          title="Accept any Solana token - PIZZA, UFD, BONK, etc."
                        >
                          {paymentCurrency === 'SPL_TOKEN' && (
                            <div className='absolute top-2 right-2 bg-white text-yellow-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold'>✓</div>
                          )}
                          <div className='flex flex-col items-center text-center'>
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${paymentCurrency === 'SPL_TOKEN' ? 'bg-white/20' : 'bg-slate-600'}`}>
                              <span className='text-xl'>🪙</span>
                            </div>
                            <div className={`font-bold text-sm ${paymentCurrency === 'SPL_TOKEN' ? 'text-white' : 'text-slate-200'}`}>Token</div>
                            <div className={`text-xs mt-0.5 ${paymentCurrency === 'SPL_TOKEN' ? 'text-yellow-100' : 'text-slate-400'}`}>Any SPL</div>
                          </div>
                        </div>

                        {/* Native token card — ETH, AVAX, XLM, etc. via deBridge */}
                        <div
                          className={`relative cursor-pointer rounded-xl p-5 transition-all col-span-2 ${
                            paymentCurrency === 'NATIVE'
                              ? 'bg-gradient-to-br from-orange-500 to-amber-600 border-2 border-orange-400 shadow-lg shadow-orange-900/30'
                              : 'bg-slate-700 border-2 border-slate-600 hover:border-slate-400 hover:shadow-md'
                          }`}
                          onClick={() => {
                            setPaymentCurrency('NATIVE');
                            setQuoteData(null);
                            setCrossChainQuote(null);
                            setSelectedNativeOption(null);
                            setNativeSearch('');
                          }}
                          title="Accept native coins and wrapped tokens - WBTC, TON, TRON, AVAX, ETH, XLM, BTC…"
                        >
                          {paymentCurrency === 'NATIVE' && (
                            <div className='absolute top-2 right-2 bg-white text-orange-600 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold'>
                              ✓
                            </div>
                          )}
                          <div className='flex items-center gap-4'>
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                              paymentCurrency === 'NATIVE' ? 'bg-white/20' : 'bg-slate-600'
                            }`}>
                              <span className='text-2xl'>⛓</span>
                            </div>
                            <div>
                              <div className={`font-bold text-lg ${paymentCurrency === 'NATIVE' ? 'text-white' : 'text-slate-200'}`}>Native & Wrapped</div>
                              <div className={`text-sm mt-0.5 ${paymentCurrency === 'NATIVE' ? 'text-orange-100' : 'text-slate-400'}`}>
                                WBTC · TON · TRON · AVAX · ETH · XLM · BTC · SOL - live bridge quotes
                              </div>
                            </div>
                          </div>
                        </div>

                      </div>
                    </div>
                  </div>

                  {/* USDC: pick which chain */}
                  {paymentCurrency === 'USDC' && usdcChainOptions.length > 0 && (
                    <div className='flex flex-wrap -mx-3 mb-6'>
                      <div className='w-full px-3'>
                        <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                          USDC on which chain?
                        </label>
                        <div className='relative'>
                          <button
                            type='button'
                            className='w-full border border-slate-600 rounded-lg py-3 px-4 text-white bg-slate-700 focus:outline-none focus:border-blue-400 flex items-center gap-3 text-left'
                            onClick={() => setShowUsdcDropdown(v => !v)}
                          >
                            {selectedUsdcChain ? (
                              <>
                                <PaymentOptionIcon option={selectedUsdcChain} size={28} />
                                <span className='flex-1 min-w-0'>
                                  <span className='font-semibold'>{selectedUsdcChain.chainName}</span>
                                  <span className='text-slate-400'> - {selectedUsdcChain.symbol} ({selectedUsdcChain.settlementTime || ''})</span>
                                </span>
                              </>
                            ) : (
                              <span className='text-slate-400'>Select a chain…</span>
                            )}
                            <span className='text-slate-400 ml-auto'>▾</span>
                          </button>
                          {showUsdcDropdown && (
                            <div className='absolute z-20 w-full bg-slate-800 border border-slate-600 rounded-lg shadow-2xl mt-1 max-h-60 overflow-y-auto'>
                              {[...usdcChainOptions]
                                .sort((a, b) => (a.chainName || '').localeCompare(b.chainName || ''))
                                .map(opt => (
                                  <div
                                    key={opt.id}
                                    className={`flex items-center gap-3 px-4 py-3 border-b border-slate-700 last:border-0 hover:bg-slate-700 cursor-pointer ${selectedUsdcChain?.id === opt.id ? 'bg-slate-700/60' : ''}`}
                                    onClick={() => {
                                      setSelectedUsdcChain(opt);
                                      setShowUsdcDropdown(false);
                                      setCrossChainQuote(null);
                                    }}
                                  >
                                    <PaymentOptionIcon option={opt} size={32} />
                                    <div className='min-w-0 flex-1'>
                                      <div className='font-semibold text-white text-sm'>
                                        {opt.chainName} <span className='text-slate-400 font-normal'>- {opt.symbol}</span>
                                      </div>
                                      <div className='text-xs text-slate-400'>
                                        {opt.settlementTime || ''}{opt.cctpUsdc ? ' · CCTP' : opt.paymentKind === 'stablecoin' ? ' · Bridge' : ''}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                        {selectedUsdcChain && !isSolanaUsdc(selectedUsdcChain) && (
                          <p className='text-xs text-slate-400 mt-2'>
                            Cross-chain USDC via Circle CCTP - customer sends USDC on {selectedUsdcChain.chainName}.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Quote Preview (for SOL) */}
                  {showQuote && paymentCurrency === 'SOL' && (
                    <div className='flex flex-wrap -mx-3 mb-6'>
                      <div className='w-full px-3'>
                        <div className='bg-slate-700 border border-slate-600 rounded-xl p-5'>
                          {isLoadingQuote ? (
                            <div className='flex items-center justify-center py-4'>
                              <div className='animate-spin rounded-full h-6 w-6 border-b-2 border-purple-400 mr-3'></div>
                              <span className='text-slate-300 font-semibold'>Loading quote...</span>
                            </div>
                          ) : quoteData ? (
                            <>
                              <div className='space-y-3'>
                                <div className='flex justify-between items-center'>
                                  <span className='text-sm text-slate-400'>Customer Pays:</span>
                                  <span className='text-lg font-bold text-white'>{quoteData.inputAmountDisplay}</span>
                                </div>
                                <div className='flex justify-between items-center'>
                                  <span className='text-sm text-slate-400'>USD Value:</span>
                                  <span className='text-md font-semibold text-slate-200'>{quoteData.inputAmountUsd}</span>
                                </div>
                                <div className='flex justify-between items-center'>
                                  <span className='text-sm text-slate-400'>You Receive:</span>
                                  <span className='text-md font-semibold text-slate-200'>{quoteData.outputAmountDisplay}</span>
                                </div>
                                {activeSliceDiscount && (
                                  <div className='flex justify-between items-center text-violet-300'>
                                    <span className='text-sm'>After SLICE discount</span>
                                    <span className='text-sm font-medium'>−${sliceDiscountUsd.toFixed(2)} · ${chargeAmountUsd.toFixed(2)} USDC target</span>
                                  </div>
                                )}
                                <div className='flex justify-between items-center'>
                                  <span className='text-sm text-gray-600'>Price Impact:</span>
                                  <span className='text-md font-semibold text-gray-800'>~{quoteData.priceImpact?.toFixed(2)}%</span>
                                </div>
                              </div>
                              <div className='mt-4 bg-yellow-100 border-l-4 border-yellow-600 p-3 rounded'>
                                <p className='text-xs text-yellow-800'>
                                  <strong>ⓘ</strong> Orca Whirlpool direct swap. Customer pays SOL, you receive USDC automatically.
                                </p>
                              </div>
                            </>
                          ) : (
                            <p className='text-yellow-700 text-center'>Unable to load quote. Please try again.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                  {/* SPL Token: searchable token picker + quote */}
                  {paymentCurrency === 'SPL_TOKEN' && (
                    <div className='flex flex-wrap -mx-3 mb-6'>
                      <div className='w-full px-3'>
                        <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                          Search Token (PIZZA, UFD, BONK…)
                        </label>
                        <div className='relative'>
                          <input
                            type='text'
                            placeholder='Try PIZZA, UFD, BONK…'
                            className='w-full border border-slate-600 rounded-lg py-3 px-4 text-white bg-slate-700 focus:outline-none focus:border-yellow-400 placeholder-slate-400'
                            value={selectedSplToken ? `${selectedSplToken.symbol} - ${selectedSplToken.name}` : splTokenSearch}
                            onChange={e => {
                              setSplTokenSearch(e.target.value);
                              setSelectedSplToken(null);
                              setQuoteData(null);
                              setSplTokenSearchError(null);
                            }}
                          />
                          {splTokenLoading && (
                            <div className='absolute right-3 top-3.5'>
                              <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-yellow-400'></div>
                            </div>
                          )}
                          {selectedSplToken && (
                            <button
                              className='absolute right-3 top-3 text-slate-400 hover:text-white text-lg'
                              onClick={() => { setSelectedSplToken(null); setSplTokenSearch(''); setQuoteData(null); }}
                              type='button'
                            >×</button>
                          )}
                          {/* Dropdown: purely data-driven — shows whenever there are results and no token is selected */}
                          {!selectedSplToken && splTokenResults.length > 0 && (
                            <div className='absolute z-20 w-full bg-slate-800 border border-slate-600 rounded-lg shadow-2xl mt-1 max-h-60 overflow-y-auto'>
                              {splTokenResults.map(t => (
                                <div
                                  key={t.id || t.mint}
                                  className='flex items-center gap-3 px-4 py-3 hover:bg-slate-700 cursor-pointer border-b border-slate-700 last:border-0'
                                  onClick={() => {
                                    setSelectedSplToken(t);
                                    setSplTokenSearch('');
                                    setSplTokenResults([]);
                                  }}
                                >
                                  {t.iconUrl
                                    ? <img src={t.iconUrl} alt={t.symbol} className='w-8 h-8 rounded-full flex-shrink-0' onError={e => { e.target.style.display='none'; }} />
                                    : <div className='w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center flex-shrink-0 text-sm font-bold text-slate-200'>{t.symbol[0]}</div>
                                  }
                                  <div className='flex-1 min-w-0'>
                                    <div className='font-semibold text-white text-sm'>{t.symbol} <span className='text-slate-400 font-normal'>- {t.name}</span></div>
                                    <div className='text-xs text-slate-400'>
                                      {t.priceUsd > 0
                                        ? <>${t.priceUsd < 0.001 ? t.priceUsd.toExponential(2) : t.priceUsd.toFixed(4)} &nbsp;·&nbsp;</>
                                        : null}
                                      {t.liquidityUsd > 0 ? <>${(t.liquidityUsd / 1000).toFixed(0)}k liq</> : 'Solana SPL'}
                                    </div>
                                    <div className='text-xs text-slate-500 font-mono mt-0.5 truncate' title={t.mint}>
                                      {t.mint}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          {!selectedSplToken && splTokenSearch.length >= 2 && splTokenResults.length === 0 && !splTokenLoading && splTokenSearchError && (
                            <div className='absolute z-20 w-full bg-slate-800 border border-red-700 rounded-lg shadow-xl mt-1 px-4 py-3 text-red-300 text-sm'>
                              {splTokenSearchError}
                            </div>
                          )}
                        </div>

                        {/* Selected token contract address */}
                        {selectedSplToken && (
                          <p className='mt-2 text-xs text-slate-400 font-mono break-all'>
                            <span className='text-slate-500 uppercase tracking-wide font-sans font-bold mr-1'>Contract:</span>
                            {selectedSplToken.mint}
                          </p>
                        )}

                        {/* Quote for selected token */}
                        {selectedSplToken && showQuote && (
                          <div className='mt-4 bg-slate-700 border border-slate-600 rounded-xl p-4'>
                            {isLoadingQuote ? (
                              <div className='flex items-center justify-center py-3'>
                                <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-yellow-400 mr-3'></div>
                                <span className='text-slate-300 text-sm'>Fetching quote…</span>
                              </div>
                            ) : quoteData ? (
                              <div className='space-y-2'>
                                <div className='flex justify-between items-center'>
                                  <span className='text-sm text-slate-400'>Customer Pays:</span>
                                  <span className='text-lg font-bold text-white'>{quoteData.inputAmountDisplay}</span>
                                </div>
                                <div className='flex justify-between items-center'>
                                  <span className='text-sm text-slate-400'>You Receive:</span>
                                  <span className='text-sm font-semibold text-slate-200'>{quoteData.outputAmountDisplay}</span>
                                </div>
                                {activeSliceDiscount && (
                                  <div className='flex justify-between items-center text-violet-300 text-sm'>
                                    <span>After SLICE discount</span>
                                    <span>−${sliceDiscountUsd.toFixed(2)} · ${chargeAmountUsd.toFixed(2)} USDC target</span>
                                  </div>
                                )}
                                {quoteData.priceImpact > 1 && (
                                  <div className='flex justify-between items-center'>
                                    <span className='text-sm text-red-400'>Price Impact:</span>
                                    <span className='text-sm font-semibold text-red-300'>{quoteData.priceImpact?.toFixed(2)}%</span>
                                  </div>
                                )}
                                <div className='text-xs text-slate-500 mt-1 pt-2 border-t border-slate-600'>
                                  Route: {quoteData.routeInfo?.route || 'Jupiter'} · {quoteData.routeInfo?.numberOfHops || 1} hop
                                </div>
                              </div>
                            ) : (
                              <p className='text-yellow-400 text-sm text-center'>Unable to load quote - token may have low liquidity on Jupiter.</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Native / wrapped token search (WBTC, AVAX, ETH, …) */}
                  {paymentCurrency === 'NATIVE' && (
                    <div className='flex flex-wrap -mx-3 mb-6'>
                      <div className='w-full px-3'>
                        <label className='block uppercase tracking-wide text-slate-300 text-xs font-bold mb-2'>
                          Search token or chain
                        </label>
                        <div className='relative'>
                          <input
                            type='text'
                            placeholder='WBTC, TON, TRON TRX, Bitcoin BTC, Avalanche AVAX, Ethereum ETH…'
                            className='w-full border border-slate-600 rounded-lg py-3 px-4 text-white bg-slate-700 focus:outline-none focus:border-orange-400 placeholder-slate-400'
                            value={selectedNativeOption
                              ? `${selectedNativeOption.chainName} • ${selectedNativeOption.symbol}`
                              : nativeSearch}
                            onChange={e => {
                              setNativeSearch(e.target.value);
                              setSelectedNativeOption(null);
                              setCrossChainQuote(null);
                              setShowNativeDropdown(true);
                            }}
                            onFocus={() => setShowNativeDropdown(true)}
                          />
                          {selectedNativeOption && (
                            <button
                              className='absolute right-3 top-3 text-slate-400 hover:text-white text-lg'
                              onClick={() => {
                                setSelectedNativeOption(null);
                                setNativeSearch('');
                                setCrossChainQuote(null);
                              }}
                              type='button'
                            >×</button>
                          )}
                          {showNativeDropdown && !selectedNativeOption && (
                            <div className='absolute z-20 w-full bg-slate-800 border border-slate-600 rounded-lg shadow-2xl mt-1 max-h-60 overflow-y-auto'>
                              {filterNativeOptions(nativeOptions, nativeSearch).map(opt => (
                                <div
                                  key={opt.id}
                                  className='flex items-center gap-3 px-4 py-3 border-b border-slate-700 last:border-0 hover:bg-slate-700 cursor-pointer'
                                  onClick={() => {
                                    setSelectedNativeOption(opt);
                                    setNativeSearch('');
                                    setShowNativeDropdown(false);
                                    setCrossChainQuote(null);
                                    setCrossChainError(null);
                                  }}
                                >
                                  <PaymentOptionIcon option={opt} size={32} />
                                  <div>
                                    <div className='font-semibold text-white text-sm'>
                                      {opt.symbol} <span className='text-slate-400 font-normal'>- {opt.chainName}</span>
                                    </div>
                                    <div className='text-xs text-slate-400'>
                                      {`${opt.settlementTime} · ${getPaymentOptionKindLabel(opt)}`}
                                    </div>
                                  </div>
                                </div>
                              ))}
                              {filterNativeOptions(nativeOptions, nativeSearch).length === 0 && (
                                <div className='px-4 py-3 text-sm text-slate-400'>No tokens match - try WBTC, ETH, AVAX, or BTC</div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Cross-chain quote panel (USDC on EVM/Stellar or native tokens) */}
                  {isCrossChain && crossChainTarget && paymentCurrency === 'USDC' && crossChainTarget.symbol === 'USDC' && activeSliceDiscount && (
                    <div className='flex flex-wrap -mx-3 mb-4'>
                      <div className='w-full px-3'>
                        <div className='bg-violet-950/40 border border-violet-500/40 rounded-lg px-4 py-3 text-sm text-violet-200'>
                          Customer sends <strong>{chargeAmountUsd.toFixed(2)} USDC</strong> on {crossChainTarget.chainName} after −${sliceDiscountUsd.toFixed(2)} SLICE discount (invoice ${parseFloat(paymentAmount).toFixed(2)}).
                        </div>
                      </div>
                    </div>
                  )}

                  {isCrossChain && crossChainTarget && (
                    <div className='flex flex-wrap -mx-3 mb-6'>
                      <div className='w-full px-3'>
                        {crossChainLoading && (
                          <div className='py-5 px-4 bg-slate-700 rounded-xl border border-slate-600'>
                            <div className='flex items-center justify-between mb-3'>
                              <span className='text-slate-200 font-semibold text-sm'>{quoteLoadingStage || 'Fetching live quote…'}</span>
                              <span className='text-xs text-slate-400'>{Math.round(quoteLoadingProgress)}%</span>
                            </div>
                            <div className='w-full h-2.5 bg-slate-800 rounded-full overflow-hidden'>
                              <div
                                className='h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-300 ease-out rounded-full'
                                style={{ width: `${Math.max(2, quoteLoadingProgress)}%` }}
                              />
                            </div>
                            <p className='text-xs text-slate-400 mt-2'>Providers are queried one at a time - deBridge, then Li.Fi, then spot price.</p>
                          </div>
                        )}
                        {crossChainError && !crossChainLoading && (
                          <div className='bg-red-900/30 border-l-4 border-red-500 p-3 rounded'>
                            <p className='text-sm text-red-300'><strong>Quote error:</strong> {crossChainError}</p>
                            <button type='button' onClick={fetchCrossChainQuote} className='mt-2 text-xs text-red-400 underline'>Retry</button>
                          </div>
                        )}
                        {quoteExpired && (
                          <div className='bg-yellow-900/30 border-l-4 border-yellow-500 p-3 rounded'>
                            <p className='text-sm text-yellow-200'><strong>Quote expired</strong> - refresh for a new rate.</p>
                            <button type='button' onClick={fetchCrossChainQuote} className='mt-2 text-xs text-yellow-400 underline'>Refresh quote</button>
                          </div>
                        )}
                        {crossChainQuote && !quoteExpired && (
                          <div className='bg-slate-800 border border-slate-600 rounded-xl p-4'>
                            <div className='flex justify-between items-center mb-3'>
                              <span className='text-sm font-semibold text-white'>Payment Summary</span>
                              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                                quoteTimer > 15 ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300 animate-pulse'
                              }`}>{quoteTimer}s</span>
                            </div>
                            {activeSliceDiscount && (
                              <div className='flex justify-between items-center text-xs text-violet-300 mb-2 pb-2 border-b border-slate-600'>
                                <span>Invoice ${parseFloat(paymentAmount).toFixed(2)} − {sliceAmount} SLICE</span>
                                <span>−${sliceDiscountUsd.toFixed(2)}</span>
                              </div>
                            )}
                            <div className='flex justify-between items-baseline'>
                              <span className='text-slate-400 text-sm'>Customer pays</span>
                              <span className='text-xl font-bold text-white'>{crossChainQuote.srcAmountDisplay}</span>
                            </div>
                            <div className='flex justify-between items-center mt-1 mb-2'>
                              <span className='text-slate-400 text-sm'>on</span>
                              <span className='text-sm font-medium text-slate-200'>
                                {crossChainTarget.icon} {crossChainTarget.chainName} · {crossChainTarget.symbol}
                              </span>
                            </div>
                            {parseFloat(crossChainQuote.bridgeFeeUsd || 0) > 0 && (
                              <div className='flex justify-between text-xs text-slate-400 mb-2'>
                                <span>Bridge / swap fee</span>
                                <span>~${parseFloat(crossChainQuote.bridgeFeeUsd).toFixed(2)}</span>
                              </div>
                            )}
                            {crossChainQuote.bnbFlatFeeUsd != null && parseFloat(crossChainQuote.bnbFlatFeeUsd) > 0 && (
                              <div className='flex justify-between text-xs text-slate-400 mb-2'>
                                <span>BNB Chain flat fee (in USDC)</span>
                                <span>~${parseFloat(crossChainQuote.bnbFlatFeeUsd).toFixed(2)}</span>
                              </div>
                            )}
                            {crossChainQuote.tokenPriceUsd && (
                              <div className='flex justify-between text-xs text-slate-500 mb-2'>
                                <span>Live spot</span>
                                <span>${crossChainQuote.tokenPriceUsd} ({crossChainQuote.quoteSource || crossChainQuote.swapMethod})</span>
                              </div>
                            )}
                            <div className='border-t border-slate-600 pt-2.5 flex justify-between text-xs text-slate-400'>
                              <span>{crossChainTarget.settlementTime}</span>
                              <span>{crossChainQuote.swapMethod === 'cctp' ? 'CCTP V2' : crossChainQuote.swapMethod || 'deBridge'}</span>
                            </div>
                            {crossChainQuote.feeNote && (
                              <p className='text-xs text-slate-500 mt-2'>{crossChainQuote.feeNote}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    className={`btn primary qr-submit magnetic w-full mt-5 ${
                      (isCrossChain
                        ? crossChainReady
                        : paymentCurrency === 'SOL'
                          ? (chargeAmountUsd > 0 && storeAdress.length >= 40 && !!quoteData)
                          : paymentCurrency === 'SPL_TOKEN'
                            ? (chargeAmountUsd > 0 && storeAdress.length >= 40 && !!quoteData && !!selectedSplToken)
                            : (chargeAmountUsd > 0 && storeAdress.length >= 40))
                        ? ''
                        : 'opacity-50 cursor-not-allowed'
                    }`}
                    onClick={isCrossChain ? generateCrossChainQR : showQR}
                    disabled={
                      isCrossChain
                        ? !crossChainReady || crossChainLoading
                        : paymentCurrency === 'SOL'
                          ? !(chargeAmountUsd > 0 && storeAdress.length >= 40 && !!quoteData)
                          : paymentCurrency === 'SPL_TOKEN'
                            ? !(chargeAmountUsd > 0 && storeAdress.length >= 40 && !!quoteData && !!selectedSplToken)
                            : !(chargeAmountUsd > 0 && storeAdress.length >= 40)
                    }
                  >
                    {crossChainLoading && isCrossChain
                      ? '⏳ Creating invoice...'
                      : isCrossChain
                        ? crossChainReady
                          ? `🌐 Generate ${crossChainTarget?.chainName || 'Cross-chain'} QR`
                          : '🌐 Select chain/token & wait for quote'
                        : paymentCurrency === 'SOL' && quoteData
                          ? '⚡ Generate QR with Swap'
                          : paymentCurrency === 'SPL_TOKEN' && quoteData && selectedSplToken
                            ? `🪙 Pay with ${selectedSplToken.symbol}`
                            : paymentCurrency === 'SPL_TOKEN'
                              ? '🪙 Search & select a token first'
                              : '📱 Generate QR Code'
                    }
                  </button>
                </form>
                </div>
                <div className='qr-side-column'>
                  <div className='card qr-preview-card reveal'>
                    <div className='row between'>
                      <div>
                        <span className='eyebrow'>LIVE PREVIEW</span>
                        <h3>Your checkout canvas</h3>
                      </div>
                      <span className='preview-status'>Ready to configure</span>
                    </div>
                    <div className='qr-placeholder'>
                      <div className='placeholder-corners'>
                        <span></span><span></span><span></span><span></span>
                      </div>
                      <div className='placeholder-qr'>QR</div>
                      <b>Your QR appears here</b>
                      <small>Fill in the request details, then generate the customer QR.</small>
                    </div>
                  </div>
                </div>
                </div>
          </div>
        ) : (
          <div className='qr-workspace' style={{ gridTemplateColumns: '1fr' }}>
            <div className='card qr-preview-card reveal'>
            <div className='mt-2 px-2 w-full max-w-md mx-auto'>
              {isDemo && (
                <div className='mb-4 rounded-xl border-2 border-amber-400/70 bg-amber-500/15 px-4 py-3 text-center'>
                  <p className='text-sm font-semibold text-amber-100'>Demo mode</p>
                  <p className='text-xs text-amber-100/90 mt-1 leading-relaxed'>
                    This is a preview QR for Aseem&apos;s Dough Palooza. If a customer scans and approves a payment,
                    those funds will be lost and will not be settled to the business. Use a real account to accept live payments.
                  </p>
                </div>
              )}
              <div className='bg-slate-800/90 border border-slate-700 rounded-xl shadow-2xl p-6 text-center backdrop-blur-sm'>
                <h2 className='text-2xl font-bold text-white mb-4'>Your QR Code</h2>

                {isCrossChain && crossChainInvoice?.travelRule?.paymentDetailsHeld
                  && !crossChainInvoice?.travelRule?.complianceComplete && (
                  <div className='mb-4 rounded-lg border border-violet-400/50 bg-violet-950/40 px-4 py-3 text-sm text-violet-100 text-left'>
                    <p className='font-semibold text-violet-200'>Travel Rule — verify first</p>
                    <p className='mt-1 text-violet-100/90'>
                      Customer scans this QR to confirm identity on their phone. Payment QR appears after verification.
                    </p>
                  </div>
                )}

                {isCrossChain && crossChainInvoice && crossChainStatus === 'waiting' && (() => {
                  const owed = owedAmountLines({
                    quote: crossChainQuote,
                    invoice: crossChainInvoice,
                    paymentAmount: chargeAmountUsd
                  });
                  return (
                    <div className='mb-6 py-5 px-4 rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-500/25 via-orange-500/15 to-slate-900/40'>
                      <p className='text-xs uppercase tracking-[0.2em] text-amber-200/90 font-semibold mb-2'>
                        Pay exactly
                      </p>
                      <p className='text-4xl sm:text-5xl font-black text-white tabular-nums leading-none break-words'>
                        {owed.main}
                      </p>
                      {owed.sub && (
                        <p className='text-base sm:text-lg text-amber-100/90 mt-3 font-medium'>
                          {owed.sub}
                        </p>
                      )}
                      {crossChainInvoice.chain === 'tron' && (
                        <p className='text-sm text-amber-100/80 mt-3 leading-snug'>
                          MetaMask only fills the address from the QR - enter the exact amount shown above.
                        </p>
                      )}
                    </div>
                  );
                })()}

                <div className='flex justify-center'>
                  <div className='bg-white p-2 rounded-xl border-2 border-blue-200' style={{width: 'fit-content'}} ref={ref}></div>
                </div>

                {/* Payment Status Indicator */}
                <div className='mt-6 mb-4'>
                  {isCrossChain && crossChainStatus === 'waiting' && (
                    <div className='bg-yellow-50 border border-yellow-200 rounded-lg p-4'>
                      <div className='flex items-center justify-center mb-2'>
                        <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-yellow-600 mr-2'></div>
                        <span className='text-yellow-700 font-semibold'>Waiting for Payment</span>
                        {quoteTimer > 0 && (
                          <span className={`ml-3 text-xs font-bold px-2 py-0.5 rounded-full ${
                            quoteTimer > 15 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700 animate-pulse'
                          }`}>
                            {quoteTimer}s
                          </span>
                        )}
                      </div>
                      <p className='text-sm text-yellow-600'>
                        {crossChainInvoice?.chain === 'tron'
                          ? 'In MetaMask or TronLink: Send → TRX on TRON → scan QR → enter amount shown below'
                          : `Scan with any ${crossChainTarget?.chainName || crossChainInvoice?.chainName} wallet`}
                      </p>
                      {quoteExpired && (
                        <p className='mt-2 text-xs text-orange-600 font-medium'>
                          Quote window closed - rate is locked, payment can still arrive.
                        </p>
                      )}
                    </div>
                  )}
                  {isCrossChain && crossChainStatus === 'processing' && (
                    <div className='bg-blue-50 border border-blue-200 rounded-lg p-4'>
                      <div className='flex items-center justify-center mb-2'>
                        <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-2'></div>
                        <span className='text-blue-700 font-semibold'>Payment received</span>
                      </div>
                      <p className='text-sm text-blue-600'>
                        {crossChainCustomerMessage || 'Confirming on the network - customer can close their wallet.'}
                      </p>
                    </div>
                  )}
                  {isCrossChain && crossChainStatus === 'paymentConfirmed' && (
                    <div className='bg-green-50 border border-green-200 rounded-lg p-4'>
                      <div className='flex items-center justify-center mb-2'>
                        <svg className='h-5 w-5 text-green-600 mr-2' fill='currentColor' viewBox='0 0 20 20'>
                          <path fillRule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z' clipRule='evenodd' />
                        </svg>
                        <span className='text-green-700 font-semibold'>Payment confirmed</span>
                      </div>
                      <p className='text-sm text-green-600'>
                        {crossChainCustomerMessage || 'Your payment was received. You can close your wallet.'}
                      </p>
                    </div>
                  )}
                  {isCrossChain && crossChainStatus === 'customerComplete' && (
                    <div className='bg-green-50 border border-green-200 rounded-lg p-4'>
                      <div className='flex items-center justify-center mb-2'>
                        <svg className='h-5 w-5 text-green-600 mr-2' fill='currentColor' viewBox='0 0 20 20'>
                          <path fillRule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z' clipRule='evenodd' />
                        </svg>
                        <span className='text-green-700 font-semibold'>Payment complete</span>
                      </div>
                      <p className='text-sm text-green-600'>
                        {crossChainCustomerMessage || 'You\'re all set - the merchant will receive settlement shortly.'}
                      </p>
                    </div>
                  )}
                  {isCrossChain && crossChainStatus === 'vendorSettled' && (
                    <div className='bg-green-50 border border-green-200 rounded-lg p-4'>
                      <div className='flex items-center justify-center mb-2'>
                        <svg className='h-5 w-5 text-green-600 mr-2' fill='currentColor' viewBox='0 0 20 20'>
                          <path fillRule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z' clipRule='evenodd' />
                        </svg>
                        <span className='text-green-700 font-semibold'>Payment settled</span>
                      </div>
                      <p className='text-sm text-green-600'>
                        {crossChainVendorMessage || 'USDC delivered to your Solana wallet.'}
                      </p>
                    </div>
                  )}
                  {paymentStatus === 'waiting' && !isCrossChain && (
                    <div className='bg-yellow-50 border border-yellow-200 rounded-lg p-4'>
                      <div className='flex items-center justify-center mb-2'>
                        <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-yellow-600 mr-2'></div>
                        <span className='text-yellow-700 font-semibold'>Waiting for Payment</span>
                      </div>
                      <p className='text-sm text-yellow-600'>Scan the QR code to complete payment</p>
                    </div>
                  )}
                  {paymentStatus === 'confirmed' && (
                    <div className='bg-green-50 border border-green-200 rounded-lg p-4'>
                      <div className='flex items-center justify-center mb-2'>
                        <svg className='h-5 w-5 text-green-600 mr-2' fill='currentColor' viewBox='0 0 20 20'>
                          <path fillRule='evenodd' d='M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z' clipRule='evenodd' />
                        </svg>
                        <span className='text-green-700 font-semibold'>Payment Confirmed!</span>
                      </div>
                      {businessId && businessId.length === 24 ? (
                        <p className='text-sm text-green-600'>✓ Transaction saved to database</p>
                      ) : (
                        <p className='text-sm text-orange-600'>⚠️ Transaction confirmed on-chain, but not saved to database (missing businessId)</p>
                      )}
                      {transactionSignature && (
                        <p className='text-xs text-gray-500 mt-2 break-all'>
                          Signature: {transactionSignature}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Cross-chain invoice info */}
                {isCrossChain && crossChainInvoice && (
                  <div className='mt-4 text-left'>
                    <div className={`rounded-lg p-4 mb-3 border ${
                      ['paymentConfirmed', 'customerComplete', 'vendorSettled'].includes(crossChainStatus)
                        ? 'bg-green-50 border-green-200'
                        : crossChainStatus === 'processing'
                          ? 'bg-blue-50 border-blue-200'
                          : crossChainStatus === 'expired'
                            ? 'bg-orange-50 border-orange-200'
                            : 'bg-orange-50 border-orange-200'
                    }`}>
                      {crossChainStatus === 'waiting' && (
                        <>
                          <div className='flex items-center mb-2'>
                            <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-orange-600 mr-2'></div>
                            <span className='font-semibold text-orange-800'>Waiting for payment</span>
                          </div>
                          <p className='text-sm text-orange-700'>
                            {crossChainInvoice?.chain === 'tron'
                              ? `QR contains the treasury address only. Pay ${crossChainQuote?.srcAmountDisplay || 'the amount shown'} in ${crossChainInvoice?.payAsset || 'TRX'} on TRON (MetaMask, TronLink, Trust Wallet).`
                              : `Customer scans with any ${crossChainTarget?.chainName || crossChainInvoice?.chainName} wallet and pays ${crossChainQuote?.srcAmountDisplay || 'the amount shown'}.`}
                          </p>
                        </>
                      )}
                      {crossChainStatus === 'processing' && (
                        <>
                          <div className='flex items-center mb-2'>
                            <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2'></div>
                            <span className='font-semibold text-blue-800'>Payment received</span>
                          </div>
                          <p className='text-sm text-blue-700'>
                            {crossChainCustomerMessage || 'Confirming on the network.'}
                          </p>
                        </>
                      )}
                      {crossChainStatus === 'paymentConfirmed' && (
                        <>
                          <div className='flex items-center mb-2'>
                            <span className='text-xl mr-2'>✅</span>
                            <span className='font-semibold text-green-800'>Payment confirmed</span>
                          </div>
                          <p className='text-sm text-green-700'>
                            {crossChainCustomerMessage || 'Funds received - settlement continues automatically.'}
                          </p>
                        </>
                      )}
                      {crossChainStatus === 'customerComplete' && (
                        <>
                          <div className='flex items-center mb-2'>
                            <span className='text-xl mr-2'>✅</span>
                            <span className='font-semibold text-green-800'>Customer payment complete</span>
                          </div>
                          <p className='text-sm text-green-700'>
                            {crossChainCustomerMessage}
                          </p>
                          <p className='text-xs text-green-600 mt-2'>
                            Merchant settlement continues in the background - you&apos;ll get an email when it lands.
                          </p>
                        </>
                      )}
                      {crossChainStatus === 'vendorSettled' && (
                        <div className='flex items-center'>
                          <span className='text-xl mr-2'>✅</span>
                          <span className='font-semibold text-green-800'>Payment settled to your wallet</span>
                        </div>
                      )}
                      {crossChainStatus === 'expired' && (
                        <div className='flex items-center'>
                          <span className='text-xl mr-2'>⏱</span>
                          <span className='font-semibold text-orange-800'>Payment request expired</span>
                        </div>
                      )}
                    </div>
                    <div className='bg-slate-700 border border-slate-600 rounded-xl p-3 text-xs text-slate-300 space-y-1'>
                      <p><strong>Chain:</strong> {crossChainTarget?.icon || ''} {crossChainInvoice.chainName}</p>
                      {crossChainStatus !== 'waiting' && (
                        <p className='text-base text-white font-semibold'>
                          <strong>Amount:</strong> {owedAmountLines({
                            quote: crossChainQuote,
                            invoice: crossChainInvoice,
                            paymentAmount: chargeAmountUsd
                          }).main}
                        </p>
                      )}
                      <p>
                        <strong>Token:</strong>{' '}
                        {crossChainInvoice.qrPaymentType === 'native'
                          ? `${crossChainInvoice.payAsset} (native coin on ${crossChainInvoice.chainName})`
                          : `USDC on ${crossChainInvoice.chainName}`}
                      </p>
                      <p><strong>Deposit address:</strong> <span className='break-all'>{crossChainInvoice.depositAddress}</span></p>
                      {crossChainInvoice.scanHint && (
                        <p className='text-slate-400 text-xs'>{crossChainInvoice.scanHint}</p>
                      )}
                      <p className='text-slate-400 text-xs'>
                        Before approving, confirm the wallet shows the correct{' '}
                        <strong>{crossChainInvoice.payAsset === 'USDC' ? 'USDC' : crossChainInvoice.payAsset}</strong>,{' '}
                        network <strong>{crossChainInvoice.chainName}</strong>, and amount.
                      </p>
                      {crossChainInvoice.qrPaymentType === 'native' && (
                        <p className='text-amber-300'><strong>Important:</strong> Send native {crossChainInvoice.payAsset}, not USDC.</p>
                      )}
                      {crossChainInvoice.stellarMemo && (
                        <p><strong>Memo (required):</strong> {crossChainInvoice.stellarMemo}</p>
                      )}
                      <p><strong>Settlement:</strong> {crossChainInvoice.settlementTime}</p>
                      <p><strong>Method:</strong> {crossChainInvoice.swapMethod === 'cctp' ? 'CCTP V2' : 'deBridge DLN'}</p>
                    </div>
                  </div>
                )}

                <div className='mt-6 text-sm text-slate-300'>
                  <p className='mb-2'><strong>Store:</strong> {storeName}</p>
                  {isCrossChain && crossChainInvoice ? (
                    <>
                      <p className='mb-2'><strong>Chain:</strong> {crossChainTarget?.icon || ''} {crossChainInvoice.chainName}</p>
                      <p className='mb-2'><strong>Customer Pays:</strong> {crossChainQuote?.srcAmountDisplay || `$${chargeAmountUsd.toFixed(2)} USDC`}</p>
                      {activeSliceDiscount && (
                        <p className='mb-2 text-violet-300'><strong>SLICE Discount:</strong> {sliceAmount} SLICE (−${sliceDiscountUsd.toFixed(2)} from ${parseFloat(paymentAmount).toFixed(2)} invoice)</p>
                      )}
                      <p className='mb-2 text-gray-500'><strong>Rail:</strong> {crossChainInvoice.swapMethod === 'cctp' ? 'CCTP V2' : 'deBridge DLN'}</p>
                    </>
                  ) : paymentCurrency === 'SOL' && quoteData ? (
                    <>
                      <p className='mb-2'><strong>Flow:</strong> Step {solFlowStep === 'swap' ? '1' : '2'} of 2</p>
                      {solFlowStep === 'swap' ? (
                        <>
                          <p className='mb-2'><strong>Customer Pays:</strong> {quoteData.inputAmountDisplay}</p>
                          <p className='mb-2'><strong>You Receive After Swap:</strong> {quoteData.outputAmountDisplay}</p>
                          {activeSliceDiscount && (
                            <p className='mb-2 text-violet-300'>
                              <strong>SLICE Discount:</strong> {sliceAmount} SLICE (−${sliceDiscountUsd.toFixed(2)}) · ${chargeAmountUsd.toFixed(2)} USDC after swap
                            </p>
                          )}
                          <p className='mb-2 text-purple-600'><strong>Step 1:</strong> SOL → USDC (via Orca Whirlpool)</p>
                        </>
                      ) : (
                        <>
                          {activeSliceDiscount ? (
                            <>
                              <p className='mb-2'><strong>Invoice:</strong> ${parseFloat(paymentAmount).toFixed(2)} USDC</p>
                              <p className='mb-2'><strong>SLICE Discount:</strong> {sliceAmount} SLICE (−${sliceDiscountUsd.toFixed(2)})</p>
                              <p className='mb-2'><strong>Customer Pays:</strong> ${chargeAmountUsd.toFixed(2)} USDC</p>
                            </>
                          ) : (
                            <p className='mb-2'><strong>Amount:</strong> {paymentAmount} USDC</p>
                          )}
                          <p className='mb-2 text-blue-600'><strong>Step 2:</strong> USDC business payment with fee splitting + SLICE rewards</p>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      {activeSliceDiscount && paymentCurrency === 'USDC' ? (
                        <>
                          <p className='mb-2'><strong>Invoice:</strong> ${parseFloat(paymentAmount).toFixed(2)} USDC</p>
                          <p className='mb-2'><strong>SLICE Discount:</strong> {sliceAmount} SLICE (−${sliceDiscountUsd.toFixed(2)})</p>
                          <p className='mb-2'><strong>Customer Pays:</strong> ${chargeAmountUsd.toFixed(2)} USDC</p>
                        </>
                      ) : (
                        <p className='mb-2'><strong>Amount:</strong> {paymentAmount} {paymentCurrency}</p>
                      )}
                    </>
                  )}
                  {description && <p className='mb-2'><strong>Description:</strong> {description}</p>}
                  {memo && <p className='mb-2'><strong>Memo:</strong> {memo}</p>}
                </div>

                {/* For SOL / SPL token flow: advance to step 2 (USDC payment splitter) */}
                {(paymentCurrency === 'SOL' || paymentCurrency === 'SPL_TOKEN') && quoteData && solFlowStep === 'swap' && (
                  <button
                    className='w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg mt-3 py-2 px-4 text-sm font-semibold hover:shadow-lg transition-all'
                    onClick={(e) => {
                      e.preventDefault();
                      setSolFlowStep('pay');
                      setPaymentStatus('waiting');
                      setTransactionSignature(null);
                    }}
                  >
                    Step 2: Show USDC Payment QR
                  </button>
                )}
                <button
                  className='w-full bg-gradient-to-r from-blue-600 to-violet-600 text-white rounded-lg mt-6 py-3 px-6 font-semibold hover:shadow-lg transition-all'
                  onClick={showForm}
                >
                  Generate New QR Code
                </button>
              </div>
            </div>
            </div>
          </div>
        )}

        {showSliceBalanceQr && (
          <div
            className='fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-4'
            onClick={() => setShowSliceBalanceQr(false)}
          >
            <div
              className='bg-slate-800 border border-slate-600 rounded-xl shadow-2xl max-w-sm w-full p-6'
              onClick={(e) => e.stopPropagation()}
            >
              <div className='flex items-center justify-between mb-4'>
                <h2 className='text-lg font-semibold text-white'>Customer SLICE Balance</h2>
                <button
                  type='button'
                  onClick={() => setShowSliceBalanceQr(false)}
                  className='text-slate-400 hover:text-white text-xl leading-none'
                  aria-label='Close'
                >
                  ×
                </button>
              </div>

              <div className='rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 mb-4 text-xs text-emerald-100'>
                <p className='font-semibold text-emerald-300'>100% safe - read-only</p>
                <p className='mt-1 leading-relaxed'>
                  Customers only share their public address. Private keys never leave their wallet app.
                </p>
              </div>

              <p className='text-sm text-slate-300 text-center mb-4'>
                Customer scans with any EVM wallet app. If their phone opens a browser, they tap their wallet on the page - balance loads automatically inside the wallet (read-only).
              </p>

              <div className='flex justify-center bg-white rounded-xl p-4 mb-4 min-h-[200px] items-center'>
                {sliceBalanceQrDataUrl ? (
                  <img src={sliceBalanceQrDataUrl} alt='SLICE balance check QR code' className='w-[280px] h-[280px]' />
                ) : (
                  <p className='text-slate-500 text-sm'>Generating QR…</p>
                )}
              </div>

              <p className='text-xs text-slate-500 text-center break-all font-mono'>
                {typeof window !== 'undefined' ? getSliceBalancePageUrl() : '/slice-balance'}
              </p>
            </div>
          </div>
        )}
        </section>
      </div>
    </GeneratedContext.Provider>
  );
}
