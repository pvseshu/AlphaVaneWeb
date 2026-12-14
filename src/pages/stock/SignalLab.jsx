import { useMemo, useState } from 'react';
import Icon from '../../components/common/Icon';
import InfoTip, { TipRow } from '../../components/common/InfoTip';
import { useGetStockSignalLabQuery } from '../../services/api';
import { cx } from '../../utils/cx';
import { ratingChip } from '../../utils/tones';

/* Signal Lab: deeper study of one stock's own signal history (API: stocks/<t>/signal-lab,
   AlphaVaneAPI/market/signal_lab.py). Each tab leads with a plain-language finding. */

const pct = (v, d = 1) => (v == null ? '—' : `${v > 0 ? '+' : ''}${Number(v).toFixed(d)}%`);
const tone = (v) => (v == null ? 'text-on-surface' : v > 0 ? 'text-secondary' : v < 0 ? 'text-tertiary-container' : 'text-on-surface');
const title = (r) => (r ?? '').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const SHORT = { 'STRONG BUY': 'SB', BUY: 'B', HOLD: 'H', SELL: 'S', 'STRONG SELL': 'SS' };
const RCOL = { 'STRONG BUY': 'secondary', BUY: 'secondary', HOLD: 'caution', SELL: 'tertiary-container', 'STRONG SELL': 'tertiary-container' };
const money = (v) => (v == null ? '—' : v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${Math.round(v).toLocaleString()}`);

const TABS = [
  ['ladder', 'Rating ladder', 'stairs'],
  ['earnings', 'Earnings', 'event'],
  ['context', 'Like today', 'tune'],
  ['follow', 'Follow the signal', 'show_chart'],
  ['years', 'Year by year', 'calendar_month'],
  ['seasonal', 'Seasonality', 'wb_sunny'],
  ['runs', 'How long it lasts', 'timelapse'],
];

function Finding({ tone: t = 'info', children }) {
  const T = { good: 'border-secondary/50 bg-secondary/10 text-secondary', bad: 'border-tertiary-container/50 bg-tertiary-container/10 text-tertiary-container', warn: 'border-caution/50 bg-caution/10 text-caution', info: 'border-primary/40 bg-primary/10 text-primary' }[t];
  return (
    <div className={cx('flex items-start gap-space-sm rounded-lg border px-space-sm py-space-xs', T)}>
      <Icon name={t === 'good' ? 'thumb_up' : t === 'bad' ? 'thumb_down' : t === 'warn' ? 'warning' : 'lightbulb'} className="text-[18px] mt-0.5" />
      <p className="m-0 font-body-sm text-body-sm text-on-surface">{children}</p>
    </div>
  );
}

function Tile({ label, value, sub, valueTone }) {
  return (
    <div className="bg-surface-container-lowest/70 rounded-lg px-space-sm py-space-xs flex flex-col min-w-0">
      <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline truncate">{label}</span>
      <span className={cx('font-data-mono-md text-data-mono-md font-bold', valueTone ?? 'text-on-surface')}>{value}</span>
      {sub && <span className="font-label-sm text-label-sm text-outline truncate">{sub}</span>}
    </div>
  );
}

const Chip = ({ r }) => <span className={cx('px-1.5 py-0.5 rounded font-data-mono-sm text-data-mono-sm font-bold whitespace-nowrap', ratingChip(r))}>{r}</span>;

/* ------------------------------------------------------------------ ladder */
function Ladder({ l, rating, ticker }) {
  const [mode, setMode] = useState('signals');
  const any = l.anyDay;
  const cell = (s, k) => {
    if (!s) return { bg: 'transparent', main: '—', sub: '' };
    const diff = s.hit - (any[k]?.hit ?? 50);
    const a = Math.min(Math.abs(diff) / 20, 1) * 0.45 + 0.06;
    return { bg: diff >= 0 ? `rgb(var(--c-secondary) / ${a})` : `rgb(var(--c-tertiary-container) / ${a})`, main: `${s.hit}%`, sub: `${pct(s.avg)} · n ${s.n}` };
  };
  const good = l.ordered >= l.steps - 1 && l.steps >= 3;
  return (
    <div className="flex flex-col gap-space-sm">
      <Finding tone={good ? 'good' : l.ordered <= 1 ? 'bad' : 'warn'}>
        {good
          ? `For ${ticker} the ratings line up: ${l.ordered} of ${l.steps} steps from Strong Buy down to Strong Sell had lower 1-month returns, as they should.`
          : `For ${ticker} the ratings do not sort future returns well: only ${l.ordered} of ${l.steps} steps from Strong Buy down to Strong Sell had lower 1-month returns. Treat the rating as one input, not a verdict.`}
      </Finding>
      <div className="flex items-center justify-between">
        <span className="font-label-sm text-label-sm text-outline">Share of times the price was higher N trading days later · colour = vs any day</span>
        <div className="flex bg-surface-container rounded p-0.5">
          {[['signals', 'New signals'], ['days', 'All rated days']].map(([k, lab]) => (
            <button key={k} type="button" onClick={() => setMode(k)} className={cx('px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm', mode === k ? 'bg-surface-container-high text-primary font-bold' : 'text-on-surface-variant')}>{lab}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[minmax(110px,auto)_repeat(3,1fr)] gap-1 font-data-mono-sm text-data-mono-sm">
        <span />
        {['5', '20', '60'].map((k) => <span key={k} className="text-center text-outline">{k} days{k === '20' ? ' (~1 mo)' : k === '60' ? ' (~3 mo)' : ''}</span>)}
        {l.rows.map((r) => (
          <div key={r.rating} className="contents">
            <span className={cx('flex items-center gap-1 py-1', r.rating === rating && 'font-bold')}>
              <Chip r={r.rating} />{r.rating === rating && <span className="text-primary text-[11px]">◀ today</span>}
            </span>
            {['5', '20', '60'].map((k) => {
              const c = cell(r[k][mode], k);
              return (
                <div key={k} className={cx('rounded-md flex flex-col items-center justify-center py-1', r.rating === rating && 'ring-1 ring-primary/60')} style={{ background: c.bg }}>
                  <span className="font-bold text-on-surface">{c.main}</span>
                  <span className="text-[11px] text-on-surface-variant">{c.sub}</span>
                </div>
              );
            })}
          </div>
        ))}
        <span className="py-1 text-outline">Any day</span>
        {['5', '20', '60'].map((k) => (
          <div key={k} className="rounded-md flex flex-col items-center justify-center py-1 bg-surface-container-lowest/70">
            <span className="font-bold text-on-surface-variant">{any[k]?.hit}%</span>
            <span className="text-[11px] text-outline">{pct(any[k]?.avg)} · n {any[k]?.n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- earnings */
function Earnings({ e, rating, ticker }) {
  const st = e.stats;
  const maxAbs = Math.max(1, ...e.events.map((x) => Math.abs(x.move)));
  const mine = e.byRating.find((b) => b.rating === rating);
  const near = e.next && e.next.sessions <= 25;
  return (
    <div className="flex flex-col gap-space-sm">
      <Finding tone={near ? 'warn' : 'info'}>
        {e.next ? `Next earnings ${new Date(`${e.next.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}${e.next.hour ? ` ${e.next.hour}` : ''}, about ${e.next.sessions} trading days away${near ? ' — inside a 1-month holding window' : ''}. ` : 'No upcoming earnings date in the data. '}
        {ticker} has moved {pct(st.absAvg).replace('+', '±')} on a typical earnings day (up {st.hit}% of {st.n} times)
        {mine ? (mine.n < 5 ? `; only ${mine.n} past earnings went in rated ${title(rating)}, too few to judge.` : `; going in rated ${title(rating)} it rose ${mine.hit}% of ${mine.n} times, avg ${pct(mine.avg)}.`) : '.'}
      </Finding>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-space-xs">
        <Tile label="Earnings days" value={st.n} sub={`${e.estimated} dates estimated`} />
        <Tile label="Rose on the day" value={`${st.hit}%`} />
        <Tile label="Average move" value={pct(st.avg)} valueTone={tone(st.avg)} />
        <Tile label="Typical size" value={pct(st.absAvg).replace('+', '±')} sub="average absolute move" />
        <Tile label="Biggest up / down" value={`${pct(st.biggestUp, 0)} / ${pct(st.biggestDown, 0)}`} />
        <Tile label="10 days before" value={pct(e.preDrift?.avg)} valueTone={tone(e.preDrift?.avg)} sub={e.preDrift ? `rose ${e.preDrift.hit}% of the time` : ''} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-space-xs">
        <div className="lg:col-span-3 bg-surface-container-lowest/70 rounded-lg p-space-sm">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">Last {e.events.length} earnings-day moves · dot = rating going in</span>
          <div className="relative flex items-stretch gap-1 h-36 mt-space-xs">
            <div className="absolute left-0 right-0 top-1/2 h-px bg-outline-variant/50" />
            {e.events.map((x) => {
              const h = (Math.abs(x.move) / maxAbs) * 46;
              return (
                <div key={x.d} className="flex-1 relative group" title={`${x.d}${x.exact ? '' : ' (estimated)'} · ${pct(x.move)} · gap ${pct(x.gap)} · vol ${x.volx}× · rated ${title(x.before)}`}>
                  <div className={cx('absolute left-[12%] right-[12%] rounded-sm transition-all group-hover:brightness-125', x.move >= 0 ? 'bg-secondary/75' : 'bg-tertiary-container/75')}
                    style={x.move >= 0 ? { bottom: '50%', height: `${h}%` } : { top: '50%', height: `${h}%` }} />
                  <span className="absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full ring-1 ring-surface-container-lowest"
                    style={{ background: `rgb(var(--c-${RCOL[x.before] ?? 'outline'}))`, ...(x.move >= 0 ? { top: 'calc(50% + 3px)' } : { bottom: 'calc(50% + 3px)' }) }} />
                  <span className="absolute -bottom-0 left-1/2 -translate-x-1/2 text-[9px] text-outline whitespace-nowrap opacity-0 group-hover:opacity-100">{pct(x.move)}</span>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between font-label-sm text-label-sm text-outline mt-1">
            <span>{e.events[0]?.d.slice(0, 7)}</span><span>hover a bar for details</span><span>{e.events.at(-1)?.d.slice(0, 7)}</span>
          </div>
        </div>
        <div className="lg:col-span-2 flex flex-col gap-space-xs">
          <div className="bg-surface-container-lowest/70 rounded-lg p-space-sm">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">Earnings day by rating going in</span>
            <div className="flex flex-col gap-1 mt-space-xs font-data-mono-sm text-data-mono-sm">
              {e.byRating.map((b) => (
                <div key={b.rating} className={cx('flex items-center justify-between gap-space-sm', b.rating === rating && 'font-bold')}>
                  <Chip r={b.rating} />
                  <span className="text-outline">{b.n}×</span>
                  <span className="text-on-surface">{b.hit}% up</span>
                  <span className={tone(b.avg)}>{pct(b.avg)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-surface-container-lowest/70 rounded-lg p-space-sm font-data-mono-sm text-data-mono-sm">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">New {title(rating)} signals, 1 month later</span>
            {[['Earnings inside the month', e.signalsAhead.with], ['No earnings inside', e.signalsAhead.without]].map(([k, s]) => (
              <div key={k} className="flex items-center justify-between mt-1">
                <span className="text-on-surface-variant">{k}</span>
                <span>{s ? <><b className="text-on-surface">{s.hit}%</b> up · <span className={tone(s.avg)}>{pct(s.avg)}</span> · n {s.n}</> : '—'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- context */
function Context({ c, ticker }) {
  const base = c.base;
  const all = c.allMatch;
  const lift = all && base ? all.hit - base.hit : 0;
  const sell = c.rating.includes('SELL');
  return (
    <div className="flex flex-col gap-space-sm">
      <Finding tone={!all || all.n < 30 ? 'warn' : Math.abs(lift) < 5 ? 'info' : (sell ? lift < 0 : lift > 0) ? 'good' : 'bad'}>
        {all
          ? `On past ${title(c.rating)} days that also matched all of today's conditions (${all.n} days), ${ticker} was higher a month later ${all.hit}% of the time, avg ${pct(all.avg)} — vs ${base.hit}% on all ${title(c.rating)} days.${all.n < 30 ? ' Small sample.' : ''}`
          : `No past ${title(c.rating)} day matched all of today's conditions.`}
      </Finding>
      <div className="flex flex-wrap gap-1">
        {c.rows.map((r) => <span key={r.label} className="px-space-sm py-0.5 rounded-full bg-primary/10 text-primary font-label-sm text-label-sm">{r.label}</span>)}
      </div>
      <div className="flex flex-col gap-1">
        {c.rows.map((r) => {
          const w = r.with, o = r.without;
          return (
            <div key={r.label} className="grid grid-cols-[minmax(150px,1.3fr)_2fr_2fr] gap-space-sm items-center bg-surface-container-lowest/70 rounded-lg px-space-sm py-1 font-data-mono-sm text-data-mono-sm">
              <span className="text-on-surface">{r.label}</span>
              {[['like today', w, 'primary'], ['otherwise', o, 'outline']].map(([k, s, col]) => (
                <div key={k} className="flex items-center gap-space-xs">
                  <div className="flex-1 h-2 rounded-full bg-surface-container-highest overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${s?.hit ?? 0}%`, background: `rgb(var(--c-${col}))` }} />
                  </div>
                  <span className="w-40 text-right text-on-surface-variant">{s ? `${k}: ${s.hit}% · ${pct(s.avg)} · n ${s.n}` : `${k}: —`}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <span className="font-label-sm text-label-sm text-outline">All {title(c.rating)} days since the data starts, 1 month (20 trading days) later. Today: RSI {c.today.rsi}, ADX {c.today.adx}, volume {c.today.volx}× average.</span>
    </div>
  );
}

/* ------------------------------------------------------------------ follow */
const FOLLOW_KEYS = ['buyish', 'strong', 'hold'];
const FOLLOW_COL = { buyish: 'secondary', strong: 'primary', hold: 'outline' };

function Follow({ f, ticker }) {
  const [hover, setHover] = useState(null);
  const W = 760, Hh = 220, P = 8;
  const n = f.dates.length;
  const { lo, hi } = useMemo(() => {
    let a = Infinity, b = -Infinity;
    FOLLOW_KEYS.forEach((k) => f.curves[k].eq.forEach((v) => { a = Math.min(a, v); b = Math.max(b, v); }));
    return { lo: Math.log(a), hi: Math.log(b) };
  }, [f]);
  const x = (i) => P + (i / (n - 1)) * (W - 2 * P);
  const y = (v) => P + (1 - (Math.log(v) - lo) / (hi - lo || 1)) * (Hh - 2 * P);
  const path = (eq) => eq.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const b = f.curves.buyish, h = f.curves.hold;
  const better = b.cagr > h.cagr;
  const safer = b.maxDD > h.maxDD + 5;
  return (
    <div className="flex flex-col gap-space-sm">
      <Finding tone={better ? 'good' : safer ? 'info' : 'bad'}>
        {better
          ? `Owning ${ticker} only while rated Buy/Strong Buy beat buy & hold: ${pct(b.cagr)} a year vs ${pct(h.cagr)}, with a worst drop of ${pct(b.maxDD, 0)} vs ${pct(h.maxDD, 0)}.`
          : `Buy & hold earned more (${pct(h.cagr)} a year vs ${pct(b.cagr)} following the rating)${safer ? `, but following the rating cut the worst drop from ${pct(h.maxDD, 0)} to ${pct(b.maxDD, 0)} while invested ${b.inMarket}% of the time` : ''}.`}
      </Finding>
      <div className="bg-surface-container-lowest/70 rounded-lg p-space-sm">
        <svg viewBox={`0 0 ${W} ${Hh}`} className="w-full h-[220px]" preserveAspectRatio="none"
          onMouseMove={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); setHover(Math.round(((ev.clientX - r.left) / r.width) * (n - 1))); }}
          onMouseLeave={() => setHover(null)}>
          {FOLLOW_KEYS.slice().reverse().map((k) => (
            <path key={k} d={path(f.curves[k].eq)} fill="none" style={{ stroke: `rgb(var(--c-${FOLLOW_COL[k]}))` }} strokeWidth={k === 'hold' ? 1.4 : 1.8} strokeDasharray={k === 'hold' ? '4 3' : undefined} vectorEffect="non-scaling-stroke" />
          ))}
          {hover != null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={Hh} style={{ stroke: 'rgb(var(--c-on-surface) / 0.35)' }} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-space-sm font-data-mono-sm text-data-mono-sm mt-1">
          <span className="text-outline">{hover != null ? new Date(`${f.dates[hover]}T12:00:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : `${f.dates[0].slice(0, 4)} → today · log scale · $10,000 start`}</span>
          {FOLLOW_KEYS.map((k) => (
            <span key={k} className="flex items-center gap-1">
              <span className="w-3 h-0.5 rounded" style={{ background: `rgb(var(--c-${FOLLOW_COL[k]}))` }} />
              <span className="text-on-surface-variant">{f.curves[k].label}</span>
              <b className="text-on-surface">{money(hover != null ? f.curves[k].eq[hover] : f.curves[k].end)}</b>
            </span>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full font-data-mono-sm text-data-mono-sm">
          <thead><tr className="text-outline"><th className="text-left font-normal">Approach</th>{['Per year', 'Total', 'Worst drop', 'Trades', 'Winning trades', 'Avg trade', 'Time invested'].map((t) => <th key={t} className="text-right font-normal">{t}</th>)}</tr></thead>
          <tbody>
            {FOLLOW_KEYS.map((k) => {
              const c = f.curves[k];
              return (
                <tr key={k} className="border-t border-outline-variant/20">
                  <td className="py-1"><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: `rgb(var(--c-${FOLLOW_COL[k]}))` }} />{c.label}</td>
                  <td className={cx('text-right font-bold', tone(c.cagr))}>{pct(c.cagr)}</td>
                  <td className={cx('text-right', tone(c.total))}>{pct(c.total, 0)}</td>
                  <td className="text-right text-tertiary-container">{pct(c.maxDD, 0)}</td>
                  <td className="text-right">{c.trades}</td>
                  <td className="text-right">{c.win == null ? '—' : `${c.win}%`}</td>
                  <td className={cx('text-right', tone(c.avgTrade))}>{pct(c.avgTrade)}</td>
                  <td className="text-right">{c.inMarket}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <span className="font-label-sm text-label-sm text-outline">{f.rules}</span>
    </div>
  );
}

/* ------------------------------------------------------------------- years */
function Years({ ys, rating, ticker }) {
  const rows = ys.filter((y) => y.any);
  const withSig = rows.filter((y) => y.signals);
  const sell = rating.includes('SELL');
  // a sell signal "worked" in a year when the month after it was weaker than the average day
  const beat = withSig.filter((y) => (sell ? y.signals.hit < y.any.hit : y.signals.hit > y.any.hit)).length;
  const recent = withSig.slice(-3);
  return (
    <div className="flex flex-col gap-space-sm">
      <Finding tone={beat / Math.max(1, withSig.length) >= 0.6 ? 'good' : beat / Math.max(1, withSig.length) <= 0.4 ? 'bad' : 'info'}>
        {sell
          ? `New ${title(rating)} signals were followed by a weaker-than-usual month for ${ticker} in ${beat} of ${withSig.length} years (years with no signal left out).`
          : `New ${title(rating)} signals beat ${ticker}'s average day in ${beat} of ${withSig.length} years (years with no signal left out).`}
        {recent.length ? ` Last ${recent.length} years: ${recent.map((y) => `${y.year} ${y.signals.hit}%`).join(', ')}.` : ''}
      </Finding>
      <div className="bg-surface-container-lowest/70 rounded-lg p-space-sm">
        <div className="relative flex items-end gap-1 h-40">
          <div className="absolute left-0 right-0 border-t border-dashed border-outline-variant/60" style={{ bottom: '50%' }} />
          {rows.map((y) => (
            <div key={y.year} className="flex-1 h-full flex items-end justify-center gap-[2px] group" title={`${y.year}: signals ${y.signals ? `${y.signals.hit}% up (n ${y.signals.n}, avg ${pct(y.signals.avg)})` : 'none'} · any day ${y.any.hit}% (avg ${pct(y.any.avg)})`}>
              <div className="w-[42%] rounded-t-sm bg-primary/80 group-hover:brightness-125" style={{ height: `${y.signals?.hit ?? 0}%` }} />
              <div className="w-[42%] rounded-t-sm bg-outline/40" style={{ height: `${y.any.hit}%` }} />
            </div>
          ))}
        </div>
        <div className="flex gap-1 mt-1">{rows.map((y) => <span key={y.year} className="flex-1 text-center text-[10px] text-outline">{String(y.year).slice(2)}</span>)}</div>
        <div className="flex items-center gap-space-md mt-space-xs font-label-sm text-label-sm text-outline">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-primary/80" /> New {title(rating)} signals: % higher a month later</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-outline/40" /> Any day</span>
          <span>dashed = 50%</span>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- seasonal */
function Seasonal({ s, ticker }) {
  const cur = s.find((m) => m.now);
  const best = [...s].filter((m) => m.n).sort((a, b) => b.avg - a.avg)[0];
  const worst = [...s].filter((m) => m.n).sort((a, b) => a.avg - b.avg)[0];
  const max = Math.max(1, ...s.map((m) => Math.abs(m.avg ?? 0)));
  return (
    <div className="flex flex-col gap-space-sm">
      <Finding tone={cur && cur.hit >= 60 ? 'good' : cur && cur.hit <= 45 ? 'warn' : 'info'}>
        {cur && `${cur.m} has been ${cur.hit >= 55 ? 'a good' : cur.hit <= 45 ? 'a weak' : 'an average'} month for ${ticker}: up ${cur.hit}% of ${cur.n} years, avg ${pct(cur.avg)}. `}
        {best && worst && `Best month ${best.m} (${pct(best.avg)}), weakest ${worst.m} (${pct(worst.avg)}).`}
      </Finding>
      <div className="grid grid-cols-6 md:grid-cols-12 gap-1">
        {s.map((m) => {
          const a = Math.min(Math.abs(m.avg ?? 0) / max, 1) * 0.5 + 0.06;
          return (
            <div key={m.m} className={cx('rounded-lg flex flex-col items-center py-space-xs font-data-mono-sm text-data-mono-sm', m.now && 'ring-2 ring-primary')}
              style={{ background: (m.avg ?? 0) >= 0 ? `rgb(var(--c-secondary) / ${a})` : `rgb(var(--c-tertiary-container) / ${a})` }}
              title={`${m.m}: up ${m.hit}% of ${m.n} years, avg ${pct(m.avg)}, median ${pct(m.med)}`}>
              <span className="font-label-sm text-label-sm text-on-surface-variant">{m.m}</span>
              <span className="font-bold text-on-surface">{pct(m.avg)}</span>
              <span className="text-[11px] text-on-surface-variant">{m.hit}% up</span>
            </div>
          );
        })}
      </div>
      <span className="font-label-sm text-label-sm text-outline">Month-end to month-end close since the data starts. Calendar effects are weak and change over time; use as context only.</span>
    </div>
  );
}

/* -------------------------------------------------------------------- runs */
function Runs({ r, ticker }) {
  if (!r.count) return <Finding>No completed {title(r.rating)} runs in the history yet.</Finding>;
  const max = Math.max(1, ...r.hist.map((h) => h.count));
  return (
    <div className="flex flex-col gap-space-sm">
      <Finding tone="info">
        {`${ticker}'s ${title(r.rating)} runs usually last ${r.median} trading days (1 in 4 lasts ${r.p75}+). The current run is on day ${r.current}`}
        {r.continue5 != null ? `; past runs that reached ${r.current} day${r.current === 1 ? '' : 's'} went on for at least 5 more ${r.continue5}% of the time.` : '.'}
        {r.next.length ? ` When a run ends it most often turns ${title(r.next[0].rating)} (${r.next[0].pct}%).` : ''}
      </Finding>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-space-xs">
        <div className="lg:col-span-3 bg-surface-container-lowest/70 rounded-lg p-space-sm">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">Length of past {title(r.rating)} runs ({r.count})</span>
          <div className="flex items-end gap-1 h-28 mt-space-xs">
            {r.hist.map((h) => (
              <div key={h.label} className="flex-1 h-full flex flex-col justify-end items-center" title={`${h.label} days: ${h.count} runs`}>
                <span className="text-[10px] text-outline">{h.count}</span>
                <div className="w-full rounded-t bg-primary/70" style={{ height: `${(h.count / max) * 80}%` }} />
              </div>
            ))}
          </div>
          <div className="flex gap-1 mt-1">{r.hist.map((h) => <span key={h.label} className="flex-1 text-center text-[10px] text-outline">{h.label}</span>)}</div>
        </div>
        <div className="lg:col-span-2 grid grid-cols-2 gap-space-xs content-start">
          <Tile label="Current run" value={`${r.current} day${r.current === 1 ? '' : 's'}`} />
          <Tile label="Typical run" value={`${r.median} days`} sub={`1 in 4: ${r.p75}+ · longest ${r.longest}`} />
          <Tile label="Lasts 5+ more days" value={r.continue5 == null ? '—' : `${r.continue5}%`} sub={`of runs that reached ${r.current} day${r.current === 1 ? '' : 's'}`} />
          <div className="bg-surface-container-lowest/70 rounded-lg px-space-sm py-space-xs">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">Turns into</span>
            {r.next.map((x) => (
              <div key={x.rating} className="flex items-center gap-1 mt-1">
                <span className="w-7 text-center font-data-mono-sm text-[10px] font-bold rounded-sm" style={{ background: `rgb(var(--c-${RCOL[x.rating]}) / 0.25)` }}>{SHORT[x.rating]}</span>
                <div className="flex-1 h-1.5 rounded-full bg-surface-container-highest overflow-hidden"><div className="h-full bg-primary/70" style={{ width: `${x.pct}%` }} /></div>
                <span className="font-data-mono-sm text-data-mono-sm w-9 text-right">{x.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- shell */
export default function SignalLab({ ticker }) {
  const { data: d, isLoading, isError, error } = useGetStockSignalLabQuery(ticker);
  const [tab, setTab] = useState('ladder');
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col gap-space-sm">
      <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs border-b border-surface-container-high/40">
        <div className="flex items-center gap-space-xs">
          <Icon name="biotech" className="text-[18px] text-primary" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Signal Lab</span>
          <InfoTip accent="primary" label="About Signal Lab" title="What this is">
            <TipRow icon="dataset" label="Data">{ticker}&apos;s own daily signals, prices and earnings since {d?.since?.slice(0, 4) ?? 'the data starts'}. No model and no other stocks.</TipRow>
            <TipRow icon="calendar_month" label="Signals vs days">A signal is the day a rating starts; rated days counts every day it held.</TipRow>
            <TipRow icon="event" label="Earnings dates">Recent dates are exact; older ones are estimated as the highest-volume session in the days up to the SEC filing.</TipRow>
            <p className="m-0 font-body-sm text-body-sm text-outline">History, not a forecast and not investment advice.</p>
          </InfoTip>
        </div>
        {d && <span className="font-data-mono-sm text-data-mono-sm text-outline">current rating <Chip r={d.rating} /> · since {d.since.slice(0, 4)} · data to {d.asOf}</span>}
      </div>

      <div className="flex flex-wrap gap-1">
        {TABS.map(([k, label, icon]) => (
          <button key={k} type="button" onClick={() => setTab(k)}
            className={cx('flex items-center gap-1 px-space-sm py-1 rounded-lg font-label-md text-label-md transition-colors',
              tab === k ? 'bg-primary/15 text-primary font-semibold ring-1 ring-primary/40' : 'bg-surface-container text-on-surface-variant hover:text-on-surface')}>
            <Icon name={icon} className="text-[16px]" />{label}
          </button>
        ))}
      </div>

      {isLoading && <div className="flex flex-col gap-space-xs">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-8 rounded bg-surface-container" />)}</div>}
      {isError && <Finding tone="bad">Signal Lab unavailable: {String(error?.data ?? 'request failed')}</Finding>}
      {d === null && <Finding>Not enough history for {ticker} yet.</Finding>}
      {d && (
        <div className="min-h-[200px]">
          {tab === 'ladder' && <Ladder l={d.ladder} rating={d.rating} ticker={ticker} />}
          {tab === 'earnings' && <Earnings e={d.earnings} rating={d.rating} ticker={ticker} />}
          {tab === 'context' && <Context c={d.context} ticker={ticker} />}
          {tab === 'follow' && (d.follow ? <Follow f={d.follow} ticker={ticker} /> : <Finding>Not enough history.</Finding>)}
          {tab === 'years' && <Years ys={d.years} rating={d.rating} ticker={ticker} />}
          {tab === 'seasonal' && <Seasonal s={d.seasonal} ticker={ticker} />}
          {tab === 'runs' && <Runs r={d.runs} ticker={ticker} />}
        </div>
      )}
      <p className="m-0 font-label-sm text-label-sm text-outline">{ticker}&apos;s own history only. Past outcomes do not guarantee future ones; not investment advice.</p>
    </section>
  );
}
