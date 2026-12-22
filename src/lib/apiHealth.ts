const HEALTH_URL = "https://api.slicechain.io/api/health";

/** True only when the public API answers. A timeout or non-OK response means it is down. */
export async function isApiReachable(timeoutMs = 4000): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(HEALTH_URL, { signal: controller.signal, cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}
