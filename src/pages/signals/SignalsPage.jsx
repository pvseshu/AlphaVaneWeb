import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useGetSignalsQuery, useSubmitOrderMutation } from '../../services/api';
import { routeOrder } from '../../services/routeOrder';
import { pushToast } from '../../features/ui/uiSlice';
import { selectWatchlist, toggleWatch } from '../../features/watchlist/watchlistSlice';
import { TEXT } from '../../utils/tones';
import { cx } from '../../utils/cx';
import { downloadCsv } from '../../utils/csv';

const GRID = 'grid grid-cols-[220px_90px_75px_75px_75px_110px_75px_75px_150px_70px_80px_70px_55px_170px_100px_95px_75px_140px] items-center';

const TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'STRONG BUY', label: 'Strong Buy' },
  { key: 'BUY', label: 'Buy' },
  { key: 'HOLD', label: 'Hold' },
  { key: 'SELL', label: 'Sell' },
  { key: 'STRONG SELL', label: 'Strong Sell' },
];

const SIGNAL_CHIP = {
  'STRONG BUY': 'bg-secondary-container/20 text-secondary border border-secondary/40',
  BUY: 'bg-secondary/10 text-secondary border border-secondary/30',
  HOLD: 'bg-surface-container-highest text-on-surface-variant border border-outline-variant',
  SELL: 'bg-error-container/20 text-error border border-error/40',
  'STRONG SELL': 'bg-tertiary-container/20 text-tertiary-container border border-tertiary-container/40',
};

const AVATAR = {
  primary: 'bg-primary/20 text-primary',
  primaryContainer: 'bg-primary-container/20 text-primary-container',
  up: 'bg-secondary/10 text-secondary',
  down: 'bg-error/10 text-error',
  neutral: 'bg-surface-container text-on-surface-variant',
};

const COLUMNS = [
  { key: 'ticker', label: 'Asset / Ticker' },
  { key: 'price', label: 'Price', align: 'text-right' },
  { key: 'd1', label: '1D %', align: 'text-right' },
  { key: 'd5', label: '5D %', align: 'text-right' },
  { key: 'm1', label: '1M %', align: 'text-right' },
  { key: 'rating', label: 'Quant Signal', align: 'text-center' },
  { key: 'stars', label: 'Score', align: 'text-center' },
  { key: 'bull', label: 'Bull / Bear', align: 'text-center' },
  { key: 'regime', label: 'Trend Regime' },
  { key: 'adx', label: 'ADX', align: 'text-right' },
  { key: 'rsi', label: 'RSI (14)', align: 'text-right' },
  { key: 'vol', label: 'Vol/Avg', align: 'text-right' },
  { key: 'age', label: 'Age', align: 'text-center' },
  { key: 'strategy', label: 'Best Strategy Fit' },
  { key: 'ml', label: 'ML 20d Prob', align: 'text-center' },
  { key: 'er', label: 'Next ER', align: 'text-center' },
];

const PAGE_SIZE = 8;
const isBullish = (r) => r.rating.includes('BUY');
const isBearish = (r) => r.rating.includes('SELL');
const fmtPct = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

/* ------------------------------------------------------------------------------- */

function Header({ h, universe, setUniverse, density, setDensity, onExport }) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-sm bg-surface-container-low px-space-md py-space-sm rounded-lg shadow-sm">
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-space-sm flex-wrap">
          <h1 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface">{h.title}</h1>
          <span className="px-space-xs py-0.5 rounded font-data-mono-sm text-data-mono-sm uppercase bg-secondary/10 text-secondary border border-secondary/30">{h.pipeline}</span>
          <span className="px-space-xs py-0.5 rounded font-data-mono-sm text-data-mono-sm text-primary bg-primary/10">{h.model}</span>
        </div>
        <p className="font-body-sm text-body-sm text-outline mt-0.5 truncate">{h.subtitle}</p>
      </div>
      <div className="flex items-center gap-space-md self-start lg:self-center">
        <div className="flex items-center gap-space-xs bg-surface-container px-space-sm py-1 rounded">
          <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
          <span className="font-data-mono-sm text-data-mono-sm text-outline">{h.clock}</span>
          <span className="font-data-mono-sm text-data-mono-sm text-secondary font-medium">{h.freshness}</span>
        </div>
        <div className="relative inline-flex items-center">
          <select
            value={universe}
            onChange={(e) => setUniverse(e.target.value)}
            className="bg-surface-container-high text-on-surface font-label-md text-label-md py-1 pl-space-sm pr-7 rounded focus:outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
          >
            {h.universes.map((u) => <option key={u}>{u}</option>)}
          </select>
          <Icon name="expand_more" className="text-[16px] text-outline absolute right-2 pointer-events-none" />
        </div>
        <div className="flex items-center gap-space-xs">
          <button type="button" onClick={onExport} className="flex items-center gap-1 px-space-sm py-1 bg-surface-container hover:bg-surface-container-high rounded text-on-surface font-label-md text-label-md transition-colors" title="Export current filtered grid">
            <Icon name="download" className="text-[15px] text-primary" />
            <span>Export CSV</span>
          </button>
          <button type="button" className="flex items-center gap-1 px-space-sm py-1 bg-surface-container hover:bg-surface-container-high rounded text-on-surface font-label-md text-label-md transition-colors" title="Customize active columns">
            <Icon name="view_column" className="text-[15px] text-outline" />
            <span className="font-data-mono-sm text-data-mono-sm">{h.columns}</span>
          </button>
          <div className="flex items-center bg-surface-container rounded p-0.5">
            {['Compact', 'Relaxed'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                className={cx('px-space-xs py-0.5 rounded font-label-sm text-label-sm', density === d ? 'bg-primary-container text-on-primary-container font-semibold' : 'text-outline hover:text-on-surface')}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function RatingTabs({ counts, active, onChange }) {
  return (
    <div className="flex items-center justify-between border-b border-surface-container-highest pb-space-xs overflow-x-auto">
      <div className="flex items-center gap-space-xs min-w-max">
        {TABS.map((t) => {
          const isActive = t.key === active;
          const activeColor = isBearish({ rating: t.key }) ? 'bg-error/15 text-error' : t.key === 'HOLD' || t.key === 'ALL' ? 'bg-surface-container-high text-on-surface' : 'bg-secondary/15 text-secondary';
          const activeBadge = isBearish({ rating: t.key }) ? 'bg-error text-surface-container-lowest' : t.key === 'HOLD' || t.key === 'ALL' ? 'bg-on-surface-variant text-surface-container-lowest' : 'bg-secondary text-surface-container-lowest';
          const idleBadge = t.key === 'STRONG SELL' ? 'bg-error/20 text-error' : t.key === 'BUY' ? 'bg-surface-container text-on-surface-variant' : 'bg-surface-container text-outline';
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onChange(t.key)}
              className={cx(
                'px-space-md py-1 rounded font-label-md text-label-md flex items-center gap-1.5 transition-colors',
                isActive ? cx(activeColor, 'font-semibold shadow-sm') : cx(t.key === 'BUY' ? 'text-on-surface-variant' : 'text-outline', 'hover:text-on-surface'),
              )}
            >
              {isActive && <span className={cx('w-1.5 h-1.5 rounded-full', isBearish({ rating: t.key }) ? 'bg-error' : 'bg-secondary')} />}
              <span>{t.label}</span>
              <span className={cx('font-data-mono-sm text-data-mono-sm px-1.5 py-[0.05rem] rounded', isActive ? cx(activeBadge, 'font-bold') : idleBadge)}>{counts[t.key]}</span>
            </button>
          );
        })}
      </div>
      <div className="hidden md:flex items-center gap-space-sm text-outline font-data-mono-sm text-data-mono-sm">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-sm bg-secondary" /> Bull Momentum
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-sm bg-tertiary-container" /> Risk Overextension
        </span>
      </div>
    </div>
  );
}

function AuditBanner({ a, label }) {
  return (
    <div className="bg-gradient-to-r from-surface-container-low via-surface-container to-surface-container-low p-space-md rounded-lg flex flex-col xl:flex-row xl:items-center justify-between gap-space-md shadow-md">
      <div className="flex items-start gap-space-sm">
        <div className="p-1.5 rounded bg-secondary/15 text-secondary mt-0.5">
          <Icon name="verified" className="text-[20px]" />
        </div>
        <div>
          <div className="flex items-center gap-space-sm flex-wrap">
            <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-secondary">{a.title}</span>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">{a.scope}</span>
          </div>
          <p className="font-body-md text-body-md text-on-surface font-medium mt-0.5">
            {label} signals averaged <span className={cx('font-semibold font-data-mono-md text-data-mono-md', a.avg.startsWith('-') ? 'text-error' : 'text-secondary')}>{a.avg}</span> over 20-day holding horizon with a{' '}
            <span className="text-secondary font-semibold font-data-mono-md text-data-mono-md">{a.hitRate}</span> across {a.executions} historical executions · Sharpe{' '}
            <span className="text-primary font-semibold font-data-mono-md text-data-mono-md">{a.sharpe}</span>
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-xs shrink-0 font-data-mono-sm text-data-mono-sm">
        {a.stats.map((s) => (
          <div key={s.label} className="bg-surface-container-lowest/80 px-space-sm py-1.5 rounded flex flex-col">
            <span className="text-outline text-[12px] uppercase">{s.label}</span>
            <span className={cx('font-bold text-data-mono-md', TEXT[s.tone])}>{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FilterBar({ filters, query, setQuery, noEr, setNoEr, constraints, removeConstraint, clearAll, shown, total, watchCount }) {
  return (
    <div className="flex flex-col space-y-space-xs bg-surface-container-lowest p-space-sm rounded-lg">
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <div className="flex items-center bg-surface-container-low px-space-sm py-1 rounded w-full sm:w-80 focus-within:bg-surface-container-high transition-colors">
          <Icon name="filter_list" className="text-outline text-[17px] mr-1.5" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
            className="bg-transparent text-on-surface font-label-md text-label-md placeholder-outline focus:outline-none w-full"
            placeholder="Filter ticker, indicator, regime... (/)"
            type="text"
          />
          <kbd className="font-data-mono-sm text-data-mono-sm bg-surface-container px-1 rounded text-outline">ESC</kbd>
        </div>
        <div className="flex flex-wrap items-center gap-space-xs">
          {filters.map((f) => (
            <button key={f.label} type="button" className="flex items-center gap-1 bg-surface-container-low hover:bg-surface-container px-space-sm py-1 rounded text-on-surface font-label-sm text-label-sm transition-colors">
              <span className="text-outline">{f.label}</span>
              <span className={cx(f.accent === 'primary' && 'text-primary font-semibold', f.accent === 'up' && 'text-secondary')}>{f.value}</span>
              <Icon name="arrow_drop_down" className="text-[14px] text-outline" />
            </button>
          ))}
          <label className="flex items-center gap-1.5 bg-surface-container-low hover:bg-surface-container px-space-sm py-1 rounded cursor-pointer transition-colors">
            <input checked={noEr} onChange={(e) => setNoEr(e.target.checked)} className="w-3.5 h-3.5 rounded bg-surface-container border-0 accent-secondary focus:ring-0" type="checkbox" />
            <span className="font-label-sm text-label-sm text-on-surface select-none">No ER ≤5d</span>
          </label>
        </div>
        <div className="flex items-center gap-space-sm ml-auto font-data-mono-sm text-data-mono-sm text-outline">
          <span className="text-on-surface font-medium">{shown} / {total} rows</span>
          <span className="w-1 h-1 rounded-full bg-outline" />
          <span className="text-primary font-medium">{watchCount} watched</span>
        </div>
      </div>
      <div className="flex items-center gap-space-xs flex-wrap pt-1">
        <span className="font-label-sm text-label-sm text-outline">ACTIVE CONSTRAINTS:</span>
        {constraints.map((c) => (
          <span key={c} className="inline-flex items-center gap-1 bg-surface-container px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm text-on-surface">
            {c}
            <button type="button" onClick={() => removeConstraint(c)} className="hover:text-error ml-1 leading-none text-[13px]">×</button>
          </span>
        ))}
        {constraints.length === 0 && <span className="font-data-mono-sm text-data-mono-sm text-outline">None</span>}
        <button type="button" onClick={clearAll} className="font-label-sm text-label-sm text-primary hover:underline ml-space-xs">Clear all filters</button>
      </div>
    </div>
  );
}

function EvidenceMatrix({ row, catalog }) {
  // Rows without a bespoke evidence payload derive their matrix from the criteria catalog.
  const ev = row.evidence ?? {
    regime: `Regime: ${row.regime} · Signal Age ${row.age}`,
    bull: catalog.bull.slice(0, row.bull),
    bullPending: catalog.bull.slice(row.bull).map((c) => `${c} Pending`),
    bear: catalog.bear.slice(0, row.bear),
    bearClean: catalog.bear.slice(row.bear).map((c) => `${c} (Clean)`),
  };
  const total = row.bull + row.bear;
  const pctBull = ((row.bull / 14) * 100).toFixed(1);
  return (
    <div className="p-space-md bg-surface-container-lowest m-space-xs rounded-lg shadow-inner">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-space-xs gap-space-xs">
        <div className="flex items-center gap-space-sm flex-wrap">
          <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-secondary flex items-center gap-1">
            <Icon name="grid_view" className="text-[16px]" /> Technical &amp; Quant Evidence Matrix · {row.ticker}
          </span>
          <span className="font-data-mono-sm text-data-mono-sm text-secondary bg-secondary/10 px-1.5 py-0.5 rounded font-semibold">{row.bull} Bull Fired</span>
          <span className="font-data-mono-sm text-data-mono-sm text-error bg-error/10 px-1.5 py-0.5 rounded font-semibold">{row.bear} Bear Fired</span>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">{ev.regime}</span>
        </div>
        <Link className="font-label-sm text-label-sm text-primary hover:underline flex items-center gap-1 self-start" to={`/stock/${row.ticker}`}>
          <span>Open full analysis in Stock Detail (/stock/{row.ticker})</span>
          <Icon name="arrow_forward" className="text-[14px]" />
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md pt-space-xs">
        <div className="flex flex-col space-y-space-xs bg-surface-container-low/60 p-space-sm rounded">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm font-semibold text-secondary uppercase tracking-wider">Bullish Criteria ({row.bull}/14 Triggered)</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{total ? pctBull : 0}% Positive Confluence</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {ev.bull.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary/15 text-secondary font-data-mono-sm text-data-mono-sm font-medium">✓ {c}</span>
            ))}
            {ev.bullPending.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-container text-outline font-data-mono-sm text-data-mono-sm line-through">{c}</span>
            ))}
          </div>
        </div>
        <div className="flex flex-col space-y-space-xs bg-surface-container-low/60 p-space-sm rounded">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm font-semibold text-tertiary-container uppercase tracking-wider">Bearish Warnings ({row.bear}/14 Active)</span>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">Exhaustion Monitoring</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {ev.bear.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-tertiary-container/20 text-tertiary-container font-data-mono-sm text-data-mono-sm font-bold">! {c}</span>
            ))}
            {ev.bearClean.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-container text-outline font-data-mono-sm text-data-mono-sm">{c}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SignalRow({ row, expanded, onToggle, relaxed, watched, onAction }) {
  const up = (v) => (v >= 0 ? 'text-secondary' : 'text-error');
  const bullPct = ((row.bull / (row.bull + row.bear)) * 100).toFixed(1);
  const rsiTone = row.rsi >= 70 ? 'text-tertiary' : row.rsi <= 30 ? 'text-secondary' : 'text-on-surface';
  const trendUp = row.d1 >= 0 && !isBearish(row);
  const content = (
    <div className={cx(GRID, relaxed ? 'py-3' : 'py-2', 'px-space-sm font-data-mono-sm text-data-mono-sm', !expanded && 'hover:bg-surface-container-high/40 transition-colors')}>
      <div className="flex items-center gap-space-xs overflow-hidden pr-2">
        <button type="button" onClick={onToggle} className={cx('p-0.5 rounded focus:outline-none', expanded ? 'text-primary hover:text-primary-container' : 'text-outline hover:text-on-surface')} title={expanded ? 'Collapse technical matrix' : 'Expand technical matrix'}>
          <Icon name={expanded ? 'expand_less' : 'expand_more'} className="text-[16px]" />
        </button>
        <div className={cx('w-6 h-6 rounded flex items-center justify-center font-bold text-[12px] shrink-0', AVATAR[row.avatar])}>{row.ticker.slice(0, 2)}</div>
        <Link to={`/stock/${row.ticker}`} className="flex flex-col min-w-0 group">
          <div className="flex items-center gap-1">
            <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface group-hover:text-primary">{row.ticker}</span>
            <span className={cx('w-1.5 h-1.5 rounded-full', isBearish(row) ? 'bg-error' : row.rating === 'HOLD' ? 'bg-outline' : 'bg-secondary')} />
          </div>
          <span className="font-body-sm text-body-sm text-outline truncate">{row.name}</span>
        </Link>
      </div>
      <div className="text-right font-medium text-on-surface">${row.price.toFixed(2)}</div>
      <div className={cx('text-right font-bold', up(row.d1))}>{row.d1 >= 0 ? '▲' : '▼'} {fmtPct(row.d1)}</div>
      <div className={cx('text-right', up(row.d5))}>{fmtPct(row.d5)}</div>
      <div className={cx('text-right', up(row.m1))}>{fmtPct(row.m1)}</div>
      <div className="flex justify-center">
        <span className={cx('px-2 py-0.5 rounded text-[12px] font-bold uppercase tracking-wider', SIGNAL_CHIP[row.rating])}>{row.rating}</span>
      </div>
      <div className={cx('text-center tracking-widest', isBullish(row) ? 'text-secondary' : isBearish(row) ? 'text-error' : 'text-outline')}>{stars(row.stars)}</div>
      <div className="flex flex-col items-center justify-center px-1">
        <span className="font-bold text-on-surface text-[13px]">{row.bull} / {row.bear}</span>
        <div className="w-full h-1 bg-tertiary-container rounded-full overflow-hidden flex mt-0.5">
          <div className="bg-secondary h-full" style={{ width: `${bullPct}%` }} />
        </div>
      </div>
      <div className="font-body-sm text-body-sm text-on-surface truncate pr-1">{row.regime}</div>
      <div className={cx('text-right font-medium', row.adx >= 35 ? (isBearish(row) ? 'text-error' : 'text-secondary') : 'text-on-surface')}>{row.adx.toFixed(1)}</div>
      <div className={cx('text-right font-medium', rsiTone)}>
        {row.rsi.toFixed(1)}
        {(row.rsi >= 70 || row.rsi <= 30) && <span className="text-[11px] uppercase text-outline"> {row.rsi >= 70 ? 'OB' : 'OS'}</span>}
      </div>
      <div className={cx('text-right', row.vol >= 2 ? 'text-secondary font-bold' : 'text-on-surface')}>{row.vol.toFixed(1)}x</div>
      <div className="text-center text-outline">{row.age}</div>
      <div className="truncate text-primary font-medium pr-1">
        {row.strategy} <span className="text-secondary text-[12px]">{row.strategyRet}</span>
      </div>
      <div className="flex flex-col justify-center px-1">
        <div className="flex items-center justify-between text-[12px] leading-tight">
          <span className="text-secondary">{row.ml[0]}%</span>
          <span className="text-outline">{row.ml[1]}%</span>
          <span className="text-error">{row.ml[2]}%</span>
        </div>
        <div className="w-full h-1.5 bg-surface-container-high rounded flex overflow-hidden mt-0.5">
          <div className="bg-secondary h-full" style={{ width: `${row.ml[0]}%` }} />
          <div className="bg-surface-bright h-full" style={{ width: `${row.ml[1]}%` }} />
          <div className="bg-error h-full" style={{ width: `${row.ml[2]}%` }} />
        </div>
      </div>
      <div className="text-center text-outline text-[12px]">{row.er}</div>
      <div className="flex items-center justify-center">
        <svg className={cx('w-16 h-4', trendUp ? 'stroke-secondary' : 'stroke-error')} fill="none" viewBox="0 0 60 16">
          <path d={row.spark} strokeLinecap="round" strokeWidth="1.5" />
        </svg>
      </div>
      <div className="flex items-center justify-end gap-1 pr-1">
        <button type="button" onClick={() => onAction('lab', row)} className="p-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors" title="Launch in Strategy Lab">
          <Icon name="biotech" className="text-[15px]" />
        </button>
        <button type="button" onClick={() => onAction('order', row)} className="p-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-secondary transition-colors" title="Execute Paper Order">
          <Icon name="smart_toy" className="text-[15px]" />
        </button>
        <button type="button" onClick={() => onAction('alert', row)} className="p-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors" title="Create Alert">
          <Icon name="add_alert" className="text-[15px]" />
        </button>
        <button type="button" onClick={() => onAction('watch', row)} className={cx('p-1 rounded bg-surface-container hover:bg-surface-container-high transition-colors', watched ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface')} title={watched ? 'Remove from Watchlist' : 'Add to Watchlist'}>
          <Icon name={watched ? 'bookmark_added' : 'bookmark_add'} className="text-[15px]" fill={watched} />
        </button>
      </div>
    </div>
  );
  return content;
}

function SignalsView({ d }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const watchlist = useSelector(selectWatchlist);
  const [submitOrder] = useSubmitOrderMutation();

  const tab = TABS.some((t) => t.key === params.get('rating')) ? params.get('rating') : 'STRONG BUY';
  const [universe, setUniverse] = useState(d.header.universes[0]);
  const [density, setDensity] = useState('Compact');
  const [query, setQuery] = useState('');
  const [noEr, setNoEr] = useState(true);
  const [constraints, setConstraints] = useState(d.constraints);
  const [expanded, setExpanded] = useState(new Set(['NVDA']));
  const [sort, setSort] = useState({ key: 'ticker', dir: 'none' });
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = d.rows.filter((r) => tab === 'ALL' || r.rating === tab);
    if (q) list = list.filter((r) => [r.ticker, r.name, r.regime, r.strategy].some((s) => s.toLowerCase().includes(q)));
    if (sort.dir !== 'none') {
      const val = (r) => (sort.key === 'ml' ? r.ml[0] : r[sort.key]);
      list = [...list].sort((a, b) => {
        const A = val(a);
        const B = val(b);
        const cmp = typeof A === 'number' ? A - B : String(A).localeCompare(String(B));
        return sort.dir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [d.rows, tab, query, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const summary = d.summary[tab];

  const setTab = (key) => {
    setPage(1);
    setParams(key === 'STRONG BUY' ? {} : { rating: key });
  };
  const toggleRow = (t) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(t)) n.delete(t);
      else n.add(t);
      return n;
    });
  const cycleSort = (key) =>
    setSort((s) => ({ key, dir: s.key !== key ? 'desc' : s.dir === 'desc' ? 'asc' : s.dir === 'asc' ? 'none' : 'desc' }));

  const onAction = async (action, row) => {
    if (action === 'lab') navigate(`/strategy-lab?ticker=${row.ticker}`);
    if (action === 'watch') {
      dispatch(toggleWatch(row.ticker));
      dispatch(pushToast(`${row.ticker} ${watchlist.includes(row.ticker) ? 'removed from' : 'added to'} watchlist`));
    }
    if (action === 'alert') dispatch(pushToast(`Alert armed: ${row.ticker} signal change → webhook dispatcher`));
    if (action === 'order') {
      const side = isBearish(row) ? 'SELL' : 'BUY';
      await routeOrder(submitOrder, { ticker: row.ticker, side, qty: 100, type: 'MKT', mode: 'paper' }, dispatch, `Paper order routed: ${side} 100 ${row.ticker} @ MKT`, side === 'BUY' ? 'up' : 'down');
    }
  };

  const exportCsv = () =>
    downloadCsv(
      `signals-${tab.toLowerCase().replace(' ', '-')}.csv`,
      ['Ticker', 'Name', 'Price', '1D%', '5D%', '1M%', 'Signal', 'Stars', 'Bull', 'Bear', 'Regime', 'ADX', 'RSI', 'Vol/Avg', 'Age', 'Strategy', 'ML Up%', 'Next ER'],
      rows.map((r) => [r.ticker, r.name, r.price, r.d1, r.d5, r.m1, r.rating, r.stars, r.bull, r.bear, r.regime, r.adx, r.rsi, r.vol, r.age, r.strategy, r.ml[0], r.er]),
    );

  return (
    <div className="flex flex-col w-full space-y-space-md text-on-surface">
      <Header h={d.header} universe={universe} setUniverse={setUniverse} density={density} setDensity={setDensity} onExport={exportCsv} />
      <RatingTabs counts={d.ratingCounts} active={tab} onChange={setTab} />
      {d.audit[tab] && <AuditBanner a={d.audit[tab]} label={TABS.find((t) => t.key === tab).label} />}
      <FilterBar
        filters={d.filters}
        query={query}
        setQuery={(v) => { setQuery(v); setPage(1); }}
        noEr={noEr}
        setNoEr={setNoEr}
        constraints={constraints}
        removeConstraint={(c) => setConstraints((cs) => cs.filter((x) => x !== c))}
        clearAll={() => { setConstraints([]); setQuery(''); setNoEr(false); }}
        shown={rows.length}
        total={d.ratingCounts.ALL}
        watchCount={watchlist.length}
      />
      <div className="w-full overflow-x-auto bg-surface-container-lowest rounded-lg shadow-sm">
        <div className="min-w-[1360px] flex flex-col text-left">
          <div className={cx(GRID, 'bg-surface-container-low text-outline font-label-sm text-label-sm uppercase tracking-wider py-2 px-space-sm sticky top-0 z-20')}>
            {COLUMNS.map((c) => (
              <div key={c.key} onClick={() => cycleSort(c.key)} className={cx('cursor-pointer hover:text-on-surface select-none', c.align, c.key === 'ticker' && 'flex items-center gap-1')}>
                <span>{c.key === 'ml' && d.header.mlLabel ? d.header.mlLabel : c.label}</span>
                {sort.key === c.key && sort.dir !== 'none' && <Icon name={sort.dir === 'desc' ? 'arrow_downward' : 'arrow_upward'} className="text-[13px] align-middle" />}
                {c.key === 'ticker' && sort.dir === 'none' && <Icon name="arrow_downward" className="text-[13px]" />}
              </div>
            ))}
            <div className="text-center">Trend 30d</div>
            <div className="text-right pr-2">Quick Actions</div>
          </div>
          {visible.map((row) =>
            expanded.has(row.ticker) ? (
              <div key={row.ticker} className="flex flex-col bg-surface-container/60 hover:bg-surface-container transition-colors">
                <SignalRow row={row} expanded relaxed={density === 'Relaxed'} watched={watchlist.includes(row.ticker)} onToggle={() => toggleRow(row.ticker)} onAction={onAction} />
                <EvidenceMatrix row={row} catalog={d.criteriaCatalog} />
              </div>
            ) : (
              <SignalRow key={row.ticker} row={row} relaxed={density === 'Relaxed'} watched={watchlist.includes(row.ticker)} onToggle={() => toggleRow(row.ticker)} onAction={onAction} />
            ),
          )}
          {visible.length === 0 && (
            <div className="py-space-xl text-center font-data-mono-sm text-data-mono-sm text-outline">No signals match the active constraints.</div>
          )}
        </div>
      </div>
      <div className="bg-surface-container-low px-space-md py-space-sm rounded-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-space-sm shadow-sm font-data-mono-sm text-data-mono-sm">
        <div className="flex items-center gap-space-sm flex-wrap text-outline">
          <span className="text-primary font-bold tracking-wider uppercase">{summary.label}</span>
          <span className={cx('font-bold', summary.d1.includes('-') ? 'text-error' : 'text-secondary')}>{summary.d1}</span>
          <span>·</span>
          <span className={cx('font-bold', summary.d5.includes('-') ? 'text-error' : 'text-secondary')}>{summary.d5}</span>
          <span>·</span>
          <span>Avg RSI <span className="text-on-surface font-semibold">{summary.rsi}</span></span>
          <span>·</span>
          <span>Median Hit Rate <span className="text-secondary font-semibold">{summary.hitRate}</span></span>
          <span>·</span>
          <span>Aggregate Market Cap <span className="text-on-surface font-semibold">{summary.cap}</span></span>
        </div>
        <div className="flex items-center gap-space-sm self-end md:self-auto">
          <span className="text-outline">Page {current} of {pages}</span>
          <div className="flex items-center gap-1">
            <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className="p-1 rounded bg-surface-container text-outline hover:text-on-surface transition-colors disabled:opacity-40">
              <Icon name="chevron_left" className="text-[16px]" />
            </button>
            {Array.from({ length: Math.min(pages, 3) }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={cx('px-2 py-0.5 rounded text-data-mono-sm', p === current ? 'bg-primary-container text-on-primary-container font-bold' : 'bg-surface-container text-outline hover:text-on-surface')}
              >
                {p}
              </button>
            ))}
            <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className="p-1 rounded bg-surface-container text-outline hover:text-on-surface transition-colors disabled:opacity-40">
              <Icon name="chevron_right" className="text-[16px]" />
            </button>
          </div>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-between text-outline font-data-mono-sm text-data-mono-sm pt-space-xs px-space-xs gap-space-xs">
        <div className="flex items-center gap-space-xs flex-wrap">
          <span className="text-primary font-medium">AlphaVane Terminal v4.2</span>
          <span>·</span>
          <span>Prepared by Seshu</span>
          <span>·</span>
          <span>Strictly non-discretionary algorithmic ranking</span>
          <span>·</span>
          <span>Hypothetical backtest results</span>
        </div>
        <div className="flex items-center gap-space-sm">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
            FEED SYNCED: NASDAQ/CTA TAPE A
          </span>
          <span className="text-on-surface-variant font-bold">CORE ENGINE: v9.4-PROD</span>
        </div>
      </div>
    </div>
  );
}

export default function SignalsPage() {
  const query = useGetSignalsQuery();
  return <QueryState query={query}>{(d) => <SignalsView d={d} />}</QueryState>;
}
