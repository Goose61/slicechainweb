"use client";

import { useId } from "react";
import { usePathname } from "next/navigation";
import {
  marketingLocaleLabels,
  marketingLocales,
  type MarketingLocale,
} from "@/i18n/marketing-locales";
import { setStoredMarketingLocale } from "@/i18n/locale-preference";
import { localizePathname } from "@/i18n/marketing-path";
import { useLandingContent, useMarketingLocale } from "./LandingLocaleContext";

type LanguageSwitcherProps = {
  /** banner = top blue strip; drawer = mobile menu */
  variant?: "banner" | "drawer";
  className?: string;
};

export function LanguageSwitcher({
  variant = "banner",
  className,
}: LanguageSwitcherProps) {
  const pathname = usePathname() ?? "/";
  const currentLocale = useMarketingLocale();
  const { languageSwitcher } = useLandingContent();
  const selectId = useId();

  const rootClass = [
    "lang-switcher",
    `lang-switcher--${variant}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass}>
      <label className="lang-switcher-prompt" htmlFor={selectId}>
        {languageSwitcher.selectLabel}
      </label>
      <select
        id={selectId}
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
    </div>
  );
}