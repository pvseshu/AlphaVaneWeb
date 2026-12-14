import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../components/common/Icon';
import { useGetStockLevelsBacktestQuery } from '../../services/api';
import { cx } from '../../utils/cx';

/**
 * Popup for the Trade Levels panel: how those levels would have traded this stock over the last 1-2 years
 * (API: stocks/<ticker>/levels-backtest, market/levels_backtest.py).
 * Series colours were checked with the dataviz palette validator in both themes:
 * Stop Loss 1 = warn (dark: #c08a1a), Stop Loss 2 = primary-container, Buy & hold = neutral dashed reference.
 */
const MODE_LINE = { sl1: 'text-warn dark:text-[#c08a1a]', sl2: 'text-primary-container' };
const REASON = {
  STOP: 'Stopped out',
  STOP_AFTER_SELL1: 'Sell 1, then stop',
  TARGETS: 'Both sells hit',
  TIME: 'Closed after 60 days',
  TIME_AFTER_SELL1: 'Sell 1, then 60-day close',
  OPEN: 'Still open',
};
const RESULT_CHIP = {
  win: 'bg-secondary/15 text-secondary',
  loss: 'bg-error/15 text-error',
  open: 'bg-primary/15 text-primary',
};

const usd = (x, signed = false) => {
  if (x == null) return '—';
  const s = Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${x < 0 ? '-' : signed && x > 0 ? '+' : ''}$${s}`;
};
const usd0 = (x) => `${x < 0 ? '-' : ''}$${Math.abs(x).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
const fmtD = (d, year = true) => `${new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}${year ? ` '${d.slice(2, 4)}` : ''}`;
const monthLabel = (d) => `${new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short' })} '${d.slice(2, 4)}`;
const tone = (x) => (x == null ? 'text-on-surface' : x > 0 ? 'text-secondary' : x < 0 ? 'text-error' : 'text-on-surface');

function niceTicks(lo, hi, count = 4) {
  const span = hi - lo || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(6));
  return out;
}

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(900);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function monthTicks(dates) {
  const out = [];
  let prev = null;
  dates.forEach((d, i) => {
    const m = d.slice(0, 7);
    if (m !== prev) out.push(i);
    prev = m;
  });
  const every = Math.ceil(out.length / 8);
  return out.filter((_, k) => k % every === 0);
}

function Tooltip({ x, w, children }) {
  const left = x > w - 220 ? x - 212 : x + 12;
  return (
    <div className="absolute top-2 pointer-events-none z-10 min-w-[180px] rounded border border-outline-variant/40 bg-surface-container-highest/95 shadow-md px-space-sm py-1.5 font-data-mono-sm text-data-mono-sm text-on-surface" style={{ left }}>
      {children}
    </div>
  );
}

/** Close-price line with each trade as a shaded span, buy/sell markers and the selected trade's levels. */
function PriceChart({ prices, trades, sel, onSel }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const H = 300;
  const P = { l: 58, r: 112, t: 14, b: 26 };
  const n = prices.length;
  const idx = useMemo(() => Object.fromEntries(prices.map((p, i) => [p.d, i])), [prices]);
  const st = sel != null ? trades[sel] : null;
  let lo = Math.min(...prices.map((p) => p.l));
  let hi = Math.max(...prices.map((p) => p.h));
  if (st) {
    lo = Math.min(lo, st.levels.stop);
    hi = Math.max(hi, st.levels.sell2);
  }
  const pad = (hi - lo) * 0.04;
  lo -= pad;
  hi += pad;
  const x = (i) => P.l + (i / Math.max(n - 1, 1)) * (w - P.l - P.r);
  const y = (v) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const line = prices.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.c).toFixed(1)}`).join(' ');
  const ticks = niceTicks(lo, hi, 5);
  const tradeAt = (i) => trades.findIndex((t) => i >= t.in && i <= t.out);
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - P.l) / (w - P.l - P.r)) * (n - 1));
    setHover(i >= 0 && i < n ? i : null);
  };
  const levelRows = st ? [
    ['Sell 2', st.levels.sell2, 'text-secondary'], ['Sell 1', st.levels.sell1, 'text-secondary'],
    ['Buy 1', st.levels.buy1, 'text-primary-container'], ['Buy 2', st.levels.buy2, 'text-primary-container'],
    ['Stop', st.levels.stop, 'text-error'],
  ] : [];
  // keep the right-hand level labels at least 13px apart
  const labelY = [];
  levelRows.forEach(([, v], k) => {
    const yy = y(v);
    labelY.push(k && yy - labelY[k - 1] < 13 ? labelY[k - 1] + 13 : yy);
  });
  const hp = hover != null ? prices[hover] : null;
  const ht = hover != null ? tradeAt(hover) : -1;
  const setupI = st ? Math.max(idx[st.setup] ?? st.in, 0) : 0;
  return (
    <div ref={ref} className="relative w-full select-none">
      <svg width={w} height={H} className="block" onMouseMove={move} onMouseLeave={() => setHover(null)}
        onClick={() => { if (hover != null) { const t = tradeAt(hover); if (t >= 0) onSel(t === sel ? null : t); } }}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={P.l} x2={w - P.r} y1={y(v)} y2={y(v)} className="stroke-outline-variant/40" strokeDasharray="2 4" />
            <text x={P.l - 8} y={y(v) + 4} textAnchor="end" className="fill-outline font-data-mono-sm text-[11px]">{usd0(v)}</text>
          </g>
        ))}
        {monthTicks(prices.map((p) => p.d)).map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-outline font-data-mono-sm text-[11px]">{monthLabel(prices[i].d)}</text>
        ))}
        {trades.map((t, k) => (
          <rect key={k} x={x(t.in)} y={P.t} width={Math.max(x(t.out) - x(t.in), 2)} height={H - P.t - P.b}
            className={cx('cursor-pointer', t.result === 'win' ? 'fill-secondary' : t.result === 'loss' ? 'fill-error' : 'fill-primary')}
            fillOpacity={k === sel ? 0.22 : k === ht ? 0.14 : 0.07} />
        ))}
        <path d={line} fill="none" strokeWidth="1.5" className="stroke-on-surface-variant" />
        {st && levelRows.map(([lab, v, cls], k) => (
          <g key={lab} className={cls}>
            <line x1={x(setupI)} x2={x(st.out)} y1={y(v)} y2={y(v)} stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 3" />
            <line x1={x(st.out)} x2={w - P.r + 2} y1={y(v)} y2={labelY[k]} stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" strokeDasharray="1 3" />
            <text x={w - P.r + 6} y={labelY[k] + 4} className="fill-on-surface-variant font-data-mono-sm text-[11px]">{lab} {usd(v)}</text>
          </g>
        ))}
        {trades.map((t, k) => (
          <g key={`m${k}`} opacity={sel == null || sel === k ? 1 : 0.35}>
            {t.fills.map((f) => idx[f.d] != null && (
              <path key={f.leg + f.d} d={`M${x(idx[f.d])},${y(f.price) + 1} l-5,9 h10 z`} className="fill-primary-container stroke-surface-container-low" strokeWidth="1.5" />
            ))}
            {t.sells.map((s) => idx[s.d] != null && (
              <circle key={s.leg + s.d} cx={x(idx[s.d])} cy={y(s.price)} r="4.5" className="fill-secondary stroke-surface-container-low" strokeWidth="1.5" />
            ))}
            {t.exit.reason.startsWith('STOP') && idx[t.exit.d] != null && (
              <path d={`M${x(idx[t.exit.d]) - 4},${y(t.exit.price) - 4} l8,8 m0,-8 l-8,8`} className="stroke-error" strokeWidth="2.2" strokeLinecap="round" />
            )}
            {t.exit.reason.startsWith('TIME') && idx[t.exit.d] != null && (
              <rect x={x(idx[t.exit.d]) - 4} y={y(t.exit.price) - 4} width="8" height="8" transform={`rotate(45 ${x(idx[t.exit.d])} ${y(t.exit.price)})`} className="fill-outline stroke-surface-container-low" strokeWidth="1.5" />
            )}
          </g>
        ))}
        {hp && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} className="stroke-outline" strokeWidth="1" />
            <circle cx={x(hover)} cy={y(hp.c)} r="4" className="fill-on-surface stroke-surface-container-low" strokeWidth="2" />
          </>
        )}
      </svg>
      {hp && (
        <Tooltip x={x(hover)} w={w}>
          <div className="font-semibold mb-0.5">{fmtD(hp.d)}</div>
          <div className="flex justify-between gap-space-md text-outline"><span>Close</span><span className="text-on-surface">{usd(hp.c)}</span></div>
          <div className="flex justify-between gap-space-md text-outline"><span>Low / High</span><span className="text-on-surface">{usd(hp.l)} / {usd(hp.h)}</span></div>
          {ht >= 0 && (
            <div className="mt-1 pt-1 border-t border-outline-variant/40">
              <span className="text-outline">Trade #{ht + 1}: </span>
              <span className={tone(trades[ht].pnl)}>{usd(trades[ht].pnl, true)}</span>
              <div className="text-outline">{REASON[trades[ht].exit.reason]} · click for levels</div>
            </div>
          )}
        </Tooltip>
      )}
      <div className="flex flex-wrap items-center gap-space-md mt-1 font-label-sm text-label-sm text-on-surface-variant">
        <span className="flex items-center gap-1"><svg width="12" height="10"><path d="M6,0 l-5,9 h10 z" className="fill-primary-container" /></svg>Buy filled</span>
        <span className="flex items-center gap-1"><svg width="10" height="10"><circle cx="5" cy="5" r="4" className="fill-secondary" /></svg>Sell filled</span>
        <span className="flex items-center gap-1"><svg width="10" height="10"><path d="M1,1 l8,8 m0,-8 l-8,8" className="stroke-error" strokeWidth="2" /></svg>Stopped out</span>
        <span className="flex items-center gap-1"><svg width="10" height="10"><rect x="2" y="2" width="6" height="6" transform="rotate(45 5 5)" className="fill-outline" /></svg>60-day close</span>
        <span className="flex items-center gap-1"><span className="w-3 h-2.5 rounded-sm bg-secondary/25" />Winning trade</span>
        <span className="flex items-center gap-1"><span className="w-3 h-2.5 rounded-sm bg-error/25" />Losing trade</span>
        <span className="text-outline">Click a trade to draw its levels</span>
      </div>
    </div>
  );
}

/** Running profit of each approach ($ on a $3,000 stake), open trades marked to the daily close. */
function EquityChart({ dates, series }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const H = 220;
  const P = { l: 58, r: 120, t: 12, b: 26 };
  const n = dates.length;
  const all = series.flatMap((s) => s.values);
  let lo = Math.min(0, ...all);
  let hi = Math.max(0, ...all);
  const pad = (hi - lo) * 0.06 || 10;
  lo -= pad;
  hi += pad;
  const x = (i) => P.l + (i / Math.max(n - 1, 1)) * (w - P.l - P.r);
  const y = (v) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const ticks = niceTicks(lo, hi, 4);
  const ends = series.map((s) => ({ ...s, yy: y(s.values[n - 1]) })).sort((a, b) => a.yy - b.yy);
  ends.forEach((e, k) => { if (k && e.yy - ends[k - 1].yy < 14) e.yy = ends[k - 1].yy + 14; });
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - P.l) / (w - P.l - P.r)) * (n - 1));
    setHover(i >= 0 && i < n ? i : null);
  };
  return (
    <div ref={ref} className="relative w-full select-none">
      <svg width={w} height={H} className="block" onMouseMove={move} onMouseLeave={() => setHover(null)}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={P.l} x2={w - P.r} y1={y(v)} y2={y(v)} className={v === 0 ? 'stroke-outline' : 'stroke-outline-variant/40'} strokeDasharray={v === 0 ? undefined : '2 4'} />
            <text x={P.l - 8} y={y(v) + 4} textAnchor="end" className="fill-outline font-data-mono-sm text-[11px]">{usd0(v)}</text>
          </g>
        ))}
        {monthTicks(dates).map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-outline font-data-mono-sm text-[11px]">{monthLabel(dates[i])}</text>
        ))}
        {series.map((s) => (
          <path key={s.key} d={s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeDasharray={s.dash ? '5 4' : undefined} className={s.cls} />
        ))}
        {ends.map((s) => (
          <g key={s.key}>
            <line x1={w - P.r + 6} x2={w - P.r + 16} y1={s.yy} y2={s.yy} stroke="currentColor" strokeWidth="2" strokeDasharray={s.dash ? '3 2' : undefined} className={s.cls} />
            <text x={w - P.r + 20} y={s.yy + 4} className="fill-on-surface-variant font-data-mono-sm text-[11px]">{s.short} {usd0(s.values[n - 1])}</text>
          </g>
        ))}
        {hover != null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} className="stroke-outline" />
            {series.map((s) => (
              <circle key={s.key} cx={x(hover)} cy={y(s.values[hover])} r="4" fill="currentColor" className={cx(s.cls, 'stroke-surface-container-low')} strokeWidth="2" />
            ))}
          </>
        )}
      </svg>
      {hover != null && (
        <Tooltip x={x(hover)} w={w}>
          <div className="font-semibold mb-0.5">{fmtD(dates[hover])}</div>
          {series.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-space-md">
              <span className="flex items-center gap-1 text-outline">
                <svg width="12" height="4"><line x1="0" x2="12" y1="2" y2="2" stroke="currentColor" strokeWidth="2" strokeDasharray={s.dash ? '3 2' : undefined} className={s.cls} /></svg>
                {s.label}
              </span>
              <span className={tone(s.values[hover])}>{usd(s.values[hover], true)}</span>
            </div>
          ))}
        </Tooltip>
      )}
    </div>
  );
}

function ModeCard({ m, active, onClick, bh }) {
  const s = m.summary;
  const beat = s.net != null && s.net > bh;
  return (
    <button type="button" onClick={onClick}
      className={cx('text-left rounded-lg p-space-sm transition-colors border', active ? 'bg-surface-container-high border-primary/60' : 'bg-surface-container border-transparent hover:bg-surface-container-high')}>
      <div className="flex items-center justify-between mb-1">
        <span className="flex items-center gap-1.5 font-label-md text-label-md font-semibold text-on-surface">
          <svg width="14" height="4"><line x1="0" x2="14" y1="2" y2="2" stroke="currentColor" strokeWidth="2.5" className={MODE_LINE[m.key]} /></svg>
          Stop at {m.label}
        </span>
        {active && <span className="font-label-sm text-label-sm text-primary">Shown below</span>}
      </div>
      <div className="flex items-baseline gap-space-sm">
        <span className={cx('font-data-mono-lg text-data-mono-lg text-xl font-bold', tone(s.net))}>{usd(s.net, true)}</span>
        <span className="font-data-mono-sm text-data-mono-sm text-outline">closed trades · {beat ? 'beat' : 'behind'} buy &amp; hold</span>
      </div>
      <div className="mt-1 font-data-mono-sm text-data-mono-sm text-on-surface">
        <span className="text-secondary font-semibold">{s.wins} profit</span>
        <span className="text-outline"> · </span>
        <span className="text-error font-semibold">{s.losses} loss</span>
        <span className="text-outline"> of {s.trades} closed trades{s.winRate != null && ` (${s.winRate}% win)`}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-space-md gap-y-0.5 mt-space-xs font-data-mono-sm text-data-mono-sm">
        {[
          ['Avg profit', usd(s.avgWin, true)], ['Avg loss', usd(s.avgLoss, true)],
          ['Best', usd(s.best, true)], ['Worst', usd(s.worst, true)],
          ['Profit factor', s.profitFactor ?? '—'], ['Losses in a row', s.maxLossStreak],
          ['Avg days held', s.avgDays ?? '—'], ['Open now', s.open ? `${usd(s.open.pnl, true)}` : 'None'],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between"><span className="text-outline">{k}</span><span className="text-on-surface">{v}</span></div>
        ))}
      </div>
      <div className="flex flex-wrap gap-1 mt-space-xs">
        {Object.entries(s.reasons).map(([r, c]) => (
          <span key={r} className="px-1.5 py-0.5 rounded bg-surface-container-lowest font-label-sm text-label-sm text-on-surface-variant">{REASON[r]} ×{c}</span>
        ))}
      </div>
    </button>
  );
}

function TradesTable({ trades, sel, onSel, stake, bh }) {
  // account value after each trade: the $3,000 stake plus every trade's P&L so far (the open trade at today's close)
  let run = stake;
  const values = trades.map((t) => (run += t.pnl));
  const now = values.length ? values[values.length - 1] : stake;
  const gain = now - stake;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left font-data-mono-sm text-data-mono-sm">
        <thead className="bg-surface-container text-outline uppercase font-label-sm text-label-sm tracking-wider">
          <tr>
            {['#', 'Levels set', 'Bought', 'Sold', 'Exit', 'Days', 'P&L', '%', 'Account value'].map((h, i) => (
              <th key={h} className={cx('py-space-xs px-space-sm font-semibold', i >= 5 && 'text-right')}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-container-high/40">
          {trades.map((t, k) => (
            <tr key={k} onClick={() => onSel(k === sel ? null : k)}
              className={cx('cursor-pointer align-top transition-colors', k === sel ? 'bg-surface-container-high' : 'hover:bg-surface-container')}>
              <td className="py-space-xs px-space-sm text-outline">{k + 1}</td>
              <td className="py-space-xs px-space-sm">
                <div className="text-on-surface">{fmtD(t.setup)}</div>
                <div className="text-outline text-[11px] leading-4">
                  B {usd(t.levels.buy1)} / {usd(t.levels.buy2)} · Stop {usd(t.levels.stop)}<br />
                  Sell {usd(t.levels.sell1)} / {usd(t.levels.sell2)}
                </div>
              </td>
              <td className="py-space-xs px-space-sm">
                {t.fills.map((f) => <div key={f.leg + f.d}><span className="text-outline">{f.leg}</span> {usd(f.price)} <span className="text-outline">{fmtD(f.d, false)}</span></div>)}
              </td>
              <td className="py-space-xs px-space-sm">
                {t.sells.length ? t.sells.map((s) => <div key={s.leg + s.d}><span className="text-outline">{s.leg}</span> {usd(s.price)} <span className="text-outline">{fmtD(s.d, false)}</span></div>)
                  : <span className="text-outline">—</span>}
              </td>
              <td className="py-space-xs px-space-sm">
                <span className={cx('px-1.5 py-0.5 rounded text-[11px]', RESULT_CHIP[t.result])}>{REASON[t.exit.reason]}</span>
                <div className="mt-0.5">{usd(t.exit.price)} <span className="text-outline">{fmtD(t.exit.d, false)}</span></div>
              </td>
              <td className="py-space-xs px-space-sm text-right text-on-surface">{t.days}</td>
              <td className={cx('py-space-xs px-space-sm text-right font-bold', tone(t.pnl))}>{usd(t.pnl, true)}</td>
              <td className={cx('py-space-xs px-space-sm text-right', tone(t.pnl))}>{t.pnlPct > 0 ? '+' : ''}{t.pnlPct}%</td>
              <td className="py-space-xs px-space-sm text-right">
                <div className="text-on-surface font-semibold">{usd(values[k])}</div>
                <div className={cx('text-[11px]', tone(values[k] - stake))}>{usd(values[k] - stake, true)}{t.result === 'open' && <span className="text-outline"> · now</span>}</div>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t-2 border-outline-variant/50">
          <tr className="bg-surface-container">
            <td colSpan={6} className="py-space-xs px-space-sm text-on-surface-variant">
              Started with <strong className="text-on-surface">{usd(stake)}</strong> on the first trade
              <span className="text-outline"> · buy &amp; hold would be worth {usd(stake + bh)} now</span>
            </td>
            <td colSpan={2} className={cx('py-space-xs px-space-sm text-right font-bold', tone(gain))}>
              {usd(gain, true)} ({gain >= 0 ? '+' : ''}{(gain / stake * 100).toFixed(1)}%)
            </td>
            <td className="py-space-xs px-space-sm text-right">
              <div className="font-label-sm text-label-sm text-outline uppercase tracking-wider">Current value</div>
              <div className="text-on-surface font-bold text-[14px]">{usd(now)}</div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Section({ title, sub, children }) {
  return (
    <section className="bg-surface-container-low rounded-lg p-space-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-space-sm mb-space-xs">
        <span className="font-label-md text-label-md font-semibold text-on-surface">{title}</span>
        {sub && <span className="font-label-sm text-label-sm text-outline">{sub}</span>}
      </div>
      {children}
    </section>
  );
}

export default function LevelsBacktestModal({ ticker, onClose }) {
  const [years, setYears] = useState(1);
  const [mode, setMode] = useState('sl1');
  const [sel, setSel] = useState(null);
  const { data: d, isFetching, isError, error } = useGetStockLevelsBacktestQuery({ ticker, years });
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => setSel(null), [years, mode]);
  const m = d?.available ? { key: mode, ...d.modes[mode] } : null;
  const series = d?.available ? [
    { key: 'sl1', label: 'Stop at Stop Loss 1', short: 'SL1', values: d.modes.sl1.equity, cls: MODE_LINE.sl1 },
    { key: 'sl2', label: 'Stop at Stop Loss 2', short: 'SL2', values: d.modes.sl2.equity, cls: MODE_LINE.sl2 },
    { key: 'bh', label: 'Buy & hold', short: 'Hold', values: d.buyHold.equity, cls: 'text-outline', dash: true },
  ] : [];
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-space-sm bg-surface-container-lowest/80 backdrop-blur-md" onClick={onClose}>
      <div className="w-full max-w-6xl bg-surface-container-lowest border border-outline-variant/50 rounded-xl shadow-md overflow-hidden flex flex-col max-h-[94vh]"
        onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={`${ticker} trade levels backtest`}>
        <div className="px-space-md py-space-sm bg-surface-container-low border-b border-outline-variant/30 flex flex-wrap items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-sm">
            <div className="p-1.5 rounded bg-primary-container/20 text-primary flex items-center justify-center">
              <Icon name="query_stats" className="text-[20px]" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{ticker} · Trade Levels backtest</span>
              <span className="font-body-sm text-body-sm text-outline">
                {d?.available ? `${fmtD(d.from)} – ${fmtD(d.to)} · $${d.leg.toLocaleString()} at each Buy level` : 'How the levels on this panel would have traded'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-space-xs">
            <div className="flex items-center bg-surface-container rounded p-0.5">
              {[1, 2].map((y) => (
                <button key={y} type="button" onClick={() => setYears(y)}
                  className={cx('px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm', y === years ? 'bg-surface-container-high text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface')}>
                  {y} year{y > 1 ? 's' : ''}
                </button>
              ))}
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded transition-colors">
              <Icon name="close" className="text-[20px]" />
            </button>
          </div>
        </div>

        <div className={cx('overflow-y-auto p-space-md flex flex-col gap-space-sm transition-opacity', isFetching && 'opacity-60')}>
          {isError && <p className="font-body-sm text-body-sm text-error m-0">{String(error?.data?.detail ?? error?.data ?? 'Request failed')}</p>}
          {!d && !isError && (
            <div className="flex flex-col gap-space-xs">
              <span className="font-data-mono-sm text-data-mono-sm text-outline">Replaying the levels day by day…</span>
              {[0, 1, 2].map((i) => <div key={i} className="skeleton h-24 rounded bg-surface-container" />)}
            </div>
          )}
          {d && !d.available && <p className="font-body-sm text-body-sm text-outline m-0">{d.reason}</p>}
          {m && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-space-sm">
                {['sl1', 'sl2'].map((k) => (
                  <ModeCard key={k} m={{ key: k, ...d.modes[k] }} active={k === mode} onClick={() => setMode(k)} bh={d.buyHold.net} />
                ))}
                <div className="rounded-lg p-space-sm bg-surface-container">
                  <span className="flex items-center gap-1.5 font-label-md text-label-md font-semibold text-on-surface mb-1">
                    <svg width="14" height="4"><line x1="0" x2="14" y1="2" y2="2" stroke="currentColor" strokeWidth="2.5" strokeDasharray="4 2" className="text-outline" /></svg>
                    Buy &amp; hold (for comparison)
                  </span>
                  <span className={cx('font-data-mono-lg text-data-mono-lg text-xl font-bold', tone(d.buyHold.net))}>{usd(d.buyHold.net, true)}</span>
                  <span className="font-data-mono-sm text-data-mono-sm text-outline ml-space-sm">{d.buyHold.pct > 0 ? '+' : ''}{d.buyHold.pct}%</span>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-xs mb-0 leading-snug">
                    ${d.stake.toLocaleString()} bought on {fmtD(d.from)} and held to {fmtD(d.to)}, with no stop.
                    The level trades only hold money while a trade is open, so they carry less market risk the rest of the time.
                  </p>
                  <p className="font-label-sm text-label-sm text-outline mt-space-xs mb-0">Click a stop card to show its trades below.</p>
                </div>
              </div>

              <Section title={`Trades on the price chart · stop at ${m.label}`} sub={`${m.trades.length} trades (${m.summary.trades} closed)`}>
                <PriceChart prices={d.prices} trades={m.trades} sel={sel} onSel={setSel} />
              </Section>

              <Section title="Running profit, $ on a $3,000 stake" sub="Includes the still-open trade, valued at each day's close">
                <EquityChart dates={d.prices.map((p) => p.d)} series={series} />
              </Section>

              <Section title={`Every trade · stop at ${m.label}`} sub="Click a row to draw its levels on the chart">
                {m.trades.length ? <TradesTable trades={m.trades} sel={sel} onSel={setSel} stake={d.stake} bh={d.buyHold.net} />
                  : <p className="font-body-sm text-body-sm text-outline m-0">No buy level was reached in this period.</p>}
              </Section>

              <Section title="How this was tested">
                <ul className="m-0 pl-space-md font-body-sm text-body-sm text-on-surface-variant space-y-0.5 list-disc">
                  {d.rules.map((r) => <li key={r}>{r}</li>)}
                </ul>
              </Section>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
