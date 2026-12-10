"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  employeeApi,
  formatCurrency,
  type Employee,
  type WeeklyCommission,
  type EmployeeCommissionWalletProfile,
} from "@/lib/api";
import { EmployeeWalletSetupGuide } from "@/components/employee/EmployeeWalletSetupGuide";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Pizza, Receipt, DollarSign, TrendingUp, QrCode, LogOut, RefreshCw, ExternalLink, Loader2, User } from "lucide-react";
import { buildQrTerminalUrl } from "@/lib/qrTerminalUrl";
import { ClientErrorLogger } from "@/components/client-error-logger";

export default function EmployeeDashboard() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [business, setBusiness] = useState<{ businessName: string; _id: string; walletAddress?: string; businessWallet?: { publicKey: string } } | null>(null);
  const [weekly, setWeekly] = useState<WeeklyCommission | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrLoading, setQrLoading] = useState(false);
  const [commissionWallets, setCommissionWallets] = useState<EmployeeCommissionWalletProfile | null>(null);
  const [evmPromptOpen, setEvmPromptOpen] = useState(false);
  const [evmDraft, setEvmDraft] = useState("");
  const [savingEvm, setSavingEvm] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem("employeeToken") || sessionStorage.getItem("employeeToken");
    if (!t) { router.replace("/employee/login"); return; }
    setToken(t);
  }, [router]);

  const loadData = useCallback(async (t: string) => {
    setLoading(true);
    try {
      const data = await employeeApi.getMe(t);
      setEmployee(data.employee);
      setBusiness(data.business as typeof business);
      setWeekly(data.weeklyCommission);
      const wallets =
        data.commissionWallets ||
        (data.employee.wallet
          ? {
              solanaCommissionAddress:
                data.employee.wallet.solanaAddress || data.employee.wallet.usdcAddress || null,
              evmCommissionAddress: data.employee.wallet.evmAddress || null,
              merchantAcceptsEvmCommissions: false,
              needsEvmCommissionWallet: false,
              evmSettlementEnabled: false,
            }
          : null);
      setCommissionWallets(wallets);
      setEvmDraft(wallets?.evmCommissionAddress || data.employee.wallet?.evmAddress || "");
      if (
        wallets?.needsEvmCommissionWallet &&
        !sessionStorage.getItem("slicepay_employee_evm_prompt_dismissed")
      ) {
        setEvmPromptOpen(true);
      }
      // Cache for QR generator
      if (data.employee.employeeId) localStorage.setItem("employeeId", data.employee.employeeId);
      if (data.employee.fullName) localStorage.setItem("employeeFullName", data.employee.fullName);
      const biz = data.business as { _id?: string; businessName?: string; walletAddress?: string; businessWallet?: { publicKey: string } };
      if (biz._id) { localStorage.setItem("employeeBusinessId", biz._id); localStorage.setItem("currentBusinessId", biz._id); }
      if (biz.businessName) localStorage.setItem("currentBusinessName", biz.businessName);
      const wallet = biz.walletAddress || biz.businessWallet?.publicKey;
      if (wallet) localStorage.setItem("currentBusinessWallet", wallet);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) loadData(token);
  }, [token, loadData]);

  async function saveEvmCommissionWallet(address?: string) {
    if (!token) return;
    const evm = (address ?? evmDraft).trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(evm)) {
      toast.error("Enter a valid 0x wallet address.");
      return;
    }
    setSavingEvm(true);
    try {
      const res = await employeeApi.updateCommissionWallet(token, evm);
      setCommissionWallets(res.commissionWallets);
      setEvmPromptOpen(false);
      sessionStorage.setItem("slicepay_employee_evm_prompt_dismissed", "1");
      toast.success("Avalanche commission wallet saved.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save wallet");
    } finally {
      setSavingEvm(false);
    }
  }

  async function openQRGenerator() {
    if (!token) return;
    setQrLoading(true);
    try {
      const data = await employeeApi.getBusinessForQR(token);
      if (!data.success || !data.businessId) { toast.error("Could not load business data."); return; }
      if (!data.businessWallet || data.businessWallet === "Not linked") {
        toast.error("Business wallet not set. Ask your owner to add it in Settings.");
        return;
      }
      const employeeId = localStorage.getItem("employeeId") || "";
      const employeeName = localStorage.getItem("employeeFullName") || "";
      const url = buildQrTerminalUrl({
        businessId: data.businessId,
        businessName: data.businessName,
        businessWallet: data.businessWallet,
        token,
        employeeId: employeeId || undefined,
        employeeName: employeeName || undefined,
      });
      if (employeeId) localStorage.setItem("qrEmployeeId", employeeId);
      window.open(url, "_blank", "width=900,height=1000");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not load business data.");
    } finally {
      setQrLoading(false);
    }
  }

  function logout() {
    ["employeeToken", "employeeId", "employeeFullName", "employeeBusinessId", "employeeRemember", "qrEmployeeId", "currentBusinessId", "currentBusinessName", "currentBusinessWallet"].forEach((k) => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    });
    router.replace("/employee/login");
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center">
              <Pizza className="w-4 h-4 text-white" />
            </div>
            <div>
              {loading ? (
                <Skeleton className="h-4 w-32" />
              ) : (
                <>
                  <p className="font-semibold text-sm leading-none">{employee?.fullName || "Employee"}</p>
                  <p className="text-xs text-muted-foreground leading-none mt-0.5">{business?.businessName || "Business"}</p>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => token && loadData(token)} title="Refresh">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={logout} className="text-destructive hover:text-destructive">
              <LogOut className="w-4 h-4 mr-1.5" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-2xl space-y-6">
        {/* Profile card */}
        <Card className="bg-gradient-to-br from-orange-500 to-rose-500 text-white border-0 shadow-xl shadow-orange-500/20">
          <CardContent className="pt-6 pb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center">
                <User className="w-8 h-8 text-white" />
              </div>
              <div className="flex-1">
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-32 bg-white/30" />
                    <Skeleton className="h-4 w-24 bg-white/20" />
                  </div>
                ) : (
                  <>
                    <h2 className="text-xl font-bold">{employee?.fullName}</h2>
                    <p className="text-orange-100 text-sm">{business?.businessName}</p>
                    <Badge className="bg-white/20 text-white border-white/30 text-xs mt-1">
                      ID: {employee?.employeeId}
                    </Badge>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Transactions", value: weekly?.totalTransactions || 0, icon: Receipt, color: "from-blue-500 to-cyan-500" },
            { label: "Volume", value: formatCurrency(weekly?.totalVolume || 0), icon: TrendingUp, color: "from-violet-500 to-purple-600" },
            { label: "Commission", value: formatCurrency(weekly?.commissionAmount || 0), icon: DollarSign, color: "from-green-500 to-emerald-600" },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label}>
              <CardHeader className="pb-2">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center`}>
                  <Icon className="w-4 h-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-6 w-16" /> : <div className="text-xl font-bold">{value}</div>}
                <p className="text-xs text-muted-foreground">This week</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* QR Generator CTA */}
        <Card className="border-dashed border-2 hover:border-orange-300 transition-colors">
          <CardContent className="pt-6 pb-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center mx-auto">
              <QrCode className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Payment QR Generator</h3>
              <p className="text-sm text-muted-foreground">Open the QR code generator to accept Solana Pay payments</p>
            </div>
            <Button
              onClick={openQRGenerator}
              disabled={qrLoading}
              size="lg"
              className="w-full bg-gradient-to-r from-orange-500 to-rose-500 text-white border-0 shadow-lg shadow-orange-500/25"
            >
              {qrLoading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Loading…</>
              ) : (
                <><ExternalLink className="w-4 h-4 mr-2" />Open QR Generator</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="bg-muted/50">
          <CardContent className="pt-4 pb-4 text-sm space-y-3 text-muted-foreground">
            <p className="font-medium text-foreground">Commission wallets</p>
            <p>
              You earn <strong className="text-foreground">0.3%</strong> on POS payments you facilitate.
              Solana checkouts pay to your Solana address; Avalanche USDC checkouts pay to your 0x address.
            </p>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wide text-foreground/70">Solana</p>
              <p className="font-mono text-xs break-all text-foreground">
                {commissionWallets?.solanaCommissionAddress || employee?.wallet?.solanaAddress || "Not set"}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-foreground/70">Ethereum (0x) on Avalanche</p>
              <Input
                value={evmDraft}
                onChange={(e) => setEvmDraft(e.target.value)}
                placeholder="0x…"
                className="font-mono text-sm"
                spellCheck={false}
              />
              {commissionWallets?.needsEvmCommissionWallet ? (
                <p className="text-xs text-amber-700">Required for Avalanche POS commissions at this store.</p>
              ) : commissionWallets?.evmCommissionAddress ? (
                <p className="text-xs text-green-700">Avalanche commission wallet on file.</p>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={savingEvm}
                onClick={() => saveEvmCommissionWallet()}
              >
                {savingEvm ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save 0x commission wallet"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={evmPromptOpen} onOpenChange={setEvmPromptOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add your Avalanche commission wallet</DialogTitle>
            <DialogDescription>
              Your employer accepts Avalanche USDC. Without a 0x wallet, your 0.3% POS commission cannot be paid on those sales.
            </DialogDescription>
          </DialogHeader>
          <EmployeeWalletSetupGuide />
          <div className="space-y-2">
            <Label htmlFor="emp-evm-wallet">Ethereum (0x) address</Label>
            <Input
              id="emp-evm-wallet"
              value={evmDraft}
              onChange={(e) => setEvmDraft(e.target.value)}
              placeholder="0x…"
              className="font-mono text-sm"
              spellCheck={false}
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button className="flex-1" onClick={() => saveEvmCommissionWallet()} disabled={savingEvm}>
              {savingEvm ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save & continue"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                sessionStorage.setItem("slicepay_employee_evm_prompt_dismissed", "1");
                setEvmPromptOpen(false);
              }}
            >
              Later
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ClientErrorLogger source="employee-dashboard" />
    </div>
  );
}
