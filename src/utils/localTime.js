// Times shown in the browser's own time zone. The API sends exact ISO times (firstAt, lastAt,
// status.lastRatedAt) next to its New York text; the text is used only when an ISO time is missing.

const TZ = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
  .formatToParts(new Date())
  .find((p) => p.type === 'timeZoneName')?.value ?? '';

const pad = (n) => String(n).padStart(2, '0');

/** '09:12 MST' for today (browser time), else 'Fri 12-04 21:30 MST'. Returns '' for a missing/bad time. */
export function localTime(iso, now = new Date()) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const sameDay = d.toDateString() === now.toDateString();
  const day = d.toLocaleDateString('en-US', { weekday: 'short' });
  return `${sameDay ? '' : `${day} ${pad(d.getMonth() + 1)}-${pad(d.getDate())} `}${hm}${TZ ? ` ${TZ}` : ''}`;
}

/** First / latest time of a news story in browser time, falling back to the API's ET text. */
export const firstTime = (it) => localTime(it.firstAt) || it.firstTime || it.time;
export const lastTime = (it) => localTime(it.lastAt) || it.lastTime;
