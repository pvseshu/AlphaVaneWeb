/** Small formatters shared by the Smart Money page and the stock-page panel. */
export const usd = (v) => {
  if (v == null || Number.isNaN(v)) return '—';
  const a = Math.abs(v);
  const s = a >= 1e9 ? `${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(2)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(0)}K` : a.toFixed(0);
  return `${v < 0 ? '-' : ''}$${s}`;
};

export const num = (v) => {
  if (v == null || Number.isNaN(v)) return '—';
  const a = Math.abs(v);
  return a >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : a >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : a >= 1e4 ? `${(v / 1e3).toFixed(1)}K` : Math.round(v).toLocaleString();
};

export const pct = (v, d = 1) => (v == null || Number.isNaN(v) ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(d)}%`);

/** Share change of a fund position: very large jumps (a token position becoming a big one) read better as a multiple. */
export const change = (v) => (v != null && v > 1000 ? `×${Math.round(v / 100 + 1).toLocaleString()}` : pct(v));

export const price = (v) => (v == null ? '—' : `$${Number(v).toFixed(2)}`);

export const daysAgo = (iso, asOf) => {
  if (!iso) return '';
  const d = Math.round((new Date(asOf ?? Date.now()) - new Date(iso)) / 86400000);
  return d <= 0 ? 'today' : `${d}d ago`;
};

export const toneOf = (v) => (v == null || v === 0 ? 'text-on-surface' : v > 0 ? 'text-secondary' : 'text-error');

export const ACTION_CHIP = {
  NEW: 'bg-secondary/20 text-secondary',
  ADDED: 'bg-secondary/10 text-secondary',
  REDUCED: 'bg-error-container/20 text-error',
  'SOLD OUT': 'bg-error-container/40 text-error',
  HELD: 'bg-surface-container-highest text-on-surface-variant',
  'n/a': 'bg-surface-container text-outline',
};

export const EVIDENCE_TONE = {
  up: { bar: 'bg-secondary', text: 'text-secondary', icon: 'trending_up' },
  down: { bar: 'bg-error', text: 'text-error', icon: 'trending_down' },
  primary: { bar: 'bg-primary', text: 'text-primary', icon: 'flag' },
  neutral: { bar: 'bg-outline', text: 'text-on-surface-variant', icon: 'remove' },
};
