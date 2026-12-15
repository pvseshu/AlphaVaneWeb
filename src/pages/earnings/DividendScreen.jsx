import { useMemo, useState } from 'react';
import Icon from '../../components/common/Icon';
import InfoTip from '../../components/common/InfoTip';
import TickerLogo from '../../components/common/TickerLogo';
import { useGetDividendScreenQuery } from '../../services/api';
import { cx } from '../../utils/cx';
import { DividendsDrawer, YIELD_LEVELS } from '../home/DividendsBlock';
import { RatingChip } from '../home/EarningsBits';

/**
 * Dividends tab of the Earnings & Dividends page: every US stock, ADR and ETF still paying a regular dividend
 * (GET dividends/screen, one load, cached 1 h on the server); all filtering and sorting happens here.
 * Click a row for the same dividends side panel as everywhere else.
 */

const PAGE = 50;
const RATING_RANK = { 'STRONG BUY': 5, BUY: 4, HOLD: 3, SELL: 2, 'STRONG SELL': 1 };
const FREQ_SHORT = { 1: 'Yearly', 2: 'Twice a year', 4: 'Quarterly', 12: 'Monthly', 24: 'Twice a month', 52: 'Weekly', 0: 'Irregular' };

const DEFAULTS = { type: 'all', yLo: 0, yHi: 20, ratings: [], sector: 'any', freq: 'any', change: 'any', ex: 'any', cap: 'any', q: '' };
const DEFAULT_SORT = { key: 'm', dir: -1 }; // biggest company first
const Y_MAX = 25; // the slider's right end = "25%+", no upper limit
const Y_STEP = 0.5;

/** Quick screens: each is a test on one row; several can be on at once (a row must pass all of them). */
const PRESETS = [
  { key: 'good', label: 'Very good yield', icon: 'star', tip: 'Yield 5-10% and no cut in the last year', test: (r) => r.y >= 5 && r.y <= 10 && !isCut(r), sort: { key: 'y', dir: -1 } },
  { key: 'buy', label: 'Buy rating', icon: 'thumb_up', tip: 'Stocks our signal rates Buy or Strong Buy', test: (r) => (RATING_RANK[r.r] ?? 0) >= 4, sort: { key: 'y', dir: -1 } },
  { key: 'grow', label: 'Dividend growers', icon: 'trending_up', tip: 'Companies that raised the regular dividend 5%+ vs a year ago', test: (r) => !r.etf && r.g >= 5, sort: { key: 'm', dir: -1 } },
  { key: 'big', label: 'Big companies', icon: 'domain', tip: 'Market cap $10B or more', test: (r) => r.m >= 10e9, sort: { key: 'm', dir: -1 } },
  { key: 'soon', label: 'Ex-date in 14 days', icon: 'event', tip: 'Own it before the ex-date to get the next payment', test: (r, today) => r.nx && dayDiff(r.nx, today) <= 14, sort: { key: 'nx', dir: 1 } },
  { key: 'monthly', label: 'Monthly payers', icon: 'calendar_month', tip: 'Pays every month', test: (r) => r.f === 12, sort: { key: 'y', dir: -1 } },
  { key: 'cut', label: 'Recently cut', icon: 'trending_down', tip: 'Cut the regular dividend 10%+ vs a year ago: usually ones to avoid', test: (r) => isCut(r), sort: { key: 'g', dir: 1 }, bad: true },
];
const CLASH = { cut: ['good', 'grow'], good: ['cut'], grow: ['cut'] }; // turning one on turns these off

const RATINGS = [
  { key: 'STRONG BUY', label: 'Strong Buy' },
  { key: 'BUY', label: 'Buy' },
  { key: 'HOLD', label: 'Hold' },
  { key: 'SELL', label: 'Sell' },
  { key: 'STRONG SELL', label: 'Strong Sell' },
  { key: 'none', label: 'Not rated', tip: 'ETFs, preferreds and stocks outside our daily signals' },
];

const SELECTS = {
  freq: [['any', 'Any frequency'], ['12', 'Monthly'], ['4', 'Quarterly'], ['2', 'Twice a year'], ['1', 'Yearly'], ['52', 'Weekly']],
  change: [['any', 'Any change'], ['raise', 'Raised'], ['raise5', 'Raised 5%+'], ['notcut', 'Not cut'], ['cut', 'Cut 10%+']],
  ex: [['any', 'Any ex-date'], ['7', 'Ex-date in 7 days'], ['14', 'Ex-date in 14 days'], ['30', 'Ex-date in 30 days']],
  cap: [['any', 'Any size'], ['mega', 'Mega $200B+'], ['large', 'Large $10B+'], ['mid', 'Mid $2-10B'], ['small', 'Small < $2B']],
};
const CAP = { mega: [200e9, Infinity], large: [10e9, Infinity], mid: [2e9, 10e9], small: [0, 2e9] };

const usd = (x, dec = 2) => (x == null ? '—' : `$${x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: dec })}`);
const bigUsd = (x) => (x == null ? '—' : x >= 1e12 ? `$${(x / 1e12).toFixed(2)}T` : x >= 1e9 ? `$${(x / 1e9).toFixed(1)}B` : `$${(x / 1e6).toFixed(0)}M`);
const dayDiff = (iso, today) => Math.round((new Date(`${iso}T00:00`) - new Date(`${today}T00:00`)) / 864e5);
const shortDate = (iso) => new Date(`${iso}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const isCut = (r) => r.g != null && r.g <= -10;
const ratingKey = (r) => r.r ?? 'none';
const pctText = (x) => `${Number.isInteger(x) ? x : x.toFixed(1)}%`;

function yieldLevel(r) {
  if (r.g != null && r.g <= -25) return { label: 'Cut', chip: 'bg-error/15 ring-error/40 text-error', icon: 'trending_down' };
  return YIELD_LEVELS.find((l) => r.y >= l.min);
}

/** Every filter except the yield range (the yield histogram is drawn from these rows). */
function passes(r, f, presets, today) {
  if (f.type === 'pf' ? !r.pf : r.pf) return false; // preferred shares / baby bonds only on their own tab
  if (f.type === 'stock' && r.etf) return false;
  if (f.type === 'etf' && !r.etf) return false;
  if (f.ratings.length && !f.ratings.includes(ratingKey(r))) return false;
  if (f.sector !== 'any' && r.sec !== f.sector) return false;
  if (f.freq !== 'any' && String(r.f) !== f.freq) return false;
  if (f.change === 'raise' && !(r.g > 0)) return false;
  if (f.change === 'raise5' && !(r.g >= 5)) return false;
  if (f.change === 'notcut' && isCut(r)) return false;
  if (f.change === 'cut' && !isCut(r)) return false;
  if (f.ex !== 'any' && !(r.nx && dayDiff(r.nx, today) <= Number(f.ex))) return false;
  if (f.cap !== 'any') {
    const [lo, hi] = CAP[f.cap];
    if (r.m == null || r.m < lo || r.m >= hi) return false;
  }
  if (f.q) {
    const q = f.q.toLowerCase();
    if (!r.t.toLowerCase().startsWith(q) && !r.n.toLowerCase().includes(q)) return false;
  }
  for (const k of presets) if (!PRESETS.find((p) => p.key === k).test(r, today)) return false;
  return true;
}
const inYield = (r, f) => r.y >= f.yLo && (f.yHi >= Y_MAX || r.y <= f.yHi);

/** Yield colour band behind the slider: the same levels as the yield chips (low / medium / very good / very high). */
const BANDS = [
  { from: 0, to: 2, cls: 'bg-outline/40', label: 'Low' },
  { from: 2, to: 5, cls: 'bg-primary/60', label: 'Medium' },
  { from: 5, to: 10, cls: 'bg-secondary/70', label: 'Very good' },
  { from: 10, to: Y_MAX, cls: 'bg-warn/60', label: 'Check it is safe' },
];
const bandOf = (y) => BANDS.find((b) => y < b.to) ?? BANDS[BANDS.length - 1];

/**
 * Yield range: a histogram of how many payers sit at each yield (with every other filter applied), and a
 * two-handle slider under it. Bars inside the range are coloured by level, outside grey.
 */
function YieldRange({ rows, lo, hi, onChange }) {
  const bins = useMemo(() => {
    const n = Math.round(Y_MAX / Y_STEP);
    const b = new Array(n).fill(0);
    for (const r of rows) b[Math.min(n - 1, Math.floor(r.y / Y_STEP))] += 1;
    return b;
  }, [rows]);
  const top = Math.max(...bins, 1);
  const pos = (y) => `${(y / Y_MAX) * 100}%`;
  const thumb =
    'absolute inset-x-0 top-0 w-full h-5 appearance-none bg-transparent pointer-events-none ' +
    '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-on-surface [&::-webkit-slider-thumb]:ring-2 [&::-webkit-slider-thumb]:ring-surface-container-low [&::-webkit-slider-thumb]:cursor-grab ' +
    '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-on-surface [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-grab';
  const quick = [[0, Y_MAX, 'Any'], [2, 5, '2-5%'], [4, 8, '4-8%'], [5, 10, '5-10%'], [6, 7, '6-7%'], [10, Y_MAX, '10%+']];
  return (
    <div className="w-full md:w-[440px] shrink-0">
      <div className="flex items-baseline gap-2 mb-1">
        <span className="font-label-sm text-label-sm text-outline">Yield</span>
        <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">
          {pctText(lo)} – {hi >= Y_MAX ? `${Y_MAX}%+` : pctText(hi)}
        </span>
        <div className="ml-auto flex gap-1">
          {quick.map(([a, b, l]) => (
            <button
              key={l}
              type="button"
              onClick={() => onChange(a, b)}
              className={cx('px-1.5 h-5 rounded font-label-sm text-[11px]', lo === a && hi === b ? 'bg-on-surface text-surface font-semibold' : 'text-on-surface-variant hover:bg-surface-container-high')}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      {/* histogram */}
      <div className="flex items-end gap-px h-10" aria-hidden>
        {bins.map((c, i) => {
          const y = i * Y_STEP;
          const inside = y + Y_STEP > lo && (hi >= Y_MAX || y < hi);
          return (
            <div
              key={i}
              className={cx('flex-1 rounded-t-[2px]', inside ? bandOf(y).cls : 'bg-outline-variant/30')}
              style={{ height: c ? `${Math.max(6, (c / top) * 100)}%` : 0 }}
              title={`${pctText(y)}–${pctText(y + Y_STEP)}: ${c}`}
            />
          );
        })}
      </div>
      {/* band strip + slider */}
      <div className="relative h-5 mt-0.5">
        <div className="absolute inset-x-0 top-[8px] h-1 rounded-full bg-outline-variant/30" />
        <div className="absolute top-[8px] h-1 rounded-full bg-on-surface/70" style={{ left: pos(lo), width: `calc(${pos(hi)} - ${pos(lo)})` }} />
        <input type="range" aria-label="Minimum yield" min={0} max={Y_MAX} step={Y_STEP} value={lo} onChange={(e) => onChange(Math.min(Number(e.target.value), hi - Y_STEP), hi)} className={thumb} />
        <input type="range" aria-label="Maximum yield" min={0} max={Y_MAX} step={Y_STEP} value={hi} onChange={(e) => onChange(lo, Math.max(Number(e.target.value), lo + Y_STEP))} className={thumb} />
      </div>
      <div className="relative h-4 font-label-sm text-[10px] text-outline">
        {[0, 2, 5, 10, 15, 20, 25].map((t) => (
          <span key={t} className="absolute -translate-x-1/2" style={{ left: pos(t) }}>{t === Y_MAX ? `${t}+` : t}%</span>
        ))}
      </div>
    </div>
  );
}

/** Our signal rank "#837" + "top 7%" (green in the best 20%, red in the worst 20%); the raw score on hover. */
function RankCell({ rk, score, of }) {
  if (rk == null) return <span className="text-outline">—</span>;
  const top = Math.max(1, Math.ceil((rk / of) * 100));
  const tone = top <= 20 ? 'text-secondary' : top > 80 ? 'text-error' : 'text-on-surface';
  return (
    <span title={`Rank #${rk.toLocaleString('en-US')} of ${of.toLocaleString('en-US')} stocks with a signal today · rank score ${score} (lower = better)`}>
      <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', tone)}>#{rk.toLocaleString('en-US')}</span>
      <span className="block font-label-sm text-[10px] text-outline">top {top}%</span>
    </span>
  );
}

/** "Clear filters (n)": back to the start (yield 0-20%, everything else open). Greyed out when nothing is on. */
function ClearButton({ active, onClick, className, small = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!active}
      title={active ? 'Turn off every quick screen and filter, and sort the table back to biggest company first' : 'No filters on'}
      className={cx(
        'rounded-full border inline-flex items-center gap-1 font-label-md text-label-md transition-colors',
        small ? 'h-7 px-2.5' : 'h-8 px-3',
        active ? 'border-error/50 text-error hover:bg-error/10 font-semibold' : 'border-outline-variant/30 text-outline opacity-50 cursor-default',
        className,
      )}
    >
      <Icon name="filter_alt_off" className="text-[16px] leading-none" />
      Clear filters{active ? ` (${active})` : ''}
    </button>
  );
}

/**
 * What each kind of payer is, in plain words, and its colour: stocks blue (the default), ETFs teal,
 * preferred shares & notes violet (bond-like: fixed payment that never grows).
 */
const TYPES = {
  all: { label: 'Stocks & ETFs', on: 'bg-on-surface text-surface', tip: 'Everything except preferred shares and notes.' },
  stock: {
    label: 'Stocks', on: 'bg-primary text-on-primary',
    tip: 'Shares of one company. The dividend can grow when the business does well (or be cut when it struggles), and the price can go up or down a lot.',
  },
  etf: {
    label: 'ETFs', on: 'bg-[#0e8a8a] text-white dark:bg-[#2cc2c2] dark:text-[#06292a]',
    badge: 'bg-[#0e8a8a]/10 ring-[#0e8a8a]/40 text-[#0e8a8a] dark:bg-[#2cc2c2]/15 dark:ring-[#2cc2c2]/40 dark:text-[#2cc2c2]',
    tip: 'A fund: one ticker that holds many stocks or bonds (VOO = 500 big US companies). It passes on the dividends of everything it holds, so the amount changes a little each time.',
  },
  pf: {
    label: 'Preferred & notes', on: 'bg-[#7c5cd6] text-white dark:bg-[#a48bf0] dark:text-[#1d1240]',
    badge: 'bg-[#7c5cd6]/10 ring-[#7c5cd6]/40 text-[#7c5cd6] dark:bg-[#a48bf0]/15 dark:ring-[#a48bf0]/40 dark:text-[#a48bf0]',
    tip: 'Bond-like income you buy like a stock. A FIXED payment that never grows; the price stays near $25 and moves mostly with interest rates. Preferred share: paid before normal shareholders. Note: a loan to the company, you get your $25 back on the due date.',
  },
};

function TypePicker({ value, onChange }) {
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center bg-surface-container p-0.5 rounded-full" role="tablist">
        {Object.entries(TYPES).map(([k, t]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={value === k}
            title={t.tip}
            onClick={() => onChange(k)}
            className={cx(
              'px-space-sm h-7 rounded-full font-label-md text-label-md transition-colors',
              value === k ? cx(t.on, 'font-semibold') : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {k === 'etf' || k === 'pf' ? <span className={cx('inline-block w-2 h-2 rounded-full mr-1 align-middle', value === k ? 'bg-current' : k === 'etf' ? 'bg-[#0e8a8a] dark:bg-[#2cc2c2]' : 'bg-[#7c5cd6] dark:bg-[#a48bf0]')} /> : null}
            {t.label}
          </button>
        ))}
      </div>
      <InfoTip title="Stocks, ETFs, Preferred & notes" accent="primary" label="What do these mean?">
        <div className="space-y-2">
          <p><b className="text-primary">Stocks</b> — a piece of one company. The dividend can grow as the business grows, or be cut if it struggles. The price can move a lot.</p>
          <p><b className="text-[#0e8a8a] dark:text-[#2cc2c2]">ETFs</b> — a basket of many stocks or bonds in one ticker (VOO = 500 big US companies). It passes on what everything inside pays, so the amount changes a little each time. Less risk than one stock.</p>
          <p><b className="text-[#7c5cd6] dark:text-[#a48bf0]">Preferred &amp; notes</b> — bond-like income you buy like a stock, usually $25 each.</p>
          <ul className="list-disc pl-4 space-y-0.5">
            <li><b>Preferred share</b>: a fixed payment (e.g. $1.38 a year) that never grows; paid before normal shareholders.</li>
            <li><b>Note</b>: a loan to the company. Fixed interest, and your $25 back on the due date (e.g. &ldquo;9.25% Notes due 2029&rdquo;).</li>
            <li>Steady income, but the price rarely rises; it moves mostly with interest rates. If the company fails you can still lose money.</li>
          </ul>
        </div>
      </InfoTip>
    </div>
  );
}

/** Rating: pick any mix of chips (none picked = every rating). */
function RatingPicker({ value, counts, onChange }) {
  const toggle = (k) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  return (
    <div className="min-w-0">
      <div className="flex items-baseline gap-2 mb-1">
        <span className="font-label-sm text-label-sm text-outline">Rating</span>
        <span className="font-label-sm text-[11px] text-on-surface-variant">{value.length ? `${value.length} picked` : 'all — pick any mix'}</span>
        {value.length > 0 && (
          <button type="button" onClick={() => onChange([])} className="font-label-sm text-[11px] text-primary hover:underline">clear</button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {RATINGS.map((r) => {
          const on = value.includes(r.key);
          return (
            <button
              key={r.key}
              type="button"
              title={r.tip}
              aria-pressed={on}
              onClick={() => toggle(r.key)}
              className={cx(
                'h-8 pl-1.5 pr-2.5 rounded-full border inline-flex items-center gap-1.5 font-label-md text-label-md transition-colors',
                on ? 'border-on-surface/60 bg-surface-container-high text-on-surface font-semibold' : 'border-outline-variant/40 text-on-surface-variant hover:border-outline',
                value.length > 0 && !on && 'opacity-60',
              )}
            >
              <Icon name={on ? 'check_box' : 'check_box_outline_blank'} className="text-[16px] leading-none" />
              {r.key === 'none' ? r.label : <RatingChip rating={r.key} always />}
              <span className="font-label-sm text-[11px] text-outline">{(counts[r.key] ?? 0).toLocaleString('en-US')}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const COLS = [
  { key: 't', label: 'Company', align: 'left', val: (r) => r.t },
  { key: 'sec', label: 'Sector', align: 'left', val: (r) => r.sec },
  { key: 'px', label: 'Price', val: (r) => r.px },
  { key: 'y', label: 'Yield', val: (r) => r.y, tip: 'Yearly dividend (latest regular payment × payments a year) ÷ the latest close' },
  { key: 'a', label: 'Per year', val: (r) => r.a, tip: 'Regular dividend per share for a year at the current rate' },
  { key: 'g', label: 'vs a year ago', val: (r) => r.g ?? -1e9, tip: 'Latest regular payment vs the one about a year earlier (blank when a stock split sits in between)' },
  { key: 'f', label: 'Pays', align: 'left', val: (r) => r.f },
  { key: 'nx', label: 'Next ex-date', val: (r) => r.nx ?? '9999', tip: 'Own the shares before this day to get the payment. Grey = the last one, the next is not announced yet.' },
  { key: 'r', label: 'Rating', val: (r) => RATING_RANK[r.r] ?? 0, tip: 'Our own signal rating (stocks only)' },
  { key: 'rk', label: 'Rank', first: 1, val: (r) => r.rk ?? 1e9, tip: 'Our signal rank: position by rank score among every stock with a signal today (#1 = best). Stocks only.' },
  { key: 'm', label: 'Mkt cap', val: (r) => r.m ?? -1 },
];

/** A filter dropdown; highlighted when it is not at its default. */
function Select({ k, label, f, set }) {
  const options = SELECTS[k];
  const value = f[k];
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(k)(typeof options[0][0] === 'number' ? Number(e.target.value) : e.target.value)}
      className={cx(
        'h-8 pl-2.5 pr-7 rounded-full border bg-surface-container-lowest font-label-md text-label-md focus:outline-none focus:border-primary cursor-pointer',
        value === DEFAULTS[k] ? 'border-outline-variant/40 text-on-surface-variant' : 'border-primary/50 text-primary font-semibold',
      )}
    >
      {options.map(([v, l]) => (
        <option key={v} value={v}>{l}</option>
      ))}
    </select>
  );
}

export default function DividendScreen() {
  const { data, isError, isFetching } = useGetDividendScreenQuery();
  const [f, setF] = useState(DEFAULTS);
  const [presets, setPresets] = useState([]);
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [shown, setShown] = useState(PAGE);
  const [fund, setFund] = useState(null);

  const rows = data?.rows ?? [];
  const today = data?.asOf ?? '';
  const sectors = useMemo(() => {
    const c = {};
    for (const r of rows) c[r.sec] = (c[r.sec] ?? 0) + 1;
    return Object.entries(c).sort((a, b) => (a[0] === 'ETF') - (b[0] === 'ETF') || (a[0] === 'Other') - (b[0] === 'Other') || b[1] - a[1]);
  }, [rows]);

  // rows passing every filter but the yield range (feeds the histogram), then the yield range on top
  const base = useMemo(() => rows.filter((r) => passes(r, f, presets, today)), [rows, f, presets, today]);
  const list = useMemo(() => {
    const col = COLS.find((c) => c.key === sort.key);
    const out = base.filter((r) => inYield(r, f));
    out.sort((a, b) => {
      const x = col.val(a);
      const y = col.val(b);
      const d = typeof x === 'string' ? x.localeCompare(y) : x - y;
      return d * sort.dir || b.y - a.y;
    });
    return out;
  }, [base, f, sort]);

  // how many rows each quick screen / rating chip would leave, given everything else that is on
  const presetCounts = useMemo(() => {
    const c = {};
    for (const p of PRESETS) {
      const on = presets.includes(p.key) ? presets : [...presets.filter((k) => !(CLASH[p.key] ?? []).includes(k)), p.key];
      c[p.key] = rows.reduce((n, r) => n + (inYield(r, f) && passes(r, f, on, today) ? 1 : 0), 0);
    }
    return c;
  }, [rows, f, presets, today]);
  const ratingCounts = useMemo(() => {
    const c = {};
    const g = { ...f, ratings: [] };
    for (const r of rows) if (inYield(r, f) && passes(r, g, presets, today)) c[ratingKey(r)] = (c[ratingKey(r)] ?? 0) + 1;
    return c;
  }, [rows, f, presets, today]);

  const set = (k) => (v) => {
    setF((o) => ({ ...o, [k]: v }));
    setShown(PAGE);
  };
  const togglePreset = (p) => {
    if (presets.includes(p.key)) setPresets(presets.filter((k) => k !== p.key));
    else {
      setPresets([...presets.filter((k) => !(CLASH[p.key] ?? []).includes(k)), p.key]);
      setSort(p.sort);
    }
    setShown(PAGE);
  };
  const reset = () => {
    setF(DEFAULTS);
    setPresets([]);
    setSort(DEFAULT_SORT);
    setShown(PAGE);
  };
  // filters that are on: each quick screen, each ticked rating counts as one, the yield range as one
  const active =
    presets.length + f.ratings.length + (f.yLo !== DEFAULTS.yLo || f.yHi !== DEFAULTS.yHi ? 1 : 0) +
    ['type', 'sector', 'freq', 'change', 'ex', 'cap', 'q'].filter((k) => f[k] !== DEFAULTS[k]).length +
    (sort.key !== DEFAULT_SORT.key || sort.dir !== DEFAULT_SORT.dir ? 1 : 0); // a changed table sort counts too

  if (isError) return <div className="p-space-md text-error font-body-md">Could not load dividends.</div>;
  if (!data) return <div className="p-space-lg text-center text-outline font-body-md">{isFetching ? 'Loading every dividend payer…' : 'Loading…'}</div>;

  return (
    <div className="p-space-md space-y-space-sm">
      {/* Quick screens: toggles, any mix */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-label-sm text-label-sm text-outline mr-1">
          Quick screens <span className="text-on-surface-variant">· pick any mix</span>
        </span>
        <ClearButton active={active} onClick={reset} className="order-last ml-auto" />
        {PRESETS.map((p) => {
          const on = presets.includes(p.key);
          const n = presetCounts[p.key];
          return (
            <button
              key={p.key}
              type="button"
              title={p.tip}
              aria-pressed={on}
              onClick={() => togglePreset(p)}
              className={cx(
                'h-8 pl-2 pr-2.5 rounded-full border inline-flex items-center gap-1 font-label-md text-label-md transition-colors',
                on
                  ? p.bad ? 'bg-error/15 border-error/50 text-error font-semibold' : 'bg-secondary/15 border-secondary/50 text-secondary font-semibold'
                  : 'border-outline-variant/40 text-on-surface-variant hover:border-outline',
                !on && n === 0 && 'opacity-40',
              )}
            >
              <Icon name={on ? 'check_circle' : p.icon} className="text-[16px] leading-none" />
              {p.label}
              <span className={cx('font-label-sm text-[11px]', on ? '' : 'text-outline')}>{on ? '' : '→ '}{n.toLocaleString('en-US')}</span>
            </button>
          );
        })}
      </div>

      {/* Yield range + rating */}
      <div className="flex flex-col md:flex-row gap-space-md md:gap-space-lg p-space-sm rounded-lg bg-surface-container-lowest border border-outline-variant/30">
        <YieldRange
          rows={base}
          lo={f.yLo}
          hi={f.yHi}
          onChange={(lo, hi) => {
            setF((o) => ({ ...o, yLo: lo, yHi: hi }));
            setShown(PAGE);
          }}
        />
        <RatingPicker value={f.ratings} counts={ratingCounts} onChange={set('ratings')} />
      </div>

      {/* Other filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="relative">
          <Icon name="search" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[16px] text-outline" />
          <input
            value={f.q}
            onChange={(e) => set('q')(e.target.value)}
            placeholder="Ticker or name"
            className="h-8 w-40 pl-8 pr-2 rounded-full border border-outline-variant/40 bg-surface-container-lowest font-label-md text-label-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
        </div>
        <TypePicker value={f.type} onChange={set('type')} />
        <select
          aria-label="Sector"
          value={f.sector}
          onChange={(e) => set('sector')(e.target.value)}
          className={cx('h-8 pl-2.5 pr-7 rounded-full border bg-surface-container-lowest font-label-md text-label-md focus:outline-none focus:border-primary cursor-pointer', f.sector === 'any' ? 'border-outline-variant/40 text-on-surface-variant' : 'border-primary/50 text-primary font-semibold')}
        >
          <option value="any">Any sector</option>
          {sectors.map(([s, n]) => (
            <option key={s} value={s}>{s === 'ETF' ? 'ETFs (funds)' : s === 'Other' ? 'Sector unknown' : s} ({n.toLocaleString('en-US')})</option>
          ))}
        </select>
        <Select k="cap" label="Market cap" f={f} set={set} />
        <Select k="freq" label="Frequency" f={f} set={set} />
        <Select k="change" label="Change vs a year ago" f={f} set={set} />
        <Select k="ex" label="Ex-date" f={f} set={set} />
      </div>

      <div className="flex flex-wrap items-baseline gap-x-space-sm font-label-md text-label-md text-on-surface-variant">
        <span>
          <b className="text-on-surface">{list.length.toLocaleString('en-US')}</b> of {rows.length.toLocaleString('en-US')} payers match
        </span>
        {presets.length > 1 && (
          <span className="text-outline">· {presets.map((k) => PRESETS.find((p) => p.key === k).label).join(' + ')}</span>
        )}
        {f.yHi < Y_MAX && f.yHi >= 20 && <span className="text-outline">· yields above {f.yHi}% hidden (usually a crashed price or bad data)</span>}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-outline-variant/30">
        <table className="w-full min-w-[1080px] border-collapse">
          <thead className="bg-surface-container">
            <tr>
              {COLS.map((c) => (
                <th
                  key={c.key}
                  title={c.tip}
                  onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? -s.dir : c.first ?? (c.align === 'left' ? 1 : -1) }))}
                  className={cx(
                    'px-space-sm py-2 font-label-sm text-label-sm uppercase tracking-wider cursor-pointer select-none whitespace-nowrap hover:text-on-surface',
                    c.align === 'left' ? 'text-left' : 'text-right',
                    sort.key === c.key ? 'text-primary' : 'text-outline',
                  )}
                >
                  {c.label}
                  {sort.key === c.key && <Icon name={sort.dir > 0 ? 'arrow_upward' : 'arrow_downward'} className="text-[13px] align-[-2px] ml-0.5" />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.slice(0, shown).map((r) => {
              const lv = yieldLevel(r);
              const nxDays = r.nx ? dayDiff(r.nx, today) : null;
              return (
                <tr
                  key={r.t}
                  onClick={() => setFund({ ticker: r.t, name: r.n, kind: r.etf ? 'ETF' : null })}
                  className={cx('border-t border-outline-variant/20 cursor-pointer hover:bg-surface-container-high', fund?.ticker === r.t && 'bg-primary/5')}
                >
                  <td className="px-space-sm py-1.5">
                    <div className="flex items-center gap-space-sm min-w-0">
                      <TickerLogo ticker={r.t} size={28} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{r.t}</span>
                          {(r.etf || r.pf) && (
                            <span className={cx('px-1 rounded ring-1 font-label-sm text-[9px] font-bold cursor-help', TYPES[r.etf ? 'etf' : 'pf'].badge)} title={TYPES[r.etf ? 'etf' : 'pf'].tip}>
                              {r.etf ? 'ETF' : 'PREF / NOTE'}
                            </span>
                          )}
                        </div>
                        <div className="font-label-sm text-label-sm text-on-surface-variant truncate max-w-[220px]">{r.n}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-space-sm py-1.5 font-label-md text-label-md text-on-surface-variant max-w-[200px]">
                    <div className="truncate">{r.etf ? 'Fund' : r.sec === 'Other' ? '—' : r.sec}</div>
                    {r.ind && <div className="truncate font-label-sm text-[11px] text-outline" title={r.ind}>{r.ind}</div>}
                  </td>
                  <td className="px-space-sm py-1.5 text-right font-data-mono-sm text-data-mono-sm text-on-surface">{usd(r.px)}</td>
                  <td className="px-space-sm py-1.5 text-right">
                    <span className={cx('inline-flex items-center gap-0.5 px-1.5 h-6 rounded-full ring-1 font-data-mono-sm text-data-mono-sm font-bold whitespace-nowrap', lv.chip)} title={lv.label}>
                      {lv.icon && <Icon name={lv.icon} className="text-[13px] leading-none" />}
                      {r.y.toFixed(2)}%
                    </span>
                  </td>
                  <td className="px-space-sm py-1.5 text-right font-data-mono-sm text-data-mono-sm text-on-surface">
                    {usd(r.a, 4)}
                    {r.sp && <div className="font-label-sm text-[10px] text-[#f47230] dark:text-[#e76624]" title="Special / extra payments in the last 12 months, not in the yield">+{usd(r.sp, 4)} special</div>}
                  </td>
                  <td className={cx('px-space-sm py-1.5 text-right font-data-mono-sm text-data-mono-sm whitespace-nowrap', r.g == null ? 'text-outline' : isCut(r) ? 'text-error font-semibold' : r.g > 0 ? 'text-secondary' : 'text-on-surface-variant')}>
                    {r.g == null ? '—' : `${r.g > 0 ? '+' : r.g < 0 ? '−' : ''}${Math.abs(r.g).toFixed(1)}%`}
                  </td>
                  <td className="px-space-sm py-1.5 font-label-md text-label-md text-on-surface-variant whitespace-nowrap">{FREQ_SHORT[r.f] ?? `${r.f}× a year`}</td>
                  <td className="px-space-sm py-1.5 text-right whitespace-nowrap">
                    {r.nx ? (
                      <span className="font-label-md text-label-md text-on-surface" title={`Next payment ${usd(r.na, 4)}`}>
                        {shortDate(r.nx)}{' '}
                        <span className={cx('font-label-sm text-[11px]', nxDays <= 7 ? 'text-primary font-semibold' : 'text-outline')}>
                          {nxDays === 0 ? 'today' : `in ${nxDays}d`}
                        </span>
                      </span>
                    ) : (
                      <span className="font-label-sm text-label-sm text-outline" title="The next ex-date is not announced yet">last {shortDate(r.lx)}</span>
                    )}
                  </td>
                  <td className="px-space-sm py-1.5 text-right">{r.r ? <RatingChip rating={r.r} always /> : <span className="text-outline">—</span>}</td>
                  <td className="px-space-sm py-1.5 text-right whitespace-nowrap">
                    <RankCell rk={r.rk} score={r.rks} of={data.rankOf} />
                  </td>
                  <td className="px-space-sm py-1.5 text-right font-data-mono-sm text-data-mono-sm text-on-surface-variant">{bigUsd(r.m)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <div className="p-space-lg text-center font-body-md text-outline">Nothing matches these filters.</div>}
      </div>
      {list.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + PAGE * 2)} className="font-label-md text-label-md text-primary hover:underline">
          Show more ({(list.length - shown).toLocaleString('en-US')} left)
        </button>
      )}

      {fund && <DividendsDrawer fund={fund} onClose={() => setFund(null)} />}
    </div>
  );
}
