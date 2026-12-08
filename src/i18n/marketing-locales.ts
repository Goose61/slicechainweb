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
  "he",
  "hi",
  "ar",
] as const;

export type MarketingLocale = (typeof marketingLocales)[number];

export const localizedMarketingLocales = marketingLocales.filter(
  (l): l is Exclude<MarketingLocale, "en"> => l !== "en",
);

export const marketingLocaleLabels: Record<
  MarketingLocale,
  { name: string; nativeName: string; hrefLang: string; htmlLang: string; dir: "ltr" | "rtl" }
> = {
  en: { name: "English", nativeName: "English", hrefLang: "en", htmlLang: "en", dir: "ltr" },
  "zh-cn": {
    name: "Chinese (Simplified)",
    nativeName: "简体中文",
    hrefLang: "zh-Hans",
    htmlLang: "zh-Hans",
    dir: "ltr",
  },
  es: { name: "Spanish", nativeName: "Español", hrefLang: "es", htmlLang: "es", dir: "ltr" },
  fr: { name: "French", nativeName: "Français", hrefLang: "fr", htmlLang: "fr", dir: "ltr" },
  de: { name: "German", nativeName: "Deutsch", hrefLang: "de", htmlLang: "de", dir: "ltr" },
  pt: { name: "Portuguese", nativeName: "Português", hrefLang: "pt", htmlLang: "pt", dir: "ltr" },
  ja: { name: "Japanese", nativeName: "日本語", hrefLang: "ja", htmlLang: "ja", dir: "ltr" },
  ha: { name: "Hausa", nativeName: "Hausa", hrefLang: "ha", htmlLang: "ha", dir: "ltr" },
  he: { name: "Hebrew", nativeName: "עברית", hrefLang: "he", htmlLang: "he", dir: "rtl" },
  hi: { name: "Hindi", nativeName: "हिन्दी", hrefLang: "hi", htmlLang: "hi", dir: "ltr" },
  ar: { name: "Arabic", nativeName: "العربية", hrefLang: "ar", htmlLang: "ar", dir: "rtl" },
};

export function isMarketingLocale(value: string): value is MarketingLocale {
  return (marketingLocales as readonly string[]).includes(value);
}

/** Visible label in the language `<select>` (English name + native script when they differ). */
export function marketingLocaleOptionLabel(locale: MarketingLocale): string {
  const { name, nativeName } = marketingLocaleLabels[locale];
  if (name === nativeName) return name;
  return `${name} — ${nativeName}`;
}

/** Single source for language switcher options — keep in sync with `marketingLocales`. */
export const marketingLocaleOptions: ReadonlyArray<{
  value: MarketingLocale;
  label: string;
  dir: "ltr" | "rtl";
}> = marketingLocales.map((value) => ({
  value,
  label: marketingLocaleOptionLabel(value),
  dir: marketingLocaleLabels[value].dir,
}));