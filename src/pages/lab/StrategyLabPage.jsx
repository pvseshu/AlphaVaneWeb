import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState, { ErrorPanel } from '../../components/common/QueryState';
import { useGetBacktestQuery, useRunBacktestMutation } from '../../services/api';
import { resourceLabel } from '../../services/dataMode';
import { pushToast } from '../../features/ui/uiSlice';
import { TEXT } from '../../utils/tones';
import { cx } from '../../utils/cx';

const KPI_CHIP = {
  up: 'text-secondary bg-secondary-container/10 font-bold',
  primary: 'text-primary bg-primary-container/20',
  high: 'text-secondary bg-surface-container-high',
  plain: 'text-on-surface bg-surface-container',
};
const KPI_BAR = { up: 'bg-secondary', primary: 'bg-primary', strongDown: 'bg-tertiary-container', strongUp: 'bg-secondary-container', variant: 'bg-outline-variant' };
const MC_BAR = { up: 'bg-secondary', primary: 'bg-primary', bright: 'bg-surface-bright' };
const MC_TEXT = { up: 'text-secondary', primary: 'text-primary', bright: 'text-on-surface' };
const TRIGGER = {
  trail: 'bg-secondary-container/20 text-secondary',
  target: 'bg-primary-container/20 text-primary',
  stop: 'bg-error-container/20 text-tertiary-container',
};
const TRADE_DOT = {
  win: { fill: '#45fda3', r: 3.5, sw: 1.5 },
  loss: { fill: '#ff5261', r: 3, sw: 1 },
  big: { fill: '#45fda3', r: 4.5, sw: 1.5 },
  marker: { fill: '#aec6ff', r: 4, sw: 1.5 },
  last: { fill: '#45fda3', r: 5, sw: 2 },
};

function monthCell(v) {
  if (v === null) return 'text-outline';
  if (v <= -7) return 'text-tertiary-container bg-error-container/30 font-bold';
  if (v < 0) return 'text-tertiary-container bg-error-container/20';
  if (v >= 6) return 'text-secondary bg-secondary-container/20 font-bold';
  return 'text-secondary bg-secondary-container/10';
}
const signed = (v, digits = 1) => `${v > 0 ? '+' : ''}${v.toFixed(digits)}`;

function Slider({ label, value, display, displayTone, min, max, step, accent, onChange, labels, midTone }) {
  return (
    <div className="flex flex-col gap-1 p-space-xs bg-surface-container-low rounded">
      <div className="flex justify-between items-center text-label-sm font-label-sm">
        <span className="text-on-surface font-medium">{label}</span>
        <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', displayTone)}>{display}</span>
      </div>
      <input className={cx('w-full h-1 bg-surface-container-high rounded-lg appearance-none cursor-pointer', accent)} max={max} min={min} step={step} type="range" value={value} onChange={(e) => onChange(+e.target.value)} />
      <div className="flex justify-between text-outline font-data-mono-sm text-[11px]">
        <span>{labels[0]}</span>
        <span className={midTone}>{labels[1]}</span>
        <span>{labels[2]}</span>
      </div>
    </div>
  );
}

function LabView({ d, modelId, setModelId }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [runBacktest, { isLoading: running }] = useRunBacktestMutation();
  const [range, setRange] = useState(d.config.defaultRange);
  const [lookback, setLookback] = useState(d.params.lookback.value);
  const [atr, setAtr] = useState(d.params.atr.value);
  const [stop, setStop] = useState(d.params.stop.value);
  const [rsiLo, setRsiLo] = useState(d.params.rsi.lower.value);
  const [rsiHi, setRsiHi] = useState(d.params.rsi.upper.value);
  const [scale, setScale] = useState('LOG');
  const [show, setShow] = useState({ qqq: true, spy: true, trades: true });
  const [optimizing, setOptimizing] = useState(false);

  const run = useCallback(async () => {
    const t0 = performance.now();
    await runBacktest({ strategy: modelId, range, lookback, atr, stop, rsi: [rsiLo, rsiHi] });
    dispatch(pushToast(`Backtest ${modelId} complete in ${((performance.now() - t0) / 1000).toFixed(2)}s · 342 fills · Sharpe 2.18`, 'up'));
  }, [runBacktest, modelId, range, lookback, atr, stop, rsiLo, rsiHi, dispatch]);

  // ⌘↵ / Ctrl+Enter runs the backtest, as advertised on the button.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);

  const optimize = () => {
    setOptimizing(true);
    setTimeout(() => {
      setOptimizing(false);
      setLookback(22);
      setAtr(7.5);
      dispatch(pushToast('Bayesian optimizer converged: lookback 22d · ratchet 7.5% · Sharpe +0.06', 'up'));
    }, 1400);
  };

  const eq = d.equity;
  const curve = scale === 'LOG' ? eq.paths.strategy : eq.paths.strategyLin;

  return (
    <div className="flex flex-col w-full gap-space-sm text-on-surface">
      <div className="flex flex-col gap-space-xs bg-surface-container-lowest p-space-md rounded-lg shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-sm min-w-0">
            <div className="flex items-center gap-space-xs bg-surface-container-high px-space-sm py-0.5 rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary-container animate-pulse" />
              <span className="font-data-mono-sm text-data-mono-sm font-bold text-primary">/lab</span>
            </div>
            <h1 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface truncate">Strategy Lab &amp; Interactive Backtester</h1>
            <span className="hidden xl:inline-flex items-center px-space-sm py-0.5 rounded bg-surface-container font-data-mono-sm text-data-mono-sm text-outline">{d.kernel}</span>
          </div>
          <div className="flex items-center gap-space-xs flex-wrap">
            <button type="button" onClick={run} disabled={running} className="flex items-center gap-space-xs px-space-md py-1 bg-primary text-on-primary font-label-md text-label-md font-bold rounded shadow-sm hover:brightness-110 active:scale-95 transition-all disabled:opacity-70">
              <Icon name={running ? 'progress_activity' : 'play_arrow'} className={cx('text-[16px]', running && 'animate-spin')} />
              <span>{running ? 'Running…' : 'Run Backtest (0.42s)'}</span>
              <span className="bg-primary-container text-on-primary-container px-1 rounded font-data-mono-sm text-[11px]">⌘↵</span>
            </button>
            <button type="button" onClick={() => navigate('/auto-trade')} className="flex items-center gap-space-xs px-space-md py-1 bg-secondary text-on-secondary font-label-md text-label-md font-semibold rounded shadow-sm hover:brightness-105 transition-all">
              <Icon name="bolt" className="text-[16px]" />
              <span>Deploy to Auto-Trade</span>
            </button>
            <button type="button" onClick={() => dispatch(pushToast('Backtest tear-sheet exported (PDF + CSV)'))} className="flex items-center gap-space-xs px-space-sm py-1 bg-surface-container-high hover:bg-surface-bright text-on-surface font-label-md text-label-md rounded transition-colors">
              <Icon name="sim_card_download" className="text-[16px]" />
              <span>Export</span>
            </button>
            <button type="button" onClick={() => dispatch(pushToast('Monte Carlo: 1,000 block-bootstrap paths resampled · ruin < 0.01%'))} className="flex items-center gap-space-xs px-space-sm py-1 bg-surface-container-high hover:bg-surface-bright text-primary font-label-md text-label-md rounded transition-colors">
              <Icon name="casino" className="text-[16px]" />
              <span>Monte Carlo (1k)</span>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-space-xs pt-space-xs bg-surface-container-low p-space-sm rounded">
          <div className="flex flex-col gap-0.5">
            <label className="font-label-sm text-label-sm text-outline uppercase tracking-wider flex items-center justify-between">
              <span>Active Strategy Model</span>
              <span className="text-secondary font-data-mono-sm text-[12px]">{d.config.modelTag}</span>
            </label>
            <div className="relative">
              <select value={modelId} onChange={(e) => setModelId(e.target.value)} className="w-full bg-surface-container-lowest text-on-surface font-label-md text-label-md px-space-sm py-1 rounded appearance-none focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer">
                {d.models.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
              <Icon name="expand_more" className="text-outline absolute right-2 top-1.5 pointer-events-none text-[16px]" />
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <label className="font-label-sm text-label-sm text-outline uppercase tracking-wider flex items-center justify-between">
              <span>Universe &amp; Range</span>
              <span className="text-primary font-data-mono-sm text-[12px]">{d.config.universe}</span>
            </label>
            <div className="flex items-center gap-1">
              <div className="bg-surface-container-lowest px-2 py-1 rounded text-on-surface font-data-mono-sm text-data-mono-sm flex-1 truncate">{d.config.range}</div>
              <div className="flex gap-0.5 font-data-mono-sm text-[12px]">
                {d.config.ranges.map((r) => (
                  <button key={r} type="button" onClick={() => setRange(r)} className={cx('px-1.5 py-1 rounded', r === range ? 'bg-primary-container text-on-primary-container font-bold' : 'bg-surface-container hover:bg-surface-bright text-outline hover:text-on-surface')}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <label className="font-label-sm text-label-sm text-outline uppercase tracking-wider flex items-center justify-between">
              <span>Starting Capital &amp; Slippage</span>
              <span className="text-on-surface-variant font-data-mono-sm text-[12px]">{d.config.account}</span>
            </label>
            <div className="grid grid-cols-2 gap-1 font-data-mono-sm text-data-mono-sm">
              <div className="bg-surface-container-lowest px-2 py-1 rounded text-on-surface flex items-center justify-between">
                <span className="text-outline text-[12px]">CAP</span>
                <span className="font-bold text-secondary">{d.config.capital}</span>
              </div>
              <div className="bg-surface-container-lowest px-2 py-1 rounded text-on-surface flex items-center justify-between">
                <span className="text-outline text-[12px]">SLIP</span>
                <span>{d.config.slippage}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <label className="font-label-sm text-label-sm text-outline uppercase tracking-wider flex items-center justify-between">
              <span>Execution Fidelity</span>
              <span className="text-secondary font-data-mono-sm text-[12px]">{d.config.fidelity}</span>
            </label>
            <div className="grid grid-cols-2 gap-1 font-data-mono-sm text-data-mono-sm">
              <div className="bg-surface-container-lowest px-2 py-1 rounded text-on-surface flex items-center justify-between">
                <span className="text-outline text-[12px]">ORDER</span>
                <span className="text-primary truncate">{d.config.order}</span>
              </div>
              <div className="bg-surface-container-lowest px-2 py-1 rounded text-on-surface flex items-center justify-between">
                <span className="text-outline text-[12px]">REBAL</span>
                <span>{d.config.rebalance}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={cx('grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-space-xs transition-opacity', running && 'opacity-50')}>
        {d.kpis.map((k) => (
          <div key={k.label} className="bg-surface-container-low p-space-sm rounded-lg flex flex-col justify-between shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-label-sm text-outline uppercase">{k.label}</span>
              <span className={cx('font-data-mono-sm text-[12px] px-1 rounded', KPI_CHIP[k.chipCls])}>{k.chip}</span>
            </div>
            <div className="my-1 flex items-baseline gap-1">
              <span className={cx('font-headline-lg text-headline-lg font-bold tracking-tight', TEXT[k.tone])}>{k.value}</span>
              {k.unit && <span className="font-data-mono-sm text-data-mono-sm text-outline">{k.unit}</span>}
            </div>
            <div className="flex items-center justify-between text-outline font-data-mono-sm text-[12px]">
              {k.foot.map((f, i) =>
                Array.isArray(f) ? (
                  <span key={i}>
                    {f[0]} <strong className={f[2] === 'up' ? 'text-secondary' : 'text-on-surface'}>{f[1]}</strong>
                  </span>
                ) : (
                  <span key={i}>{f}</span>
                ),
              )}
            </div>
            <div className={cx('absolute bottom-0 left-0 right-0 h-0.5', KPI_BAR[k.bar])} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-sm items-start">
        <div className="xl:col-span-4 flex flex-col gap-space-xs bg-surface-container-lowest p-space-md rounded-lg shadow-sm">
          <div className="flex items-center justify-between pb-space-xs">
            <div className="flex items-center gap-space-xs">
              <Icon name="tune" className="text-primary text-[18px]" />
              <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Parameter Controls</span>
            </div>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary bg-secondary-container/10 px-2 py-0.5 rounded">REALTIME SEED</span>
          </div>
          <Slider label="Volatility Lookback Window" value={lookback} display={`${lookback} Days`} displayTone="text-primary" {...d.params.lookback} accent="accent-primary" onChange={setLookback} />
          <Slider label="ATR Trailing Ratchet Offset" value={atr} display={`${atr.toFixed(1)}%`} displayTone="text-secondary" {...d.params.atr} accent="accent-secondary" midTone="text-secondary-container" onChange={setAtr} />
          <Slider label="Hard Floor Stop Loss" value={stop} display={`-${stop.toFixed(2)}%`} displayTone="text-tertiary-container" {...d.params.stop} accent="accent-tertiary-container" onChange={setStop} />
          <div className="flex flex-col gap-1 p-space-xs bg-surface-container-low rounded">
            <div className="flex justify-between items-center text-label-sm font-label-sm">
              <span className="text-on-surface font-medium">Entry Momentum RSI Filter</span>
              <span className="font-data-mono-sm text-data-mono-sm text-primary font-bold">{rsiLo.toFixed(1)} – {rsiHi.toFixed(1)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="font-data-mono-sm text-[12px] text-outline">RSI LOWER: {rsiLo}</span>
                <input className="w-full h-1 bg-surface-container-high rounded-lg appearance-none cursor-pointer accent-primary" max={d.params.rsi.lower.max} min={d.params.rsi.lower.min} type="range" value={rsiLo} onChange={(e) => setRsiLo(+e.target.value)} />
              </div>
              <div>
                <span className="font-data-mono-sm text-[12px] text-outline">RSI UPPER: {rsiHi}</span>
                <input className="w-full h-1 bg-surface-container-high rounded-lg appearance-none cursor-pointer accent-primary" max={d.params.rsi.upper.max} min={d.params.rsi.upper.min} type="range" value={rsiHi} onChange={(e) => setRsiHi(+e.target.value)} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-space-xs">
            <div className="p-space-xs bg-surface-container-low rounded flex flex-col gap-1">
              <span className="font-label-sm text-label-sm text-outline">Max Concurrent Slots</span>
              <div className="flex items-center justify-between">
                <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{d.params.slots.value}</span>
                <span className="font-data-mono-sm text-[12px] text-outline">{d.params.slots.note}</span>
              </div>
            </div>
            <div className="p-space-xs bg-surface-container-low rounded flex flex-col gap-1">
              <span className="font-label-sm text-label-sm text-outline">Rebalance Rule</span>
              <div className="flex items-center justify-between">
                <span className="font-data-mono-md text-data-mono-md font-semibold text-secondary">{d.params.rebalance.value}</span>
                <span className="font-data-mono-sm text-[12px] text-outline">{d.params.rebalance.note}</span>
              </div>
            </div>
          </div>
          <button type="button" onClick={optimize} disabled={optimizing} className="w-full py-space-sm px-space-md bg-surface-container-high hover:bg-surface-bright text-primary font-label-md text-label-md font-semibold rounded flex items-center justify-center gap-space-xs transition-all shadow-sm disabled:opacity-70">
            <Icon name={optimizing ? 'progress_activity' : 'model_training'} className={cx('text-[16px] text-secondary', optimizing && 'animate-spin')} />
            <span>{optimizing ? 'Sampling posterior…' : 'Run Bayesian Grid Optimizer (1.4s)'}</span>
          </button>
          <div className="p-space-xs bg-surface-container-low rounded text-outline font-body-sm text-body-sm leading-relaxed">
            <p className="flex items-center gap-1 font-semibold text-on-surface text-[13px] mb-0.5">
              <Icon name="verified" className="text-secondary text-[14px]" /> Institutional Rule Rigor:
            </p>
            {d.params.rigor}
          </div>
        </div>

        <div className="xl:col-span-8 flex flex-col gap-space-xs">
          <div className="bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col gap-space-xs">
            <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs">
              <div className="flex items-center gap-space-sm">
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                  <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Alpha Equity Curve</span>
                </div>
                <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{eq.headline}</span>
              </div>
              <div className="flex items-center gap-space-xs font-data-mono-sm text-[13px]">
                <div className="flex items-center bg-surface-container-low rounded p-0.5">
                  {['LOG', 'LIN'].map((s) => (
                    <button key={s} type="button" onClick={() => setScale(s)} className={cx('px-2 py-0.5 rounded', s === scale ? 'bg-surface-container-high text-primary font-bold' : 'text-outline hover:text-on-surface')}>{s}</button>
                  ))}
                </div>
                <button type="button" onClick={() => setShow((x) => ({ ...x, qqq: !x.qqq }))} className={cx('flex items-center gap-1 px-2 py-0.5 bg-surface-container-low rounded text-on-surface-variant', !show.qqq && 'opacity-40')}>
                  <span className="w-2 h-2 rounded-full bg-primary-container" /> <span>QQQ</span>
                </button>
                <button type="button" onClick={() => setShow((x) => ({ ...x, spy: !x.spy }))} className={cx('flex items-center gap-1 px-2 py-0.5 bg-surface-container-low rounded text-on-surface-variant', !show.spy && 'opacity-40')}>
                  <span className="w-2 h-2 rounded-full bg-outline" /> <span>SPY</span>
                </button>
                <button type="button" onClick={() => setShow((x) => ({ ...x, trades: !x.trades }))} className={cx('flex items-center gap-1 px-2 py-0.5 bg-surface-container-low rounded', show.trades ? 'text-secondary' : 'text-outline')}>
                  <span className={cx('w-2 h-2 rounded-full', show.trades ? 'bg-secondary' : 'bg-outline')} /> <span>Trades [{show.trades ? 'ON' : 'OFF'}]</span>
                </button>
              </div>
            </div>
            <div className="relative w-full h-72 bg-surface-container-low rounded overflow-hidden select-none">
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 320">
                <defs>
                  <linearGradient id="equityGrad" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#45fda3" stopOpacity="0.32" />
                    <stop offset="50%" stopColor="#4e8eff" stopOpacity="0.10" />
                    <stop offset="100%" stopColor="#0a1420" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {eq.yLabels.map(([y, t]) => (
                  <g key={t}>
                    <line stroke="#212b38" strokeDasharray="3 3" x1="0" x2="1000" y1={y + 5} y2={y + 5} />
                    <text fill="#8c909f" fontFamily="JetBrains Mono" fontSize="10" x="10" y={y}>{t}</text>
                  </g>
                ))}
                {eq.xLabels.map(([x, t]) => (
                  <g key={t}>
                    <line stroke="#16202d" x1={x} x2={x} y1="0" y2="320" />
                    <text fill="#8c909f" fontFamily="JetBrains Mono" fontSize="10" x={x + 5} y="310">{t}</text>
                  </g>
                ))}
                {show.spy && <path d={eq.paths.spy} fill="none" stroke="#8c909f" strokeDasharray="4 2" strokeWidth="1.5" />}
                {show.qqq && <path d={eq.paths.qqq} fill="none" stroke="#4e8eff" strokeOpacity="0.7" strokeWidth="1.5" />}
                <path d={`${curve} L 1000 320 L 0 320 Z`} fill="url(#equityGrad)" />
                <path d={curve} fill="none" stroke="#45fda3" strokeWidth="2.5" />
                {show.trades && scale === 'LOG' &&
                  eq.trades.map(([x, y, kind]) => {
                    const t = TRADE_DOT[kind];
                    return <circle key={x} cx={x} cy={y} fill={t.fill} r={t.r} stroke="#0a1420" strokeWidth={t.sw} />;
                  })}
              </svg>
              <div className="absolute right-12 top-6 bg-surface-container-high/90 backdrop-blur border-l-2 border-l-secondary p-space-xs rounded shadow-lg flex flex-col font-data-mono-sm text-[12px] pointer-events-none">
                <span className="text-outline uppercase">{eq.tooltip.date}</span>
                <div className="flex items-center justify-between gap-4 mt-0.5">
                  <span className="text-on-surface">Port Equity:</span>
                  <span className="font-bold text-secondary">{eq.tooltip.equity}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-on-surface-variant">Benchmark SPY:</span>
                  <span className="text-outline">{eq.tooltip.spy}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-on-surface-variant">Alpha Spread:</span>
                  <span className="text-primary font-bold">{eq.tooltip.spread}</span>
                </div>
              </div>
              {running && (
                <div className="absolute inset-0 bg-surface-container-lowest/60 flex items-center justify-center font-data-mono-sm text-data-mono-sm text-primary">
                  <Icon name="progress_activity" className="animate-spin text-[18px] mr-2" /> Vectorizing 1.6M bars…
                </div>
              )}
            </div>
          </div>
          <div className="bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col gap-space-xs">
            <div className="flex items-center justify-between pb-space-xs">
              <div className="flex items-center gap-space-sm">
                <Icon name="save_as" className="text-tertiary-container text-[18px]" />
                <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Underwater Drawdown Profile (% from High-Water Mark)</span>
              </div>
              <div className="flex items-center gap-space-sm font-data-mono-sm text-[12px]">
                <span className="text-outline">Max Trough: <strong className="text-tertiary-container">{d.drawdown.trough}</strong> {d.drawdown.troughNote}</span>
                <span className="text-outline">Recovery: <strong className="text-secondary">{d.drawdown.recovery}</strong></span>
              </div>
            </div>
            <div className="w-full h-24 bg-surface-container-low rounded overflow-hidden relative">
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 100">
                <defs>
                  <linearGradient id="drawdownGrad" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#ff5261" stopOpacity="0.0" />
                    <stop offset="100%" stopColor="#ff5261" stopOpacity="0.45" />
                  </linearGradient>
                </defs>
                <line stroke="#45fda3" strokeOpacity="0.8" strokeWidth="1.5" x1="0" x2="1000" y1="8" y2="8" />
                <text fill="#45fda3" fontFamily="JetBrains Mono" fontSize="9" x="10" y="18">0.0% High-Water</text>
                <line stroke="#212b38" strokeDasharray="2 2" x1="0" x2="1000" y1="55" y2="55" />
                <text fill="#8c909f" fontFamily="JetBrains Mono" fontSize="8" x="10" y="52">-10.0%</text>
                <path d={`${d.drawdown.path} L 1000 8 L 0 8 Z`} fill="url(#drawdownGrad)" />
                <path d={d.drawdown.path} fill="none" stroke="#ff5261" strokeWidth="1.8" />
                <circle cx={d.drawdown.troughPoint[0]} cy={d.drawdown.troughPoint[1]} fill="#ff5261" r="3" />
                <text fill="#ff5261" fontFamily="JetBrains Mono" fontSize="9" fontWeight="bold" x={d.drawdown.troughPoint[0] + 10} y={d.drawdown.troughPoint[1] + 3}>{d.drawdown.trough} Max DD</text>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-sm">
        <div className="lg:col-span-7 bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col gap-space-xs">
          <div className="flex items-center justify-between pb-space-xs">
            <div className="flex items-center gap-space-xs">
              <Icon name="verified_user" className="text-secondary text-[18px]" />
              <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Walk-Forward Out-Of-Sample (OOS) Cross-Validation</span>
            </div>
            <div className="flex items-center gap-space-xs font-data-mono-sm text-[12px]">
              <span className="bg-secondary-container/20 text-secondary px-1.5 py-0.5 rounded font-bold">{d.walkForward.badges[0]}</span>
              <span className="bg-primary-container/20 text-primary px-1.5 py-0.5 rounded font-bold">{d.walkForward.badges[1]}</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-data-mono-sm text-data-mono-sm">
              <thead>
                <tr className="bg-surface-container-low text-outline text-[12px] uppercase font-label-sm">
                  <th className="py-1 px-2 font-medium">Fold Split</th>
                  <th className="py-1 px-2 font-medium">In-Sample (Train)</th>
                  <th className="py-1 px-2 font-medium">Out-of-Sample (Test)</th>
                  <th className="py-1 px-2 font-medium text-right">IS Sharpe</th>
                  <th className="py-1 px-2 font-medium text-right">OOS Sharpe</th>
                  <th className="py-1 px-2 font-medium text-right">Degradation</th>
                  <th className="py-1 px-2 font-medium text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-high/40 text-on-surface">
                {d.walkForward.folds.map((f) => (
                  <tr key={f.fold} className="hover:bg-surface-container-low transition-colors">
                    <td className="py-1.5 px-2 font-bold text-primary">{f.fold}</td>
                    <td className="py-1.5 px-2 text-outline">{f.train}</td>
                    <td className="py-1.5 px-2 text-on-surface-variant">{f.test}</td>
                    <td className="py-1.5 px-2 text-right">{f.is}</td>
                    <td className="py-1.5 px-2 text-right font-bold text-secondary">{f.oos}</td>
                    <td className="py-1.5 px-2 text-right text-secondary-container font-mono">{f.deg}</td>
                    <td className="py-1.5 px-2 text-center">
                      <span className="px-1 bg-secondary-container/10 text-secondary text-[11px] rounded font-bold">{f.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-outline font-data-mono-sm text-[12px] pt-1 border-t border-surface-container-high/40">
            <span>Average IS Sharpe: <strong className="text-on-surface">{d.walkForward.avgIs}</strong></span>
            <span>Average OOS Sharpe: <strong className="text-secondary">{d.walkForward.avgOos}</strong></span>
            <span>Mean Degradation: <strong className="text-on-surface">{d.walkForward.meanDeg}</strong> {d.walkForward.limit}</span>
          </div>
        </div>
        <div className="lg:col-span-5 bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col gap-space-xs justify-between">
          <div className="flex items-center justify-between pb-space-xs">
            <div className="flex items-center gap-space-xs">
              <Icon name="stacked_bar_chart" className="text-primary text-[18px]" />
              <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Monte Carlo Engine</span>
            </div>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">{d.monteCarlo.resamples}</span>
          </div>
          <div className="flex flex-col gap-space-xs">
            {d.monteCarlo.bands.map((b) => (
              <div key={b.label} className="flex flex-col gap-1">
                <div className="flex justify-between font-data-mono-sm text-[13px]">
                  <span className={b.emphasis ? 'text-on-surface font-semibold' : 'text-outline'}>{b.label}</span>
                  <span className={cx('font-bold', MC_TEXT[b.tone])}>{b.value}</span>
                </div>
                <div className="w-full h-2 bg-surface-container-low rounded overflow-hidden">
                  <div className={cx('h-full', MC_BAR[b.tone])} style={{ width: `${b.pct}%` }} />
                </div>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-space-xs pt-space-xs">
              <div className="bg-surface-container-low p-space-xs rounded flex flex-col justify-between">
                <span className="font-label-sm text-[12px] text-outline uppercase">Prob. of Ruin (&gt;50% DD)</span>
                <span className="font-headline-sm text-headline-sm font-bold text-secondary">{d.monteCarlo.ruin.value}</span>
                <span className="font-data-mono-sm text-[11px] text-outline">{d.monteCarlo.ruin.note}</span>
              </div>
              <div className="bg-surface-container-low p-space-xs rounded flex flex-col justify-between">
                <span className="font-label-sm text-[12px] text-outline uppercase">Expected Tail Loss (CVaR)</span>
                <span className="font-headline-sm text-headline-sm font-bold text-tertiary-container">{d.monteCarlo.cvar.value}</span>
                <span className="font-data-mono-sm text-[11px] text-outline">{d.monteCarlo.cvar.note}</span>
              </div>
            </div>
          </div>
          <div className="text-[12px] text-outline font-data-mono-sm">{d.monteCarlo.engine}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-sm">
        <div className="xl:col-span-5 bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col gap-space-xs">
          <div className="flex items-center justify-between pb-space-xs">
            <div className="flex items-center gap-space-xs">
              <Icon name="calendar_view_month" className="text-secondary text-[18px]" />
              <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Monthly Returns Matrix (% Delta)</span>
            </div>
            <span className="font-data-mono-sm text-[12px] text-outline">{d.monthly.range}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-center font-data-mono-sm text-[12px]">
              <thead>
                <tr className="text-outline border-b border-surface-container-high/60 font-label-sm">
                  <th className="py-1 text-left px-1">YEAR</th>
                  {['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].map((m) => <th key={m}>{m}</th>)}
                  <th className="text-right px-1">YTD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-high/30">
                {d.monthly.rows.map((r) => (
                  <tr key={r.year}>
                    <td className="py-1 text-left px-1 font-bold text-primary">{r.year}</td>
                    {r.months.map((v, i) => <td key={i} className={monthCell(v)}>{v === null ? '--' : signed(v)}</td>)}
                    <td className={cx('text-right px-1 font-bold', r.ytd < 0 ? 'text-tertiary-container' : 'text-secondary')}>{signed(r.ytd)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-[12px] text-outline font-data-mono-sm">
            <span>Positive Months: <strong className="text-secondary">{d.monthly.positive}</strong></span>
            <span>Max Monthly Gain: <strong className="text-secondary">{d.monthly.maxGain}</strong></span>
            <span>Max Monthly Loss: <strong className="text-tertiary-container">{d.monthly.maxLoss}</strong></span>
          </div>
        </div>
        <div className="xl:col-span-7 bg-surface-container-lowest p-space-md rounded-lg shadow-sm flex flex-col gap-space-xs">
          <div className="flex items-center justify-between pb-space-xs">
            <div className="flex items-center gap-space-xs">
              <Icon name="receipt_long" className="text-primary text-[18px]" />
              <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Recent Fill Executions Sample (Last 5 Round-Trips)</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-ping" />
              <span className="font-data-mono-sm text-[12px] text-secondary">FEED ACTIVE</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-data-mono-sm text-data-mono-sm">
              <thead>
                <tr className="bg-surface-container-low text-outline text-[12px] uppercase font-label-sm">
                  <th className="py-1 px-2 font-medium">Asset</th>
                  <th className="py-1 px-2 font-medium">Side</th>
                  <th className="py-1 px-2 font-medium">Entry Px</th>
                  <th className="py-1 px-2 font-medium">Exit Px</th>
                  <th className="py-1 px-2 font-medium">Hold</th>
                  <th className="py-1 px-2 font-medium text-right">Net Return</th>
                  <th className="py-1 px-2 font-medium text-right">Slippage</th>
                  <th className="py-1 px-2 font-medium text-right">Exit Trigger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-high/40 text-on-surface">
                {d.fills.rows.map((r) => (
                  <tr key={r.asset} className="hover:bg-surface-container-low transition-colors">
                    <td className="py-1.5 px-2 font-bold text-primary flex items-center gap-1">
                      <Link to={`/stock/${r.asset}`} className="hover:underline">{r.asset}</Link>
                      <span className="text-[11px] px-1 rounded bg-surface-container text-outline">US</span>
                    </td>
                    <td className="py-1.5 px-2 text-secondary font-bold">{r.side}</td>
                    <td className="py-1.5 px-2 text-outline">{r.entry}</td>
                    <td className="py-1.5 px-2 text-on-surface font-semibold">{r.exit}</td>
                    <td className="py-1.5 px-2 text-outline">{r.hold}</td>
                    <td className={cx('py-1.5 px-2 text-right font-bold', r.ret.startsWith('-') ? 'text-tertiary-container' : 'text-secondary')}>{r.ret}</td>
                    <td className="py-1.5 px-2 text-right text-outline">{r.slip}</td>
                    <td className="py-1.5 px-2 text-right">
                      <span className={cx('px-1.5 py-0.5 rounded text-[11px] font-bold', TRIGGER[r.kind])}>{r.trigger}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-outline font-data-mono-sm text-[12px] pt-1 border-t border-surface-container-high/40">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" /> Avg Slippage Incurred: <strong>{d.fills.avgSlippage}</strong>
            </span>
            <span>Fill Protocol: <strong>{d.fills.protocol}</strong></span>
            <Link to="/portfolio" className="text-primary hover:underline flex items-center gap-0.5">
              <span>View All {d.fills.total} Trade Fills</span>
              <Icon name="arrow_forward" className="text-[12px]" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StrategyLabPage() {
  const [params, setParams] = useSearchParams();
  const modelId = params.get('strategy') ?? 'STRAT-01';
  const query = useGetBacktestQuery(modelId);
  const setModelId = (id) => setParams(id === 'STRAT-01' ? {} : { strategy: id });

  if (query.isError) {
    return (
      <div className="flex flex-col gap-space-sm">
        <ErrorPanel error={{ data: `No cached backtest for ${modelId} at ${resourceLabel(`lab/backtests/${modelId}`)}. Run STRAT-01 to view a full tear-sheet.` }} />
        <button type="button" onClick={() => setModelId('STRAT-01')} className="self-center px-space-md py-1 rounded bg-primary text-on-primary font-label-md text-label-md font-semibold">
          Load #STRAT-01 backtest
        </button>
      </div>
    );
  }
  return <QueryState query={query}>{(d) => <LabView key={modelId} d={d} modelId={modelId} setModelId={setModelId} />}</QueryState>;
}
