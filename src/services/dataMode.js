/**
 * Data mode is decided once, from the URL the app was opened with:
 *
 *   /demo/...  -> demo mode: every screen reads the bundled JSON under public/mock-api/
 *   /...       -> real mode: every screen calls the real backend (VITE_API_BASE_URL, default /api)
 *
 * In demo mode the router runs with basename "/demo", so every in-app link and redirect
 * stays inside /demo automatically. Moving between modes is a full page load, so the two
 * never share cached data.
 */
export const DEMO_BASENAME = '/demo';

export const IS_DEMO =
  typeof window !== 'undefined' && /^\/demo(\/|$)/i.test(window.location.pathname);

export const DATA_MODE = IS_DEMO ? 'demo' : 'real';

/** Base URL of the real backend. Endpoint paths are appended, e.g. /api/home/dashboard */
export const REAL_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/+$/, '');

/** Human-readable source of a resource, for "not found" messages. */
export const resourceLabel = (path) => (IS_DEMO ? `/mock-api/${path}.json` : `${REAL_API_BASE_URL}/${path}`);
