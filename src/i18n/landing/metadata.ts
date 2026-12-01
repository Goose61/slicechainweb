import type { Metadata } from "next";
import { SITE_ORIGIN } from "@/content/seo-metadata";
import {
  marketingLocaleLabels,
  marketingLocales,
  type MarketingLocale,
} from "@/i18n/marketing-locales";
import { localizeMarketingPath } from "@/i18n/localize-marketing-path";
import { getLandingContent } from "./get-landing-content";

export function buildMarketingHomeMetadata(locale: MarketingLocale): Metadata {
  const { landingMeta } = getLandingContent(locale);
  const path = localizeMarketingPath(locale, "/");
  const url = `${SITE_ORIGIN}${path === "/" ? "/" : path}`;

  const languages: Record<string, string> = {};
  for (const loc of marketingLocales) {
    const lang = marketingLocaleLabels[loc].hrefLang;
    const locPath = localizeMarketingPath(loc, "/");
    languages[lang] = `${SITE_ORIGIN}${locPath === "/" ? "/" : locPath}`;
  }
  languages["x-default"] = `${SITE_ORIGIN}/`;

  return {
    title: landingMeta.title,
    description: landingMeta.description,
    openGraph: {
      title: landingMeta.title,
      description: landingMeta.description,
      url,
      siteName: "SlicePay",
      type: "website",
      locale: marketingLocaleLabels[locale].hrefLang.replace("-", "_"),
    },
    alternates: {
      canonical: path,
      languages,
    },
  };
}