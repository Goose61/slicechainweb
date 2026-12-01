"use client";

import { usePathname } from "next/navigation";
import {
  marketingLocaleLabels,
  marketingLocales,
  type MarketingLocale,
} from "@/i18n/marketing-locales";
import { setStoredMarketingLocale } from "@/i18n/locale-preference";
import { localizePathname } from "@/i18n/marketing-path";
import { useLandingContent, useMarketingLocale } from "./LandingLocaleContext";

export function LanguageSwitcher({ className }: { className?: string }) {
  const pathname = usePathname() ?? "/";
  const currentLocale = useMarketingLocale();
  const { languageSwitcher } = useLandingContent();

  return (
    <label className={className ?? "lang-switcher"}>
      <span className="sr-only">{languageSwitcher.ariaLabel}</span>
      <span className="lang-switcher-label" aria-hidden="true">
        {languageSwitcher.label}
      </span>
      <select
        className="lang-switcher-select"
        value={currentLocale}
        aria-label={languageSwitcher.ariaLabel}
        onChange={(e) => {
          const next = e.target.value as MarketingLocale;
          setStoredMarketingLocale(next);
          const href = localizePathname(pathname, next);
          window.location.href = href;
        }}
      >
        {marketingLocales.map((loc) => (
          <option key={loc} value={loc}>
            {marketingLocaleLabels[loc].nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}