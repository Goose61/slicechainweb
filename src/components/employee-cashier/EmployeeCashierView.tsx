"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronRight, QrCode, RefreshCw, Sun, Moon, Loader2 } from "lucide-react";
import { formatCurrency, type Employee, type WeeklyCommission, type EmployeeCommissionWalletProfile } from "@/lib/api";
import { MerchantMark } from "@/components/merchant-dashboard/MerchantMark";
import { EmployeeWalletSetupGuide } from "@/components/employee/EmployeeWalletSetupGuide";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import "@/styles/merchant-dashboard.css";

type Props = {
  employee: Employee | null;
  businessName: string;
  weekly: WeeklyCommission | null;
  loading: boolean;
  qrLoading: boolean;
  commissionWallets: EmployeeCommissionWalletProfile | null;
  evmDraft: string;
  setEvmDraft: (v: string) => void;
  savingEvm: boolean;
  onOpenQr: (amountUsd: number) => void;
  onSaveEvm: (address?: string) => void;
  evmPromptOpen: boolean;
  setEvmPromptOpen: (v: boolean) => void;
  onDismissEvmPrompt: () => void;
  onRefresh: () => void;
  onLogout: () => void;
};

export function EmployeeCashierView({
  employee,
  businessName,
  weekly,
  loading,
  qrLoading,
  commissionWallets,
  evmDraft,
  setEvmDraft,
  savingEvm,
  onOpenQr,
  onSaveEvm,
  evmPromptOpen,
  setEvmPromptOpen,
  onDismissEvmPrompt,
  onRefresh,
  onLogout,
}: Props) {
  const [entered, setEntered] = useState("");
  const [opened, setOpened] = useState(false);
  const [walletsOpen, setWalletsOpen] = useState(false);
  const [dark, setDark] = useState(true);

  useEffect(() => {
    try {
      setDark(localStorage.getItem("blueTheme") !== "light");
    } catch {
      setDark(true);
    }
  }, []);

  const showAmount = useCallback(() => entered || "0.00", [entered]);
  const amountNum = Number(entered);

  function keyPos(k: string) {
    if (k === "Clear") {
      setEntered("");
      return;
    }
    if (k === "Backspace") {
      setEntered((e) => e.slice(0, -1));
      return;
    }
    if (/^[0-9.]$/.test(k)) {
      setEntered((prev) => {
        let next = (prev === "0" && k !== "." ? "" : prev) + k;
        if (next === ".") next = "0.";
        if (/^\d{1,6}(\.\d{0,2})?$/.test(next)) return next;
        return prev;
      });
    }
  }

  function toggleTheme() {
    setDark((d) => {
      const next = !d;
      try {
        localStorage.setItem("blueTheme", next ? "dark" : "light");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  function createQr() {
    if (!(amountNum > 0)) return;
    onOpenQr(amountNum);
    setOpened(true);
  }

  const rootClass = `slice-merchant pos${dark ? " dark" : ""}`;

  return (
    <div className={rootClass}>
      <main>
        <header>
          <a className="brand" href="/employee/dashboard" onClick={(e) => e.preventDefault()}>
            <Image src="/merchant/slicepay.webp" alt="" width={29} height={32} />
            SlicePay
          </a>
          <div className="row">
            <button type="button" className="theme-toggle" aria-label="Toggle theme" onClick={toggleTheme}>
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button type="button" className="btn" onClick={onRefresh} disabled={loading}>
              <RefreshCw size={16} />
            </button>
            <button type="button" className="btn" onClick={onLogout}>
              Logout
            </button>
          </div>
        </header>
        <section>
          <div className="cashier-intro">
            <div>
              <span className="eyebrow">COUNTER CHECKOUT</span>
              <h1>Cashier Mode</h1>
              <p>Enter an amount and open the QR terminal for the customer checkout.</p>
            </div>
            <span className="badge preview-badge">Employee</span>
          </div>

          <div className="cashier-layout">
            <div className="card cashier-card tilt-card">
              {opened ? (
                <div className="cashier-ready-head">
                  <div>
                    <b>QR terminal opened</b>
                    <small>Complete checkout in the QR window — {formatCurrency(amountNum)}</small>
                  </div>
                  <button type="button" className="btn primary" onClick={() => setOpened(false)}>
                    New sale
                  </button>
                </div>
              ) : (
                <>
                  <div className="row between">
                    <div className="cashier-store">
                      <MerchantMark name={businessName} size={36} />
                      <span>
                        <b>{businessName}</b>
                        <small>{employee?.fullName || "Employee"} · USD checkout</small>
                      </span>
                    </div>
                    <button type="button" className="clear" onClick={() => keyPos("Clear")}>
                      Clear
                    </button>
                  </div>
                  <div className="cashier-amount-label">Enter payment amount</div>
                  <div className="amount" aria-live="polite">
                    <span>$</span>
                    {showAmount()}
                  </div>
                  <div
                    className="pad"
                    onClick={(e) => {
                      const b = (e.target as HTMLElement).closest("button");
                      if (b?.dataset.key) keyPos(b.dataset.key);
                    }}
                  >
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "Backspace"].map((k) => (
                      <button key={k} type="button" data-key={k} aria-label={k}>
                        {k === "Backspace" ? "⌫" : k}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn primary cashier-create magnetic"
                    onClick={createQr}
                    disabled={!(amountNum > 0) || qrLoading}
                  >
                    {qrLoading ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <>
                        <span className="button-copy">Create payment QR</span>
                        <QrCode size={18} />
                      </>
                    )}
                  </button>
                </>
              )}
            </div>

            <div className="cashier-side">
              <div className="card reveal" style={{ padding: 16 }}>
                <span className="eyebrow">THIS WEEK</span>
                <h3>Earnings snapshot</h3>
                {loading ? (
                  <p className="muted">Loading…</p>
                ) : (
                  <div>
                    <div className="row between detail">
                      <span className="muted">Transactions</span>
                      <b>{weekly?.totalTransactions ?? 0}</b>
                    </div>
                    <div className="row between detail">
                      <span className="muted">Volume</span>
                      <b>{formatCurrency(weekly?.totalVolume ?? 0)}</b>
                    </div>
                    <div className="row between detail">
                      <span className="muted">Commission</span>
                      <b style={{ color: "var(--g)" }}>{formatCurrency(weekly?.commissionAmount ?? 0)}</b>
                    </div>
                  </div>
                )}
              </div>

              <div className="card cashier-side-note">
                <span className="eyebrow">EARNINGS &amp; WALLETS</span>
                <h3>Commission wallets</h3>
                <p>You earn 0.3% on POS payments you facilitate. Manage payout addresses below.</p>
                <button type="button" className="text-link" onClick={() => setWalletsOpen((v) => !v)}>
                  {walletsOpen ? "Hide wallets" : "Show wallets"}
                  <ChevronRight size={15} />
                </button>
                {walletsOpen && (
                  <div style={{ marginTop: 12, textAlign: "left" }}>
                    <p className="muted" style={{ fontSize: 11 }}>
                      Solana:{" "}
                      <span style={{ fontFamily: "monospace" }}>
                        {commissionWallets?.solanaCommissionAddress || employee?.wallet?.solanaAddress || "Not set"}
                      </span>
                    </p>
                    <Label className="text-xs" style={{ marginTop: 8, display: "block" }}>
                      Ethereum (0x) on Avalanche
                    </Label>
                    <Input
                      value={evmDraft}
                      onChange={(e) => setEvmDraft(e.target.value)}
                      placeholder="0x…"
                      className="font-mono text-sm"
                      spellCheck={false}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="mt-2 w-full"
                      disabled={savingEvm}
                      onClick={() => onSaveEvm()}
                    >
                      {savingEvm ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save 0x commission wallet"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
          <p className="notice">Checkout completes in the QR terminal window. No simulated payments on this screen.</p>
        </section>
      </main>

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
            <Button className="flex-1" onClick={() => onSaveEvm()} disabled={savingEvm}>
              {savingEvm ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save & continue"}
            </Button>
            <Button variant="outline" onClick={onDismissEvmPrompt}>
              Later
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}