"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  employeeApi,
  type Employee,
  type WeeklyCommission,
  type EmployeeCommissionWalletProfile,
} from "@/lib/api";
import { buildQrTerminalUrl } from "@/lib/qrTerminalUrl";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { ClientErrorLogger } from "@/components/client-error-logger";
import { EmployeeCashierView } from "@/components/employee-cashier/EmployeeCashierView";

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
    if (!t) {
      router.replace("/employee/login");
      return;
    }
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
      if (data.employee.employeeId) localStorage.setItem("employeeId", data.employee.employeeId);
      if (data.employee.fullName) localStorage.setItem("employeeFullName", data.employee.fullName);
      const biz = data.business as { _id?: string; businessName?: string; walletAddress?: string; businessWallet?: { publicKey: string } };
      if (biz._id) {
        localStorage.setItem("employeeBusinessId", biz._id);
        localStorage.setItem("currentBusinessId", biz._id);
      }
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

  async function openQRGenerator(amountUsd: number) {
    if (!token) return;
    setQrLoading(true);
    try {
      const data = await employeeApi.getBusinessForQR(token);
      if (!data.success || !data.businessId) {
        toast.error("Could not load business data.");
        return;
      }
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
        amountUsd,
      });
      if (employeeId) localStorage.setItem("qrEmployeeId", employeeId);
      window.open(url, "_blank", "width=900,height=1000");
      toast.success("QR terminal opened");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not load business data.");
    } finally {
      setQrLoading(false);
    }
  }

  function logout() {
    [
      "employeeToken",
      "employeeId",
      "employeeFullName",
      "employeeBusinessId",
      "employeeRemember",
      "qrEmployeeId",
      "currentBusinessId",
      "currentBusinessName",
      "currentBusinessWallet",
    ].forEach((k) => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    });
    router.replace("/employee/login");
  }

  if (loading && !employee) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <EmployeeCashierView
        employee={employee}
        businessName={business?.businessName || "Business"}
        weekly={weekly}
        loading={loading}
        qrLoading={qrLoading}
        commissionWallets={commissionWallets}
        evmDraft={evmDraft}
        setEvmDraft={setEvmDraft}
        savingEvm={savingEvm}
        onOpenQr={openQRGenerator}
        onSaveEvm={saveEvmCommissionWallet}
        evmPromptOpen={evmPromptOpen}
        setEvmPromptOpen={setEvmPromptOpen}
        onDismissEvmPrompt={() => {
          sessionStorage.setItem("slicepay_employee_evm_prompt_dismissed", "1");
          setEvmPromptOpen(false);
        }}
        onRefresh={() => token && loadData(token)}
        onLogout={logout}
      />
      <ClientErrorLogger source="employee-dashboard" />
    </>
  );
}