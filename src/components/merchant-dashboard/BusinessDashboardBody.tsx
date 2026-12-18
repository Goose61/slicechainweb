"use client";

import type { Dispatch, SetStateAction } from "react";
import {
  formatCurrency,
  shortAddress,
  type BusinessProfile,
  type Transaction,
  type EmployeeCommission,
} from "@/lib/api";
import { transactionNetUsd, transactionTotalFeesUsd } from "@/lib/transactionDisplay";
import { MerchantOverviewView } from "@/components/merchant-dashboard/views/MerchantOverviewView";
import { MerchantPaymentHubView } from "@/components/merchant-dashboard/views/MerchantPaymentHubView";
import { AnalyticsPanel } from "@/components/business/AnalyticsPanel";
import { PajSettlementPanel } from "@/components/business/PajSettlementPanel";
import { XagoSettlementPanel } from "@/components/business/XagoSettlementPanel";
import { WalletSetupGuide } from "@/components/business/WalletSetupGuide";
import type { MerchantTabId } from "@/components/merchant-dashboard/merchantNav";
import type { SettlementWalletProfile } from "@/lib/api";
import { marketingUrl } from "@/lib/siteUrl";
import { Eye, Copy, Users, Loader2, ExternalLink, LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

type ChartDay = { date: string; transactions: number; revenue: number };

function getCustomerWallet(tx: Transaction) {
  return tx.customerWallet || (tx.walletAddress && tx.walletAddress !== "external" ? tx.walletAddress : null);
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: "badge",
    pending: "badge negative",
    failed: "badge negative",
  };
  return <span className={map[status] ?? "badge"}>{status.toUpperCase()}</span>;
}

export type BusinessDashboardBodyProps = {
  activeTab: MerchantTabId;
  analytics: {
    totalTransactions: number;
    totalRevenue: number;
    totalVaultContribution: number;
    totalPlatformFees: number;
    totalAmount: number;
  };
  transactions: Transaction[];
  chartData: ChartDay[];
  business: BusinessProfile | null;
  token: string;
  demoMode: boolean;
  employees: EmployeeCommission[];
  employeesLoading: boolean;
  settingsForm: {
    businessName: string;
    contactEmail: string;
    contactPhone: string;
    walletAddress: string;
    evmWalletAddress: string;
    emailNotifications: boolean;
  };
  setSettingsForm: Dispatch<SetStateAction<BusinessDashboardBodyProps["settingsForm"]>>;
  settlementWallets: SettlementWalletProfile | null;
  evmWalletLocked: boolean;
  solanaWalletLocked: boolean;
  savingSettings: boolean;
  savingEvmWallet: boolean;
  gatewayTestAmount: string;
  setGatewayTestAmount: (v: string) => void;
  gatewayTestOrderId: string;
  setGatewayTestOrderId: (v: string) => void;
  gatewayTestLoading: boolean;
  onGoTab: (tab: MerchantTabId) => void;
  onOpenVendorQr: () => void;
  onGatewayTest: () => void;
  onProfileRefresh: () => void;
  onSelectTx: (tx: Transaction) => void;
  onSaveSettings: () => void;
  onResetSettings: () => void;
  onRequestEvmSave: (draft?: string) => void;
  onSaveSettlementWallets: (evm?: string) => void;
};

export function BusinessDashboardBody(props: BusinessDashboardBodyProps) {
  const {
    activeTab,
    analytics,
    transactions,
    chartData,
    business,
    token,
    demoMode,
    employees,
    employeesLoading,
    settingsForm,
    setSettingsForm,
    settlementWallets,
    evmWalletLocked,
    solanaWalletLocked,
    savingSettings,
    savingEvmWallet,
    gatewayTestAmount,
    setGatewayTestAmount,
    gatewayTestOrderId,
    setGatewayTestOrderId,
    gatewayTestLoading,
    onGoTab,
    onOpenVendorQr,
    onGatewayTest,
    onProfileRefresh,
    onSelectTx,
    onSaveSettings,
    onResetSettings,
    onRequestEvmSave,
  } = props;

  const supportContactUrl = marketingUrl("/contact/");

  if (activeTab === "overview") {
    return (
      <MerchantOverviewView
        analytics={analytics}
        transactions={transactions}
        chartData={chartData}
        onOpenPaymentTab={() => onGoTab("payment")}
        onOpenVendorQr={onOpenVendorQr}
        onViewAllTransactions={() => onGoTab("transactions")}
      />
    );
  }

  if (activeTab === "analytics") {
    return (
      <div className="card reveal merchant-embedded-panel">
        <AnalyticsPanel businessId={business?._id || ""} token={token} demoMode={demoMode} />
      </div>
    );
  }

  if (activeTab === "transactions") {
    return (
      <div className="card table reveal">
        <p className="muted" style={{ padding: "0 21px 12px" }}>
          {transactions.length} total records
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>ID</th>
                <th>Net received</th>
                <th>Status</th>
                <th className="hide">Customer</th>
                <th>Fees</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: 32 }}>
                    No transactions yet.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx._id} style={{ cursor: "pointer" }} onClick={() => onSelectTx(tx)}>
                    <td className="muted" style={{ fontSize: 12 }}>
                      {new Date(tx.createdAt).toLocaleDateString()}
                      <br />
                      {new Date(tx.createdAt).toLocaleTimeString()}
                    </td>
                    <td style={{ fontFamily: "monospace", fontSize: 12 }}>{tx._id.slice(0, 8)}…</td>
                    <td>
                      <b>{formatCurrency(transactionNetUsd(tx))}</b>
                    </td>
                    <td>
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="hide" style={{ fontFamily: "monospace", fontSize: 12 }}>
                      {getCustomerWallet(tx) ? shortAddress(getCustomerWallet(tx)!) : "-"}
                    </td>
                    <td className="muted" style={{ fontSize: 12 }}>
                      {formatCurrency(transactionTotalFeesUsd(tx))}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTx(tx);
                        }}
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (activeTab === "employees") {
    return (
      <div className="card employee-panel reveal">
        <div className="row between">
          <div>
            <span className="eyebrow">TEAM INCENTIVES</span>
            <h2>Employee commissions</h2>
            <p>Employees receive 0.3% of the 1.9% platform fee for sales they facilitate.</p>
          </div>
        </div>
        <div className="row wrap employee-id">
          Business ID <b>{business?._id}</b>
          <button
            type="button"
            className="btn"
            onClick={() => {
              navigator.clipboard.writeText(business?._id || "");
              toast.success("Copied!");
            }}
          >
            <Copy size={14} />
          </button>
        </div>
        <hr />
        {employeesLoading ? (
          <p style={{ textAlign: "center", padding: 24 }}>Loading employees…</p>
        ) : employees.length === 0 ? (
          <p style={{ textAlign: "center", padding: 24 }}>
            <Users size={32} style={{ opacity: 0.3, margin: "0 auto 8px" }} />
            <br />
            No employees yet. Share your Business ID for employees to register.
          </p>
        ) : (
          employees.map((emp) => (
            <div className="row detail employee-row" key={emp.employeeId}>
              <span className="box avatar">
                {emp.fullName
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)}
              </span>
              <div>
                {emp.fullName}
                <br />
                <small>
                  {emp.employeeId} · {emp.stats?.totalTransactionsFacilitated || 0} payments
                </small>
              </div>
              <b className="right" style={{ color: "var(--g)" }}>
                {formatCurrency(emp.commission?.totalEarned || 0)}
              </b>
            </div>
          ))
        )}
      </div>
    );
  }

  if (activeTab === "payment") {
    return (
      <MerchantPaymentHubView
        business={business}
        token={token}
        demoMode={demoMode}
        onOpenVendorQr={onOpenVendorQr}
        onViewTransactions={() => onGoTab("transactions")}
        gatewayTestAmount={gatewayTestAmount}
        setGatewayTestAmount={setGatewayTestAmount}
        gatewayTestOrderId={gatewayTestOrderId}
        setGatewayTestOrderId={setGatewayTestOrderId}
        gatewayTestLoading={gatewayTestLoading}
        onGatewayTest={onGatewayTest}
        onProfileRefresh={onProfileRefresh}
      />
    );
  }

  if (activeTab === "ngn-settlement") {
    return (
      <div className="merchant-embedded-panel">
        <PajSettlementPanel
          token={token}
          business={business}
          demoMode={demoMode}
          onProfileRefresh={() => onGoTab("ngn-settlement")}
        />
      </div>
    );
  }

  if (activeTab === "xago-settlement") {
    return (
      <div className="merchant-embedded-panel">
        <XagoSettlementPanel
          token={token}
          business={business}
          demoMode={demoMode}
          onProfileRefresh={onProfileRefresh}
        />
      </div>
    );
  }

  if (activeTab === "settings") {
    return (
      <form
        className="card form reveal"
        onSubmit={(e) => {
          e.preventDefault();
          onSaveSettings();
        }}
      >
        <h2>Business settings</h2>
        <p>
          {demoMode
            ? "Preview settings - changes are not saved in demo mode"
            : "Update your business information and preferences"}
        </p>
        <div className="logoControls">
          <b>Settlement</b>
          <WalletSetupGuide />
        </div>
        <label>
          Business name
          <input
            value={settingsForm.businessName}
            onChange={(e) => setSettingsForm((p) => ({ ...p, businessName: e.target.value }))}
          />
        </label>
        <label>
          Contact email
          <input
            type="email"
            value={settingsForm.contactEmail}
            onChange={(e) => setSettingsForm((p) => ({ ...p, contactEmail: e.target.value }))}
          />
        </label>
        <label>
          Contact phone
          <input
            type="tel"
            value={settingsForm.contactPhone}
            onChange={(e) => setSettingsForm((p) => ({ ...p, contactPhone: e.target.value }))}
          />
        </label>
        <label>
          Solana payout wallet
          <input readOnly value={settingsForm.walletAddress} placeholder="Not configured" className="font-mono" />
          {solanaWalletLocked ? (
            <small>Solana payout wallet is locked after onboarding.</small>
          ) : (
            <small>Set during onboarding. Contact support if you need help.</small>
          )}
        </label>
        <label>
          Ethereum (0x) payout wallet on Avalanche (USDC)
          <input
            value={settingsForm.evmWalletAddress}
            onChange={(e) => setSettingsForm((p) => ({ ...p, evmWalletAddress: e.target.value }))}
            placeholder="0x…"
            className="font-mono"
            readOnly={evmWalletLocked}
            disabled={demoMode || evmWalletLocked}
          />
          {evmWalletLocked ? (
            <small>Avalanche (0x) payout wallet is locked. Contact support to change it.</small>
          ) : settlementWallets?.needsEvmWallet ? (
            <small>Add your 0x wallet — required with your Solana wallet for all merchants.</small>
          ) : null}
        </label>
        {(evmWalletLocked || solanaWalletLocked) && !demoMode ? (
          <div className="card" style={{ marginTop: 12, padding: 16 }}>
            <p style={{ fontSize: 13 }}>
              Settlement wallets are locked for security. Contact SlicePay support to request changes.
            </p>
            <a className="btn" href={supportContactUrl} target="_blank" rel="noopener noreferrer">
              <LifeBuoy size={16} />
              Contact support
              <ExternalLink size={14} />
            </a>
          </div>
        ) : null}
        {!demoMode && !evmWalletLocked && (
          <button
            type="button"
            className="btn"
            onClick={() => onRequestEvmSave()}
            disabled={savingEvmWallet}
          >
            {savingEvmWallet ? <Loader2 size={16} className="animate-spin" /> : "Save settlement wallet"}
          </button>
        )}
        <div className="row" style={{ gap: 12, marginTop: 16 }}>
          <Switch
            checked={settingsForm.emailNotifications}
            onCheckedChange={(v) => setSettingsForm((p) => ({ ...p, emailNotifications: v }))}
          />
          <Label>Email notifications for new transactions</Label>
        </div>
        <div className="row" style={{ gap: 12, marginTop: 16 }}>
          <button type="submit" className="btn primary" disabled={savingSettings || demoMode} style={{ flex: 1 }}>
            {savingSettings ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving…
              </>
            ) : demoMode ? (
              "Demo - not saved"
            ) : (
              "Save Settings"
            )}
          </button>
          <button type="button" className="btn" onClick={onResetSettings}>
            Reset
          </button>
        </div>
      </form>
    );
  }

  return null;
}