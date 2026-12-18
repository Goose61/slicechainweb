/**
 * Resolve API base URL at runtime from the page hostname.
 *
 * qr.slicechain.io → https://api.slicechain.io (direct; avoids Next.js proxy HTML 500 on slow quotes)
 * localhost        → http://localhost:7000 (direct to backend in dev)
 * app.slicechain.io → https://api.slicechain.io
 */

const PRODUCTION_API = 'https://api.slicechain.io';

function isSlicechainHost(hostname) {
  return (
    hostname === 'slicechain.io' ||
    hostname === 'www.slicechain.io' ||
    hostname.endsWith('.slicechain.io')
  );
}

export function getApiBase() {
  if (typeof window === 'undefined') {
    return process.env.NEXT_PUBLIC_API_BASE_URL || PRODUCTION_API;
  }

  const hostname = window.location.hostname;

  if (hostname === 'qr.slicechain.io' || isSlicechainHost(hostname)) {
    return PRODUCTION_API;
  }

  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:7000';
  }

  return process.env.NEXT_PUBLIC_API_BASE_URL || PRODUCTION_API;
}

/** Build full API URL for client-side fetch (avoids Next.js /api rewrite on slow routes). */
export function resolveApiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`;
  if (typeof window === 'undefined') {
    return `${PRODUCTION_API}${p}`;
  }
  return `${getApiBase()}${p}`;
}
