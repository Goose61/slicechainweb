"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  xagoApi,
  businessApi,
  type BusinessProfile,
  type XagoFiatCurrency,
  type XagoOnrampInstructions,
  type XagoQuoteResponse,
} from "@/lib/api";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Copy,
  Check,
  RefreshCw,
  ArrowDownToLine,
  ArrowUpFromLine,
  Building2,
  AlertCircle,
  Wallet,
} from "lucide-react";
import {
  SUGGESTED_BANK_COUNTRY,
  feeClassLabel,
  isBeneficiaryApproved,
  depositFieldLabel,
  depositFieldKey,
} from "@/components/business/xagoRampConstants";

export type XagoRampContext = "dashboard" | "checkout" | "pos";

export interface XagoRampWidgetProps {
  token: string;
  business: BusinessProfile | null;
  compact?: boolean;
  context?: XagoRampContext;
  demoMode?: boolean;
  /** Optional multichain deposit / invoice id for manual off-ramp execute */
  linkedInvoiceId?: string;
  onProfileRefresh?: () => void;
}

function quoteReceiveAmount(quote?: XagoQuoteResponse | null): string | null {
  if (!quote?.quote) return null;
  const q = quote.quote as Record<string, unknown>;
  const raw =
    q.toAmount ?? q.receivedAmount ?? q.convertedAmount ?? q.amount ?? q.estimatedAmount;
  if (raw == null) return null;
  return String(raw);
}

export function XagoRampWidget({
  token,
  business,
  compact,
  context = "dashboard",
  demoMode,
  linkedInvoiceId,
  onProfileRefresh,
}: XagoRampWidgetProps) {
  const xago = business?.fiatSettlement?.xago;
  const evmWallet =
    business?.settlementWallets?.evmWalletAddress ||
    business?.settlement?.evmWalletAddress ||
    null;

  const [currencies, setCurrencies] = useState<XagoFiatCurrency[]>([]);
  const [currenciesLoading, setCurrenciesLoading] = useState(false);
  const [xagoUnavailable, setXagoUnavailable] = useState(false);

  const [currencyCode, setCurrencyCode] = useState(
    () => xago?.currencyCode || business?.fiatSettlement?.fiatCurrencyCode || "ZAR"
  );
  const [bankCountry, setBankCountry] = useState(
    () => xago?.bankCountry || SUGGESTED_BANK_COUNTRY[currencyCode] || "ZA"
  );

  const [autoBankPayout, setAutoBankPayout] = useState(
    () => business?.fiatSettlement?.payoutMode === "fiat_bank"
  );

  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [bankName, setBankName] = useState("");
  const [branchCode, setBranchCode] = useState("");

  const [onrampFiatAmount, setOnrampFiatAmount] = useState("");
  const [onrampQuote, setOnrampQuote] = useState<XagoQuoteResponse | null>(null);
  const [onrampInstructions, setOnrampInstructions] = useState<XagoOnrampInstructions | null>(null);
  const [onrampOrderId, setOnrampOrderId] = useState<string | null>(null);

  const [offrampUsdc, setOfframpUsdc] = useState("");
  const [offrampQuote, setOfframpQuote] = useState<XagoQuoteResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState("");

  const selectedCurrency = useMemo(
    () => currencies.find((c) => c.currencyCode === currencyCode),
    [currencies, currencyCode]
  );

  const beneficiaryApproved = isBeneficiaryApproved(xago?.beneficiaryStatus);

  const loadCurrencies = useCallback(async () => {
    if (!token || demoMode) return;
    setCurrenciesLoading(true);
    setXagoUnavailable(false);
    try {
      const res = await xagoApi.getCurrencies(token);
      setCurrencies(res.currencies || []);
    } catch (e) {
      const err = e as Error & { status?: number; code?: string };
      if (err.status === 503 || err.code === "XAGO_NOT_CONFIGURED") {
        setXagoUnavailable(true);
      } else {
        toast.error(err.message || "Failed to load Xago currencies");
      }
    } finally {
      setCurrenciesLoading(false);
    }
  }, [token, demoMode]);

  useEffect(() => {
    loadCurrencies();
  }, [loadCurrencies]);

  useEffect(() => {
    if (xago?.currencyCode) setCurrencyCode(xago.currencyCode);
    if (xago?.bankCountry) setBankCountry(xago.bankCountry);
    setAutoBankPayout(business?.fiatSettlement?.payoutMode === "fiat_bank");
  }, [business?.fiatSettlement?.payoutMode, xago?.bankCountry, xago?.currencyCode]);

  useEffect(() => {
    const suggested = SUGGESTED_BANK_COUNTRY[currencyCode];
    if (suggested && !xago?.bankCountry) setBankCountry(suggested);
  }, [currencyCode, xago?.bankCountry]);

  async function savePayoutMode(enabled: boolean) {
    if (demoMode) {
      toast.message("Demo mode — payout settings are not saved");
      setAutoBankPayout(enabled);
      return;
    }
    setLoading(true);
    try {
      await businessApi.updateFiatSettlement(token, {
        payoutMode: enabled ? "fiat_bank" : "usdc_wallet",
        preference: enabled ? "xago" : "usdc",
        fiatCurrencyCode: currencyCode,
      });
      setAutoBankPayout(enabled);
      toast.success(enabled ? "Automatic bank payout enabled" : "USDC wallet payout enabled");
      onProfileRefresh?.();
    } catch {
      toast.error("Failed to update payout mode");
      setAutoBankPayout(!enabled);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateBeneficiary() {
    if (demoMode) {
      toast.message("Demo mode — beneficiary not submitted");
      return;
    }
    setLoading(true);
    try {
      await xagoApi.createBeneficiary(token, {
        currencyCode,
        bankCountry: bankCountry.toUpperCase(),
        bank: {
          accountName: accountName.trim(),
          accountNumber: accountNumber.trim(),
          ...(bankName.trim() ? { bankName: bankName.trim() } : {}),
          ...(branchCode.trim() ? { branchCode: branchCode.trim() } : {}),
        },
        kycRequest: { isOwn: true },
      });
      toast.success("Bank beneficiary submitted — pending Xago approval");
      onProfileRefresh?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Beneficiary request failed");
    } finally {
      setLoading(false);
    }
  }

  async function refreshBeneficiaryStatus() {
    if (!xago?.beneficiaryId || demoMode) return;
    setLoading(true);
    try {
      const res = await xagoApi.refreshBeneficiary(token, xago.beneficiaryId);
      const status = res.beneficiary?.state || res.beneficiary?.status;
      toast.message(status ? `Beneficiary status: ${status}` : "Status refreshed");
      onProfileRefresh?.();
    } finally {
      setLoading(false);
    }
  }

  async function handleOnrampQuote() {
    const amt = parseFloat(onrampFiatAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid fiat amount");
      return;
    }
    setLoading(true);
    setOnrampQuote(null);
    setOnrampInstructions(null);
    try {
      const res = await xagoApi.onrampQuote(token, { currencyCode, fiatAmount: amt });
      setOnrampQuote(res);
    } catch (e) {
      const err = e as Error & { code?: string };
      if (err.code === "desk_required") toast.error("Desk quote required for this pair");
      else toast.error(err.message || "On-ramp quote failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleOnrampInstructions() {
    setLoading(true);
    try {
      const res = await xagoApi.onrampInstructions(token, currencyCode);
      setOnrampInstructions(res);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load deposit instructions");
    } finally {
      setLoading(false);
    }
  }

  async function handleOnrampStart() {
    const amt = parseFloat(onrampFiatAmount);
    setLoading(true);
    try {
      const res = await xagoApi.onrampStart(token, {
        currencyCode,
        ...(Number.isFinite(amt) && amt > 0 ? { fiatAmount: amt } : {}),
      });
      setOnrampOrderId(res.orderId);
      toast.success("On-ramp order created");
      if (!onrampInstructions) await handleOnrampInstructions();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to start on-ramp");
    } finally {
      setLoading(false);
    }
  }

  async function handleOfframpQuote() {
    const amt = parseFloat(offrampUsdc);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid USDC amount");
      return;
    }
    setLoading(true);
    setOfframpQuote(null);
    try {
      const res = await xagoApi.offrampQuote(token, { usdcAmount: amt, currencyCode });
      setOfframpQuote(res);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Off-ramp quote failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleOfframpExecute() {
    if (!linkedInvoiceId) {
      toast.error("Link an invoice / deposit id to execute settlement off-ramp");
      return;
    }
    if (!beneficiaryApproved) {
      toast.error("Bank beneficiary must be approved first");
      return;
    }
    setLoading(true);
    try {
      await xagoApi.offrampExecute(token, linkedInvoiceId);
      toast.success("Off-ramp submitted");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Off-ramp execute failed");
    } finally {
      setLoading(false);
    }
  }

  function copyText(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  }

  if (xagoUnavailable) {
    return (
      <Card className={compact ? "border-dashed" : ""}>
        <CardContent className="pt-6 flex items-start gap-3 text-sm text-muted-foreground">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p>Xago ramps are not configured on this server. Add XAGO API credentials to enable fiat on/off-ramps.</p>
        </CardContent>
      </Card>
    );
  }

  const contextHint =
    context === "checkout"
      ? "Staff-assisted: fund USDC via bank deposit or settle merchant payouts after crypto checkout."
      : context === "pos"
        ? "Use at the register to quote fiat↔USDC and manage automatic bank settlement."
        : "Configure bank payout, deposit local fiat, or manually trigger off-ramps.";

  return (
    <Card className={compact ? "shadow-sm" : ""}>
      <CardHeader className={compact ? "pb-3" : undefined}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className={compact ? "text-base" : "text-lg"}>Xago fiat ramps</CardTitle>
            <CardDescription>{contextHint}</CardDescription>
          </div>
          <Badge variant="outline" className="font-normal">
            NGN uses PAJ only
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Payout mode */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border p-3 bg-muted/30">
          <div className="space-y-0.5">
            <p className="text-sm font-medium">Automatic bank payout</p>
            <p className="text-xs text-muted-foreground">
              After checkout, merchant net USDC on Avalanche can convert to your bank via Xago.
            </p>
            {evmWallet ? (
              <p className="text-xs font-mono text-muted-foreground truncate max-w-md">
                Avalanche wallet: {evmWallet}
              </p>
            ) : (
              <p className="text-xs text-amber-700 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" />
                Add an Avalanche (0x) settlement wallet for fiat_bank mode.
              </p>
            )}
          </div>
          <Switch
            checked={autoBankPayout}
            disabled={loading || demoMode}
            onCheckedChange={(v) => savePayoutMode(v)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Fiat currency</Label>
            <Select
              value={currencyCode}
              onValueChange={(v) => {
                setCurrencyCode(v);
                setOnrampQuote(null);
                setOfframpQuote(null);
              }}
              disabled={currenciesLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                {(currencies.length ? currencies : [{ currencyCode, rail: "on_platform" as const }]).map((c) => (
                  <SelectItem key={c.currencyCode} value={c.currencyCode}>
                    {c.currencyCode}
                    {c.rail === "otc" ? " (OTC)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedCurrency && (
              <p className="text-xs text-muted-foreground">
                {feeClassLabel(selectedCurrency.feeClass, selectedCurrency.rail)}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Bank country (ISO)</Label>
            <Input
              value={bankCountry}
              onChange={(e) => setBankCountry(e.target.value.toUpperCase().slice(0, 2))}
              placeholder="ZA"
              maxLength={2}
            />
          </div>
        </div>

        <Tabs defaultValue="onramp" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="setup" className="text-xs sm:text-sm">
              <Building2 className="h-3.5 w-3.5 mr-1 hidden sm:inline" />
              Bank
            </TabsTrigger>
            <TabsTrigger value="onramp" className="text-xs sm:text-sm">
              <ArrowDownToLine className="h-3.5 w-3.5 mr-1 hidden sm:inline" />
              On-ramp
            </TabsTrigger>
            <TabsTrigger value="offramp" className="text-xs sm:text-sm">
              <ArrowUpFromLine className="h-3.5 w-3.5 mr-1 hidden sm:inline" />
              Off-ramp
            </TabsTrigger>
          </TabsList>

          <TabsContent value="setup" className="space-y-3 mt-4">
            {xago?.beneficiaryId ? (
              <div className="rounded-md border p-3 space-y-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">Beneficiary</span>
                  <Badge variant={beneficiaryApproved ? "default" : "secondary"}>
                    {xago.beneficiaryStatus || "pending"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground font-mono break-all">{xago.beneficiaryId}</p>
                {xago.accountMask && <p>Account {xago.accountMask}</p>}
                <Button variant="outline" size="sm" onClick={refreshBeneficiaryStatus} disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  <span className="ml-2">Refresh status</span>
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Account holder name</Label>
                  <Input value={accountName} onChange={(e) => setAccountName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Account number</Label>
                  <Input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Bank name</Label>
                    <Input value={bankName} onChange={(e) => setBankName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Branch / routing code</Label>
                    <Input value={branchCode} onChange={(e) => setBranchCode(e.target.value)} />
                  </div>
                </div>
                <Button
                  onClick={handleCreateBeneficiary}
                  disabled={loading || !accountName || !accountNumber}
                >
                  {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Submit bank beneficiary
                </Button>
              </>
            )}
          </TabsContent>

          <TabsContent value="onramp" className="space-y-3 mt-4">
            <div className="space-y-2">
              <Label>Fiat amount to convert → USDC</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={onrampFiatAmount}
                onChange={(e) => setOnrampFiatAmount(e.target.value)}
                placeholder="1000"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={handleOnrampQuote} disabled={loading || demoMode}>
                Get quote
              </Button>
              <Button variant="outline" onClick={handleOnrampInstructions} disabled={loading || demoMode}>
                Deposit details
              </Button>
              <Button onClick={handleOnrampStart} disabled={loading || demoMode}>
                {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Start on-ramp
              </Button>
            </div>
            {onrampQuote && (
              <div className="rounded-md bg-muted/50 p-3 text-sm space-y-1">
                <p className="font-medium">Estimate</p>
                <p className="text-muted-foreground">
                  Receive ≈ {quoteReceiveAmount(onrampQuote) ?? "—"} USDC
                </p>
                <p className="text-xs">{feeClassLabel(onrampQuote.feeClass, onrampQuote.rail)}</p>
              </div>
            )}
            {onrampInstructions && (
              <div className="rounded-md border p-3 text-sm space-y-2">
                {onrampInstructions.rail === "otc" ? (
                  <p>{onrampInstructions.instructions}</p>
                ) : (
                  <>
                    <p className="font-medium">
                      Deposit {onrampInstructions.currencyCode || currencyCode} to fund your Xago wallet
                    </p>
                    {(onrampInstructions.depositFields || []).map((field, i) => {
                      const key = depositFieldKey(field, i);
                      const val = field.value || "";
                      return (
                        <div key={key} className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-muted-foreground">{depositFieldLabel(field)}</span>
                          {val ? (
                            <button
                              type="button"
                              className="font-mono flex items-center gap-1 hover:text-primary"
                              onClick={() => copyText(val, key)}
                            >
                              {val}
                              {copied === key ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            </button>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            )}
            {onrampOrderId && (
              <p className="text-xs text-muted-foreground">
                Order <span className="font-mono">{onrampOrderId}</span> — poll status in dashboard after deposit.
              </p>
            )}
          </TabsContent>

          <TabsContent value="offramp" className="space-y-3 mt-4">
            <div className="space-y-2">
              <Label>USDC amount → {currencyCode}</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={offrampUsdc}
                onChange={(e) => setOfframpUsdc(e.target.value)}
                placeholder="100"
              />
            </div>
            <Button variant="outline" onClick={handleOfframpQuote} disabled={loading || demoMode}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Quote off-ramp
            </Button>
            {offrampQuote && (
              <div className="rounded-md bg-muted/50 p-3 text-sm">
                <p className="font-medium">Estimate</p>
                <p>
                  ≈ {quoteReceiveAmount(offrampQuote) ?? "—"} {currencyCode}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {feeClassLabel(offrampQuote.feeClass, offrampQuote.rail)}
                </p>
              </div>
            )}
            {linkedInvoiceId && (
              <div className="rounded-md border border-dashed p-3 space-y-2">
                <p className="text-sm flex items-center gap-2">
                  <Wallet className="h-4 w-4" />
                  Linked deposit: <span className="font-mono text-xs">{linkedInvoiceId}</span>
                </p>
                <Button
                  onClick={handleOfframpExecute}
                  disabled={loading || demoMode || !beneficiaryApproved}
                >
                  Execute settlement off-ramp
                </Button>
                {!beneficiaryApproved && (
                  <p className="text-xs text-amber-700">Approve bank beneficiary in the Bank tab first.</p>
                )}
              </div>
            )}
            {!linkedInvoiceId && context !== "dashboard" && (
              <p className="text-xs text-muted-foreground">
                Auto off-ramp runs after checkout when automatic bank payout is enabled.
              </p>
            )}
          </TabsContent>
        </Tabs>

        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={loadCurrencies} disabled={currenciesLoading}>
            <RefreshCw className={`h-3.5 w-3.5 mr-1 ${currenciesLoading ? "animate-spin" : ""}`} />
            Refresh currencies
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}