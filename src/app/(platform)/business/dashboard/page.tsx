"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  businessApi,
  calcAnalytics,
  formatCurrency,
  shortAddress,
  getApiBase,
  type BusinessProfile,
  type Transaction,
  type EmployeeCommission,
} from "@/lib/api";
import {
  transactionNetUsd,
  transactionEmployeeFeeUsd,
  transactionTotalFeesUsd,
  transactionGrossUsd,
  transactionInvoiceUsd,
  transactionSettlementBaseUsd,
  transactionUsedLandedSettlement,
} from "@/lib/transactionDisplay";
import { homeUrl, marketingUrl } from "@/lib/siteUrl";
import { buildQrTerminalUrl } from "@/lib/qrTerminalUrl";
import { businessSignupPath } from "@/content/landing-content";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Download, Eye, Copy, ExternalLink, Loader2, AlertTriangle, LifeBuoy, Users,
} from "lucide-react";
import { MerchantDashboardShell } from "@/components/merchant-dashboard/MerchantDashboardShell";
import { BusinessDashboardBody } from "@/components/merchant-dashboard/BusinessDashboardBody";
import type { MerchantTabId } from "@/components/merchant-dashboard/merchantNav";
import { MERCHANT_NAV } from "@/components/merchant-dashboard/merchantNav";
import { ClientErrorLogger } from "@/components/client-error-logger";
import { WalletSetupGuide } from "@/components/business/WalletSetupGuide";
import type { SettlementWalletProfile } from "@/lib/api";

function getCustomerWallet(tx: Transaction) {
  return tx.customerWallet || (tx.walletAddress && tx.walletAddress !== "external" ? tx.walletAddress : null);
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: "bg-green-100 text-green-700",
    pending: "bg-yellow-100 text-yellow-700",
    failed: "bg-red-100 text-red-700",
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${map[status] ?? "bg-gray-100 text-gray-700"}`}>
      {status.toUpperCase()}
    </span>
  );
}

function BusinessDashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const demoMode = pathname?.startsWith("/business/demo") ?? false;
  const [token, setToken] = useState<string | null>(null);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [analytics, setAnalytics] = useState({ totalTransactions: 0, totalRevenue: 0, totalVaultContribution: 0, totalPlatformFees: 0, totalAmount: 0 });
  const [employees, setEmployees] = useState<EmployeeCommission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [settingsForm, setSettingsForm] = useState({
    businessName: "", contactEmail: "", contactPhone: "", walletAddress: "", evmWalletAddress: "", emailNotifications: true,
  });
  const [settlementWallets, setSettlementWallets] = useState<SettlementWalletProfile | null>(null);
  const [evmWalletPromptOpen, setEvmWalletPromptOpen] = useState(false);
  const [evmPromptDraft, setEvmPromptDraft] = useState("");
  const [savingEvmWallet, setSavingEvmWallet] = useState(false);
  const [evmWalletConfirmOpen, setEvmWalletConfirmOpen] = useState(false);
  const [evmWalletConfirmDraft, setEvmWalletConfirmDraft] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  const evmWalletLocked = Boolean(
    settlementWallets?.evmWalletLocked ?? settlementWallets?.evmWalletAddress
  );
  const solanaWalletLocked = Boolean(
    settlementWallets?.solanaWalletLocked ?? settlementWallets?.solanaWalletAddress
  );
  const supportContactUrl = marketingUrl("/contact/");
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<MerchantTabId>("overview");
  const [searchOpen, setSearchOpen] = useState(false);
  const [workspaceQuery, setWorkspaceQuery] = useState("");

  useEffect(() => {
    const tab = searchParams?.get("tab");
    if (
      tab &&
      ["overview", "analytics", "transactions", "employees", "payment", "ngn-settlement", "xago-settlement", "settings"].includes(tab)
    ) {
      setActiveTab(tab as MerchantTabId);
    }
  }, [searchParams]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function goTab(tab: MerchantTabId) {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());
    }
  }
  const [gatewayTestAmount, setGatewayTestAmount] = useState("25.00");
  const [gatewayTestOrderId, setGatewayTestOrderId] = useState(
    () => `TEST-${Math.random().toString(36).slice(2, 9).toUpperCase()}`
  );
  const [gatewayTestLoading, setGatewayTestLoading] = useState(false);

  useEffect(() => {
    const t = demoMode
      ? sessionStorage.getItem("businessToken")
      : localStorage.getItem("businessToken") || sessionStorage.getItem("businessToken");
    if (!t) {
      router.replace(demoMode ? "/business/demo" : "/business/login");
      return;
    }
    setToken(t);
  }, [router, demoMode]);

  function clearBusinessSession() {
    ["businessToken", "businessEmail", "businessType", "businessId", "demoMode"].forEach((k) => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    });
  }

  function isSessionExpiredError(err: unknown) {
    const code = err && typeof err === "object" && "code" in err ? String((err as { code?: string }).code || "") : "";
    const message = err instanceof Error ? err.message : "";
    return code === "TOKEN_EXPIRED" || /session expired/i.test(message);
  }

  const loadData = useCallback(async (t: string) => {
    try {
      setLoading(true);
      const [profileRes, txRes] = await Promise.all([
        businessApi.getProfile(t),
        businessApi.getTransactions(t),
      ]);
      const wallets = profileRes.settlementWallets ?? profileRes.business.settlementWallets ?? null;
      setSettlementWallets(wallets);
      setBusiness({
        ...profileRes.business,
        fiatSettlement: profileRes.fiatSettlement,
        settlementWallets: wallets ?? undefined,
      });
      const txs = txRes.transactions;
      setTransactions(txs);
      setAnalytics(calcAnalytics(txs));
      const sol =
        wallets?.solanaWalletAddress ||
        profileRes.business.businessWallet?.publicKey ||
        profileRes.business.walletAddress ||
        "";
      const evm = wallets?.evmWalletAddress || "";
      setSettingsForm({
        businessName: profileRes.business.businessName,
        contactEmail: profileRes.business.contact?.email || "",
        contactPhone: profileRes.business.contact?.phone || "",
        walletAddress: sol,
        evmWalletAddress: evm,
        emailNotifications: profileRes.business.settings?.emailNotifications !== false,
      });
      if (
        !demoMode &&
        wallets?.needsEvmWallet &&
        !sessionStorage.getItem("slicepay_evm_wallet_prompt_dismissed")
      ) {
        setEvmPromptDraft(evm);
        setEvmWalletPromptOpen(true);
      }
    } catch (err: unknown) {
      if (isSessionExpiredError(err)) {
        toast.error("Session expired. Please sign in again.");
        clearBusinessSession();
        router.replace(demoMode ? "/business/demo" : "/business/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [demoMode, router]);

  useEffect(() => {
    if (token) loadData(token);
  }, [token, loadData]);

  const loadEmployees = useCallback(async () => {
    if (!token) return;
    setEmployeesLoading(true);
    try {
      const data = await businessApi.getEmployeeCommissions(token);
      setEmployees(data.employees || []);
    } catch (err: unknown) {
      if (isSessionExpiredError(err)) {
        toast.error("Session expired. Please sign in again.");
        clearBusinessSession();
        router.replace(demoMode ? "/business/demo" : "/business/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Failed to load employees");
      setEmployees([]);
    } finally {
      setEmployeesLoading(false);
    }
  }, [token, demoMode, router]);

  useEffect(() => {
    if (token && activeTab === "employees") loadEmployees();
  }, [token, activeTab, loadEmployees]);

  function requestEvmWalletSave(evmDraft?: string) {
    if (evmWalletLocked) {
      toast.info("Your settlement wallet is locked. Contact support to change it.");
      return;
    }
    const evm = (evmDraft ?? settingsForm.evmWalletAddress).trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(evm)) {
      toast.error("Enter a valid 0x wallet address.");
      return;
    }
    setEvmWalletConfirmDraft(evm);
    setEvmWalletConfirmOpen(true);
  }

  async function saveSettlementWallets(evmOnly?: string) {
    if (!token) return;
    if (demoMode) {
      toast.info("Demo mode: wallet changes are not saved.");
      return;
    }
    if (evmWalletLocked) {
      toast.info("Your settlement wallet is locked. Contact support to change it.");
      return;
    }
    const evm = (evmOnly ?? settingsForm.evmWalletAddress).trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(evm)) {
      toast.error("Enter a valid 0x wallet address.");
      return;
    }
    setSavingEvmWallet(true);
    try {
      const res = await businessApi.updateSettlementWallets(token, { evmWalletAddress: evm });
      setSettlementWallets(res.settlementWallets);
      setSettingsForm((p) => ({ ...p, evmWalletAddress: res.settlementWallets.evmWalletAddress || evm }));
      setEvmWalletPromptOpen(false);
      sessionStorage.setItem("slicepay_evm_wallet_prompt_dismissed", "1");
      toast.success("Avalanche settlement wallet saved.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save wallet");
    } finally {
      setSavingEvmWallet(false);
    }
  }

  async function saveSettings() {
    if (!token) return;
    if (demoMode) {
      toast.info("Demo mode - settings are not saved. Sign up for your own account to make changes.");
      return;
    }
    setSavingSettings(true);
    try {
      const res = await businessApi.updateSettings(token, {
        businessName: settingsForm.businessName,
        contactEmail: settingsForm.contactEmail,
        contactPhone: settingsForm.contactPhone,
        emailNotifications: settingsForm.emailNotifications,
      });
      setBusiness(res.business);
      toast.success("Settings saved successfully!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  }

  function exportTransactions() {
    if (!transactions.length) { toast.info("No transactions to export."); return; }
    const headers = ["Date", "ID", "Net to business", "Customer total", "Currency", "Status", "Customer Wallet", "Platform Fee", "Reward"];
    const rows = transactions.map((tx) => [
      new Date(tx.createdAt).toLocaleString(),
      tx._id,
      transactionNetUsd(tx).toFixed(2),
      (tx.amount || 0).toFixed(2),
      tx.inputToken?.symbol || "USDC",
      tx.status,
      getCustomerWallet(tx) || "N/A",
      (tx.fees?.platformFee || 0).toFixed(2),
      (tx.rewards?.pizzarRewardsDistributed || tx.rewards?.pizzaTokensDistributed || 0).toFixed(2),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((f) => `"${String(f).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transactions-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Transactions exported!");
  }

  function openVendorQR() {
    if (!business) return;
    const wallet = business.businessWallet?.publicKey || business.walletAddress;
    if (!wallet) { toast.error("Set a wallet address first."); return; }
    const t = token || "";
    const url = buildQrTerminalUrl({
      businessId: business._id,
      businessName: business.businessName,
      businessWallet: wallet,
      token: t || undefined,
      demo: demoMode,
    });
    window.open(url, "_blank", "width=900,height=1000");
  }

  function getPayCheckoutBase() {
    if (typeof window === "undefined") return "https://pay.slicechain.io";
    const h = window.location.hostname;
    if (h === "app.slicechain.io" || h.endsWith(".slicechain.io")) return "https://pay.slicechain.io";
    return "http://localhost:3003";
  }

  async function openGatewayTest() {
    if (!business) { toast.error("Business profile not loaded"); return; }
    const wallet = business.businessWallet?.publicKey || business.walletAddress;
    if (!wallet) { toast.error("Set a wallet address in Settings first"); return; }
    const amount = parseFloat(gatewayTestAmount);
    if (!amount || amount < 1) { toast.error("Enter a valid amount (min $1)"); return; }
    if (!token) return;
    setGatewayTestLoading(true);
    try {
      const apiBase = getApiBase();
      const res = await fetch(`${apiBase}/gateway/create-invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          merchantId: business._id,
          amountUsd: amount,
          orderId: gatewayTestOrderId,
          description: "Test gateway payment",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.invoiceId) {
        throw new Error(data.error || data.message || "Failed to create invoice");
      }
      const url = `${getPayCheckoutBase()}/?invoiceId=${encodeURIComponent(data.invoiceId)}`;
      window.open(url, "slicepay_test", "width=500,height=860,scrollbars=yes");
      setGatewayTestOrderId(`TEST-${Math.random().toString(36).slice(2, 9).toUpperCase()}`);
      toast.success("Test checkout opened in new window");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to launch test checkout");
    } finally {
      setGatewayTestLoading(false);
    }
  }

  function logout() {
    clearBusinessSession();
    if (demoMode) {
      window.location.href = homeUrl();
      return;
    }
    router.replace("/business/login");
  }

  const chartData = (() => {
    const days: Record<string, { date: string; transactions: number; revenue: number }> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
      days[key] = { date: key, transactions: 0, revenue: 0 };
    }
    transactions.forEach((tx) => {
      const d = new Date(tx.createdAt);
      const key = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
      if (key in days) {
        days[key].transactions++;
        days[key].revenue += tx.amount || 0;
      }
    });
    return Object.values(days);
  })();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="space-y-2 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <>
    <MerchantDashboardShell
      businessName={business?.businessName || "Business"}
      ownerHint={business?.businessName || "Owner"}
      demoMode={demoMode}
      activeTab={activeTab}
      onTabChange={goTab}
      onRefresh={() => token && loadData(token)}
      onLogout={logout}
      onSearchOpen={() => setSearchOpen(true)}
      demoBanner={
        demoMode ? (
          <div style={{ background: "rgba(255,180,80,.12)", borderBottom: "1px solid rgba(255,180,80,.35)", padding: "10px 3%" }}>
            <p style={{ margin: 0, fontSize: 13, display: "flex", gap: 8, alignItems: "flex-start" }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>Demo mode.</strong> You&apos;re exploring as <strong>Aseem&apos;s Dough Palooza</strong>.
                Demo QR payments are not settled.{" "}
                <a href={businessSignupPath} style={{ textDecoration: "underline" }}>Create your account</a> for live payments.
              </span>
            </p>
          </div>
        ) : undefined
      }
      pageActions={
        activeTab === "transactions" ? (
          <button type="button" className="btn primary" onClick={exportTransactions}>
            <Download size={16} />
            Export CSV
          </button>
        ) : activeTab === "overview" ? (
          <button type="button" className="btn primary magnetic" onClick={openVendorQR}>
            <ExternalLink size={16} />
            Open QR generator
          </button>
        ) : undefined
      }
    >
      <BusinessDashboardBody
        activeTab={activeTab}
        analytics={analytics}
        transactions={transactions}
        chartData={chartData}
        business={business}
        token={token || ""}
        demoMode={demoMode}
        employees={employees}
        employeesLoading={employeesLoading}
        settingsForm={settingsForm}
        setSettingsForm={setSettingsForm}
        settlementWallets={settlementWallets}
        evmWalletLocked={evmWalletLocked}
        solanaWalletLocked={solanaWalletLocked}
        savingSettings={savingSettings}
        savingEvmWallet={savingEvmWallet}
        gatewayTestAmount={gatewayTestAmount}
        setGatewayTestAmount={setGatewayTestAmount}
        gatewayTestOrderId={gatewayTestOrderId}
        setGatewayTestOrderId={setGatewayTestOrderId}
        gatewayTestLoading={gatewayTestLoading}
        onGoTab={goTab}
        onOpenVendorQr={openVendorQR}
        onGatewayTest={openGatewayTest}
        onProfileRefresh={() => token && loadData(token)}
        onSelectTx={setSelectedTx}
        onSaveSettings={saveSettings}
        onResetSettings={() => token && loadData(token)}
        onRequestEvmSave={requestEvmWalletSave}
        onSaveSettlementWallets={saveSettlementWallets}
      />
    </MerchantDashboardShell>

    <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Search workspace</DialogTitle>
          <DialogDescription>Jump to a page or find a transaction by ID.</DialogDescription>
        </DialogHeader>
        <input
          autoFocus
          style={{ width: "100%" }}
          placeholder="Page or transaction ID"
          value={workspaceQuery}
          onChange={(e) => setWorkspaceQuery(e.target.value)}
        />
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
          {MERCHANT_NAV.filter((n) => n.label.toLowerCase().includes(workspaceQuery.toLowerCase())).map((n) => (
            <button
              key={n.id}
              type="button"
              className="btn"
              onClick={() => {
                goTab(n.id);
                setSearchOpen(false);
              }}
            >
              {n.label}
            </button>
          ))}
          {transactions
            .filter((tx) => tx._id.toLowerCase().includes(workspaceQuery.toLowerCase().trim()))
            .slice(0, 5)
            .map((tx) => (
              <button
                key={tx._id}
                type="button"
                className="btn"
                onClick={() => {
                  setSelectedTx(tx);
                  goTab("transactions");
                  setSearchOpen(false);
                }}
              >
                {tx._id.slice(0, 16)}…
              </button>
            ))}
        </div>
      </DialogContent>
    </Dialog>

      <Dialog open={evmWalletConfirmOpen} onOpenChange={setEvmWalletConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm your Avalanche payout wallet</DialogTitle>
            <DialogDescription>
              USDC from Avalanche and other EVM checkouts will be sent to this address. It cannot be changed later
              without contacting support. Use a wallet you control (we recommend Bitget Wallet on Avalanche).
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border bg-muted/50 p-3 font-mono text-sm break-all">
            {evmWalletConfirmDraft}
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              className="flex-1"
              onClick={async () => {
                setEvmWalletConfirmOpen(false);
                await saveSettlementWallets(evmWalletConfirmDraft);
              }}
              disabled={savingEvmWallet}
            >
              {savingEvmWallet ? <Loader2 className="w-4 h-4 animate-spin" /> : "Yes, save this wallet"}
            </Button>
            <Button variant="outline" onClick={() => setEvmWalletConfirmOpen(false)} disabled={savingEvmWallet}>
              Go back
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={evmWalletPromptOpen} onOpenChange={setEvmWalletPromptOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add your Avalanche settlement wallet</DialogTitle>
            <DialogDescription>
              Add your Bitget (or other) 0x wallet for Avalanche USDC payouts. Solana checkout still works — we settle you on Avalanche automatically.
            </DialogDescription>
          </DialogHeader>
          <WalletSetupGuide className="mb-3" />
          <div className="space-y-2">
            <Label htmlFor="evm-prompt-wallet">Ethereum (0x) address</Label>
            <Input
              id="evm-prompt-wallet"
              value={evmPromptDraft}
              onChange={(e) => setEvmPromptDraft(e.target.value)}
              placeholder="0x…"
              className="font-mono text-sm"
              spellCheck={false}
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              className="flex-1"
              onClick={() => {
                setEvmWalletPromptOpen(false);
                requestEvmWalletSave(evmPromptDraft);
              }}
              disabled={savingEvmWallet || evmWalletLocked}
            >
              {savingEvmWallet ? <Loader2 className="w-4 h-4 animate-spin" /> : "Review & save"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                sessionStorage.setItem("slicepay_evm_wallet_prompt_dismissed", "1");
                setEvmWalletPromptOpen(false);
                goTab("settings");
              }}
            >
              Later
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transaction Detail Dialog */}
      <Dialog open={!!selectedTx} onOpenChange={() => setSelectedTx(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>Full information for transaction {selectedTx?._id.slice(0, 12)}…</DialogDescription>
          </DialogHeader>
          {selectedTx && (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-baseline border-b pb-3">
                <span className="text-muted-foreground">Net to your wallet</span>
                <span className="text-lg font-semibold text-green-700">
                  {formatCurrency(transactionNetUsd(selectedTx))}
                </span>
              </div>
              {[
                ["Transaction ID", <span key="id" className="font-mono text-xs">{selectedTx._id}</span>],
                ["Invoice amount", formatCurrency(transactionInvoiceUsd(selectedTx))],
                ...(transactionGrossUsd(selectedTx) > transactionInvoiceUsd(selectedTx) + 0.000_1
                  ? [["Customer payment total", formatCurrency(transactionGrossUsd(selectedTx))] as const]
                  : []),
                ...(transactionSettlementBaseUsd(selectedTx) != null
                  && transactionUsedLandedSettlement(selectedTx)
                  ? [["USDC settled (after bridge)", formatCurrency(transactionSettlementBaseUsd(selectedTx)!)] as const]
                  : []),
                ["Status", <StatusBadge key="status" status={selectedTx.status} />],
                ["Date", new Date(selectedTx.createdAt).toLocaleString()],
                ["Customer wallet", getCustomerWallet(selectedTx) ? shortAddress(getCustomerWallet(selectedTx)!) : "-"],
                ["Platform fee (1.6%)", formatCurrency(selectedTx.fees?.platformFee || 0)],
                ["Employee commission (0.3%)", formatCurrency(transactionEmployeeFeeUsd(selectedTx))],
                ...(selectedTx.fees?.vaultContribution && selectedTx.fees.vaultContribution > 0
                  ? [["Vault contribution", formatCurrency(selectedTx.fees.vaultContribution)] as const]
                  : []),
                ["Total fees", formatCurrency(transactionTotalFeesUsd(selectedTx))],
                ...(selectedTx.inputToken?.amount != null
                  ? [["Paid with", `${selectedTx.inputToken.amount.toFixed(4)} ${selectedTx.inputToken.symbol || "token"}`] as const]
                  : []),
                ["Customer reward (SLICE)", (() => {
                  const slice =
                    selectedTx.rewards?.sliceRewardsDistributed
                    ?? selectedTx.rewards?.pizzarRewardsDistributed
                    ?? 0;
                  if (slice > 0) return `${slice.toFixed(2)} SLICE`;
                  const pizza = selectedTx.rewards?.pizzaTokensDistributed ?? 0;
                  return pizza > 0 ? `${pizza.toFixed(1)} $PIZZA` : "—";
                })()],
              ].map(([label, value], i) => (
                <div key={i} className="flex justify-between border-b pb-2 last:border-0 gap-4">
                  <span className="text-muted-foreground shrink-0">{label}</span>
                  <span className="font-medium text-right">{value}</span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
      <ClientErrorLogger source={demoMode ? "business-demo-dashboard" : "business-dashboard"} />
    </>
  );
}

export default function BusinessDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-muted-foreground">
          Loading dashboard…
        </div>
      }
    >
      <BusinessDashboard />
    </Suspense>
  );
}
