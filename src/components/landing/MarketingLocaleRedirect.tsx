"use client";

import { useEffect } from "react";
import { localizeMarketingPath } from "@/i18n/localize-marketing-path";
import {
  getStoredMarketingLocale,
  inferMarketingLocaleFromVisitor,
  setStoredMarketingLocale,
} from "@/i18n/locale-preference";
import { defaultMarketingLocale, type MarketingLocale } from "@/i18n/marketing-locales";
import { detectMarketingLocaleFromPath } from "@/i18n/marketing-path";

const AUTO_REDIRECT_KEY = "slicepay_marketing_auto_redirect";

type Props = {
  /** Locale of the page being rendered (English home only runs detection). */
  pageLocale: MarketingLocale;
};

/**
 * On the default English home (`/`), suggest a locale from country + browser.
 * Respects an explicit cookie from the language switcher. Static-export safe (client only).
 */
export function MarketingLocaleRedirect({ pageLocale }: Props) {
  useEffect(() => {
    if (pageLocale !== defaultMarketingLocale) return;

    const pathname = window.location.pathname;
    const pathLocale = detectMarketingLocaleFromPath(pathname);
    if (pathLocale !== defaultMarketingLocale) return;

    const hash = window.location.hash;
    const search = window.location.search;

    const go = (locale: MarketingLocale) => {
      if (locale === defaultMarketingLocale) return;
      const target = localizeMarketingPath(locale, "/");
      window.location.replace(`${target}${search}${hash}`);
    };

    const saved = getStoredMarketingLocale();
    if (saved) {
      go(saved);
      return;
    }

    if (sessionStorage.getItem(AUTO_REDIRECT_KEY)) return;

    void (async () => {
      const inferred = await inferMarketingLocaleFromVisitor();
      sessionStorage.setItem(AUTO_REDIRECT_KEY, "1");
      if (inferred !== defaultMarketingLocale) {
        setStoredMarketingLocale(inferred);
        go(inferred);
      }
    })();
  }, [pageLocale]);

  return null;
}