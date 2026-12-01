export const defaultMarketingLocale = "en" as const;

/** BCP-47-style codes used in URLs (`/zh-cn/`, etc.). */
export const marketingLocales = [
  "en",
  "zh-cn",
  "es",
  "fr",
  "de",
  "pt",
  "ja",
  "ha",
] as const;

export type MarketingLocale = (typeof marketingLocales)[number];

export const localizedMarketingLocales = marketingLocales.filter(
  (l): l is Exclude<MarketingLocale, "en"> => l !== "en",
);

export const marketingLocaleLabels: Record<
  MarketingLocale,
  { name: string; nativeName: string; hrefLang: string; htmlLang: string }
> = {
  en: { name: "English", nativeName: "English", hrefLang: "en", htmlLang: "en" },
  "zh-cn": {
    name: "Chinese (Simplified)",
    nativeName: "简体中文",
    hrefLang: "zh-Hans",
    htmlLang: "zh-Hans",
  },
  es: { name: "Spanish", nativeName: "Español", hrefLang: "es", htmlLang: "es" },
  fr: { name: "French", nativeName: "Français", hrefLang: "fr", htmlLang: "fr" },
  de: { name: "German", nativeName: "Deutsch", hrefLang: "de", htmlLang: "de" },
  pt: { name: "Portuguese", nativeName: "Português", hrefLang: "pt", htmlLang: "pt" },
  ja: { name: "Japanese", nativeName: "日本語", hrefLang: "ja", htmlLang: "ja" },
  ha: { name: "Hausa", nativeName: "Hausa", hrefLang: "ha", htmlLang: "ha" },
};

export function isMarketingLocale(value: string): value is MarketingLocale {
  return (marketingLocales as readonly string[]).includes(value);
}