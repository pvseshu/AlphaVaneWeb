import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../../utils/cx';
import { ratingChip } from '../../utils/tones';

/* Hover card for one day of the 90-day signal-history strip. Anchored to the hovered cell
   (portalled to <body>, flips above / clamps to the viewport). Uses the .infotip styles. */

const ACCENT = {
  'STRONG BUY': 'secondary', BUY: 'secondary', HOLD: 'caution', SELL: 'tertiary-container', 'STRONG SELL': 'tertiary-container',
};
const W = 320;

const num = (v, d = 2) => (v == null ? '—' : Number(v).toFixed(d));
const signed = (v, d = 2) => (v == null ? '—' : `${v > 0 ? '+' : ''}${Number(v).toFixed(d)}%`);
const tone = (v) => (v == null ? 'text-on-surface' : v >= 0 ? 'text-secondary' : 'text-tertiary-container');

function Meter({ value, max, color }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-1.5 w-full rounded-full bg-surface-container-highest overflow-hidden">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `rgb(var(--c-${color}))` }} />
    </div>
  );
}

export default function SignalDayCard({ day, anchor, isToday, prev, bullMax = 14, bearMax = 15 }) {
  const card = useRef(null);
  const [pos, setPos] = useState(null);

  useLayoutEffect(() => {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const h = card.current?.offsetHeight ?? 0;
    const vw = window.innerWidth, vh = window.innerHeight;
    const width = Math.min(W, vw - 16);
    const left = Math.min(Math.max(8, r.left + r.width / 2 - width / 2), vw - width - 8);
    const above = r.top - 10 - h >= 8 || r.bottom + 10 + h > vh - 8;
    const top = above ? r.top - 10 - h : r.bottom + 10;
    setPos({ left, top, width, above, arrow: Math.min(Math.max(14, r.left + r.width / 2 - left), width - 14) });
  }, [anchor, day]);

  const changed = prev && prev.rating !== day.rating;
  const date = new Date(`${day.d}T12:00:00`);

  return createPortal(
    <div
      ref={card}
      role="tooltip"
      className={cx('infotip fixed z-[100] pointer-events-none', pos && (pos.above ? 'infotip-in-up' : 'infotip-in-down'))}
      style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, width: pos?.width ?? W, '--tip-accent': `var(--c-${ACCENT[day.rating] ?? 'primary'})` }}
    >
      <span aria-hidden className={cx('infotip-arrow', pos?.above ? '-bottom-[6px] border-r border-b' : '-top-[6px] border-l border-t')} style={{ left: (pos?.arrow ?? 20) - 6 }} />
      <div className="relative rounded-xl overflow-hidden">
        <div className="h-[3px] infotip-stripe" />
        <div className="px-space-md pt-space-sm pb-space-md flex flex-col gap-space-sm">
          {/* header */}
          <div className="flex items-start justify-between gap-space-sm">
            <div className="flex flex-col">
              <span className="font-headline-sm text-headline-sm text-on-surface leading-tight">
                {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">
                {date.toLocaleDateString('en-US', { weekday: 'long' })}{isToday ? ' · latest' : ''}
              </span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className={cx('px-1.5 py-0.5 rounded font-data-mono-sm text-data-mono-sm font-bold', ratingChip(day.rating))}>{day.signal ?? day.rating}</span>
              {changed && <span className="font-label-sm text-label-sm text-primary">changed from {prev.signal ?? prev.rating}</span>}
            </div>
          </div>

          {/* price */}
          <div className="grid grid-cols-3 gap-space-xs">
            {[
              ['Close', day.close != null ? `$${num(day.close)}` : '—', 'text-on-surface'],
              ['Day', signed(day.chg), tone(day.chg)],
              ['Since → now', isToday ? '—' : signed(day.since), tone(day.since)],
            ].map(([k, v, t]) => (
              <div key={k} className="rounded-lg bg-surface-container-lowest/70 px-space-xs py-1 flex flex-col">
                <span className="font-label-sm text-label-sm text-outline">{k}</span>
                <span className={cx('font-data-mono-md text-data-mono-md font-bold', t)}>{v}</span>
              </div>
            ))}
          </div>

          {/* score */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm">
              <span className="text-secondary font-semibold">Bull {day.bull ?? '—'} / {bullMax}</span>
              <span className="text-outline">score {num(day.score)} · rank {num(day.rank)}</span>
              <span className="text-tertiary-container font-semibold">Bear {day.bear ?? '—'} / {bearMax}</span>
            </div>
            <div className="grid grid-cols-2 gap-space-xs">
              <Meter value={day.bull ?? 0} max={bullMax} color="secondary" />
              <div className="[direction:rtl]"><Meter value={day.bear ?? 0} max={bearMax} color="tertiary-container" /></div>
            </div>
          </div>

          {/* indicators */}
          <dl className="grid grid-cols-4 gap-x-space-sm gap-y-1 m-0 font-data-mono-sm text-data-mono-sm">
            {[
              ['Trend', day.trend ?? '—'], ['Swing', day.swing ?? '—'], ['RSI', num(day.rsi, 1)], ['ADX', num(day.adx, 1)],
              ['+DI', num(day.pdi, 1)], ['−DI', num(day.mdi, 1)], ['Vol×', day.volx != null ? `${num(day.volx)}×` : '—'], ['ATR', day.atr != null ? `${num(day.atr, 1)}%` : '—'],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col min-w-0">
                <dt className="font-label-sm text-label-sm text-outline">{k}</dt>
                <dd className="m-0 text-on-surface truncate">{v}</dd>
              </div>
            ))}
          </dl>

          {/* factors */}
          {(day.bullF?.length > 0 || day.bearF?.length > 0) && (
            <div className="flex flex-col gap-1">
              <div className="h-px bg-outline-variant/40" />
              {day.bullF?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {day.bullF.map((f) => <span key={`b${f}`} className="px-1.5 py-px rounded-full font-label-sm text-label-sm bg-secondary/15 text-secondary">{f}</span>)}
                </div>
              )}
              {day.bearF?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {day.bearF.map((f) => <span key={`s${f}`} className="px-1.5 py-px rounded-full font-label-sm text-label-sm bg-tertiary-container/15 text-tertiary-container">{f}</span>)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
