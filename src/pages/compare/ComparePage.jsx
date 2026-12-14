import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useGetComparisonQuery, useSearchInstrumentsQuery } from '../../services/api';
import { pushToast, selectTheme } from '../../features/ui/uiSlice';
import { downloadCsv } from '../../utils/csv';
import { cx } from '../../utils/cx';

const EXTRA_COLORS = ['#FF6E40', '#B2FF59', '#FF4081'];
// Neon series colours read well on the dark terminal but wash out on white; light mode uses deeper equivalents.
const LIGHT_SERIES = {
  '#00E5FF': '#00838F', '#FFB300': '#EF6C00', '#D500F9': '#8E24AA', '#4C8DFF': '#1565C0', '#00E676': '#2E7D32',
  '#FF6E40': '#D84315', '#B2FF59': '#558B2F', '#FF4081': '#C2185B',
};
const tint = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;

/** Correlation cell shading: stronger co-movement → brighter primary wash. */
function corrStyle(v, diag) {
  if (diag) return { background: 'rgb(var(--c-primary) / 0.28)', color: 'rgb(var(--c-on-surface))', fontWeight: 700 };
  const a = Math.max(0, (v - 0.45) / 0.55) * 0.32;
  return { background: `rgb(var(--c-primary) / ${a.toFixed(2)})` };
}

function CompareView({ d }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const theme = useSelector(selectTheme);
  const { data: instruments = [] } = useSearchInstrumentsQuery();
  const [symbols, setSymbols] = useState(d.tickers.map((t) => t.symbol));
  const [mode, setMode] = useState(d.modes[0]);
  const [tf, setTf] = useState('1Y');
  const [adding, setAdding] = useState(false);
  const [newTicker, setNewTicker] = useState('');
  const [radarPair, setRadarPair] = useState(['NVDA', 'AAPL']);

  const tickers = useMemo(() => {
    const known = Object.fromEntries(d.tickers.map((t) => [t.symbol, t]));
    const themed = (t) => (theme === 'light' ? { ...t, color: LIGHT_SERIES[t.color.toUpperCase()] ?? t.color } : t);
    return symbols.map((s, i) => themed(known[s] ?? {
      // Tickers outside the mock basket get a neutral placeholder profile.
      symbol: s, color: EXTRA_COLORS[i % EXTRA_COLORS.length], weight: 10, rs: 70, ret: '+18.0%', beta: '1.00', sharpe: '1.20', maxDD: '-12.0%', alpha: '70.0%',
      path: 'M 20,250 C 160,246 320,236 480,230 C 640,224 800,218 940,222', end: 222, rsPath: 'M 20,64 C 200,64 400,63 600,63 C 760,62 880,63 940,63',
      val: { cap: '—', pe: '—', rvol: '1.00x', rsi: '50.0', dist: '+0.0%', er: 'TBD' },
    }));
  }, [symbols, d.tickers, theme]);

  const remove = (s) => setSymbols((xs) => xs.filter((x) => x !== s));
  const add = () => {
    const s = newTicker.trim().toUpperCase();
    if (s && !symbols.includes(s) && symbols.length < d.maxTickers) setSymbols((xs) => [...xs, s]);
    setNewTicker('');
    setAdding(false);
  };
  const matrixKeys = [...tickers.map((t) => t.symbol), 'SPY'];
  const colorOf = (s) => tickers.find((t) => t.symbol === s)?.color ?? '#8c909f';
  const sortedForTooltip = [...tickers].sort((a, b) => a.end - b.end);

  return (
    <div className="flex flex-col w-full space-y-space-md text-on-surface">
      <section className="flex flex-col gap-space-sm bg-surface-container-low p-space-md rounded-lg shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-space-sm">
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-space-sm">
              <span className="font-headline-md text-headline-md font-bold tracking-tight text-on-surface">Multi-Ticker Relative Strength &amp; Factor Comparison</span>
              <span className="inline-flex items-center px-space-xs py-0.5 rounded text-[12px] font-data-mono-sm uppercase tracking-wider bg-primary/10 text-primary">v4.2 Vector Engine</span>
              <span className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm text-secondary"><span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" /> 10M BAR COMPLIANT</span>
            </div>
            <p className="font-body-sm text-body-sm text-outline mt-0.5">Cross-Asset Normalized Alpha · Factor Attribution · 10M Bar Vectorized Correlation Engine</p>
          </div>
          <div className="flex items-center gap-space-xs flex-wrap">
            <Link to="/strategy-lab" className="inline-flex items-center gap-space-xs px-space-md py-1 bg-surface-container-high hover:bg-surface-bright text-primary font-label-md text-label-md rounded transition-colors shadow-sm">
              <Icon name="science" className="text-[15px]" /><span>Push to Strategy Lab (/lab)</span>
            </Link>
            <button type="button" onClick={() => downloadCsv('relative-strength.csv', ['Ticker', 'Weight', 'RS', '1Y Return', 'Beta', 'Sharpe', 'MaxDD', 'Alpha'], tickers.map((t) => [t.symbol, t.weight, t.rs, t.ret, t.beta, t.sharpe, t.maxDD, t.alpha]))} className="inline-flex items-center gap-space-xs px-space-md py-1 bg-surface-container-high hover:bg-surface-bright text-on-surface font-label-md text-label-md rounded transition-colors shadow-sm">
              <Icon name="file_download" className="text-[15px]" /><span>Export CSV</span>
            </button>
            <button type="button" onClick={() => { dispatch(pushToast(`Basket of ${tickers.length} tickers staged for Auto-Trade`, 'up')); navigate('/auto-trade'); }} className="inline-flex items-center gap-space-xs px-space-md py-1 bg-primary text-on-primary font-label-md text-label-md font-semibold rounded hover:bg-primary-fixed transition-colors shadow-sm">
              <Icon name="point_of_sale" className="text-[15px]" /><span>Create Auto-Trade Basket</span>
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-space-md pt-space-xs">
          <div className="flex items-center gap-space-sm flex-wrap">
            <div className="flex items-center gap-space-xs bg-surface-container px-space-sm py-1 rounded">
              <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider">Benchmark:</span>
              <button type="button" className="inline-flex items-center gap-1 font-data-mono-sm text-data-mono-sm font-semibold text-primary hover:text-primary-fixed-dim">
                <span>{d.benchmark}</span><Icon name="expand_more" className="text-[14px]" />
              </button>
            </div>
            <div className="flex items-center bg-surface-container rounded p-0.5 gap-0.5">
              {d.modes.map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)} className={cx('px-space-sm py-0.5 rounded font-label-sm text-label-sm', m === mode ? 'font-semibold bg-surface-bright text-primary' : 'text-outline hover:text-on-surface')}>{m}</button>
              ))}
            </div>
            <div className="flex items-center bg-surface-container rounded p-0.5 gap-0.5">
              {d.timeframes.map((t) => (
                <button key={t} type="button" onClick={() => setTf(t)} className={cx('px-space-xs py-0.5 rounded font-data-mono-sm text-data-mono-sm', t === tf ? 'font-bold bg-primary-container text-on-primary-container' : 'text-outline hover:text-on-surface')}>{t}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-space-xs flex-wrap">
          {tickers.map((t) => (
            <div key={t.symbol} className="inline-flex items-center gap-1.5 px-space-sm py-0.5 rounded-full font-data-mono-sm text-data-mono-sm" style={{ background: tint(t.color, 0.1), color: t.color }}>
              <span className="w-2 h-2 rounded-full" style={{ background: t.color }} />
              <span className="font-bold">{t.symbol}</span>
              <span className="text-outline text-[12px]">{t.weight}%</span>
              <button type="button" onClick={() => remove(t.symbol)} className="hover:text-on-surface ml-0.5" title={`Remove ${t.symbol}`}><Icon name="close" className="text-[13px] leading-none" /></button>
            </div>
          ))}
          {adding ? (
            <span className="inline-flex items-center gap-1 bg-surface-container rounded px-space-xs py-0.5">
              <input autoFocus list="compare-instruments" value={newTicker} onChange={(e) => setNewTicker(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); if (e.key === 'Escape') setAdding(false); }} onBlur={add} className="bg-transparent w-20 font-data-mono-sm text-data-mono-sm text-on-surface focus:outline-none uppercase" placeholder="TICKER" />
              <datalist id="compare-instruments">{instruments.filter((i) => i.type !== 'Strategy' && i.type !== 'Rule').map((i) => <option key={i.symbol} value={i.symbol} />)}</datalist>
            </span>
          ) : (
            <button type="button" disabled={tickers.length >= d.maxTickers} onClick={() => setAdding(true)} className="inline-flex items-center gap-1 px-space-sm py-0.5 text-outline hover:text-on-surface font-label-sm text-label-sm disabled:opacity-40">
              <Icon name="add" className="text-[14px]" /> Add Ticker ({tickers.length}/{d.maxTickers}) <kbd className="font-data-mono-sm text-[11px] px-1 rounded bg-surface-container-high">K</kbd>
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-space-xs">
        {tickers.map((t) => (
          <Link key={t.symbol} to={`/stock/${t.symbol}`} className="bg-surface-container-low rounded-lg p-space-sm flex flex-col justify-between shadow-sm relative overflow-hidden hover:bg-surface-container transition-colors">
            <div className="absolute top-0 left-0 w-full h-1" style={{ background: t.color }} />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ background: t.color }} />
                <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{t.symbol}</span>
              </div>
              <span className="px-1.5 py-0.5 rounded font-data-mono-sm text-[12px] font-bold" style={{ background: tint(t.color, 0.15), color: t.color }}>RS {t.rs}</span>
            </div>
            <div className="mt-space-xs">
              <div className="flex items-baseline justify-between">
                <span className="font-label-sm text-label-sm text-outline">1Y Return</span>
                <span className="font-data-mono-lg text-data-mono-lg font-bold" style={{ color: t.color }}>{t.ret}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-space-xs font-data-mono-sm text-data-mono-sm">
                <div className="flex justify-between text-outline"><span>Beta:</span><span className="text-on-surface font-medium">{t.beta}</span></div>
                <div className="flex justify-between text-outline"><span>Sharpe:</span><span className="text-secondary font-medium">{t.sharpe}</span></div>
                <div className="flex justify-between text-outline"><span>MaxDD:</span><span className="text-tertiary font-medium">{t.maxDD}</span></div>
                <div className="flex justify-between text-outline"><span>Alpha:</span><span className="font-medium" style={{ color: t.color }}>{t.alpha}</span></div>
              </div>
            </div>
          </Link>
        ))}
        <div className="bg-surface-container-low rounded-lg p-space-sm flex flex-col justify-between shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-outline" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-outline" /><span className="font-headline-sm text-headline-sm font-bold text-outline">SPY (BASE)</span></div>
            <span className="px-1.5 py-0.5 rounded font-data-mono-sm text-[12px] font-bold bg-surface-container-high text-outline">RS {d.base.rs}</span>
          </div>
          <div className="mt-space-xs">
            <div className="flex items-baseline justify-between">
              <span className="font-label-sm text-label-sm text-outline">1Y Return</span>
              <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{d.base.ret}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-space-xs font-data-mono-sm text-data-mono-sm">
              <div className="flex justify-between text-outline"><span>Beta:</span><span className="text-on-surface font-medium">{d.base.beta}</span></div>
              <div className="flex justify-between text-outline"><span>Sharpe:</span><span className="text-on-surface font-medium">{d.base.sharpe}</span></div>
              <div className="flex justify-between text-outline"><span>MaxDD:</span><span className="text-tertiary font-medium">{d.base.maxDD}</span></div>
              <div className="flex justify-between text-outline"><span>Excess:</span><span className="text-on-surface font-medium">{d.base.excess}</span></div>
            </div>
          </div>
        </div>
      </div>

      <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm space-y-space-sm">
        <div className="flex items-center gap-space-sm">
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Normalized Multi-Asset Return &amp; Relative Strength Ratio</span>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">Interval: 1D · Adjusted for Splits &amp; Divs</span>
        </div>
        <div className="flex items-center gap-space-sm flex-wrap font-data-mono-sm text-data-mono-sm">
          {tickers.map((t) => (
            <span key={t.symbol} className="flex items-center gap-1"><span className="w-3 h-0.5" style={{ background: t.color }} /><span className="text-on-surface">{t.symbol}</span><span style={{ color: t.color }}>{t.ret}</span></span>
          ))}
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-outline" /><span className="text-on-surface">SPY</span><span className="text-outline">{d.base.ret}</span></span>
        </div>
        <div className="relative w-full h-80 bg-surface-container-lowest rounded overflow-hidden">
          <div className="absolute right-2 top-2 bottom-8 flex flex-col justify-between font-data-mono-sm text-[12px] text-outline text-right pointer-events-none">
            {d.chart.yLabels.map((y) => <span key={y}>{y}</span>)}
            <span className="text-primary font-bold">0.0% Baseline</span>
          </div>
          <div className="absolute left-6 right-16 bottom-1 flex justify-between font-data-mono-sm text-[12px] text-outline pointer-events-none">
            {d.chart.xLabels.map((x, i) => <span key={x} className={cx(i === d.chart.xLabels.length - 1 && 'text-on-surface')}>{x}</span>)}
          </div>
          <div className="absolute top-6 pointer-events-none flex flex-col items-center" style={{ left: `${d.chart.event.left}%` }}>
            <span className="px-1 rounded bg-tertiary-container/30 text-tertiary font-data-mono-sm text-[11px] font-bold">{d.chart.event.label}</span>
            <div className="w-px h-60 bg-outline-variant/40 mt-1" />
          </div>
          {symbols.includes('NVDA') && (
            <div className="absolute top-10 pointer-events-none flex flex-col items-center" style={{ left: `${d.chart.earnings.left}%` }}>
              <span className="w-4 h-4 rounded-full bg-secondary-container/20 text-secondary flex items-center justify-center font-data-mono-sm text-[11px] font-bold">E</span>
              <span className="font-data-mono-sm text-[10px] text-outline mt-0.5">{d.chart.earnings.label}</span>
              <div className="w-px h-52 bg-secondary/30 mt-1" />
            </div>
          )}
          <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 320">
            <defs>
              <linearGradient id="nvdaGlow" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#00E676" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#00E676" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            <line opacity="0.4" stroke="#8c909f" strokeDasharray="3 3" strokeWidth="1" x1="20" x2="940" y1="250" y2="250" />
            <path d={d.base.path} fill="none" opacity="0.8" stroke="#8c909f" strokeDasharray="4 4" strokeWidth="1.8" />
            {tickers.map((t) => (
              <g key={t.symbol}>
                {t.glow && <path d={`${t.path} L 940,250 L 20,250 Z`} fill="url(#nvdaGlow)" />}
                <path d={t.path} fill="none" stroke={t.color} strokeLinecap="round" strokeWidth={t.glow ? 2.5 : 2} />
                <circle cx="940" cy={t.end} fill={t.color} r={t.glow ? 3.5 : 3} />
              </g>
            ))}
            <circle cx="940" cy={d.base.end} fill="#8c909f" r="2.5" />
          </svg>
          <div className="absolute right-20 top-4 bg-surface-container-high/95 backdrop-blur px-space-sm py-space-xs rounded shadow-xl pointer-events-none font-data-mono-sm text-[13px] space-y-1">
            <div className="text-outline text-[11px] uppercase tracking-wider pb-0.5 border-b border-surface-bright flex justify-between gap-4">
              <span>{d.chart.tooltipDate}</span><span className="text-secondary font-bold">{tf} DELTA</span>
            </div>
            {sortedForTooltip.map((t) => (
              <div key={t.symbol} className="flex justify-between gap-4"><span style={{ color: t.color }}>{t.symbol}:</span><span className="font-bold">{t.ret}</span></div>
            ))}
            <div className="flex justify-between gap-4"><span className="text-outline">SPY (Ref):</span><span className="font-medium text-on-surface-variant">{d.base.ret}</span></div>
          </div>
        </div>
        <div className="relative w-full h-32 bg-surface-container-lowest rounded overflow-hidden">
          <div className="absolute inset-0 flex flex-col">
            <div className="h-1/2 w-full bg-secondary-container/5 relative">
              <span className="absolute top-1 left-2 font-data-mono-sm text-[11px] uppercase tracking-wider text-secondary font-semibold">Outperforming Alpha Zone (&gt; SPY RS 1.0)</span>
            </div>
            <div className="h-1/2 w-full bg-error-container/5 relative">
              <span className="absolute bottom-1 left-2 font-data-mono-sm text-[11px] uppercase tracking-wider text-tertiary font-semibold">Underperforming Beta Drag (&lt; SPY RS 1.0)</span>
            </div>
          </div>
          <div className="absolute top-1/2 left-0 right-0 h-px bg-outline/40 -translate-y-1/2 pointer-events-none" />
          <div className="absolute right-2 top-1 bottom-1 flex flex-col justify-between font-data-mono-sm text-[11px] text-outline text-right pointer-events-none">
            <span className="text-secondary font-medium">RS 1.40 (+40%)</span>
            <span className="text-outline">RS 1.00 (Neutral)</span>
            <span className="text-tertiary font-medium">RS 0.85 (-15%)</span>
          </div>
          <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 128">
            <line opacity="0.6" stroke="#8c909f" strokeDasharray="2 2" strokeWidth="1" x1="20" x2="940" y1="64" y2="64" />
            {tickers.map((t) => <path key={t.symbol} d={t.rsPath} fill="none" stroke={t.color} strokeWidth={t.glow ? 2.2 : 1.5} />)}
          </svg>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-sm">
        <section className="xl:col-span-7 bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col justify-between gap-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">1Y Cross-Asset Correlation &amp; Covariance Heatmap</span>
              <Icon name="info" className="text-[16px] text-outline" />
            </div>
            <span className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded"><span className="w-1.5 h-1.5 rounded-full bg-secondary" />{d.correlation.avg}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-center font-data-mono-sm text-data-mono-sm border-separate border-spacing-y-0.5">
              <thead>
                <tr className="text-[12px] uppercase">
                  <th className="text-left font-label-sm text-outline py-1 px-1">Asset</th>
                  {matrixKeys.map((k) => <th key={k} className="py-1" style={{ color: k === 'SPY' ? 'rgb(var(--c-outline))' : colorOf(k) }}>{k}</th>)}
                </tr>
              </thead>
              <tbody>
                {matrixKeys.map((r) => (
                  <tr key={r}>
                    <td className="text-left font-bold py-1 px-1" style={{ color: r === 'SPY' ? 'rgb(var(--c-on-surface-variant))' : colorOf(r) }}>{r}</td>
                    {matrixKeys.map((c) => {
                      const v = d.correlation.matrix[r]?.[c] ?? (r === c ? 1 : 0.6);
                      return <td key={c} className="py-1 text-on-surface" style={corrStyle(v, r === c)}>{v.toFixed(2)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between bg-surface-container-lowest rounded p-space-xs font-label-sm text-label-sm gap-space-sm">
            <span className="flex items-center gap-1 text-on-surface"><Icon name="warning" className="text-[16px] text-warn" /> Portfolio Diversification Warning:</span>
            <span className="text-outline">{d.correlation.warning}</span>
            <span className="font-data-mono-sm text-data-mono-sm text-primary">Effective N: {d.correlation.effectiveN}</span>
          </div>
        </section>
        <section className="xl:col-span-5 bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col justify-between gap-space-sm">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs"><Icon name="multiple_stop" className="text-primary text-[18px]" /><span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Statistical Arbitrage &amp; Spreads</span></div>
              <span className="px-1.5 py-0.5 rounded bg-secondary/15 text-secondary font-data-mono-sm text-data-mono-sm font-bold">{d.pairs.length} DETECTED</span>
            </div>
            <p className="font-body-sm text-body-sm text-outline mt-0.5">Cointegrated pair deviations ±2.0σ mean-reversion signals.</p>
          </div>
          {d.pairs.map((p) => (
            <div key={p.pair} className="bg-surface-container rounded p-space-sm space-y-space-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                  <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{p.pair}</span>
                  <span className={cx('px-1 rounded font-data-mono-sm text-[11px] font-bold', p.zTone === 'down' ? 'bg-tertiary-container/20 text-tertiary' : 'bg-secondary/15 text-secondary')}>{p.tag}</span>
                </div>
                <span className={cx('font-data-mono-md text-data-mono-md font-bold', p.zTone === 'down' ? 'text-tertiary' : 'text-secondary')}>{p.z}</span>
              </div>
              <div className="grid grid-cols-3 gap-space-xs font-data-mono-sm text-data-mono-sm text-outline">
                <span>Half-Life: {p.halfLife}</span>
                <span>Cointegration p-val: {p.pval}</span>
                <span>Target ROI: {p.roi}</span>
              </div>
              <div className="grid grid-cols-2 gap-space-xs">
                <button type="button" onClick={() => navigate('/strategy-lab')} className="py-1 rounded bg-surface-container-high hover:bg-surface-bright text-on-surface font-label-md text-label-md">Simulate Spread</button>
                <button type="button" onClick={() => { dispatch(pushToast(`Pair rule drafted: ${p.tag}`, 'up')); navigate('/auto-trade/AT-051'); }} className={cx('py-1 rounded font-label-md text-label-md font-semibold', p.deployTone === 'short' ? 'bg-tertiary-container text-white hover:brightness-110' : 'bg-secondary text-surface-container-lowest hover:bg-secondary-container')}>Deploy Long/Short</button>
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
            <span>Z-Score Window: 60D Rolling</span>
            <Link to="/auto-trade" className="text-primary hover:underline">Config Spread Engine →</Link>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-sm">
        <section className="xl:col-span-4 bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col justify-between gap-space-sm">
          <div className="flex items-center justify-between">
            <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Factor Exposure Radar</span>
            <div className="flex items-center gap-2 font-data-mono-sm text-[12px]">
              {radarPair.map((s) => <span key={s} className="flex items-center gap-1" style={{ color: colorOf(s) }}><span className="w-1.5 h-1.5 rounded-full" style={{ background: colorOf(s) }} />{s}</span>)}
            </div>
          </div>
          <p className="font-body-sm text-body-sm text-outline">Barra-style cross-sectional factor deciles (0-100th percentile).</p>
          <div className="relative w-full flex justify-center">
            <svg className="w-72 h-64" viewBox="-20 0 340 270">
              <polygon fill="none" points="150,20 250,60 270,170 180,240 70,220 30,110" stroke="#2c3543" strokeWidth="1" />
              <polygon fill="none" points="150,55 220,83 234,160 171,209 94,195 66,118" stroke="#2c3543" strokeWidth="1" />
              <polygon fill="none" points="150,90 190,106 198,150 162,178 118,170 102,126" stroke="#2c3543" strokeWidth="1" />
              {[[150, 20], [250, 60], [270, 170], [180, 240], [70, 220], [30, 110]].map(([x, y]) => <line key={x} stroke="#2c3543" strokeWidth="1" x1="150" x2={x} y1="130" y2={y} />)}
              {d.radar.series.filter((s) => radarPair.includes(s.symbol)).map((s) => (
                <polygon key={s.symbol} fill={colorOf(s.symbol)} fillOpacity={s.opacity} points={s.points} stroke={colorOf(s.symbol)} strokeWidth="2" />
              ))}
              {d.radar.axes.map(([label, x, y]) => <text key={label} fill="#c2c6d6" fontFamily="Space Grotesk" fontSize="9" x={x} y={y} textAnchor="middle">{label}</text>)}
            </svg>
          </div>
          <div className="grid grid-cols-2 gap-space-xs font-data-mono-sm text-data-mono-sm bg-surface-container-lowest rounded p-space-xs">
            {d.radar.foot.map(([k, v], i) => <span key={k} className="text-outline">{k} <span className="font-bold" style={{ color: colorOf(radarPair[i]) }}>{v}</span></span>)}
          </div>
          <button type="button" onClick={() => setRadarPair((p) => [p[1], p[0]])} className="self-start font-label-sm text-label-sm text-primary hover:underline">Swap focus series</button>
        </section>
        <section className="xl:col-span-8 bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col justify-between gap-space-sm">
          <div className="flex items-center justify-between">
            <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Institutional Valuation, Technicals &amp; Catalyst Telemetry</span>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">Real-Time L2 Synthetic Feed</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-data-mono-sm text-data-mono-sm whitespace-nowrap">
              <thead>
                <tr className="text-outline font-label-sm text-label-sm uppercase">
                  {['Asset', 'Market Cap', 'Fwd P/E', 'RVOL 20D', 'RSI(14)', 'EMA Stack', 'Dist 200D MA', 'Next ER / Imp.', 'Actions'].map((h, i) => <th key={h} className={cx('py-1 px-1 font-medium', i === 8 && 'text-right')}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {tickers.map((t) => (
                  <tr key={t.symbol} className="hover:bg-surface-container transition-colors">
                    <td className="py-1.5 px-1 font-bold" style={{ color: t.color }}><span className="inline-block w-1.5 h-1.5 rounded-full mr-1" style={{ background: t.color }} />{t.symbol}</td>
                    <td className="py-1.5 px-1 text-on-surface">{t.val.cap}</td>
                    <td className="py-1.5 px-1 text-on-surface">{t.val.pe}</td>
                    <td className={cx('py-1.5 px-1', t.val.rvolHot ? 'text-secondary font-bold' : 'text-on-surface')}>{t.val.rvol}</td>
                    <td className={cx('py-1.5 px-1', t.val.rsiHot ? 'text-secondary font-bold' : 'text-on-surface')}>{t.val.rsi}</td>
                    <td className="py-1.5 px-1"><span className="px-1 rounded bg-secondary/15 text-secondary text-[11px] font-bold">Bull 9&gt;21&gt;50&gt;200</span></td>
                    <td className="py-1.5 px-1 text-secondary">{t.val.dist}</td>
                    <td className="py-1.5 px-1 text-on-surface">{t.val.er}</td>
                    <td className="py-1.5 px-1 text-right whitespace-nowrap">
                      <Link to={`/stock/${t.symbol}`} className="px-1.5 py-0.5 rounded text-outline hover:text-on-surface text-[12px]">Detail</Link>
                      <Link to={`/stock/${t.symbol}`} className="px-1.5 py-0.5 rounded bg-secondary text-surface-container-lowest text-[12px] font-semibold hover:bg-secondary-container">Trade</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
            <span>{d.model}</span>
            <div className="flex items-center gap-space-xs">
              <button type="button" onClick={() => dispatch(pushToast('Monte Carlo: basket 95th pct CAGR +61.4%'))} className="px-space-sm py-0.5 text-primary hover:underline font-label-md text-label-md">Run Monte Carlo Sim</button>
              <Link to="/strategy-lab" className="px-space-sm py-0.5 rounded bg-primary-container text-on-primary-container font-label-md text-label-md font-semibold">Backtest Current Basket</Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function ComparePage() {
  const query = useGetComparisonQuery();
  return <QueryState query={query}>{(d) => <CompareView d={d} />}</QueryState>;
}
