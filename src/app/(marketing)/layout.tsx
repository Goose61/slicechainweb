import type { Metadata } from "next";
import { AgentDiscoveryHead } from "@/components/AgentDiscoveryHead";
import { MarketingFontLoader } from "@/components/landing/MarketingFontLoader";
import { LandingBackdrop } from "@/components/landing/LandingBackdrop";
import { pageSeo } from "@/content/seo-metadata";
import { SeoStructuredData } from "@/components/SeoStructuredData";
import "@/styles/landing-menos-gusto.css";
import "@/styles/landing-inline.css";
import "@/styles/landing-slicepay-ref.css";
import "@/styles/beyond-the-swipe.css";
import "@/styles/greener-case-study.css";
import "@/styles/case-studies.css";
import "@/styles/security-report.css";

export const metadata: Metadata = {
  ...pageSeo.home,
  icons: {
    icon: "/landing-assets/images/pizza/pizzaimages/main_logo.png",
    apple: "/landing-assets/images/pizza/pizzaimages/main_logo.png",
  },
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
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
