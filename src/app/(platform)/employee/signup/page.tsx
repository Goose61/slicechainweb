"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { employeeApi } from "@/lib/api";
import { toast } from "sonner";
import { Loader2, CheckCircle } from "lucide-react";
import { TermsConsentCheckbox } from "@/components/legal/TermsConsentCheckbox";
import { EmployeeWalletSetupGuide } from "@/components/employee/EmployeeWalletSetupGuide";
import { useTurnstile } from "@/hooks/useTurnstile";
import { TurnstileBlock } from "@/components/turnstile-block";

const SOLANA_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const EVM_RE = /^0x[a-fA-F0-9]{40}$/;

export default function EmployeeSignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [requirementsLoading, setRequirementsLoading] = useState(false);
  const [evmRequired, setEvmRequired] = useState(false);
  const [businessNameHint, setBusinessNameHint] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    businessId: "",
    solanaAddress: "",
    evmAddress: "",
    acceptTerms: false,
  });
  const {
    siteKey,
    loading: turnstileLoading,
    loadError: turnstileLoadError,
    turnstileRequired,
    widgetRef,
    getToken,
    onVerify,
    onExpire,
    onError,
    resetToken,
  } = useTurnstile();

  function update(field: string, value: string) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  const loadRequirements = useCallback(async (businessId: string) => {
    if (!/^[a-f\d]{24}$/i.test(businessId.trim())) {
      setEvmRequired(false);
      setBusinessNameHint(null);
      return;
    }
    setRequirementsLoading(true);
    try {
      const res = await employeeApi.getRegisterRequirements(businessId.trim());
      setEvmRequired(res.evmWalletRequired);
      setBusinessNameHint(res.businessName);
      if (!res.evmWalletRequired) {
        setForm((p) => ({ ...p, evmAddress: p.evmAddress }));
      }
    } catch {
      setEvmRequired(false);
      setBusinessNameHint(null);
    } finally {
      setRequirementsLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = form.businessId.trim();
    if (!id) return;
    const t = window.setTimeout(() => loadRequirements(id), 400);
    return () => window.clearTimeout(t);
  }, [form.businessId, loadRequirements]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.acceptTerms) {
      toast.error("You must confirm that you understand the Terms and Conditions and Privacy Policy.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords don't match.");
      return;
    }
    if (!form.businessId) {
      toast.error("Business ID is required.");
      return;
    }
    if (!SOLANA_RE.test(form.solanaAddress.trim())) {
      toast.error("Enter a valid Solana wallet for commission payouts.");
      return;
    }
    if (evmRequired && !EVM_RE.test(form.evmAddress.trim())) {
      toast.error("Your employer uses Avalanche settlements. Enter a valid 0x commission wallet.");
      return;
    }
    if (form.evmAddress.trim() && !EVM_RE.test(form.evmAddress.trim())) {
      toast.error("Enter a valid 0x wallet or leave it blank.");
      return;
    }
    const turnstileToken = getToken();
    if (turnstileRequired && !turnstileToken) {
      toast.error("Please complete the security check.");
      return;
    }
    setLoading(true);
    try {
      await employeeApi.register(
        {
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          businessId: form.businessId.trim(),
          walletAddress: form.solanaAddress.trim(),
          evmAddress: form.evmAddress.trim() || undefined,
        },
        turnstileToken || undefined
      );
      setSubmitted(true);
      toast.success("Account created! You can now sign in.");
    } catch (err: unknown) {
      resetToken();
      toast.error(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <AuthCard title="Account Created" gradient="from-green-500 to-emerald-600" backHref="/employee/login" backLabel="← Back to login">
        <div className="text-center space-y-4 py-4">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto" />
          <p className="text-slate-300">Your employee account has been created. You can now sign in.</p>
          <Button onClick={() => router.push("/employee/login")} className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white border-0">Go to Login</Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Employee Registration"
      description="Create your employee account"
      gradient="from-orange-500 to-rose-500"
      backHref="/employee/login"
      backLabel="← Already have an account? Sign in"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="fullName" className="text-white">Full Name *</Label>
          <Input id="fullName" placeholder="John Smith" value={form.fullName} onChange={(e) => update("fullName", e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-slate-400" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-white">Email *</Label>
          <Input id="email" type="email" placeholder="you@example.com" value={form.email} onChange={(e) => update("email", e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-slate-400" required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="password" className="text-white">Password *</Label>
            <Input id="password" type="password" placeholder="••••••••" value={form.password} onChange={(e) => update("password", e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-slate-400" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm" className="text-white">Confirm *</Label>
            <Input id="confirm" type="password" placeholder="••••••••" value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-slate-400" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="businessId" className="text-white">Business ID *</Label>
          <Input id="businessId" placeholder="Get this from your business owner" value={form.businessId} onChange={(e) => update("businessId", e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 font-mono text-sm" required />
          {requirementsLoading ? (
            <p className="text-xs text-slate-400">Checking business…</p>
          ) : businessNameHint ? (
            <p className="text-xs text-slate-300">Registering for <strong>{businessNameHint}</strong></p>
          ) : null}
        </div>

        <EmployeeWalletSetupGuide />

        <div className="space-y-2">
          <Label htmlFor="solanaAddress" className="text-white">Solana commission wallet *</Label>
          <Input
            id="solanaAddress"
            placeholder="Base58 public key"
            value={form.solanaAddress}
            onChange={(e) => update("solanaAddress", e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 font-mono text-sm"
            required
            spellCheck={false}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="evmAddress" className="text-white">
            Ethereum (0x) commission wallet {evmRequired ? "*" : "(optional)"}
          </Label>
          <Input
            id="evmAddress"
            placeholder="0x… Avalanche USDC POS"
            value={form.evmAddress}
            onChange={(e) => update("evmAddress", e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 font-mono text-sm"
            required={evmRequired}
            spellCheck={false}
          />
          {evmRequired ? (
            <p className="text-xs text-orange-200">Required. Your store settles Avalanche USDC to employees on-chain.</p>
          ) : (
            <p className="text-xs text-slate-400">Add now if you have MetaMask, or you can add it later from your dashboard.</p>
          )}
        </div>
        <TermsConsentCheckbox
          checked={form.acceptTerms}
          onChange={(checked) => setForm((p) => ({ ...p, acceptTerms: checked }))}
        />
        <TurnstileBlock
          siteKey={siteKey}
          loading={turnstileLoading}
          loadError={turnstileLoadError}
          widgetRef={widgetRef}
          onVerify={onVerify}
          onExpire={onExpire}
          onError={onError}
        />
        <Button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-orange-500 to-rose-500 hover:opacity-90 text-white border-0">
          {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating account…</> : "Create Account"}
        </Button>
      </form>
    </AuthCard>
  );
}