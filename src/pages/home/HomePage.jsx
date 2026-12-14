import { Fragment, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import InfoTip, { TipRow } from '../../components/common/InfoTip';
import Segmented from '../../components/common/Segmented';
import Sparkline from '../../components/common/Sparkline';
import TickerLogo from '../../components/common/TickerLogo';
import QueryState from '../../components/common/QueryState';
import { useGetEarningsUpcomingQuery, useGetHomeDashboardQuery, useGetNewsBriefQuery, useGetNewsHeadlinesQuery } from '../../services/api';
import { IS_DEMO } from '../../services/dataMode';
import NewsExplorer from './NewsExplorer';
import EarningsExplorer from './EarningsExplorer';
import { AvgMove, HourChip, RatingChip } from './EarningsBits';
import { dayLabel } from './earningsUtil';
import KindTag from './KindTag';
import BreadthGauge, { bandOf } from './BreadthGauge';
import BreadthHistoryModal from './BreadthHistoryModal';
import CandleChart from '../stock/CandleChart';
import { BG, TEXT, chip, ratingChip } from '../../utils/tones';
import { cx } from '../../utils/cx';
import { firstTime, lastTime, localTime } from '../../utils/localTime';

const PANEL = 'bg-surface-container-low rounded-lg p-space-md flex flex-col justify-between shadow-sm';

function PanelTitle({ icon, title, badge, children, className = 'pb-space-sm' }) {
  return (
    <div className={cx('flex items-center justify-between', className)}>
      <div className="flex items-center gap-space-xs">
        <Icon name={icon} className="text-[18px] text-primary" />
        <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">{title}</h2>
        {badge && <span className="px-space-xs py-0.5 rounded text-[12px] font-data-mono-sm bg-primary/20 text-primary font-bold uppercase">{badge}</span>}
      </div>
      {children}
    </div>
  );
}

/* ----------------------------- Macro ticker strip ----------------------------- */
function MacroStrip({ strip }) {
  return (
    <div className="w-full bg-surface-container-low rounded-lg p-space-xs flex items-center justify-between overflow-x-auto shadow-sm">
      <div className="flex items-center gap-space-lg min-w-max px-space-xs">
        {strip.items.map((m, i) => (
          <div key={m.label} className="contents">
            {i > 0 && <div className="h-6 w-px bg-surface-container-high" />}
            <div className="flex items-center gap-space-sm">
              <span className={cx('w-1.5 h-1.5 rounded-full', BG[m.tone], m.pulse && 'animate-pulse')} />
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider leading-none">{m.label}</span>
                <div className="flex items-baseline gap-space-xs mt-0.5">
                  <span className="font-data-mono-md text-data-mono-md text-on-surface font-semibold">{m.value}</span>
                  <span className={cx('font-data-mono-sm text-data-mono-sm', TEXT[m.tone])}>{m.change}</span>
                </div>
              </div>
              <Sparkline d={m.spark} className={cx('w-12 h-4 ml-1', TEXT[m.tone])} />
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-space-sm pl-space-md font-data-mono-sm text-data-mono-sm text-outline flex-shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
        <span className="text-on-surface-variant font-medium">{strip.clock}</span>
        <span className="text-surface-bright">•</span>
        <span className="text-primary font-medium tracking-tight">{strip.tick}</span>
      </div>
    </div>
  );
}

/* ---------------------------- Macro sentiment engine --------------------------- */
const ARC = 125.6; // half circumference of r=40 used by the semicircle gauge

function SemiGauge({ value, label, colorClass, labelWeight = 'font-semibold' }) {
  return (
    <div className="relative w-32 h-16 flex items-end justify-center overflow-hidden">
      <svg className="w-32 h-32 -rotate-90 transform origin-center" viewBox="0 0 100 100">
        <circle className="text-surface-container-high" cx="50" cy="50" fill="none" r="40" stroke="currentColor" strokeDasharray="125.6 125.6" strokeDashoffset="0" strokeWidth="8" />
        <circle className={colorClass} cx="50" cy="50" fill="none" r="40" stroke="currentColor" strokeDasharray="125.6 125.6" strokeDashoffset={(ARC * (1 - value / 100)).toFixed(1)} strokeWidth="8" />
      </svg>
      <div className="absolute bottom-0 flex flex-col items-center">
        <span className={cx('font-data-mono-lg text-data-mono-lg font-bold leading-none', colorClass)}>{value}</span>
        <span className={cx('font-label-sm text-label-sm uppercase tracking-tight', labelWeight, colorClass)}>{label}</span>
      </div>
    </div>
  );
}

function SentimentEngine({ s }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  return (
    <div className={cx('col-span-12 xl:col-span-4', PANEL)}>
      <div>
        <PanelTitle icon="speed" title="Macro Sentiment Engine" />
        <div className="grid grid-cols-2 gap-space-md my-space-xs bg-surface-container-lowest p-space-sm rounded">
          {s.cnn ? (
            <div className="flex flex-col items-center text-center">
              <span className="font-label-sm text-label-sm text-outline tracking-wider uppercase mb-1">{s.cnn.title}</span>
              <SemiGauge value={s.cnn.value} label={s.cnn.label} colorClass={bandOf(s.cnn.value).text} />
              <span className="font-data-mono-sm text-data-mono-sm text-outline mt-1">{s.cnn.footer}</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center font-data-mono-sm text-data-mono-sm text-outline">
              CNN Fear &amp; Greed: no data source
            </div>
          )}
          <BreadthGauge house={s.house} onOpen={() => setHistoryOpen(true)} />
        </div>
        <div className="grid grid-cols-3 gap-space-xs mb-space-sm">
          {s.history.map((h) => {
            const b = h.value == null ? null : bandOf(h.value);
            return (
              <div key={h.label} className="flex flex-col items-center py-1 rounded bg-surface-container">
                <span className="font-label-sm text-[11px] text-outline uppercase tracking-wider">{h.label}</span>
                <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', b ? b.text : 'text-outline')}>
                  {h.value ?? '—'}
                  {b && <span className="ml-1 font-normal text-[11px]">{b.label}</span>}
                </span>
              </div>
            );
          })}
        </div>
        <div className="space-y-space-xs">
          {s.gauges.map((g) => (
            <div key={g.label} className="flex items-center justify-between text-body-sm">
              <span className="text-on-surface-variant font-label-md">{g.label}</span>
              <div className="flex items-center gap-space-sm">
                <div className={cx('w-24 h-1.5 rounded-full bg-surface-container-high overflow-hidden', g.bars.length > 1 && 'flex')}>
                  {g.bars.map((b, i) => (
                    <div key={i} className={cx('h-full', BG[b.tone])} style={{ width: `${b.pct}%` }} />
                  ))}
                </div>
                <span className={cx('font-data-mono-sm text-data-mono-sm font-medium w-16 text-right', TEXT[g.tone])}>{g.value}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className={cx('mt-space-sm flex items-center justify-between gap-space-sm rounded-md border-l-[3px] px-space-sm py-1.5', bandOf(s.house.value).edge, bandOf(s.house.value).tint)}>
        <span className="flex items-center gap-1.5 leading-none font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
          <Icon name="insights" className="text-[16px] text-outline" />
          Aggregate signal
        </span>
        <span className={cx('flex items-center gap-1.5 leading-none rounded-full px-2.5 py-1 font-data-mono-sm text-data-mono-sm font-bold uppercase tracking-wide', bandOf(s.house.value).chip)}>
          <span className={cx('w-1.5 h-1.5 rounded-full', bandOf(s.house.value).bg)} />
          {s.aggregate}
          <span className="font-normal opacity-70 normal-case">{s.house.value}/100</span>
        </span>
      </div>
      {historyOpen && <BreadthHistoryModal onClose={() => setHistoryOpen(false)} />}
    </div>
  );
}

/* ------------------------------ Regime chart panel ----------------------------- */
const VOL_OPACITY = {
  up: { 40: 'bg-secondary-container/40', 50: 'bg-secondary-container/50', 60: 'bg-secondary-container/60', 70: 'bg-secondary-container/70', 80: 'bg-secondary-container/80', 90: 'bg-secondary-container/90', 100: 'bg-secondary-container' },
  down: { 40: 'bg-error/40', 50: 'bg-error/50', 60: 'bg-error/60' },
};
const VOL_HEIGHT = { 3: 'h-3', 4: 'h-4', 5: 'h-5', 6: 'h-6', 7: 'h-7', 8: 'h-8', 9: 'h-9', 10: 'h-10' };
const PHASE_POS = {
  left: 'absolute top-2 left-4 text-error opacity-80',
  center: 'absolute top-2 left-1/3 text-outline opacity-80',
  right: 'absolute top-2 right-4 text-secondary',
};

function RegimePanel({ r }) {
  const [index, setIndex] = useState(r.defaultIndex);
  const [tf, setTf] = useState(r.defaultTimeframe);
  const [show50, setShow50] = useState(true);
  const [show200, setShow200] = useState(true);
  const ix = r.indices[index];
  // Real API: daily candles (ix.series) -> the interactive chart shared with the stock page.
  // Demo data has only pre-drawn paths -> the original drawing.
  const candles = ix.series?.length > 0;

  return (
    <div className={cx('col-span-12 xl:col-span-8', PANEL)}>
      <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs">
        <div className="flex items-center gap-space-xs">
          <Segmented
            options={Object.keys(r.indices)}
            value={index}
            onChange={setIndex}
            itemClassName="px-space-sm py-0.5 rounded font-label-md text-label-md"
            activeClassName="font-semibold bg-surface-container-high text-primary shadow-sm"
          />
          <div className="flex items-center gap-1 ml-space-xs">
            <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{ix.price}</span>
            <span className={cx('font-data-mono-sm text-data-mono-sm font-semibold', ix.up ? 'text-secondary' : 'text-error')}>{ix.change}</span>
          </div>
        </div>
        <div className="flex items-center gap-space-sm">
          <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-outline">
            <label className="flex items-center gap-1 cursor-pointer hover:text-on-surface">
              <input checked={show50} onChange={(e) => setShow50(e.target.checked)} className="rounded bg-surface-container text-primary focus:ring-0 w-3 h-3 accent-primary" type="checkbox" />
              <span className="text-primary font-medium">50 EMA ({ix.ema50})</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer hover:text-on-surface ml-1">
              <input checked={show200} onChange={(e) => setShow200(e.target.checked)} className="rounded bg-surface-container text-tertiary focus:ring-0 w-3 h-3 accent-primary" type="checkbox" />
              <span className="text-on-surface-variant">200 EMA ({ix.ema200})</span>
            </label>
          </div>
          {!candles && <Segmented options={r.timeframes} value={tf} onChange={setTf} />}
        </div>
      </div>
      <div className="flex items-center justify-between px-space-sm py-1 bg-surface-container rounded mb-space-xs">
        <div className="flex items-center gap-space-sm">
          <span className="px-space-xs py-0.5 rounded bg-secondary-container/20 text-secondary-container font-data-mono-sm text-data-mono-sm font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" /> {r.status.label}
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            Institutional Momentum Score: <strong className="text-secondary font-data-mono-sm">{r.status.score}</strong>
          </span>
        </div>
        <span className="font-label-sm text-label-sm text-outline">
          Target Allocation: <strong className="text-on-surface font-semibold">{r.status.allocation}</strong>
        </span>
      </div>
      {candles ? (
        <CandleChart
          key={index}
          series={ix.series}
          ranges={r.ranges ?? [["6M", 126]]}
          defaultRange={r.defaultRange ?? "6M"}
          emaNames={["EMA 50", "EMA 200"]}
          studies={{ ema: show50 || show200, emaFast: show50, emaSlow: show200, vwap: false, bb: false, supertrend: false }}
        />
      ) : (
        <div className="relative w-full h-56 bg-surface-container-lowest rounded overflow-hidden p-space-xs flex flex-col justify-between">
          <div className="absolute inset-0 flex pointer-events-none opacity-20">
            <div className="w-1/4 h-full bg-error-container" title="Risk-Off Correction" />
            <div className="w-1/3 h-full bg-surface-container-high" title="Consolidation Base" />
            <div className="flex-1 h-full bg-secondary-container" title="Risk-On Momentum" />
          </div>
          {r.phases.map((p) => (
            <div key={p.label} className={cx(PHASE_POS[p.position], 'font-data-mono-sm text-data-mono-sm uppercase tracking-wider font-semibold')}>
              {p.label}
            </div>
          ))}
          <svg className="w-full h-44 z-10" preserveAspectRatio="none" viewBox="0 0 800 180">
            <defs>
              <linearGradient id="areaGrad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#aec6ff" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#aec6ff" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {[40, 90, 140].map((y) => (
              <line key={y} stroke="#212b38" strokeDasharray="3 3" x1="0" x2="800" y1={y} y2={y} />
            ))}
            {show200 && <path d={ix.ema200_path} fill="none" stroke="#8c909f" strokeDasharray="4 2" strokeWidth="1.5" />}
            {show50 && <path d={ix.ema50_path} fill="none" stroke="#aec6ff" strokeWidth="2" />}
            <path d={`${ix.price_path} L 800 180 L 0 180 Z`} fill="url(#areaGrad)" />
            <path d={ix.price_path} fill="none" stroke={ix.up ? '#45fda3' : '#ffb4ab'} strokeWidth="2.5" />
            <circle className="animate-ping" cx={ix.last[0]} cy={ix.last[1]} fill={ix.up ? '#45fda3' : '#ffb4ab'} r="4" />
            <circle cx={ix.last[0]} cy={ix.last[1]} fill={ix.up ? '#45fda3' : '#ffb4ab'} r="3" />
          </svg>
          <div className="w-full h-8 z-10 flex items-end justify-between gap-1 px-1">
            {r.volume.map(([tone, op, h], i) => (
              <div key={i} className={cx('w-1', VOL_OPACITY[tone][op], VOL_HEIGHT[h])} />
            ))}
          </div>
        </div>
      )}
      <div className="mt-space-xs pt-space-xs flex items-center justify-between text-body-sm">
        <div className="flex items-center gap-space-xs">
          <Icon name="psychology" className="text-[16px] text-secondary" />
          <span className="text-on-surface font-label-md">
            Optimal Quantitative Stance: <strong className="text-secondary font-medium">{r.stance}</strong>
          </span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{r.cagr}</span>
      </div>
    </div>
  );
}

/* ------------------------------ Rating bucket cards ----------------------------- */
const RATING_INFO = {
  'STRONG BUY': { accent: 'secondary', meaning: 'Top tier of the daily signal: bullish indicator checks clearly outweigh bearish ones.' },
  BUY: { accent: 'secondary', meaning: 'Bullish, but with less agreement across indicators than Strong Buy.' },
  HOLD: { accent: 'outline', meaning: 'Watch Buy, Neutral or Watch Sell: no clear edge either way yet.' },
  SELL: { accent: 'error', meaning: 'Bearish: bearish indicator checks outweigh bullish ones.' },
  'STRONG SELL': { accent: 'tertiary-container', meaning: 'Bottom tier: strongly bearish across most indicator checks.' },
};

function RatingTip({ b, total, scope }) {
  const info = RATING_INFO[b.rating] ?? { accent: 'primary', meaning: '' };
  const share = total ? ((b.count / total) * 100).toFixed(1) : null;
  const isSell = b.rating.includes('SELL');
  return (
    <InfoTip accent={info.accent} label={`About ${b.rating}`} title={
      <span className="flex items-baseline justify-between gap-space-md">
        <span>{b.rating}</span>
        <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">
          {b.count} / {total}{share && <span className="text-outline"> · {share}%</span>}
        </span>
      </span>
    }>
      {info.meaning && <p className="font-body-sm text-body-sm text-on-surface m-0">{info.meaning}</p>}
      <div className="h-px bg-outline-variant/40" />
      <TipRow icon="public" label="Universe">{scope || `${total} stocks`} · end-of-day signal</TipRow>
      <TipRow icon="swap_vert" label={`Today ${b.delta.replace(' today', '')}`}>Change in count since the previous signal day.</TipRow>
      <TipRow icon="show_chart" label="Trend line">Number of stocks in this rating over the last 20 signal days.</TipRow>
      <TipRow icon="target" label={`Avg 20D return · ${b.avgReturn}`}>
        Average close-to-close return 20 market days after a stock entered this rating, last 2 years.
        Hit = share that {isSell ? 'fell' : 'rose'}.
      </TipRow>
      <div className="flex items-center gap-1 font-label-sm text-label-sm text-primary">
        <Icon name="touch_app" className="text-[14px]" /> Click the card to see these stocks
      </div>
    </InfoTip>
  );
}

function RatingBuckets({ buckets, scope }) {
  const total = buckets.reduce((n, b) => n + (Number(b.count) || 0), 0);
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-gutter">
      {buckets.map((b) => (
        <Link
          key={b.rating}
          to={`/signals?rating=${encodeURIComponent(b.rating)}`}
          className="bg-surface-container-low hover:bg-surface-container p-space-sm rounded-lg flex flex-col justify-between transition-colors shadow-sm group"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1">
              <span className={cx('px-space-xs py-0.5 rounded font-data-mono-sm text-data-mono-sm font-bold', ratingChip(b.rating))}>{b.rating}</span>
              <RatingTip b={b} total={total} scope={scope} />
            </span>
            <span className={cx('font-data-mono-sm text-data-mono-sm font-semibold', TEXT[b.deltaTone])}>{b.delta}</span>
          </div>
          <div className="my-space-xs flex items-baseline justify-between">
            <div className="flex items-baseline gap-1">
              <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{b.count}</span>
              <span className="font-data-mono-sm text-data-mono-sm text-outline">/ {total}</span>
            </div>
            <Sparkline d={b.spark} viewBox="0 0 64 20" strokeWidth={1.75} round={false} cap="round" className={cx('w-16 h-5', TEXT[b.tone])} />
          </div>
          <div className="pt-space-xs bg-surface-container-lowest/50 px-space-xs py-0.5 rounded flex items-center justify-between font-data-mono-sm text-data-mono-sm">
            <span className="text-outline">Avg 20D Return</span>
            <span className={cx('font-semibold', TEXT[b.returnTone])}>{b.avgReturn}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

/* --------------------------------- Breadth panel -------------------------------- */
function BreadthPanel({ b }) {
  return (
    <div className={cx('col-span-12 xl:col-span-4', PANEL)}>
      <div>
        <PanelTitle icon="pie_chart" title="Universe Breadth">
          <span className="font-data-mono-sm text-data-mono-sm text-secondary font-medium">{b.tracking}</span>
        </PanelTitle>
        <div className="bg-surface-container-lowest p-space-sm rounded mb-space-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="font-label-md text-label-md text-on-surface">Advancers vs Decliners</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary font-semibold">{b.advancingPct}% Advancing</span>
          </div>
          <div className="w-full h-3 rounded bg-surface-container-high overflow-hidden flex">
            <div className="h-full bg-secondary transition-all" style={{ width: `${b.advancingPct}%` }} />
            <div className="h-full bg-error transition-all" style={{ width: `${(100 - b.advancingPct).toFixed(1)}%` }} />
          </div>
          <div className="flex items-center justify-between mt-1 font-data-mono-sm text-data-mono-sm">
            <span className="text-secondary font-medium">{b.advancing} Advancing</span>
            <span className="text-error font-medium">{b.declining} Declining</span>
          </div>
        </div>
        <div className="space-y-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant">% Stocks &gt; 200 SMA</span>
              <span className="font-label-sm text-label-sm text-outline">Bullish baseline threshold: 50%</span>
            </div>
            <div className="flex items-center gap-space-sm">
              <Sparkline d={b.above200.spark} viewBox="0 0 64 16" strokeWidth={1.5} round={false} className="w-16 h-4 text-secondary" />
              <span className="font-data-mono-md text-data-mono-md text-secondary font-bold">{b.above200.value}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant">New 52-Week Highs vs Lows</span>
              <span className="font-label-sm text-label-sm text-outline">Net expansion momentum</span>
            </div>
            <div className="flex items-center gap-space-xs font-data-mono-md text-data-mono-md">
              <span className="text-secondary font-bold">{b.highsLows.highs} High</span>
              <span className="text-outline">/</span>
              <span className="text-error font-bold">{b.highsLows.lows} Low</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant">Cumulative Volume Flow</span>
              <span className="font-label-sm text-label-sm text-outline">Chaikin Money Flow (CMF)</span>
            </div>
            <div className="flex items-center gap-space-xs font-data-mono-md text-data-mono-md">
              <span className="text-secondary font-bold">{b.cmf.flow}</span>
              <span className="font-data-mono-sm text-data-mono-sm px-1 rounded bg-secondary-container/20 text-secondary-container font-semibold">{b.cmf.value}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-space-sm pt-space-xs bg-surface-container px-space-sm py-1 rounded flex items-center justify-between">
        <span className="font-label-sm text-label-sm text-outline">LIQUIDITY CONDITION</span>
        <span className="font-data-mono-sm text-data-mono-sm text-primary font-bold">{b.liquidity}</span>
      </div>
    </div>
  );
}

/* ------------------------------- Sector heat grid ------------------------------- */
function heatClass(change) {
  const a = Math.abs(change);
  const level = a >= 1.1 ? 30 : a >= 0.85 ? 20 : 10;
  const up = { 30: 'bg-secondary/30', 20: 'bg-secondary/20', 10: 'bg-secondary/10' };
  const down = { 30: 'bg-error/30', 20: 'bg-error/20', 10: 'bg-error/10' };
  return { bg: (change >= 0 ? up : down)[level], weight: level >= 20 ? 'font-bold' : 'font-semibold' };
}
const pct = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;

function SectorGrid({ sectors }) {
  const [tf, setTf] = useState('1D');
  const navigate = useNavigate();
  const list = sectors[tf];
  return (
    <div className={cx('col-span-12 xl:col-span-4', PANEL)}>
      <div>
        <PanelTitle icon="grid_view" title="GICS Sector Performance">
          <Segmented options={['1D', '1W', '1M']} value={tf} onChange={setTf} />
        </PanelTitle>
        <div className="grid grid-cols-3 gap-1 my-space-xs">
          {list.map((s) => {
            const h = heatClass(s.change);
            if (s.alert) {
              return (
                <div key={s.symbol} onClick={() => navigate('/sectors')} className="col-span-2 p-space-xs rounded bg-tertiary-container/30 flex flex-col justify-between h-14 hover:brightness-110 cursor-pointer transition-all">
                  <div className="flex items-center justify-between">
                    <span className="font-data-mono-sm text-data-mono-sm font-bold text-on-surface">{s.symbol}</span>
                    <span className="font-label-sm text-label-sm text-error">{s.alert}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-label-sm text-label-sm text-on-surface truncate">{s.name}</span>
                    <span className="font-data-mono-sm text-data-mono-sm font-bold text-tertiary-container">{pct(s.change)}</span>
                  </div>
                </div>
              );
            }
            return (
              <div key={s.symbol} onClick={() => navigate('/sectors')} className={cx('p-space-xs rounded flex flex-col justify-between h-14 hover:brightness-110 cursor-pointer transition-all', h.bg)}>
                <div className="flex items-center justify-between">
                  <span className="font-data-mono-sm text-data-mono-sm font-bold text-on-surface">{s.symbol}</span>
                  {s.leader && <span className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                </div>
                <span className="font-label-sm text-label-sm text-on-surface truncate">{s.name}</span>
                <span className={cx('font-data-mono-sm text-data-mono-sm', h.weight, s.change >= 0 ? 'text-secondary' : 'text-error')}>{pct(s.change)}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-space-sm pt-space-xs flex items-center justify-between font-label-sm text-label-sm text-outline">
        <span>{sectors.rotation}</span>
        <Link className="text-primary hover:underline flex items-center gap-1 font-medium" to="/sectors">
          Full Sectors Page <Icon name="arrow_forward" className="text-[14px]" />
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------ What flipped today ------------------------------ */
function FlipChip({ rating, bold }) {
  const tone = rating === 'HOLD' ? chip('muted') : ratingChip(rating);
  return <span className={cx('px-1 py-0.5 rounded text-[12px] font-data-mono-sm', bold && 'font-bold', tone)}>{rating}</span>;
}

function FlipsPanel({ flips }) {
  const navigate = useNavigate();
  return (
    <div className={cx('col-span-12 xl:col-span-4', PANEL)}>
      <div>
        <PanelTitle icon="published_with_changes" title="What Flipped Today">
          <span className="font-data-mono-sm text-data-mono-sm text-outline">{flips.length} Primary Flips</span>
        </PanelTitle>
        <div className="space-y-1">
          {flips.map((f) => (
            <div key={f.ticker} onClick={() => navigate(`/stock/${f.ticker}`)} className="p-space-xs rounded bg-surface-container-lowest hover:bg-surface-container-high transition-colors flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-space-sm">
                <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface w-12">{f.ticker}</span>
                <div className="flex items-center gap-1">
                  <FlipChip rating={f.from} />
                  <Icon name="arrow_forward" className={cx('text-[12px]', TEXT[f.arrowTone])} />
                  <FlipChip rating={f.to} bold={f.to !== 'HOLD'} />
                </div>
              </div>
              <div className="text-right">
                <span className={cx('font-data-mono-sm text-data-mono-sm font-bold block', TEXT[f.scoreTone])}>{f.score}</span>
                <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">
                  {f.price} <strong className={TEXT[f.changeTone]}>{f.change}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-space-sm pt-space-xs flex items-center justify-between">
        <span className="font-data-mono-sm text-data-mono-sm text-outline">AUTO-ALERT: DISPATCHED TO OMS</span>
        <button className="font-label-sm text-label-sm text-primary hover:underline font-medium" type="button" onClick={() => navigate('/auto-trade')}>
          Re-balance Auto-Trade
        </button>
      </div>
    </div>
  );
}

/* ------------------------------- AI daily brief --------------------------------- */
// Real API: status.state from AlphaVaneAPI news/brief.py. Demo data has no status (shown as online).
const BRIEF_DOT = { live: 'bg-secondary', noai: 'bg-warn', stale: 'bg-warn', error: 'bg-error', off: 'bg-outline' };
const SIDE_CHIP = {
  BULL: 'bg-secondary/20 text-secondary',
  BEAR: 'bg-error-container/20 text-error',
  MIXED: 'bg-primary/20 text-primary',
  NEUTRAL: 'bg-surface-container-highest text-on-surface-variant',
};

function Stars({ n }) {
  return (
    <span className="font-data-mono-sm text-[13px] tracking-tight text-warn" title={`AI impact estimate: ${n} of 5`} aria-label={`${n} of 5 stars`}>
      {'★'.repeat(n)}
      <span className="text-surface-bright">{'★'.repeat(5 - n)}</span>
    </span>
  );
}

// Bottom row (brief / news / earnings): one shared height on wide screens; each list fills its panel
// and scrolls inside it, so the three panels always line up whatever the number of items.
const ROW_PANEL = 'xl:h-[600px]';
const PANEL_BODY = 'flex-1 min-h-0 flex flex-col';
const SCROLL_LIST = 'flex-1 min-h-0 max-h-[380px] xl:max-h-none overflow-y-auto';
// Story lists (brief + headlines): one bordered box, alternating row fills (zebra).
const ZEBRA_LIST = cx(SCROLL_LIST, 'rounded border border-outline-variant/30 divide-y divide-outline-variant/20');
const ROW_BG = ['bg-surface-container-lowest', 'bg-surface-container'];

// First = when the story first appeared anywhere; latest = its most recent copy or update (shown only
// when it differs). Older payloads without these fields fall back to the single time.
function StoryTimes({ it }) {
  if (!it.firstTime) return it.ago ? <p className="font-data-mono-sm text-[11px] text-outline">{it.ago}</p> : null;
  return (
    <p className="font-data-mono-sm text-[11px] text-outline" title="First = when the story first appeared; latest = most recent copy or update">
      First <span className="text-on-surface-variant">{firstTime(it)}</span>
      {it.firstAgo && <span> ({it.firstAgo})</span>}
      {it.updated && <> · latest <span className="text-on-surface-variant">{lastTime(it)}</span></>}
    </p>
  );
}

function RatedStory({ it, index }) {
  return (
    <li className={cx('px-space-sm py-space-xs hover:bg-surface-container-high transition-colors', ROW_BG[index % 2])}>
      <div className="flex items-center gap-space-xs mb-0.5">
        <Stars n={it.stars} />
        <span className={cx('px-1 rounded font-data-mono-sm text-[11px] font-bold', SIDE_CHIP[it.side] ?? SIDE_CHIP.NEUTRAL)}>{it.side}</span>
        <KindTag kind={it.kind} />
        <span className="ml-auto font-data-mono-sm text-[11px] text-outline truncate">
          {it.source}
          {it.alsoCount > 0 && <span title="Same story from other feeds, merged"> · +{it.alsoCount}</span>}
        </span>
      </div>
      <StoryTimes it={it} />
      <a href={it.url} target="_blank" rel="noopener noreferrer" className="block font-body-sm text-body-sm text-on-surface font-medium leading-snug hover:text-primary">
        {it.title}
      </a>
      {it.text && <p className="font-label-sm text-label-sm text-on-surface-variant mt-0.5">{it.text}</p>}
      {it.tickers?.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 mt-1">
          {it.tickers.map((t) => (
            <Link key={t} to={`/stock/${t}`} className="px-1 py-0.5 rounded font-data-mono-sm text-[11px] bg-surface-container-highest border border-outline-variant/50 text-on-surface hover:text-primary hover:border-primary/50">
              {t}
            </Link>
          ))}
        </div>
      )}
    </li>
  );
}

// Opens the full-screen News Explorer (real data only).
function ExpandButton({ onClick, title = 'Open News Explorer: all past news with filters', label = 'Open News Explorer' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={label}
      className="p-0.5 rounded text-outline hover:text-primary hover:bg-surface-container-high transition-colors"
    >
      <Icon name="open_in_full" className="text-[16px]" />
    </button>
  );
}

function BriefPanel({ brief, range, onExpand }) {
  const st = brief.status;
  return (
    <div className={cx('col-span-12 xl:col-span-4', PANEL, ROW_PANEL)}>
      <div className={PANEL_BODY}>
        <PanelTitle icon="auto_awesome" title="AI Daily Quant Brief" badge={brief.badge ?? 'LLM Synced'} className="pb-space-xs">
          <div className="flex items-center gap-space-xs">
            <div className="flex items-center gap-1 font-label-sm text-label-sm text-outline" title={st?.lastError || undefined}>
              <span>{st?.label ?? 'Online'}</span>
              <div className={cx('w-2 h-2 rounded-full', BRIEF_DOT[st?.state ?? 'live'])} />
            </div>
            {onExpand && <ExpandButton onClick={onExpand} />}
          </div>
        </PanelTitle>
        {range && (
          <div className="flex items-center justify-between gap-space-xs mb-space-xs">
            <Segmented
              options={BRIEF_RANGES}
              value={range.hours}
              onChange={range.setHours}
              itemClassName="px-space-xs py-0.5 rounded font-label-md text-label-md"
            />
            {range.busy && <span className="font-label-sm text-label-sm text-outline">loading…</span>}
            <Segmented
              options={BRIEF_SORTS}
              value={range.sort}
              onChange={range.setSort}
              itemClassName="px-space-xs py-0.5 rounded font-label-md text-label-md"
            />
          </div>
        )}
        <p className="font-label-sm text-label-sm text-outline mb-space-sm">{brief.intro}</p>
        {brief.items.some((it) => it.stars) ? (
          <ul className={ZEBRA_LIST}>
            {brief.items.map((it, i) => <RatedStory key={it.id ?? it.title} it={it} index={i} />)}
          </ul>
        ) : (
          <ul className={cx(SCROLL_LIST, 'space-y-space-xs font-body-sm text-body-sm text-on-surface-variant')}>
            {brief.items.map((it) => (
              <li key={it.title} className="flex items-start gap-space-xs">
                <span className={cx('font-bold mt-0.5', TEXT[it.tone])}>•</span>
                <span>
                  <strong className="text-on-surface">{it.title}</strong> {it.text}
                </span>
              </li>
            ))}
          </ul>
        )}
        {brief.disclaimer && <p className="mt-space-xs font-label-sm text-[11px] text-outline italic">{brief.disclaimer}</p>}
      </div>
      <div className="mt-space-sm pt-space-xs bg-surface-container px-space-sm py-1 rounded flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
        <span>{st?.lastRatedAt ? `AI RATED ${localTime(st.lastRatedAt)} · ${st.pending ?? 0} PENDING` : brief.generated}</span>
        <span className="text-primary font-medium">{brief.engine}</span>
      </div>
    </div>
  );
}

/* --------------------------------- News & buzz ---------------------------------- */
const SENTIMENT_CHIP = {
  high: 'bg-surface-container-high text-outline',
  strongUp: 'bg-secondary-container/20 text-secondary-container font-semibold',
  down: 'bg-error-container/20 text-error font-semibold',
};

function NewsPanel({ news, onExpand }) {
  const [tab, setTab] = useState('headlines');
  const items = news[tab];
  return (
    <div className={cx('col-span-12 xl:col-span-5', PANEL, ROW_PANEL)}>
      <div className={PANEL_BODY}>
        <PanelTitle icon="feed" title="Institutional Wire & Buzz">
          <div className="flex items-center gap-space-xs">
            <Segmented
              options={[{ value: 'headlines', label: 'Top Headlines' }, { value: 'social', label: 'Social Buzz' }]}
              value={tab}
              onChange={setTab}
              itemClassName="px-space-xs py-0.5 rounded font-label-md text-label-md"
            />
            {onExpand && <ExpandButton onClick={onExpand} />}
          </div>
        </PanelTitle>
        <div className={ZEBRA_LIST}>
          {items.length === 0 && <p className="p-space-sm font-label-sm text-label-sm text-outline">Nothing to show yet.</p>}
          {items.map((n, i) => (
            <div key={n.url ?? n.title} className={cx('px-space-sm py-space-xs hover:bg-surface-container-high transition-colors', ROW_BG[i % 2])}>
              <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm mb-0.5">
                <span className="text-outline">{n.source}</span>
                <span className="flex items-center gap-1">
                  <KindTag kind={n.kind} />
                  <span className={cx('px-1 rounded', SENTIMENT_CHIP[n.sentimentTone])}>{n.sentiment}</span>
                </span>
              </div>
              <h3 className="font-headline-sm text-[0.8125rem] text-on-surface font-medium leading-snug">
                {n.url ? (
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="hover:text-primary">{n.title}</a>
                ) : (
                  n.title
                )}
              </h3>
              <div className="flex items-center gap-1 mt-1">
                {n.tickers.map((t) => (
                  <Link
                    key={t.symbol}
                    to={`/stock/${t.symbol}`}
                    className={cx(
                      'px-1 py-0.5 rounded font-data-mono-sm text-[12px]',
                      t.highlight ? 'bg-secondary-container/20 border border-secondary-container/40 text-secondary-container font-bold' : 'bg-surface-container-highest border border-outline-variant/50 text-on-surface hover:text-primary hover:border-primary/50',
                    )}
                  >
                    {t.symbol}
                  </Link>
                ))}
                <span className={cx('font-label-sm text-label-sm ml-auto', TEXT[n.metaTone])}>{n.meta}</span>
              </div>
              <div>
                {n.updated && <span className="font-data-mono-sm text-[11px] text-outline">latest copy {lastTime(n)}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-space-sm pt-space-xs bg-surface-container p-space-xs rounded flex items-center justify-between font-data-mono-sm text-data-mono-sm">
        <span className="text-outline">STOCKTWITS TICKER SENTIMENT:</span>
        <div className="flex items-center gap-space-sm">
          {news.stocktwits.map((s, i) => (
            <div key={s.ticker} className="contents">
              {i > 0 && <span className="text-surface-bright">•</span>}
              <span>
                {s.ticker}: <strong className="text-secondary font-bold">{s.value}</strong>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Weekly earnings -------------------------------- */
// Real API: every report of the top 2,000 stocks in the next 7 days, grouped by day, plus the Earnings
// Explorer popup (expand icon). Demo mode keeps the original panel (DemoEarningsPanel).
function LiveEarningsPanel() {
  const [explorer, setExplorer] = useState(false);
  const { data, isLoading, isError } = useGetEarningsUpcomingQuery(7, { pollingInterval: 60 * 60_000 });
  const items = data?.items ?? [];
  return (
    <div className={cx('col-span-12 xl:col-span-3', PANEL, ROW_PANEL)}>
      <div className={PANEL_BODY}>
        <PanelTitle icon="event_available" title="Weekly Earnings" badge={data ? `${data.total} reports` : undefined} className="pb-space-xs">
          <ExpandButton onClick={() => setExplorer(true)} title="Open Earnings Explorer: all reports with filters" label="Open Earnings Explorer" />
        </PanelTitle>
        {data?.stale && (
          <div className="mb-space-xs px-space-xs py-1 rounded bg-warn/10 ring-1 ring-warn/25 flex items-start gap-1 font-label-sm text-[11px] leading-snug text-on-surface-variant" title={data.staleNote}>
            <Icon name="warning" className="text-[14px] text-warn leading-none mt-px" />
            <span>{data.staleNote}</span>
          </div>
        )}
        <div className={cx(SCROLL_LIST, 'rounded border border-outline-variant/30')}>
          {isLoading && <div className="p-space-sm font-body-sm text-body-sm text-outline">Loading…</div>}
          {isError && <div className="p-space-sm font-body-sm text-body-sm text-error">Could not load earnings.</div>}
          {data && !items.length && <div className="p-space-sm font-body-sm text-body-sm text-outline">No reports in the next 7 days.</div>}
          {items.map((e, i) => {
            const head = i === 0 || items[i - 1].date !== e.date;
            return (
              <Fragment key={`${e.ticker}-${e.date}`}>
                {head && (
                  <div className="sticky top-0 z-[1] px-space-sm py-1 bg-surface-container-high/95 backdrop-blur flex items-center justify-between border-b border-outline-variant/30">
                    <span className="font-label-md text-label-md font-semibold text-on-surface">{dayLabel(e.date)}</span>
                    <span className="font-label-sm text-[11px] text-outline">{data.dayCounts.find((d) => d.date === e.date)?.count} reports</span>
                  </div>
                )}
                <Link
                  to={`/stock/${e.ticker}`}
                  title={`${e.name} · ${e.hourLabel} · EPS est ${e.epsEstimate} · Revenue est ${e.revenueEstimate}`}
                  className={cx('px-space-sm py-1.5 flex items-center justify-between gap-space-sm hover:bg-surface-container-high transition-colors border-b border-outline-variant/15', ROW_BG[i % 2])}
                >
                  <div className="min-w-0 flex items-center gap-space-sm">
                    <TickerLogo ticker={e.ticker} size={28} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{e.ticker}</span>
                        <HourChip hour={e.hour} />
                        <RatingChip rating={e.rating} />
                      </div>
                      <div className="font-label-sm text-[11px] text-outline truncate">{e.name} · EPS {e.epsEstimate}</div>
                    </div>
                  </div>
                  <AvgMove item={e} />
                </Link>
              </Fragment>
            );
          })}
        </div>
      </div>
      <div className="mt-space-sm pt-space-xs flex items-center justify-between font-label-sm text-label-sm text-outline">
        <span>Top 2,000 stocks · next 7 days</span>
        <button type="button" onClick={() => setExplorer(true)} className="text-primary hover:underline font-medium">All reports</button>
      </div>
      {explorer && <EarningsExplorer onClose={() => setExplorer(false)} />}
    </div>
  );
}

function EarningsPanel({ earnings }) {
  return IS_DEMO ? <DemoEarningsPanel earnings={earnings} /> : <LiveEarningsPanel />;
}

function DemoEarningsPanel({ earnings }) {
  return (
    <div className={cx('col-span-12 xl:col-span-3', PANEL, ROW_PANEL)}>
      <div className={PANEL_BODY}>
        <PanelTitle icon="event_available" title="Weekly Earnings">
          <Link className="font-label-sm text-label-sm text-primary hover:underline font-medium" to="/earnings">Calendar</Link>
        </PanelTitle>
        <div className={cx(SCROLL_LIST, 'space-y-space-xs')}>
          {earnings.items.map((e) => (
            <Link
              key={e.ticker}
              to={`/stock/${e.ticker}`}
              className={cx('p-space-xs rounded bg-surface-container-lowest flex items-center justify-between hover:bg-surface-container transition-colors', e.highlight && 'ring-1 ring-secondary/30')}
            >
              <div>
                <div className="flex items-center gap-1">
                  <span className={cx('font-data-mono-md text-data-mono-md font-bold', e.highlight ? 'text-secondary' : 'text-on-surface')}>{e.ticker}</span>
                  {e.rating ? (
                    <span className={cx('px-1 py-0.5 rounded text-[11px] font-data-mono-sm font-bold', ratingChip(e.rating))}>{e.rating}</span>
                  ) : (
                    <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{e.price}</span>
                  )}
                </div>
                <span className="font-label-sm text-label-sm text-outline">{e.when}</span>
              </div>
              <div className="text-right">
                <span className="font-data-mono-sm text-data-mono-sm text-outline block">Implied Move</span>
                <span className={cx('font-data-mono-md text-data-mono-md', e.highlight ? 'font-bold text-secondary' : 'font-semibold text-primary')}>{e.move}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
      <div className="mt-space-sm pt-space-xs flex items-center justify-between font-label-sm text-label-sm text-outline">
        <span>{earnings.footer}</span>
        <button className="text-primary hover:underline font-medium" type="button">Vol Straddles</button>
      </div>
    </div>
  );
}

// Real mode: news is re-read every minute (the collector, AlphaVaneAPI `manage.py run_news`, adds it in
// the background). The first values come inside home/dashboard, so nothing waits on these polls.
const NEWS_POLL = { pollingInterval: 60_000, skip: IS_DEMO, refetchOnFocus: true };

// Time range of the brief (real data only): last 12 hours, 24 hours or 7 days, most important first.
const BRIEF_RANGES = [
  { value: 12, label: '12H' },
  { value: 24, label: '24H' },
  { value: 168, label: '7D' },
];

// Order of the brief: Top = most stars first (default); Trending = stars minus 1 per 3 hours of age,
// so an old big story moves down; Latest = newest first.
const BRIEF_SORTS = [
  { value: 'impact', label: 'Top' },
  { value: 'trending', label: 'Trending' },
  { value: 'newest', label: 'Latest' },
];

function LiveBriefPanel({ fallback, onExpand }) {
  const [hours, setHours] = useState(12);
  const [sort, setSort] = useState('impact');
  const { data, isFetching } = useGetNewsBriefQuery({ hours, sort }, NEWS_POLL);
  const range = IS_DEMO ? null : { hours, setHours, sort, setSort, busy: isFetching };
  // Before the first answer for a new range arrives, keep showing the last one (or the dashboard's).
  return <BriefPanel brief={data ?? fallback} range={range} onExpand={onExpand} />;
}

function LiveNewsPanel({ fallback, onExpand }) {
  const { data } = useGetNewsHeadlinesQuery(undefined, NEWS_POLL);
  return <NewsPanel news={data ? { ...fallback, headlines: data.headlines } : fallback} onExpand={onExpand} />;
}

/** Bottom-row news panels plus the News Explorer popup they open (expand icon; real data only). */
function NewsRow({ d }) {
  const [explorer, setExplorer] = useState(null); // null = closed, else the sort it opens with
  const open = IS_DEMO ? undefined : (sort) => () => setExplorer(sort);
  return (
    <>
      <LiveBriefPanel fallback={d.brief} onExpand={open?.('impact')} />
      <LiveNewsPanel fallback={d.news} onExpand={open?.('newest')} />
      {explorer && <NewsExplorer initialSort={explorer} onClose={() => setExplorer(null)} />}
    </>
  );
}

export default function HomePage() {
  const query = useGetHomeDashboardQuery();
  return (
    <QueryState query={query}>
      {(d) => (
        <div className="flex flex-col w-full gap-space-sm pb-space-lg">
          <MacroStrip strip={d.macroStrip} />
          <div className="grid grid-cols-12 gap-gutter">
            <SentimentEngine s={d.sentiment} />
            <RegimePanel r={d.regime} />
          </div>
          <RatingBuckets buckets={d.ratingBuckets} scope={d.ratingScope} />
          <div className="grid grid-cols-12 gap-gutter">
            <BreadthPanel b={d.breadth} />
            <SectorGrid sectors={d.sectors} />
            <FlipsPanel flips={d.flips} />
          </div>
          <div className="grid grid-cols-12 gap-gutter">
            <NewsRow d={d} />
            <EarningsPanel earnings={d.earnings} />
          </div>
        </div>
      )}
    </QueryState>
  );
}
