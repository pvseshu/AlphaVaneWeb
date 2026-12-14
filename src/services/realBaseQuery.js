import { REAL_API_BASE_URL } from './dataMode';

/**
 * Real-data transport for RTK Query (used on every route outside /demo).
 *
 * Calls `${VITE_API_BASE_URL}/<resource>` (default `/api/<resource>`) and expects JSON with the
 * same shape as the matching file in `public/mock-api/`. Errors use the same shape as the demo
 * transport, so the screens' "Feed unavailable" / "not found" states work unchanged.
 */
export const realBaseQuery = async (args) => {
  const { url, method = 'GET', body } = typeof args === 'string' ? { url: args } : args;
  const target = `${REAL_API_BASE_URL}/${url}`;

  try {
    const res = await fetch(target, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const isJson = res.headers.get('content-type')?.includes('application/json');
    const payload = isJson ? await res.json().catch(() => null) : null;

    if (!res.ok) {
      const message = typeof payload?.message === 'string' ? payload.message : `${res.status} ${res.statusText}`.trim();
      return { error: { status: res.status, data: `Real data API: ${message} (${target})` } };
    }
    // A 200 that is not JSON usually means no backend is listening and the dev server
    // returned index.html instead.
    if (!isJson) {
      return { error: { status: 'NO_BACKEND', data: `Real data API is not reachable at ${target}. Start the backend, or open /demo for demo data.` } };
    }
    return { data: payload };
  } catch (err) {
    return { error: { status: 'FETCH_ERROR', data: `Real data API is not reachable at ${target}: ${String(err)}` } };
  }
};
