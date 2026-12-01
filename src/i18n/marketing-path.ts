import {
  defaultMarketingLocale,
  localizedMarketingLocales,
  type MarketingLocale,
} from "./marketing-locales";
import { localizeMarketingPath } from "./localize-marketing-path";

/** Remove a leading marketing locale segment from a pathname. */
export function stripMarketingLocalePrefix(pathname: string): string {
  const path = pathname || "/";
  for (const loc of localizedMarketingLocales) {
    if (path === `/${loc}` || path === `/${loc}/`) return "/";
    const prefix = `/${loc}/`;
    if (path.startsWith(prefix)) {
      const rest = path.slice(prefix.length);
      return rest.startsWith("/") ? rest : `/${rest}`;
    }
  }
  return path;
}

export function localizePathname(pathname: string, locale: MarketingLocale): string {
  const bare = stripMarketingLocalePrefix(pathname);
  return localizeMarketingPath(locale, bare);
}

export function marketingHomeHref(locale: MarketingLocale): string {
  return localizeMarketingPath(locale, "/");
}

export function detectMarketingLocaleFromPath(pathname: string): MarketingLocale {
  for (const loc of localizedMarketingLocales) {
    if (pathname === `/${loc}` || pathname === `/${loc}/` || pathname.startsWith(`/${loc}/`)) {
      return loc;
    }
  }
  return defaultMarketingLocale;
}