import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { buildMarketingHomeMetadata } from "@/i18n/landing/metadata";
import {
  isMarketingLocale,
  localizedMarketingLocales,
  type MarketingLocale,
} from "@/i18n/marketing-locales";

export function generateStaticParams() {
  return localizedMarketingLocales.map((locale) => ({ locale }));
}

type PageProps = { params: { locale: string } };

export function generateMetadata({ params }: PageProps): Metadata {
  if (!isMarketingLocale(params.locale) || params.locale === "en") {
    return {};
  }
  return buildMarketingHomeMetadata(params.locale as MarketingLocale);
}

export default function LocalizedHomePage({ params }: PageProps) {
  if (!isMarketingLocale(params.locale) || params.locale === "en") {
    notFound();
  }
  return <LandingPage locale={params.locale} />;
}