/**
 * Resolve Travel Rule checkout session id from query or legacy path (/checkout/:id/).
 */
export function resolveTravelRuleCheckoutSessionId(searchParams: {
  get(name: string): string | null;
}): string {
  const fromQuery = (searchParams.get("sessionId") || "").trim();
  if (fromQuery) return fromQuery;

  if (typeof window === "undefined") {
    return "";
  }

  const match = window.location.pathname.match(/\/checkout\/([^/]+)\/?$/);
  if (match?.[1] && match[1] !== "index.html") {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }

  return "";
}