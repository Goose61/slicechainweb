import {
  defaultMarketingLocale,
  isMarketingLocale,
  type MarketingLocale,
} from "./marketing-locales";

export const MARKETING_LOCALE_COOKIE = "slicepay_marketing_locale";
const COOKIE_MAX_AGE_SEC = 365 * 24 * 60 * 60;

/** ISO 3166-1 alpha-2 → primary marketing locale when we have localized copy. */
const COUNTRY_PRIMARY_LOCALE: Partial<Record<string, MarketingLocale>> = {
  NG: "ha",
  NE: "ha",
  CN: "zh-cn",
  MO: "zh-cn",
  JP: "ja",
  ES: "es",
  MX: "es",
  AR: "es",
  CO: "es",
  CL: "es",
  PE: "es",
  FR: "fr",
  DE: "de",
  AT: "de",
  PT: "pt",
  BR: "pt",
  IL: "he",
  IN: "hi",
  SA: "ar",
  AE: "ar",
  EG: "ar",
  JO: "ar",
  MA: "ar",
  QA: "ar",
  KW: "ar",
  BH: "ar",
  OM: "ar",
  IQ: "ar",
  LB: "ar",
  DZ: "ar",
  TN: "ar",
};

function normalizeLanguageTag(raw: string): string {
  return raw.trim().toLowerCase().replace(/_/g, "-");
}

/** Map browser `navigator.languages` to a supported marketing locale. */
export function localeFromBrowserLanguages(
  languages: readonly string[] | undefined,
): MarketingLocale | null {
  if (!languages?.length) return null;

  for (const raw of languages) {
    const tag = normalizeLanguageTag(raw);
    if (!tag) continue;

    if (tag === "zh" || tag.startsWith("zh-")) {
      if (tag.includes("hant") || tag === "zh-tw" || tag === "zh-hk") {
        continue;
      }
      return "zh-cn";
    }
    if (tag.startsWith("es")) return "es";
    if (tag.startsWith("fr")) return "fr";
    if (tag.startsWith("de")) return "de";
    if (tag.startsWith("pt")) return "pt";
    if (tag.startsWith("ja")) return "ja";
    if (tag.startsWith("ha")) return "ha";
    if (tag.startsWith("he") || tag === "iw") return "he";
    if (tag.startsWith("hi")) return "hi";
    if (tag.startsWith("ar")) return "ar";
    if (tag.startsWith("en")) return "en";
  }

  return null;
}

function parseCloudflareTraceBody(text: string): string | null {
  if (text.trimStart().startsWith("<")) return null;
  const line = text.split("\n").find((l) => l.startsWith("loc="));
  const code = line?.slice(4).trim().toUpperCase();
  return code && /^[A-Z]{2}$/.test(code) ? code : null;
}

/** API fallback when static hosting returns HTML for `/cdn-cgi/trace`. */
async function detectCountryFromApi(): Promise<string | null> {
  if (typeof fetch === "undefined") return null;
  try {
    const { getApiBase } = await import("@/lib/api");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${getApiBase()}/public/visitor-country`, {
      cache: "no-store",
      signal: controller.signal,
      credentials: "omit",
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { country?: string | null };
    const code = data.country?.trim().toUpperCase();
    return code && /^[A-Z]{2}$/.test(code) ? code : null;
  } catch {
    return null;
  }
}

/**
 * Visitor country for locale routing: Cloudflare `/cdn-cgi/trace` on proxied hosts,
 * then `GET /api/public/visitor-country` (uses `CF-IPCountry`), else null.
 */
export async function detectCountryCode(): Promise<string | null> {
  if (typeof fetch === "undefined") return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch("/cdn-cgi/trace", {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const fromTrace = parseCloudflareTraceBody(await res.text());
      if (fromTrace) return fromTrace;
    }
  } catch {
    // static export often 404s this path; fall through to API
  }
  return detectCountryFromApi();
}

export function getStoredMarketingLocale(): MarketingLocale | null {
  if (typeof document === "undefined") return null;
  const pattern = new RegExp(
    `(?:^|; )${MARKETING_LOCALE_COOKIE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`,
  );
  const match = document.cookie.match(pattern);
  const value = match?.[1] ? decodeURIComponent(match[1]) : null;
  return value && isMarketingLocale(value) ? value : null;
}

export function setStoredMarketingLocale(locale: MarketingLocale): void {
  if (typeof document === "undefined") return;
  document.cookie = `${MARKETING_LOCALE_COOKIE}=${encodeURIComponent(locale)}; Path=/; Max-Age=${COOKIE_MAX_AGE_SEC}; SameSite=Lax`;
}

/**
 * Pick a marketing locale from country (when known) and browser languages.
 * Country wins for mapped regions; otherwise browser; otherwise English.
 */
export async function inferMarketingLocaleFromVisitor(): Promise<MarketingLocale> {
  const browser =
    typeof navigator !== "undefined"
      ? localeFromBrowserLanguages(navigator.languages?.length ? navigator.languages : [navigator.language])
      : null;

  const country = await detectCountryCode();
  if (country && COUNTRY_PRIMARY_LOCALE[country]) {
    return COUNTRY_PRIMARY_LOCALE[country]!;
  }

  if (browser) return browser;
  return defaultMarketingLocale;
}