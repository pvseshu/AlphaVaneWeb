// Helpers shared by the Home "Weekly Earnings" panel and the Earnings Explorer (real API: earnings/upcoming).

/** 'YYYY-MM-DD' -> local Date (no time-zone shift). */
export function isoDay(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** "Today" / "Tomorrow" / "Mon, Dec 7". */
export function dayLabel(iso, long = false) {
  const d = isoDay(iso);
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const diff = Math.round((d - t) / 86_400_000);
  const name = d.toLocaleDateString(undefined, { weekday: long ? 'long' : 'short', month: 'short', day: 'numeric' });
  if (diff === 0) return `Today · ${name}`;
  if (diff === 1) return `Tomorrow · ${name}`;
  return name;
}

/** "Nov 2, 2026" - past dates, with the year. */
export function fullDate(iso) {
  return isoDay(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export const HOUR = {
  bmo: { short: 'BMO', icon: 'wb_twilight', tone: 'text-warn bg-warn/10 ring-warn/30', title: 'Before the market opens' },
  amc: { short: 'AMC', icon: 'dark_mode', tone: 'text-primary bg-primary/10 ring-primary/30', title: 'After the market closes' },
  dmh: { short: 'DAY', icon: 'schedule', tone: 'text-secondary bg-secondary/10 ring-secondary/30', title: 'During market hours' },
  '': { short: 'TBA', icon: 'help', tone: 'text-outline bg-surface-container-high ring-outline-variant/40', title: 'Time not announced in the data' },
};

export const hourOf = (h) => HOUR[h] ?? HOUR[''];

/** Avg-move colour: how big the usual earnings move is compared with a normal day. */
export function moveTone(x) {
  if (x == null) return 'text-outline';
  if (x >= 4) return 'text-error';
  if (x >= 2) return 'text-warn';
  return 'text-on-surface-variant';
}

/** "today" / "tomorrow" / "in 12 days" / "in 3 months" until a 'YYYY-MM-DD' date. */
export function untilText(iso) {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const n = Math.round((isoDay(iso) - t) / 86_400_000);
  if (n <= 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n < 60) return `in ${n} days`;
  return `in ${Math.round(n / 30.4)} months`;
}
