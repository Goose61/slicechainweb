import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AgentDiscoveryHead } from "@/components/AgentDiscoveryHead";
import { MarketingFontLoader } from "@/components/landing/MarketingFontLoader";
import { LandingBackdrop } from "@/components/landing/LandingBackdrop";
import { SeoStructuredData } from "@/components/SeoStructuredData";
import { isMarketingLocale } from "@/i18n/marketing-locales";
import "@/styles/landing-menos-gusto.css";
import "@/styles/landing-inline.css";
import "@/styles/landing-slicepay-ref.css";
import "@/styles/beyond-the-swipe.css";
import "@/styles/greener-case-study.css";
import "@/styles/case-studies.css";
import "@/styles/security-report.css";

export const metadata: Metadata = {
  icons: {
    icon: "/landing-assets/images/pizza/pizzaimages/main_logo.png",
    apple: "/landing-assets/images/pizza/pizzaimages/main_logo.png",
  },
};

export default function LocalizedMarketingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  if (!isMarketingLocale(params.locale) || params.locale === "en") {
    notFound();
  }

  return (
    <div className="landing-page" data-landing-root>
      <LandingBackdrop />
      <MarketingFontLoader />
      <AgentDiscoveryHead />
      <SeoStructuredData />
      <div className="landing-page-main">{children}</div>
    </div>
  );
}