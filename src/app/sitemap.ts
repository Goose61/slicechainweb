import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/content/seo-metadata";
import { localizeMarketingPath } from "@/i18n/localize-marketing-path";
import { marketingLocales } from "@/i18n/marketing-locales";

const publicPaths = [
  "",
  "beyond-the-swipe/",
  "greener/",
  "case-studies/",
  "website-pay-widget/",
  "contact/",
  "terms/",
  "privacy/",
  "security/",
  "portal/",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-07-29");
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of marketingLocales) {
    for (const path of publicPaths) {
      if (locale !== "en" && path !== "") {
        // Localized routes for marketing home only (phase 1).
        continue;
      }
      const localized = localizeMarketingPath(locale, `/${path}`);
      const url =
        localized === "/"
          ? `${SITE_ORIGIN}/`
          : `${SITE_ORIGIN}${localized.replace(/\/?$/, "/")}`;
      entries.push({
        url,
        lastModified,
        changeFrequency: path === "" ? "weekly" : "monthly",
        priority: path === "" ? (locale === "en" ? 1 : 0.85) : path === "website-pay-widget/" ? 0.9 : 0.6,
      });
    }
  }

  return entries;
}