/**
 * Safe JSON fetch — avoids cryptic JSON.parse errors when API returns HTML.
 * Supports optional timeoutMs (default 60s) and AbortSignal for cancellation.
 */
export async function fetchJson(url, options = {}) {
  const { timeoutMs = 60000, signal: userSignal, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  if (userSignal) {
    if (userSignal.aborted) {
      clearTimeout(timeoutId);
      const err = new Error('Quote request cancelled');
      err.name = 'AbortError';
      throw err;
    }
    userSignal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  let res;
  try {
    res = await fetch(url, { ...fetchOptions, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      const cancelled = userSignal?.aborted;
      const msg = cancelled ? 'Quote request cancelled' : 'Quote request timed out - please try again';
      const e = new Error(msg);
      e.name = 'AbortError';
      throw e;
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    const snippet = (text || '').trim().slice(0, 80);
    if (snippet.startsWith('<!DOCTYPE') || snippet.startsWith('<html')) {
      throw new Error(`API returned HTML instead of JSON (${res.status}). Log in again or check API URL.`);
    }
    throw new Error(res.ok
      ? 'Server returned invalid JSON - try refreshing or logging in again'
      : `Request failed (${res.status})`);
  }
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data;
}

export function getAuthToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('businessToken') || localStorage.getItem('token');
}
