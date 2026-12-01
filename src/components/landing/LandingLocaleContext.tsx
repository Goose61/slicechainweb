"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { getLandingContent, type LandingContent } from "@/i18n/landing";
import {
  marketingLocaleLabels,
  type MarketingLocale,
} from "@/i18n/marketing-locales";

type LandingLocaleContextValue = {
  locale: MarketingLocale;
  content: LandingContent;
};

const LandingLocaleContext = createContext<LandingLocaleContextValue | null>(null);

export function LandingLocaleProvider({
  locale,
  children,
}: {
  locale: MarketingLocale;
  children: ReactNode;
}) {
  const content = useMemo(() => getLandingContent(locale), [locale]);

  useEffect(() => {
    const { htmlLang, dir } = marketingLocaleLabels[locale];
    document.documentElement.lang = htmlLang;
    document.documentElement.dir = dir;
    return () => {
      document.documentElement.dir = "ltr";
    };
  }, [locale]);

  return (
    <LandingLocaleContext.Provider value={{ locale, content }}>
      {children}
    </LandingLocaleContext.Provider>
  );
}

export function useLandingContent(): LandingContent {
  const ctx = useContext(LandingLocaleContext);
  if (!ctx) {
    throw new Error("useLandingContent must be used within LandingLocaleProvider");
  }
  return ctx.content;
}

export function useMarketingLocale(): MarketingLocale {
  const ctx = useContext(LandingLocaleContext);
  if (!ctx) {
    throw new Error("useMarketingLocale must be used within LandingLocaleProvider");
  }
  return ctx.locale;
}