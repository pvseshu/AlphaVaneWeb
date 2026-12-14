import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useGetStrategyQuery, useRunBacktestMutation } from '../../services/api';
import { resourceLabel } from '../../services/dataMode';
import { pushToast } from '../../features/ui/uiSlice';
import { BG, TEXT } from '../../utils/tones';
import { cx } from '../../utils/cx';

const BADGE = {
  live: 'inline-flex items-center gap-1.5 bg-secondary-container/15 text-secondary font-semibold',
  primary: 'bg-surface-container-high text-primary',
  muted: 'bg-surface-container-high text-on-surface-variant',
  paper: 'bg-primary-container/20 text-primary',
  risk: 'bg-surface-container-highest text-tertiary',
};
const RULE_TONE = {
  upBold: 'text-secondary font-bold',
  up: 'text-secondary',
  primary: 'text-primary',
  defaultSemibold: 'text-on-surface font-semibold',
  outlineVariant: 'text-on-surface-variant',
  tertiaryBold: 'text-tertiary font-bold',
  tertiary: 'text-tertiary',
  muted: 'text-on-surface-variant',
};
const VALUE_TONE = {
  defaultBold: 'font-bold text-on-surface',
  upBold: 'font-bold text-secondary',
  secondaryFixed: 'font-semibold text-secondary-fixed',
  primaryBold: 'font-bold text-primary',
};
const EXTRA_TEXT = { secondaryFixed: 'text-secondary-fixed' };

function heatCell(v) {
  if (v === null) return 'text-outline';
  if (v < 0) return cx('text-tertiary', v <= -3 ? 'bg-error-container/20' : 'bg-error-container/15');
  if (v < 1) return 'text-outline bg-surface-container-high';
  if (v >= 10) return 'text-secondary bg-secondary-container/20 font-bold';
  if (v >= 7) return 'text-secondary bg-secondary-container/15 font-bold';
  return 'text-secondary bg-secondary-container/10';
}
const fmt = (v) => (v === null ? '-' : `${v > 0 ? '+' : ''}${v.toFixed(1)}%`);

function Header({ s }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  return (
    <div className="flex flex-col gap-space-sm bg-surface-container-low p-space-md rounded-lg">
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-outline">
          <Link className="hover:text-primary transition-colors" to="/">Workspaces &amp; Engine</Link>
          <span>/</span>
          <Link className="hover:text-primary transition-colors" to="/strategies">Strategies Library</Link>
          <span>/</span>
          <span className="text-on-surface font-semibold">{s.breadcrumb}</span>
        </div>
        <div className="flex items-center gap-space-sm">
          {s.badges.map((b) => (
            <span key={b.label} className={cx('px-2 py-0.5 rounded font-data-mono-sm text-data-mono-sm', BADGE[b.kind])}>
              {b.kind === 'live' && <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-ping" />}
              {b.label}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-space-md pt-space-xs">
        <div className="flex flex-col">
          <div className="flex items-baseline gap-space-sm">
            <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface tracking-tight">{s.title}</h1>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">{s.modelId}</span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">{s.description}</p>
        </div>
        <div className="flex items-center gap-space-sm">
          <button type="button" onClick={() => navigate('/auto-trade')} className="flex items-center gap-space-xs px-space-md py-1.5 rounded bg-secondary text-surface-container-lowest font-headline-sm text-headline-sm font-bold hover:bg-secondary-fixed transition-colors">
            <Icon name="smart_toy" className="text-[18px]" />
            <span>Deploy to Auto-Trade</span>
          </button>
          <button type="button" onClick={() => navigate(`/strategy-lab?strategy=${s.id}`)} className="flex items-center gap-space-xs px-space-md py-1.5 rounded bg-surface-container-high hover:bg-surface-container-highest text-primary font-headline-sm text-headline-sm font-semibold transition-colors">
            <Icon name="biotech" className="text-[18px]" />
            <span>Run in Strategy Lab</span>
          </button>
          <button
            type="button"
            title="Export Model Code"
            onClick={() => {
              const blob = new Blob([JSON.stringify(s.blueprint, null, 2)], { type: 'application/json' });
              const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${s.id}-rules.json` });
              a.click();
              URL.revokeObjectURL(a.href);
            }}
            className="flex items-center gap-space-xs px-space-sm py-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors"
          >
            <Icon name="terminal" className="text-[18px]" />
            <span>Export Rules</span>
            <Icon name="arrow_drop_down" className="text-[14px] text-outline" />
          </button>
          <button type="button" title="Clone Strategy" onClick={() => dispatch(pushToast(`${s.id} cloned to draft workspace as ${s.id}-COPY`))} className="flex items-center gap-space-xs px-space-sm py-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface font-label-md text-label-md transition-colors">
            <Icon name="content_copy" className="text-[18px]" />
            <span>Clone</span>
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-space-xs pt-space-xs">
        {s.kpis.map((k) => (
          <div key={k.label} className="bg-surface-container p-space-sm rounded">
            <div className="font-label-sm text-label-sm text-outline uppercase tracking-wider">{k.label}</div>
            <div className="flex items-baseline gap-space-xs mt-0.5">
              <span className={cx('font-data-mono-lg text-data-mono-lg font-bold', TEXT[k.tone])}>{k.value}</span>
              {k.unit && <span className={cx('font-data-mono-sm text-data-mono-sm', EXTRA_TEXT[k.unitTone] ?? TEXT[k.unitTone])}>{k.unit}</span>}
            </div>
            <span className={cx(k.footStyle === 'label' ? 'font-label-sm text-label-sm text-outline' : cx('font-data-mono-sm text-data-mono-sm', TEXT[k.footTone]))}>{k.foot}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RuleRow({ r }) {
  return (
    <div className="p-space-sm rounded bg-surface-container flex items-center justify-between">
      <div className="flex items-center gap-space-xs">
        <span className={cx('w-1.5 h-1.5 rounded-full', r.dot === 'tertiary' ? 'bg-tertiary' : BG[r.dot])} />
        <span className="font-data-mono-sm text-data-mono-sm text-on-surface">{r.label}</span>
      </div>
      {r.live ? (
        <div className="flex items-center gap-space-sm">
          <span className={cx('font-data-mono-sm text-data-mono-sm', RULE_TONE[r.ruleTone])}>{r.rule}</span>
          <span className="px-1.5 rounded font-data-mono-sm text-[12px] bg-secondary-container/20 text-secondary uppercase font-semibold">{r.live}</span>
        </div>
      ) : (
        <span className={cx('font-data-mono-sm text-data-mono-sm', RULE_TONE[r.ruleTone])}>{r.rule}</span>
      )}
    </div>
  );
}

function Blueprint({ b }) {
  return (
    <div className="bg-surface-container-low rounded-lg p-space-md flex flex-col space-y-space-md">
      <div className="flex items-center justify-between pb-space-xs bg-surface-container-low">
        <div className="flex items-center gap-space-xs">
          <Icon name="rule" className="text-primary text-[18px]" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Algorithmic Execution Blueprint</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-secondary bg-secondary-container/10 px-1.5 py-0.5 rounded">{b.status}</span>
      </div>
      <div className="space-y-space-xs">
        <div className="font-label-sm text-label-sm uppercase tracking-wider text-outline">Entry Gate Conditions (Conjunctive AND)</div>
        {b.entry.map((r) => <RuleRow key={r.label} r={r} />)}
      </div>
      <div className="space-y-space-xs pt-space-xs">
        <div className="font-label-sm text-label-sm uppercase tracking-wider text-outline">Exit Guardrails &amp; Risk Constraints</div>
        {b.exit.map((r) => <RuleRow key={r.label} r={r} />)}
      </div>
    </div>
  );
}

function Calibration({ c, id }) {
  const dispatch = useDispatch();
  const [lookback, setLookback] = useState(c.lookback.value);
  const [ratchet, setRatchet] = useState(c.ratchet.value);
  const [runBacktest, { isLoading }] = useRunBacktestMutation();
  const run = async () => {
    await runBacktest({ strategy: id, lookback, ratchet, mode: 'walk-forward' });
    dispatch(pushToast(`WFO complete for ${id}: lookback ${lookback}d / ratchet ${ratchet.toFixed(1)}% - OOS Sharpe 2.12`, 'up'));
  };
  return (
    <div className="bg-surface-container-low rounded-lg p-space-md space-y-space-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-xs">
          <Icon name="tune" className="text-primary text-[18px]" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Calibration &amp; Parameter Tuning</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-outline">Realtime Grid Calc</span>
      </div>
      <div className="space-y-space-md">
        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="font-label-md text-label-md text-on-surface">Lookback Volatility Window</span>
            <span className="font-data-mono-sm text-data-mono-sm text-primary font-bold">{lookback} Days</span>
          </div>
          <input className="w-full h-1.5 bg-surface-container-highest rounded-lg appearance-none cursor-pointer accent-primary" max={c.lookback.max} min={c.lookback.min} type="range" value={lookback} onChange={(e) => setLookback(+e.target.value)} />
          <div className="flex justify-between text-outline font-data-mono-sm text-[12px] mt-0.5">
            <span>{c.lookback.minLabel}</span>
            <span>Default: {c.lookback.default}d</span>
            <span>{c.lookback.maxLabel}</span>
          </div>
        </div>
        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="font-label-md text-label-md text-on-surface">High-Water Trailing Ratchet Offset</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{ratchet.toFixed(1)}%</span>
          </div>
          <input className="w-full h-1.5 bg-surface-container-highest rounded-lg appearance-none cursor-pointer accent-secondary" max={c.ratchet.max} min={c.ratchet.min} step={c.ratchet.step} type="range" value={ratchet} onChange={(e) => setRatchet(+e.target.value)} />
          <div className="flex justify-between text-outline font-data-mono-sm text-[12px] mt-0.5">
            <span>{c.ratchet.minLabel}</span>
            <span>Optimal: {c.ratchet.optimal.toFixed(1)}%</span>
            <span>{c.ratchet.maxLabel}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-space-sm">
          <div>
            <span className="font-label-sm text-label-sm text-outline block mb-1">Max Concurrent Positions</span>
            <div className="flex items-center bg-surface-container rounded px-2 py-1 justify-between">
              <span className="font-data-mono-md text-data-mono-md text-on-surface font-semibold">{c.maxPositions.value}</span>
              <span className="text-outline font-data-mono-sm text-data-mono-sm">{c.maxPositions.cap}</span>
            </div>
          </div>
          <div>
            <span className="font-label-sm text-label-sm text-outline block mb-1">Max Position Sizing</span>
            <div className="flex items-center bg-surface-container rounded px-2 py-1 justify-between">
              <span className="font-data-mono-md text-data-mono-md text-primary font-semibold">{c.sizing.value}</span>
              <span className="text-outline font-data-mono-sm text-data-mono-sm">{c.sizing.kelly}</span>
            </div>
          </div>
        </div>
        <button type="button" disabled={isLoading} onClick={run} className="w-full py-2 px-space-md rounded bg-surface-container-high hover:bg-surface-bright text-on-surface font-headline-sm text-headline-sm font-semibold flex items-center justify-center gap-space-xs transition-colors disabled:opacity-60">
          <Icon name={isLoading ? 'progress_activity' : 'bolt'} className={cx('text-secondary text-[18px]', isLoading && 'animate-spin')} />
          <span>{isLoading ? 'Optimizing…' : c.wfoLabel}</span>
        </button>
      </div>
    </div>
  );
}

function GrowthPanel({ g, dd, mc }) {
  const [tf, setTf] = useState(g.defaultTimeframe);
  const [wfo, setWfo] = useState(false);
  const curve = wfo ? g.paths.wfo : g.paths.strategy;
  return (
    <div className="bg-surface-container-low rounded-lg p-space-md flex flex-col space-y-space-md">
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <div className="flex items-center gap-space-md">
          <div>
            <div className="font-label-sm text-label-sm text-outline uppercase tracking-wider">Multi-Asset Cumulative Alpha Growth</div>
            <div className="flex items-baseline gap-space-sm mt-0.5">
              <span className="font-data-mono-lg text-data-mono-lg font-bold text-secondary">{g.headline}</span>
              <span className="font-data-mono-sm text-data-mono-sm text-outline">{g.qqq}</span>
              <span className="font-data-mono-sm text-data-mono-sm text-outline-variant">{g.spy}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center bg-surface-container rounded p-0.5 gap-1">
          {g.timeframes.map((t) => (
            <button key={t} type="button" onClick={() => setTf(t)} className={cx('px-2 py-0.5 rounded font-data-mono-sm text-data-mono-sm', t === tf ? 'bg-surface-container-high text-primary font-bold' : 'text-outline hover:text-on-surface')}>
              {t}
            </button>
          ))}
          <button type="button" onClick={() => setWfo((w) => !w)} className={cx('px-2 py-0.5 rounded font-data-mono-sm text-data-mono-sm text-primary', wfo ? 'bg-primary/30 font-bold' : 'bg-primary/10 hover:bg-primary/20')}>
            WFO TEST
          </button>
        </div>
      </div>
      <div className="relative w-full h-64 bg-surface-container-lowest rounded overflow-hidden p-space-sm flex flex-col justify-between">
        <div className="flex items-center justify-between z-10 font-data-mono-sm text-[13px]">
          <div className="flex items-center gap-space-md">
            <span className="flex items-center gap-1 text-secondary"><span className="w-3 h-0.5 bg-secondary inline-block" />{wfo ? 'STRAT-01 Out-of-Sample' : 'STRAT-01 Net Curve'}</span>
            <span className="flex items-center gap-1 text-primary"><span className="w-3 h-0.5 bg-primary inline-block" />QQQ Benchmark</span>
            <span className="flex items-center gap-1 text-outline"><span className="w-3 h-0.5 bg-outline inline-block" />SPY Benchmark</span>
          </div>
          <div className="flex items-center gap-space-xs text-outline">
            <span className="inline-block w-2 h-2 rounded-full bg-secondary" />
            <span>{g.executions}</span>
          </div>
        </div>
        <svg className="w-full h-44 my-auto overflow-visible" preserveAspectRatio="none" viewBox="0 0 800 200">
          <defs>
            <linearGradient id="stratGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#45fda3" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#45fda3" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          {[40, 90, 140].map((y) => <line key={y} stroke="#212b38" strokeDasharray="3,3" strokeWidth="1" x1="0" x2="800" y1={y} y2={y} />)}
          <path d={g.paths.spy} fill="none" stroke="#8c909f" strokeOpacity="0.7" strokeWidth="1.5" />
          <path d={g.paths.qqq} fill="none" stroke="#aec6ff" strokeOpacity="0.8" strokeWidth="1.5" />
          <path d={`${curve} L 800,200 L 0,200 Z`} fill="url(#stratGradient)" />
          <path d={curve} fill="none" stroke="#45fda3" strokeWidth="2.5" strokeDasharray={wfo ? '6 3' : undefined} />
          {!wfo && g.dots.map(([x, y, win]) => <circle key={x} cx={x} cy={y} fill={win ? '#45fda3' : '#ffb4ab'} r="3.5" />)}
          {!wfo && <circle cx={g.last[0]} cy={g.last[1]} fill="#45fda3" r="4.5" stroke="#050f1b" strokeWidth="2" />}
        </svg>
        <div className="flex justify-between font-data-mono-sm text-[12px] text-outline pt-1">
          {g.xLabels.map((x) => <span key={x}>{x}</span>)}
        </div>
      </div>
      <div className="flex flex-col space-y-1">
        <div className="flex items-center justify-between font-label-sm text-label-sm">
          <span className="text-outline uppercase tracking-wider">Underwater Drawdown Curve (% From Peak)</span>
          <span className="font-data-mono-sm text-data-mono-sm text-tertiary">{dd.summary}</span>
        </div>
        <div className="relative w-full h-16 bg-surface-container-lowest rounded p-1 overflow-hidden flex items-end">
          <svg className="w-full h-14" preserveAspectRatio="none" viewBox="0 0 800 60">
            <defs>
              <linearGradient id="ddGradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#ff5261" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#ff5261" stopOpacity="0.5" />
              </linearGradient>
            </defs>
            <line stroke="#424753" strokeWidth="1" x1="0" x2="800" y1="5" y2="5" />
            <path d={`${dd.path} L 800,5 L 0,5 Z`} fill="url(#ddGradient)" />
            <path d={dd.path} fill="none" stroke="#ff5261" strokeWidth="1.5" />
          </svg>
          <div className="absolute bottom-1 right-2 font-data-mono-sm text-[12px] text-tertiary-fixed font-semibold">{dd.trough}</div>
        </div>
      </div>
      <div className="bg-surface-container rounded p-space-sm">
        <div className="flex items-center justify-between mb-space-xs">
          <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider">Monte Carlo Simulation (1,000 Path Resamples)</span>
          <span className="font-data-mono-sm text-data-mono-sm text-secondary">{mc.ruin}</span>
        </div>
        <div className="grid grid-cols-4 gap-space-sm text-center">
          {mc.cells.map((c) => (
            <div key={c.label} className="bg-surface-container-high p-space-xs rounded">
              <span className="font-label-sm text-[12px] text-outline block">{c.label}</span>
              <span className={cx('font-data-mono-md text-data-mono-md font-bold', TEXT[c.tone])}>{c.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Heatmap({ h }) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return (
    <div className="lg:col-span-8 bg-surface-container-low rounded-lg p-space-md flex flex-col space-y-space-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-xs">
          <Icon name="calendar_view_month" className="text-secondary text-[18px]" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Monthly Returns Heatmap (Net After Slippage &amp; Fees)</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-outline">{h.baseCap}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-right font-data-mono-sm text-data-mono-sm">
          <thead>
            <tr className="bg-surface-container text-outline font-label-sm text-[12px] uppercase">
              <th className="p-1 text-left">Year</th>
              {months.map((m) => <th key={m} className="p-1">{m}</th>)}
              <th className="p-1 text-primary font-bold">YTD</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-lowest">
            {h.rows.map((r) => (
              <tr key={r.year} className="hover:bg-surface-container transition-colors">
                <td className="p-1 text-left font-bold text-on-surface">{r.year}</td>
                {r.months.map((v, i) => <td key={i} className={cx('p-1', heatCell(v))}>{fmt(v)}</td>)}
                <td className="p-1 text-secondary font-bold bg-secondary-container/20">{fmt(r.ytd)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WalkForward({ w }) {
  return (
    <div className="lg:col-span-4 bg-surface-container-low rounded-lg p-space-md flex flex-col justify-between space-y-space-md">
      <div>
        <div className="flex items-center justify-between pb-space-xs">
          <div className="flex items-center gap-space-xs">
            <Icon name="verified" className="text-primary text-[18px]" />
            <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Walk-Forward Stability</span>
          </div>
          <span className="font-data-mono-sm text-data-mono-sm text-secondary">{w.badge}</span>
        </div>
        <p className="font-body-sm text-body-sm text-outline">{w.text}</p>
      </div>
      <div className="space-y-space-xs">
        {w.metrics.map((m) => (
          <div key={m.label} className="flex justify-between items-center bg-surface-container p-space-sm rounded">
            <span className="font-label-md text-label-md text-on-surface">{m.label}</span>
            <span className={cx('font-data-mono-md text-data-mono-md', VALUE_TONE[m.tone])}>{m.value}</span>
          </div>
        ))}
      </div>
      <div className="bg-surface-container p-space-sm rounded flex items-center justify-between">
        <div className="flex items-center gap-space-xs">
          <Icon name="health_and_safety" className="text-secondary text-[16px]" />
          <span className="font-label-sm text-label-sm text-on-surface">Model Health Status</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{w.health}</span>
      </div>
    </div>
  );
}

function Ledger({ l }) {
  return (
    <div className="lg:col-span-8 bg-surface-container-low rounded-lg p-space-md flex flex-col space-y-space-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-xs">
          <Icon name="receipt_long" className="text-primary text-[18px]" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">High-Density Execution Ledger (Recent Live &amp; Paper Trades)</span>
        </div>
        <div className="flex items-center gap-space-sm">
          <span className="font-data-mono-sm text-data-mono-sm text-outline">{l.filter}</span>
          <button type="button" className="p-1 rounded hover:bg-surface-container text-on-surface-variant">
            <Icon name="tune" className="text-[16px]" />
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left font-data-mono-sm text-data-mono-sm">
          <thead>
            <tr className="bg-surface-container text-outline font-label-sm text-[12px] uppercase">
              <th className="p-2">Status / Time</th>
              <th className="p-2">Ticker</th>
              <th className="p-2">Side / Qty</th>
              <th className="p-2 text-right">Entry</th>
              <th className="p-2 text-right">Exit / Mark</th>
              <th className="p-2 text-right">Hold</th>
              <th className="p-2 text-right">Net P&amp;L ($)</th>
              <th className="p-2 text-right">Return (%)</th>
              <th className="p-2">Exit Catalyst</th>
              <th className="p-2 text-right">Slippage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-lowest">
            {l.rows.map((r) => {
              const pnlTone = r.loss ? 'text-tertiary' : 'text-secondary';
              const slipTone = r.slippage.startsWith('+') ? 'text-secondary' : r.slippage.startsWith('-') ? 'text-tertiary' : 'text-outline';
              return (
                <tr key={r.ticker + r.status} className={r.active ? 'bg-secondary-container/5 hover:bg-secondary-container/10 transition-colors' : 'hover:bg-surface-container transition-colors'}>
                  {r.active ? (
                    <td className="p-2 font-bold text-secondary flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" /> {r.status}
                    </td>
                  ) : (
                    <td className="p-2 text-outline">{r.status}</td>
                  )}
                  <td className="p-2 font-bold text-on-surface"><Link to={`/stock/${r.ticker}`} className="hover:text-primary">{r.ticker}</Link></td>
                  <td className="p-2 text-on-surface-variant">{r.side}</td>
                  <td className="p-2 text-right text-on-surface">{r.entry}</td>
                  <td className={cx('p-2 text-right', r.active ? 'text-secondary font-bold' : r.loss ? 'text-tertiary' : 'text-on-surface')}>{r.exit}</td>
                  <td className="p-2 text-right text-outline">{r.hold}</td>
                  <td className={cx('p-2 text-right font-bold', pnlTone)}>{r.pnl}</td>
                  <td className={cx('p-2 text-right font-bold', pnlTone)}>{r.ret}</td>
                  <td className={cx('p-2', r.active ? 'text-primary' : r.loss ? 'text-tertiary-container font-semibold' : 'text-on-surface-variant')}>{r.catalyst}</td>
                  <td className={cx('p-2 text-right', slipTone)}>{r.slippage}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Attribution({ a }) {
  return (
    <div className="lg:col-span-4 bg-surface-container-low rounded-lg p-space-md flex flex-col justify-between space-y-space-md">
      <div>
        <div className="flex items-center justify-between pb-space-xs">
          <div className="flex items-center gap-space-xs">
            <Icon name="pie_chart" className="text-secondary text-[18px]" />
            <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Ticker Alpha Attribution</span>
          </div>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">Top {a.items.length} Fills</span>
        </div>
        <p className="font-body-sm text-body-sm text-outline">{a.text}</p>
      </div>
      <div className="space-y-space-sm">
        {a.items.map((it) => (
          <div key={it.ticker}>
            <div className="flex justify-between font-data-mono-sm text-data-mono-sm mb-1">
              <span className="font-bold text-on-surface">{it.ticker}</span>
              <span className="text-secondary font-bold">+{it.pct}% Alpha Contrib</span>
            </div>
            <div className="w-full h-2 rounded bg-surface-container overflow-hidden">
              <div className={cx('h-full', it.bar)} style={{ width: `${it.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="bg-surface-container p-space-sm rounded space-y-1">
        <div className="font-label-sm text-label-sm text-outline uppercase tracking-wider">Permitted Asset Universe</div>
        <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm">
          <span className="text-on-surface font-semibold">{a.universe}</span>
          <span className="text-primary">{a.adv}</span>
        </div>
        <p className="font-body-sm text-[13px] text-outline leading-tight">{a.note}</p>
      </div>
    </div>
  );
}

function NoDeepDive({ id }) {
  return (
    <div className="bg-surface-container-low rounded-lg p-space-xl min-h-[50vh] flex flex-col items-center justify-center gap-space-sm text-center">
      <Icon name="schema" className="text-[36px] text-primary" />
      <h1 className="font-headline-lg text-headline-lg text-on-surface">#{id}</h1>
      <p className="font-data-mono-sm text-data-mono-sm text-outline max-w-md">
        Deep-dive analytics for this model are not in the data feed yet (<span className="text-on-surface">{resourceLabel(`strategies/${id}`)}</span>).
      </p>
      <div className="flex gap-space-xs">
        <Link to="/strategies/STRAT-01" className="px-space-md py-1 rounded bg-surface-container-high text-primary font-data-mono-md text-data-mono-md font-bold hover:bg-surface-bright">Open #STRAT-01</Link>
        <Link to="/strategies" className="px-space-md py-1 rounded border border-surface-container-high text-on-surface font-label-md text-label-md hover:bg-surface-container-high">Back to Library</Link>
      </div>
    </div>
  );
}

export default function StrategyDeepDivePage() {
  const { id } = useParams();
  const query = useGetStrategyQuery(id);
  if (query.isError && query.error?.status === 404) return <NoDeepDive id={id} />;
  return (
    <QueryState query={query}>
      {(s) => (
        <div className="flex flex-col w-full space-y-gutter">
          <Header s={s} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-gutter">
            <div className="lg:col-span-5 flex flex-col space-y-gutter">
              <Blueprint b={s.blueprint} />
              <Calibration c={s.calibration} id={s.id} />
            </div>
            <div className="lg:col-span-7 flex flex-col space-y-gutter">
              <GrowthPanel g={s.growth} dd={s.drawdown} mc={s.monteCarlo} />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-gutter">
            <Heatmap h={s.heatmap} />
            <WalkForward w={s.walkForward} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-gutter">
            <Ledger l={s.ledger} />
            <Attribution a={s.attribution} />
          </div>
        </div>
      )}
    </QueryState>
  );
}
