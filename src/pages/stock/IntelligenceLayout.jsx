import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import TickerLogo from '../../components/common/TickerLogo';
import CandleChart from './CandleChart';
import SignalDayCard from './SignalDayCard';
import SignalOutcomes from './SignalOutcomes';
import SignalLab from './SignalLab';
import LevelsBacktestModal from './LevelsBacktestModal';
import SmartMoneyPanel from './SmartMoneyPanel';
import { YieldChip } from '../home/DividendsBlock';
import { IS_DEMO } from '../../services/dataMode';
import { useGetStockStrategyFitQuery } from '../../services/api';
import { pushToast } from '../../features/ui/uiSlice';
import { selectIsWatched, toggleWatch } from '../../features/watchlist/watchlistSlice';
import { TEXT } from '../../utils/tones';
import { cx } from '../../utils/cx';

const BULL = '#45fda3';
const BEAR = '#ff5261';
const VOL = {
  down20: 'bg-tertiary-container/20', down30: 'bg-tertiary-container/30', down40: 'bg-tertiary-container/40',
  up40: 'bg-secondary/40', up50: 'bg-secondary/50', up60: 'bg-secondary/60', up70: 'bg-secondary/70',
  up80: 'bg-secondary/80', up90: 'bg-secondary/90', upFull: 'bg-secondary shadow-[0_0_6px_currentColor]',
  primary70: 'bg-primary/70', primary90: 'bg-primary/90',
};
// Signal history codes from the API -> [short label, full name, cell classes]
const HISTORY = {
  S: ['SB', 'Strong Buy', 'bg-secondary text-on-secondary font-bold'],
  C: ['SB', 'Strong Buy', 'bg-secondary text-on-secondary font-bold'],
  B: ['B', 'Buy', 'bg-secondary/35 text-secondary font-semibold'],
  H: ['H', 'Hold', 'bg-caution/25 text-caution'],
  X: ['S', 'Sell', 'bg-tertiary-container/40 text-tertiary-container font-semibold'],
  Z: ['SS', 'Strong Sell', 'bg-tertiary-container text-white font-bold'],
};
const HISTORY_LEGEND = ['S', 'B', 'H', 'X', 'Z'];
const VERDICT = {
  best: 'bg-secondary/15 text-secondary font-bold',
  good: 'bg-secondary/15 text-secondary font-medium',
  neutral: 'bg-surface-container-high text-on-surface-variant font-medium',
  warn: 'bg-caution/15 text-caution font-medium',
  avoid: 'bg-tertiary-container/20 text-tertiary font-bold',
};
const STAR_TONE = (n) => (n >= 4 ? 'text-secondary' : n === 3 ? 'text-caution' : 'text-tertiary');
const RING = 'M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831';
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

function Header({ s }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const watched = useSelector(selectIsWatched(s.ticker));
  const ghost = 'px-space-sm py-1 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded flex items-center gap-1 transition-colors';
  return (
    <header className="bg-surface-container-low rounded-lg p-space-md mb-gutter shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-md min-w-0">
          <TickerLogo key={s.ticker} ticker={s.ticker} size={48} />
          <div className="flex flex-col">
            <div className="flex items-baseline gap-space-sm">
              <span className="font-headline-lg text-headline-lg tracking-tight font-bold text-on-surface">{s.ticker}</span>
              <span className="font-body-md text-body-md text-on-surface-variant font-medium">{s.name}</span>
              <span className="inline-flex items-center px-space-xs py-0.5 rounded bg-surface-container font-label-sm text-label-sm text-outline">{s.exchange}</span>
            </div>
            <div className="flex items-center gap-space-sm mt-0.5">
              <span className="font-label-sm text-label-sm text-on-surface-variant">{s.sector}</span>
              <span className="text-outline text-label-sm">|</span>
              <span className="flex items-center gap-1 font-label-sm text-label-sm text-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" /> {s.regime}
              </span>
              <span className="text-outline text-label-sm">·</span>
              <span className="font-data-mono-sm text-data-mono-sm text-outline">{s.sync}</span>
              {!IS_DEMO && <YieldChip ticker={s.ticker} name={s.name} />}
            </div>
          </div>
          <div className="flex items-center gap-space-sm pl-space-md">
            <div className="flex flex-col bg-surface-container px-space-sm py-1 rounded">
              <div className="flex items-center gap-1">
                <span className="px-space-xs py-0.5 rounded bg-secondary-container/20 text-secondary font-data-mono-sm text-data-mono-sm font-bold uppercase tracking-wider">{s.rating}</span>
                <div className="flex items-center text-secondary">
                  {Array.from({ length: s.stars }, (_, i) => <Icon key={i} name="star" fill className="text-[14px]" />)}
                </div>
              </div>
              <span className="font-data-mono-sm text-data-mono-sm text-outline">{s.alpha}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-space-lg">
          <div className="flex flex-col text-right">
            <div className="flex items-baseline gap-space-xs justify-end">
              <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface text-2xl tracking-tight">${s.quote.price.toFixed(2)}</span>
              <span className={cx('font-data-mono-md text-data-mono-md font-semibold flex items-center', s.quote.up ? 'text-secondary' : 'text-error')}>
                {s.quote.up ? '▲' : '▼'} {s.quote.changePct} <span className="font-normal text-on-surface-variant ml-1">{s.quote.change}</span>
              </span>
            </div>
            <div className="flex items-center justify-end gap-space-sm mt-0.5">
              <span className="font-data-mono-sm text-data-mono-sm text-outline">MCap <strong className="text-on-surface font-semibold">{s.quote.mcap}</strong></span>
              <span className="text-outline text-label-sm">·</span>
              <span className="font-data-mono-sm text-data-mono-sm text-outline">Vol <strong className="text-on-surface font-semibold">{s.quote.volume}</strong></span>
            </div>
          </div>
          <div className="hidden xl:flex flex-col w-48 bg-surface-container p-space-xs rounded">
            <div className="flex justify-between font-data-mono-sm text-data-mono-sm text-outline">
              <span>52W: {s.range52w.low}</span>
              <span className="text-on-surface">{s.range52w.high}</span>
            </div>
            <div className="relative w-full h-1.5 bg-surface-container-high rounded-full my-1 overflow-hidden">
              <div className="absolute left-0 top-0 h-full bg-primary/40 rounded-full" style={{ width: `${s.range52w.position}%` }} />
              <div className="absolute top-0 w-1.5 h-full bg-secondary rounded-full shadow-[0_0_8px_currentColor]" style={{ right: `${100 - s.range52w.position}%` }} />
            </div>
            <div className="flex justify-between font-label-sm text-label-sm text-on-surface-variant">
              <span>Low</span>
              <span className="text-secondary font-medium font-data-mono-sm text-data-mono-sm">{s.range52w.toHigh}</span>
            </div>
          </div>
          <div className="flex items-center gap-space-xs">
            <button className={cx(ghost, watched && '!text-primary')} title="Add to Watchlist" type="button" onClick={() => dispatch(toggleWatch(s.ticker))}>
              <Icon name="star" fill={watched} className="text-[16px]" />
              <span>{watched ? 'Watching' : 'Watch'}</span>
            </button>
            <button className={ghost} title="Create Volatility/Price Alert" type="button" onClick={() => dispatch(pushToast(`Volatility alert armed for ${s.ticker}`))}>
              <Icon name="add_alert" className="text-[16px]" />
              <span>Alert</span>
            </button>
            <button className={ghost} title="Open in Strategy Lab" type="button" onClick={() => navigate(`/strategy-lab?ticker=${s.ticker}`)}>
              <Icon name="science" className="text-[16px]" />
              <span>Lab</span>
            </button>
            <button className="px-space-md py-1 bg-secondary-container hover:bg-secondary text-on-secondary font-label-md text-label-md font-bold rounded flex items-center gap-1 transition-colors shadow-sm" type="button" onClick={() => navigate('/auto-trade')}>
              <Icon name="smart_toy" className="text-[16px]" />
              <span>{s.autoTrade.label}</span>
              {s.autoTrade.active && <span className="w-1.5 h-1.5 rounded-full bg-on-secondary animate-pulse ml-0.5" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

function LiveChart({ c }) {
  const [tf, setTf] = useState(c.defaultTimeframe);
  const [studies, setStudies] = useState(() => Object.fromEntries(c.studies.map((st) => [st.key, st.on])));
  const [lx, lt, lb, ly, lh] = c.lastCandle;
  const interactive = Array.isArray(c.series) && c.series.length > 1;
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-space-sm mb-space-sm pb-space-xs border-b border-surface-container-high/40">
        <div className="flex items-center gap-space-xs">
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">{c.title}</span>
          <div className="px-space-xs py-0.5 rounded bg-secondary/15 text-secondary font-data-mono-sm text-data-mono-sm flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary" /> {c.regime}
          </div>
        </div>
        {!interactive && <div className="flex items-center bg-surface-container rounded p-0.5">
          {c.timeframes.map((t) => (
            <button key={t} type="button" onClick={() => setTf(t)} className={cx('px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm', t === tf ? 'bg-surface-container-high text-primary font-bold shadow-sm' : 'text-on-surface-variant hover:text-on-surface transition-colors')}>
              {t}
            </button>
          ))}
        </div>}
        <div className="flex items-center gap-1 font-label-sm text-label-sm">
          {c.studies.map((st) => {
            const on = studies[st.key];
            const onCls = st.tone === 'up' ? 'bg-secondary/15 text-secondary' : 'bg-primary/20 text-primary hover:bg-primary/30';
            return (
              <button key={st.key} type="button" onClick={() => setStudies((x) => ({ ...x, [st.key]: !x[st.key] }))} className={cx('px-1.5 py-0.5 rounded font-data-mono-sm text-data-mono-sm cursor-pointer transition-colors', on ? onCls : 'bg-surface-container text-on-surface-variant hover:text-on-surface')}>
                {st.label}{on ? ' ✓' : ''}
              </button>
            );
          })}
        </div>
      </div>
      {interactive ? (
        <CandleChart series={c.series} ranges={c.ranges} defaultRange={c.defaultRange} studies={studies} />
      ) : (
      <div className="relative w-full h-[320px] bg-surface-container-lowest rounded overflow-hidden flex flex-col justify-between p-space-sm">
        <div className="absolute top-2 left-3 z-10 flex items-center gap-space-md font-data-mono-sm text-data-mono-sm">
          <div className="flex items-center gap-space-xs text-on-surface-variant">
            <span>O: <span className="text-on-surface font-semibold">{c.ohlc.o}</span></span>
            <span>H: <span className="text-on-surface font-semibold">{c.ohlc.h}</span></span>
            <span>L: <span className="text-on-surface font-semibold">{c.ohlc.l}</span></span>
            <span>C: <span className="text-secondary font-semibold">{c.ohlc.c}</span></span>
          </div>
          <div className="flex items-center gap-2 text-outline">
            <span className="text-primary font-medium">EMA9: {c.legend.ema9}</span>
            <span className="text-secondary font-medium">EMA21: {c.legend.ema21}</span>
            <span className="text-caution font-medium">VWAP: {c.legend.vwap}</span>
          </div>
        </div>
        <svg className="w-full h-[230px] overflow-visible" preserveAspectRatio="none" viewBox="0 0 800 230">
          {[40, 95, 150, 205].map((y) => <line key={y} stroke="#16202d" strokeDasharray="3,3" strokeWidth="1" x1="0" x2="800" y1={y} y2={y} />)}
          {studies.bb && (
            <>
              <path d={c.paths.bbUpper} fill="none" stroke="#8c909f" strokeDasharray="4,3" strokeWidth="1" />
              <path d={c.paths.bbLower} fill="none" stroke="#8c909f" strokeDasharray="4,3" strokeWidth="1" />
            </>
          )}
          {studies.supertrend && <path d={c.paths.supertrend} fill="none" stroke="#00e08a" strokeOpacity="0.6" strokeWidth="1.5" />}
          {studies.ema && <path d={c.paths.ema9} fill="none" stroke="#aec6ff" strokeWidth="1.8" />}
          {studies.ema && <path d={c.paths.ema21} fill="none" stroke="#45fda3" strokeDasharray="2,2" strokeWidth="1.5" />}
          {studies.vwap && <path d={c.paths.vwap} fill="none" stroke="#f6c343" strokeWidth="1.2" />}
          {c.candles.map(([x, top, bottom, y, h, up]) => (
            <g key={x}>
              <line stroke={up ? BULL : BEAR} strokeWidth="1.2" x1={x} x2={x} y1={top} y2={bottom} />
              <rect fill={up ? BULL : BEAR} height={h} rx="1" width="8" x={x - 4} y={y} />
            </g>
          ))}
          {c.signals.map((sg) => (
            <g key={sg.label}>
              <polygon fill="#00e08a" points={`${sg.x},${sg.y} ${sg.x - 6},${sg.y + 12} ${sg.x + 6},${sg.y + 12}`} />
              <text fill="#00e08a" fontFamily="JetBrains Mono" fontSize="9" fontWeight="bold" x={sg.labelX} y={sg.y + 26}>{sg.label}</text>
            </g>
          ))}
          {c.earnings.map((e) => (
            <g key={e.x}>
              <circle cx={e.x} cy={e.y} fill="#4e8eff" r="7" />
              <text fill="#ffffff" fontFamily="Space Grotesk" fontSize="9" fontWeight="bold" x={e.x - 3} y={e.y + 4}>E</text>
            </g>
          ))}
          <line stroke={BULL} strokeWidth="1.5" x1={lx} x2={lx} y1={lt} y2={lb} />
          <rect fill="#00e08a" filter="drop-shadow(0 0 4px #00e08a80)" height={lh} rx="1" width="10" x={lx - 5} y={ly} />
          <line stroke="#00e08a" strokeDasharray="2,2" strokeWidth="1" x1="0" x2={lx - 5} y1={ly} y2={ly} />
          <rect fill="#00e08a" height="16" rx="2" width="50" x={lx - 2} y={ly - 8} />
          <text fill="#002110" fontFamily="JetBrains Mono" fontSize="10" fontWeight="bold" x={lx + 2} y={ly + 4}>{c.lastLabel}</text>
        </svg>
        <div className="h-16 w-full pt-1 border-t border-surface-container-high/40 flex items-end gap-1 px-1">
          {c.volume.map(([tone, h], i) => (
            <div key={i} className={cx('flex-1 rounded-t-sm', VOL[tone])} style={{ height: `${h * 0.25}rem` }} />
          ))}
        </div>
      </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-space-xs mt-space-sm pt-space-xs border-t border-surface-container-high/30">
        {c.indicators.map((ind) => (
          <div key={ind.label} className="flex items-center justify-between p-1 bg-surface-container rounded font-data-mono-sm text-data-mono-sm">
            <span className="text-outline">{ind.label}</span>
            <span className={cx('font-bold', TEXT[ind.tone])}>
              {ind.value} <span className="text-label-sm font-normal text-outline">{ind.tag}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function SignalHistory({ h }) {
  const codes = h.codes.split('');
  const dates = h.dates ?? [];
  const days = h.days ?? [];
  const [hover, setHover] = useState(null);
  const [anchor, setAnchor] = useState(null);
  const shortDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const describe = (i) => {
    const info = HISTORY[codes[i]] ?? HISTORY.H;
    const ago = codes.length - 1 - i;
    const when = dates[i] ? shortDate(dates[i]) : ago === 0 ? 'Today' : `${ago} days ago`;
    return `${when} · ${info[1]}`;
  };
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-space-sm mb-space-xs">
        <div className="flex items-center gap-space-sm">
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">90-Day Algorithmic Signal History</span>
          <span className="font-data-mono-sm text-data-mono-sm px-1.5 py-0.5 rounded bg-secondary-container/20 text-secondary font-bold">{h.streak}</span>
        </div>
        <div className="flex items-center gap-space-sm font-data-mono-sm text-data-mono-sm text-outline">
          {HISTORY_LEGEND.map((k) => (
            <span key={k} className="flex items-center gap-1">
              <span className={cx('inline-flex items-center justify-center min-w-[22px] h-[18px] px-0.5 rounded-sm text-[10px] leading-none', HISTORY[k][2])}>{HISTORY[k][0]}</span>
              {HISTORY[k][1]}
            </span>
          ))}
        </div>
      </div>
      <div className="p-space-xs bg-surface-container-lowest rounded grid gap-[3px] grid-cols-[repeat(auto-fill,minmax(22px,1fr))]" onMouseLeave={() => { setHover(null); setAnchor(null); }}>
        {codes.map((code, i) => {
          const info = HISTORY[code] ?? HISTORY.H;
          const today = i === codes.length - 1;
          return (
            <div
              key={i}
              onMouseEnter={(e) => { setHover(i); setAnchor(e.currentTarget); }}
              title={days[i] ? undefined : describe(i)}
              className={cx(
                'h-[22px] rounded-sm flex items-center justify-center text-[10px] leading-none cursor-default transition-transform hover:scale-110 hover:z-10',
                info[2],
                today && 'ring-2 ring-primary ring-offset-1 ring-offset-surface-container-lowest',
                hover === i && 'ring-1 ring-on-surface',
              )}
            >
              {info[0]}
            </div>
          );
        })}
      </div>
      {hover != null && anchor && days[hover] && (
        <SignalDayCard day={days[hover]} prev={days[hover - 1]} anchor={anchor} isToday={hover === codes.length - 1} bullMax={h.bullMax} bearMax={h.bearMax} />
      )}
    </section>
  );
}

function CriteriaColumn({ items, bull }) {
  return (
    <div className="flex flex-col bg-surface-container-lowest/70 p-space-sm rounded">
      <div className={cx('flex items-center justify-between pb-1 mb-1 border-b border-surface-container-high/40 font-label-md text-label-md font-semibold', bull ? 'text-secondary' : 'text-tertiary')}>
        <span className="flex items-center gap-1">
          <Icon name={bull ? 'trending_up' : 'trending_down'} className="text-[16px]" /> {bull ? 'Bullish Factor Matrix' : 'Bearish Risk Factor Matrix'}
        </span>
        <span className="font-data-mono-sm text-data-mono-sm">Status / Value</span>
      </div>
      <div className="space-y-1 font-data-mono-sm text-data-mono-sm">
        {items.map((it, i) => (
          <div key={it.label} className={cx('flex items-center justify-between py-0.5 px-1 rounded', it.fired ? (bull ? 'bg-secondary/10' : 'bg-tertiary-container/15') : 'opacity-50')}>
            <span className={it.fired ? 'text-on-surface' : 'text-outline'}>{i + 1}. {it.label}</span>
            <span className={it.fired ? cx('font-bold', bull ? 'text-secondary' : 'text-tertiary') : 'text-outline'}>{it.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CriteriaBreakdown({ c }) {
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex items-center justify-between mb-space-sm pb-space-xs border-b border-surface-container-high/40">
        <div className="flex items-center gap-space-xs">
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Algorithmic Criteria Breakdown ({c.total} Signals)</span>
          <span className="px-space-xs py-0.5 rounded bg-surface-container font-data-mono-sm text-data-mono-sm text-outline">{c.fired} FIRED / {c.inactive} INACTIVE</span>
        </div>
        <div className="flex items-center gap-space-md font-data-mono-sm text-data-mono-sm">
          <span className="text-secondary font-bold">{c.bullActive} Bull Active</span>
          <span className="text-tertiary font-medium">{c.bearActive} Bear Active</span>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
        <CriteriaColumn items={c.bull} bull />
        <CriteriaColumn items={c.bear} />
      </div>
    </section>
  );
}

function StrategyFitLoader({ ticker }) {
  const { data, isError, error } = useGetStockStrategyFitQuery(ticker);
  if (data?.rows?.length) return <StrategyFit f={data} ticker={ticker} />;
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex items-center gap-space-sm mb-space-sm">
        <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">{data?.title ?? 'Strategy Fit (backtest)'}</span>
        <span className="px-space-xs py-0.5 rounded bg-surface-container font-data-mono-sm text-data-mono-sm text-outline">
          {isError ? 'Backtest unavailable' : data ? data.scope : `Running backtests for ${ticker}…`}
        </span>
      </div>
      {isError ? (
        <p className="font-body-sm text-body-sm text-error m-0">{String(error?.data ?? 'Request failed')}</p>
      ) : !data && (
        <div className="flex flex-col gap-space-xs">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-6 rounded bg-surface-container" />)}
        </div>
      )}
    </section>
  );
}

function StrategyFit({ f, ticker }) {
  const [selected, setSelected] = useState(0);
  const preview = f.rows[selected].preview;
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex items-center justify-between mb-space-sm">
        <div className="flex items-center gap-space-sm">
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">{f.title}</span>
          <span className="px-space-xs py-0.5 rounded bg-surface-container font-data-mono-sm text-data-mono-sm text-outline">{f.scope}</span>
        </div>
        <span className="font-label-sm text-label-sm text-outline">Click row to preview backtested equity curve</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left font-data-mono-sm text-data-mono-sm">
          <thead className="bg-surface-container text-outline uppercase font-label-sm text-label-sm tracking-wider">
            <tr>
              <th className="py-space-xs px-space-sm font-semibold">Strategy Model</th>
              <th className="py-space-xs px-space-sm font-semibold">Fit ★</th>
              <th className="py-space-xs px-space-sm font-semibold">Verdict</th>
              <th className="py-space-xs px-space-sm font-semibold text-right">CAGR</th>
              <th className="py-space-xs px-space-sm font-semibold text-right">Max DD</th>
              <th className="py-space-xs px-space-sm font-semibold text-right">Win Rate</th>
              <th className="py-space-xs px-space-sm font-semibold text-right">Sharpe</th>
              <th className="py-space-xs px-space-sm font-semibold text-center">Meets Goals</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-high/30">
            {f.rows.map((r, i) => {
              const active = i === selected;
              return (
                <tr key={r.name} onClick={() => setSelected(i)} className={cx('cursor-pointer transition-colors', active ? 'bg-surface-container-high/50 hover:bg-surface-container-high border-l-2 border-primary' : 'hover:bg-surface-container')}>
                  <td className={cx('py-space-xs px-space-sm text-on-surface', active && 'font-semibold flex items-center gap-1.5')}>
                    {active && <Icon name="play_arrow" className="text-[15px] text-primary" />} {r.name}
                  </td>
                  <td className={cx('py-space-xs px-space-sm', STAR_TONE(r.stars), active && 'font-bold')}>{stars(r.stars)}</td>
                  <td className="py-space-xs px-space-sm">
                    <span className={cx('px-1.5 py-0.5 rounded text-label-sm', VERDICT[r.verdictTone])}>{r.verdict}</span>
                  </td>
                  <td className={cx('py-space-xs px-space-sm text-right', r.cagrTone === 'down' ? 'text-tertiary' : 'text-secondary', r.verdictTone === 'best' && 'font-bold')}>{r.cagr}</td>
                  <td className={cx('py-space-xs px-space-sm text-right', r.ddTone === 'down' ? 'text-tertiary' : r.ddTone === 'up' ? 'text-secondary' : 'text-on-surface-variant')}>{r.dd}</td>
                  <td className="py-space-xs px-space-sm text-right text-on-surface">{r.win}</td>
                  <td className={cx('py-space-xs px-space-sm text-right', r.sharpeTone === 'up' ? 'text-secondary font-bold' : r.sharpeTone === 'down' ? 'text-tertiary' : 'text-on-surface')}>{r.sharpe}</td>
                  <td className={cx('py-space-xs px-space-sm text-center', r.meets ? 'text-secondary font-bold' : 'text-outline')}>{r.meets ? '✓' : '✕'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-space-sm p-space-sm bg-surface-container rounded flex flex-col md:flex-row items-center justify-between gap-space-md">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-space-xs font-data-mono-sm text-data-mono-sm">
            <span className="text-primary font-bold">ACTIVE MODEL PREVIEW:</span>
            <span className="text-on-surface font-semibold">{preview.title}</span>
          </div>
          <span className="font-body-sm text-body-sm text-outline mt-0.5">{preview.text}</span>
        </div>
        <div className="w-full md:w-64 h-12 bg-surface-container-lowest rounded p-1 flex items-center" title={`${ticker} equity curve vs Buy & Hold`}>
          <svg className="w-full h-full" viewBox="0 0 200 40">
            <path d="M 0 35 Q 50 30 100 24 T 200 15" fill="none" stroke="#8c909f" strokeDasharray="2,2" strokeWidth="1.2" />
            <path d={preview.curve} fill="none" stroke={f.rows[selected].cagrTone === 'down' ? '#ff5261' : '#00e08a'} strokeWidth="2" />
          </svg>
        </div>
      </div>
    </section>
  );
}

function Predictor({ p }) {
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex items-center justify-between mb-space-sm pb-space-xs border-b border-surface-container-high/40">
        <div className="flex items-center gap-space-xs">
          <Icon name="psychology" className="text-[18px] text-primary" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Neural Horizon Predictor</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-secondary font-medium">{p.model}</span>
      </div>
      <div className="grid grid-cols-3 gap-space-xs mb-space-md">
        {p.horizons.map((hz) => (
          <div key={hz.label} className="bg-surface-container p-space-xs rounded flex flex-col items-center text-center">
            <span className="font-data-mono-sm text-data-mono-sm text-outline">{hz.label}</span>
            <div className="relative w-14 h-14 my-1 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path className="text-surface-container-high" d={RING} fill="none" stroke="currentColor" strokeWidth="3.5" />
                <path className="text-secondary" d={RING} fill="none" stroke="currentColor" strokeDasharray={`${hz.pct}, 100`} strokeLinecap="round" strokeWidth="3.5" />
              </svg>
              <span className="absolute font-data-mono-sm text-data-mono-sm font-bold text-on-surface">{hz.pct}%</span>
            </div>
            <span className={cx('font-data-mono-sm text-data-mono-sm text-secondary', hz.emphasis ? 'font-bold' : 'font-medium')}>{hz.verdict}</span>
          </div>
        ))}
      </div>
      <div className="bg-surface-container-lowest p-space-sm rounded">
        <div className="flex items-center gap-space-xs text-primary font-label-md text-label-md font-semibold mb-1">
          <Icon name="auto_awesome" className="text-[16px]" />
          <span>Quant Engine Synthesis</span>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
          {p.synthesis.lead} <strong className="text-on-surface">{p.synthesis.highlight}</strong>
          {p.synthesis.rest}
        </p>
      </div>
    </section>
  );
}

function Position({ pos }) {
  const { tradingMode } = useSelector((st) => st.ui);
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex items-center justify-between mb-space-sm">
        <div className="flex items-center gap-space-xs">
          <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Held in Active Portfolio</span>
        </div>
        <span className={cx('px-space-xs py-0.5 rounded font-data-mono-sm text-data-mono-sm', tradingMode === 'paper' ? 'bg-primary-container/20 text-primary' : 'bg-tertiary-container text-white font-bold')}>
          {tradingMode === 'paper' ? pos.mode : 'LIVE TRADING'}
        </span>
      </div>
      <div className="bg-surface-container p-space-sm rounded mb-space-xs">
        <div className="flex items-center justify-between mb-1">
          <span className="font-data-mono-sm text-data-mono-sm text-outline">Position Allocation</span>
          <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{pos.shares}</span>
        </div>
        <div className="flex items-center justify-between mb-1">
          <span className="font-data-mono-sm text-data-mono-sm text-outline">Average Execution Price</span>
          <span className="font-data-mono-sm text-data-mono-sm text-on-surface">{pos.avgPrice}</span>
        </div>
        <div className="flex items-center justify-between mb-1">
          <span className="font-data-mono-sm text-data-mono-sm text-outline">Current Market Value</span>
          <span className="font-data-mono-sm text-data-mono-sm text-on-surface font-semibold">{pos.marketValue}</span>
        </div>
        <div className="pt-1 border-t border-surface-container-high/40 flex items-center justify-between">
          <span className="font-data-mono-sm text-data-mono-sm text-outline">Unrealized P&amp;L</span>
          <span className="font-data-mono-md text-data-mono-md font-bold text-secondary">{pos.pnl}</span>
        </div>
      </div>
      <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline pt-space-xs">
        <span>Executed by: <strong className="text-on-surface">{pos.rule}</strong></span>
        <span className="text-secondary font-semibold">{pos.trailingStop}</span>
      </div>
    </section>
  );
}

function EarningsCatalyst({ e }) {
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex items-center justify-between mb-space-sm">
        <div className="flex items-center gap-space-xs">
          <Icon name="event" className="text-[18px] text-tertiary-fixed-dim" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Earnings Catalyst</span>
        </div>
        <span className="px-space-xs py-0.5 rounded bg-caution/20 text-caution font-data-mono-sm text-data-mono-sm font-bold">{e.countdown}</span>
      </div>
      <div className="p-space-xs bg-surface-container rounded mb-space-sm flex items-center justify-between">
        <div className="flex flex-col">
          <span className="font-label-sm text-label-sm text-outline">TIMING</span>
          <span className="font-data-mono-sm text-data-mono-sm font-bold text-on-surface">{e.timing}</span>
        </div>
        <div className="flex flex-col text-right">
          <span className="font-label-sm text-label-sm text-outline">EST. EPS / REV</span>
          <span className="font-data-mono-sm text-data-mono-sm font-bold text-on-surface">{e.estimate}</span>
        </div>
      </div>
      <span className="font-label-sm text-label-sm text-outline block mb-1">Previous Post-Earnings Reaction Jumps</span>
      <div className="grid grid-cols-3 gap-1 text-center font-data-mono-sm text-data-mono-sm">
        {e.reactions.map((r) => (
          <div key={r.quarter} className="p-1 bg-surface-container rounded">
            <span className="text-outline text-label-sm block">{r.quarter}</span>
            <span className={cx('font-bold', r.up ? 'text-secondary' : 'text-tertiary')}>{r.move}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Metas({ metas }) {
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <span className="font-headline-sm text-headline-sm font-semibold text-on-surface block mb-space-sm">Key Quant Metas</span>
      <div className="grid grid-cols-2 gap-space-xs font-data-mono-sm text-data-mono-sm">
        {metas.map((m) => (
          <div key={m.label} className="p-space-xs bg-surface-container rounded flex justify-between items-center">
            <span className="text-outline">{m.label}</span>
            <span className={cx(TEXT[m.tone ?? 'default'], m.bold ? 'font-bold' : 'font-semibold')}>{m.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

const LEVEL_BAR = { up: 'border-secondary', primary: 'border-primary', down: 'border-error', default: 'border-outline' };
const STRENGTH_CHIP = {
  Strong: 'bg-secondary/15 text-secondary',
  Medium: 'bg-caution/15 text-caution',
  Weak: 'bg-surface-container-high text-outline',
  ATR: 'bg-surface-container-high text-outline',
};

/** Buy 1/2, Stop 1/2, Sell 50%/50% as a price ladder (highest first), from market/levels.py. */
function TradeLevels({ l, ticker }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex items-center justify-between mb-space-sm">
        <div className="flex items-center gap-space-xs">
          <Icon name="stacked_line_chart" className="text-[18px] text-primary" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Trade Levels</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="px-space-xs py-0.5 rounded bg-surface-container font-data-mono-sm text-data-mono-sm text-on-surface-variant" title={l.rrNote}>
            Reward : Risk <strong className="text-on-surface">{l.rr}</strong>
          </span>
          {!IS_DEMO && (
            <span className="relative group">
              <button type="button" onClick={() => setOpen(true)} aria-label="Backtest these levels"
                className="w-6 h-6 rounded bg-surface-container hover:bg-surface-container-high text-primary flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
                <Icon name="query_stats" className="text-[16px]" />
              </button>
              <span role="tooltip"
                className="pointer-events-none absolute right-0 top-full mt-1.5 z-20 w-56 rounded border border-outline-variant/40 bg-surface-container-highest px-space-sm py-1.5 shadow-md font-body-sm text-body-sm text-on-surface-variant opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                <strong className="block text-on-surface font-semibold">Backtest these levels</strong>
                How these Buy / Sell / Stop levels would have traded this stock over the last 1-2 years.
              </span>
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {l.rows.map((r) => {
          const last = r.key === 'price';
          return (
            <div
              key={r.key}
              title={r.hint || undefined}
              className={cx('border-l-2 rounded-r px-space-xs py-1', LEVEL_BAR[r.tone] ?? LEVEL_BAR.default,
                last ? 'bg-surface-container-high ring-1 ring-primary/40' : 'bg-surface-container')}
            >
              <div className="flex items-center justify-between gap-space-xs font-data-mono-sm text-data-mono-sm">
                <span className={cx('font-semibold', last ? 'text-on-surface' : TEXT[r.tone])}>{r.label}</span>
                <span className="flex items-center gap-space-xs">
                  {r.dist && <span className="text-outline">{r.dist}</span>}
                  <span className={cx('font-bold', last ? 'text-primary' : 'text-on-surface')}>{r.value}</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-space-xs font-label-sm text-label-sm text-outline mt-0.5">
                <span className="truncate" title={r.basis}>{r.basis}</span>
                {r.strength && <span className={cx('shrink-0 px-1 rounded text-[10px] leading-4', STRENGTH_CHIP[r.strength])}>{r.strength}</span>}
              </div>
            </div>
          );
        })}
      </div>
      <p className="font-label-sm text-label-sm text-outline mt-space-sm m-0 leading-snug">{l.note}</p>
      {open && <LevelsBacktestModal ticker={ticker} onClose={() => setOpen(false)} />}
    </section>
  );
}

function SocialPulse({ s }) {
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex items-center justify-between mb-space-xs">
        <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Social &amp; Dark Pool Pulse</span>
        <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{s.bullPct}% Bullish</span>
      </div>
      <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden flex my-space-xs">
        <div className="bg-secondary h-full" style={{ width: `${s.bullPct}%` }} />
        <div className="bg-tertiary-container h-full" style={{ width: `${100 - s.bullPct}%` }} />
      </div>
      <div className="flex items-center justify-between font-label-sm text-label-sm text-outline mb-space-sm">
        <span>{s.volume}</span>
        <span className="text-secondary">{s.activity}</span>
      </div>
      <div className="flex items-center justify-between p-space-xs bg-surface-container-lowest rounded">
        <span className="font-data-mono-sm text-data-mono-sm text-outline">7D Sentiment Vol</span>
        <div className="w-32 h-6">
          <svg className="w-full h-full" viewBox="0 0 120 24">
            <path d={s.spark} fill="none" stroke="#45fda3" strokeWidth="1.8" />
          </svg>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{s.wow}</span>
      </div>
    </section>
  );
}

/** Signal-intelligence stock workspace (design: stock_detail_nvda). */
export default function IntelligenceLayout({ s }) {
  return (
    <div className="flex flex-col w-full">
      <Header s={s} />
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter mb-gutter">
        <div className="xl:col-span-8 flex flex-col gap-gutter">
          <LiveChart key={s.ticker} c={s.chart} />
          <SignalHistory h={s.history} />
          {s.outcomes && <SignalOutcomes o={s.outcomes} ticker={s.ticker} />}
          {!IS_DEMO && <SignalLab ticker={s.ticker} />}
          <CriteriaBreakdown c={s.criteria} />
          {s.strategyFit ? <StrategyFit f={s.strategyFit} ticker={s.ticker} /> : <StrategyFitLoader ticker={s.ticker} />}
        </div>
        <div className="xl:col-span-4 flex flex-col gap-gutter">
          <Predictor p={s.predictor} />
          {s.position?.held && <Position pos={s.position} />}
          <EarningsCatalyst e={s.earnings} />
          <Metas metas={s.metas} />
          {s.levels && <TradeLevels key={s.ticker} l={s.levels} ticker={s.ticker} />}
          <SmartMoneyPanel ticker={s.ticker} compact />
          {s.social && <SocialPulse s={s.social} />}
        </div>
      </div>
    </div>
  );
}
