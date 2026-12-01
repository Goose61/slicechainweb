import type { MarketingLocale } from "./marketing-locales";
import { defaultMarketingLocale } from "./marketing-locales";

/** Prefix for marketing pages only — platform routes stay unprefixed. */
export function marketingBasePath(locale: MarketingLocale): string {
  return locale === defaultMarketingLocale ? "" : `/${locale}`;
}

/**
 * Localize a marketing-site path. Anchors and external URLs are returned unchanged.
 */
export function localizeMarketingPath(
  locale: MarketingLocale,
  path: string,
): string {
  if (
    !path ||
    path.startsWith("#") ||
    path.startsWith("http") ||
    path.startsWith("mailto:") ||
    path.startsWith("tel:")
  ) {
    return path;
  }

  const base = marketingBasePath(locale);
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!base) return normalized;
  if (normalized === "/") return `${base}/`;
  return `${base}${normalized}`;
}