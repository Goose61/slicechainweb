import { getApiBase } from './apiBase';

const sentKeys = new Set();

function dedupeKey(payload) {
  return `${payload.source}|${payload.message}|${payload.url || ''}`;
}

export async function reportClientError(payload) {
  if (typeof window === 'undefined') return false;

  const key = dedupeKey(payload);
  if (sentKeys.has(key)) return false;
  sentKeys.add(key);

  try {
    const res = await fetch(`${getApiBase()}/api/public/client-error-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        url: payload.url || window.location.href,
        userAgent: payload.userAgent || navigator.userAgent
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function normalizeClientError(error) {
  if (error instanceof Error) {
    return { message: error.message || 'Unknown error', stack: error.stack };
  }
  return { message: String(error) };
}
