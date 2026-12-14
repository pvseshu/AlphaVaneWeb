/**
 * Demo transport for RTK Query (used under /demo).
 *
 * Every endpoint resolves to a static JSON file under `public/mock-api/`, fetched over HTTP
 * exactly as a real REST call would be (with simulated network latency).
 */
const BASE_URL = '/mock-api';
const MIN_LATENCY = 120;
const MAX_LATENCY = 420;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const mockBaseQuery = async (args) => {
  const { url, method = 'GET', body } = typeof args === 'string' ? { url: args } : args;
  await wait(MIN_LATENCY + Math.random() * (MAX_LATENCY - MIN_LATENCY));

  // Writes are acknowledged locally - there is no server to persist them.
  if (method !== 'GET') {
    return { data: { ok: true, receivedAt: new Date().toISOString(), echo: body ?? null } };
  }

  try {
    const res = await fetch(`${BASE_URL}/${url}.json`, { headers: { Accept: 'application/json' } });
    const isJson = res.headers.get('content-type')?.includes('application/json');
    if (!res.ok || !isJson) {
      return { error: { status: res.ok ? 404 : res.status, data: `No demo data for "${url}"` } };
    }
    return { data: await res.json() };
  } catch (err) {
    return { error: { status: 'FETCH_ERROR', data: String(err) } };
  }
};
