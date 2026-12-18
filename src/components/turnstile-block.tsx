"use client";

import type { Ref } from "react";
import { TurnstileWidget, type TurnstileWidgetHandle } from "@/components/turnstile-widget";

type TurnstileBlockProps = {
  siteKey: string | null;
  loading?: boolean;
  loadError?: boolean;
  widgetRef: Ref<TurnstileWidgetHandle>;
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
  theme?: "light" | "dark" | "auto";
  className?: string;
  loadingClassName?: string;
  errorClassName?: string;
};

/**
 * Shared Turnstile UI: wait for site key, then mount TurnstileWidget (login pattern).
 * Never show a loading placeholder instead of the widget container — that prevented render.
 */
export function TurnstileBlock({
  siteKey,
  loading = false,
  loadError = false,
  widgetRef,
  onVerify,
  onExpire,
  onError,
  theme = "dark",
  className,
  loadingClassName = "text-xs text-center text-slate-400 py-2",
  errorClassName = "text-xs text-center text-red-400 py-2",
}: TurnstileBlockProps) {
  if (loading) {
    return (
      <p className={loadingClassName} role="status">
        Loading security check…
      </p>
    );
  }
  if (loadError || !siteKey) {
    return (
      <p className={errorClassName} role="alert">
        Security check could not load. Refresh the page or try another browser.
      </p>
    );
  }
  return (
    <TurnstileWidget
      ref={widgetRef}
      siteKey={siteKey}
      theme={theme}
      className={className}
      onVerify={onVerify}
      onExpire={onExpire}
      onError={onError}
    />
  );
}