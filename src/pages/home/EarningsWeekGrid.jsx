import { useMemo, useState } from 'react';
import Icon from '../../components/common/Icon';
import TickerLogo from '../../components/common/TickerLogo';
import { cx } from '../../utils/cx';
import { hourOf, isoDay } from './earningsUtil';

/**
 * Earnings Explorer "Calendar" view: one Mon-Fri grid per week, each day split into
 * "Before the open" and "After the close" (plus "During the day / time not set" when there are any),
 * company logos biggest first. Uses the same filtered rows as the list (time, rating, search).
 * Click a logo for the company's detail; "+N more" opens that day in the list.
 */
const SHOW = 18; // logos per lane before "+N more"
const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const byCap = (a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0);
const LANES = [
  { key: 'bmo', title: 'Before the open' },
  { key: 'amc', title: 'After the close' },
  { key: 'other', title: 'During the day / time not set' },
];
const laneOf = (h) => (h === 'bmo' || h === 'amc' ? h : 'other');

/** Weekend reports are shown on the Friday before. */
function weekdayKey(iso) {
  const d = isoDay(iso);
  const back = d.getDay() === 6 ? 1 : d.getDay() === 0 ? 2 : 0;
  return toIso(addDays(d, -back));
}

/** Box colour = our rating (same tones as the rating chips): strong = deeper fill + solid ring. */
const TILE = {
  'STRONG BUY': 'bg-secondary-container/40 ring-2 ring-secondary-container hover:bg-secondary-container/55',
  BUY: 'bg-secondary/25 ring-1 ring-secondary/70 hover:bg-secondary/35',
  HOLD: 'bg-surface-container-high ring-1 ring-outline-variant/50 hover:bg-surface-container-highest',
  SELL: 'bg-error/20 ring-1 ring-error/70 hover:bg-error/30',
  'STRONG SELL': 'bg-tertiary-container/40 ring-2 ring-tertiary-container hover:bg-tertiary-container/55',
};
const NO_RATING = 'ring-1 ring-transparent hover:bg-surface-container-high';
export const RATING_LEGEND = [['STRONG BUY', 'Strong Buy'], ['BUY', 'Buy'], ['HOLD', 'Hold'], ['SELL', 'Sell'], ['STRONG SELL', 'Strong Sell']];

function Tile({ it, active, onPick }) {
  return (
    <button
      type="button"
      onClick={() => onPick(it)}
      title={`${it.ticker} · ${it.name}\n${it.marketCapText} · EPS est. ${it.epsEstimate}${it.avgMove ? ` · usual move ${it.avgMove}` : ''}${it.rating ? ` · ${it.rating}` : ''}`}
      className={cx('flex flex-col items-center gap-0.5 w-[52px] py-1 rounded-md transition-colors',
        TILE[it.rating] ?? NO_RATING, active && '!ring-2 !ring-primary')}
    >
      <TickerLogo ticker={it.ticker} size={30} />
      <span className="font-data-mono-sm text-[10px] leading-none font-semibold text-on-surface truncate max-w-full">{it.ticker}</span>
    </button>
  );
}

function Lane({ lane, items, picked, onPick, onMore }) {
  const [all, setAll] = useState(false);
  if (!items.length) return null;
  const h = hourOf(lane.key === 'other' ? '' : lane.key);
  const shown = all ? items : items.slice(0, SHOW);
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1 font-label-sm text-[11px] text-on-surface-variant">
        <Icon name={lane.key === 'other' ? 'schedule' : h.icon} className={cx('text-[14px]', lane.key === 'bmo' ? 'text-warn' : lane.key === 'amc' ? 'text-primary' : 'text-outline')} />
        {lane.title} <span className="text-outline">· {items.length}</span>
      </div>
      <div className="flex flex-wrap gap-1 p-0.5">
        {shown.map((it) => <Tile key={`${it.ticker}-${it.date}`} it={it} active={picked === `${it.ticker}-${it.date}`} onPick={onPick} />)}
        {items.length > SHOW && (
          <button type="button" onClick={() => (all ? setAll(false) : setAll(true))}
            className="w-[52px] min-h-[46px] rounded border border-dashed border-outline-variant/60 font-label-sm text-[11px] text-primary hover:bg-surface-container-high">
            {all ? 'less' : `+${items.length - SHOW}`}
          </button>
        )}
      </div>
      {items.length > SHOW && onMore && (
        <button type="button" onClick={onMore} className="self-start font-label-sm text-[11px] text-primary hover:underline">see all in the list →</button>
      )}
    </div>
  );
}

export default function EarningsWeekGrid({ rows, picked, onPick, onOpenDay }) {
  const weeks = useMemo(() => {
    const byDay = {};
    rows.forEach((it) => { (byDay[weekdayKey(it.date)] ??= []).push(it); });
    const days = Object.keys(byDay).sort();
    if (!days.length) return [];
    const first = isoDay(days[0]);
    let monday = addDays(first, -((first.getDay() + 6) % 7));
    const last = days[days.length - 1];
    const out = [];
    while (toIso(monday) <= last) {
      const week = [0, 1, 2, 3, 4].map((i) => {
        const iso = toIso(addDays(monday, i));
        const items = (byDay[iso] ?? []).slice().sort(byCap);
        return { iso, items, lanes: Object.fromEntries(LANES.map((l) => [l.key, items.filter((it) => laneOf(it.hour) === l.key)])) };
      });
      if (week.some((d) => d.items.length)) out.push(week);
      monday = addDays(monday, 7);
    }
    return out;
  }, [rows]);
  const today = toIso(new Date());

  if (!weeks.length) return <div className="p-space-lg text-center text-outline font-body-md">No reports match these filters.</div>;
  return (
    <div className="px-space-md py-space-sm flex flex-col gap-space-md">
      <div className="flex flex-wrap items-center gap-space-sm font-label-sm text-[11px] text-on-surface-variant">
        <span className="text-outline">Box colour = our rating:</span>
        {RATING_LEGEND.map(([k, label]) => (
          <span key={k} className="inline-flex items-center gap-1"><span className={cx('inline-block w-3.5 h-3.5 rounded', TILE[k])} />{label}</span>
        ))}
        <span className="inline-flex items-center gap-1"><span className="inline-block w-3.5 h-3.5 rounded ring-1 ring-outline-variant/40" />No rating</span>
      </div>
      {weeks.map((week) => (
        <section key={week[0].iso}>
          <div className="flex items-baseline gap-space-sm mb-1">
            <span className="font-label-md text-label-md font-semibold text-on-surface">
              Week of {isoDay(week[0].iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </span>
            <span className="font-label-sm text-label-sm text-outline">{((n) => `${n} report${n === 1 ? '' : 's'}`)(week.reduce((n, d) => n + d.items.length, 0))} · biggest companies first</span>
          </div>
          <div className="grid grid-cols-5 gap-space-xs">
            {week.map((d) => {
              const past = d.iso < today;
              const isToday = d.iso === today;
              return (
                <div key={d.iso} className={cx('rounded-lg border p-space-xs flex flex-col gap-space-xs min-h-[120px]',
                  isToday ? 'border-primary bg-primary/5' : 'border-outline-variant/30 bg-surface-container-lowest', past && 'opacity-60')}>
                  <div className="flex items-baseline justify-between border-b border-outline-variant/20 pb-0.5">
                    <span className={cx('font-label-md text-label-md font-semibold', isToday ? 'text-primary' : 'text-on-surface')}>
                      {isoDay(d.iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}{isToday ? ' · Today' : ''}
                    </span>
                    <span className="font-label-sm text-[11px] text-outline">{d.items.length || '—'}</span>
                  </div>
                  {d.items.length ? LANES.map((l) => (
                    <Lane key={l.key} lane={l} items={d.lanes[l.key]} picked={picked} onPick={onPick} onMore={() => onOpenDay(d.items[0].date)} />
                  )) : <span className="font-label-sm text-[11px] text-outline">No reports</span>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
