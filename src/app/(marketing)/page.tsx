import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { buildMarketingHomeMetadata } from "@/i18n/landing/metadata";

/**
 * Marketing home - must stay static-exportable for GitHub Pages.
 * app.slicechain.io `/` → marketing redirect lives in next.config.mjs.
 */
export const metadata: Metadata = buildMarketingHomeMetadata("en");

export default function HomePage() {
  return <LandingPage locale="en" />;
}
