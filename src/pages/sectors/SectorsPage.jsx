import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useGetSectorsQuery } from '../../services/api';
import { pushToast } from '../../features/ui/uiSlice';
import { downloadCsv } from '../../utils/csv';
import { cx } from '../../utils/cx';

const Q = {
  leading: { stroke: '#45fda3', label: 'text-secondary', marker: 'arrow-green' },
  weakening: { stroke: '#ffb3b3', label: 'text-tertiary', marker: 'arrow-amber' },
  lagging: { stroke: '#ffb4ab', label: 'text-error', marker: 'arrow-red' },
  improving: { stroke: '#aec6ff', label: 'text-primary', marker: 'arrow-blue' },
};
const PHASE = {
  LEADING: { chip: 'bg-secondary-container/20 text-secondary', spark: 'text-secondary' },
  WEAKENING: { chip: 'bg-error-container/50 text-tertiary', spark: 'text-tertiary-container' },
  IMPROVING: { chip: 'bg-primary/20 text-primary', spark: 'text-primary' },
  LAGGING: { chip: 'bg-error-container/30 text-error', spark: 'text-tertiary' },
};
const signTone = (v) => (v.startsWith('-') ? 'text-error' : 'text-secondary');
const money = (m) => `${m < 0 ? '-' : '+'}$${Math.abs(m).toLocaleString('en-US')}M`;

function SectorsView({ d }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [bench, setBench] = useState('SPY');
  const [tf, setTf] = useState('1M');
  const [focus, setFocus] = useState('XLK');
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState(null);
  const c = d.cards;
  const f = d.rrg.focus[focus];
  const maxFlow = Math.max(...d.flows.map((x) => Math.abs(x.value)));

  const stack = useMemo(() => {
    const q = filter.trim().toLowerCase();
    let rows = d.stack.filter((r) => !q || r[0].toLowerCase().includes(q) || r[1].toLowerCase().includes(q) || r[7].toLowerCase().includes(q));
    if (sort != null) rows = [...rows].sort((a, b) => parseFloat(b[sort]) - parseFloat(a[sort]));
    return rows;
  }, [d.stack, filter, sort]);

  return (
    <div className="flex flex-col w-full space-y-space-md">
      <div className="bg-surface-container-low p-space-sm rounded flex flex-col lg:flex-row lg:items-center justify-between gap-space-sm shadow-sm">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-outline">
            <Link to="/" className="hover:text-on-surface">Workspaces &amp; Engine</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Sector &amp; Industry Rotation (/sectors)</span>
            <span className="px-1.5 bg-primary-container/20 text-primary rounded font-data-mono-sm text-data-mono-sm uppercase">PROD-FEED</span>
          </div>
          <div className="flex items-center gap-space-sm">
            <h1 className="font-headline-md text-headline-md text-on-surface font-semibold tracking-tight">GICS Macro Sector Vectors</h1>
            <span className="hidden md:inline-block text-outline text-[12px]">|</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary bg-surface-container-lowest px-2 py-0.5 rounded flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-ping" /> {d.header.status}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-space-xs">
          <div className="flex items-center bg-surface-container-lowest rounded p-0.5">
            <span className="font-label-sm text-label-sm text-outline px-1.5 uppercase">Bench:</span>
            {d.header.benches.map((b) => (
              <button key={b} type="button" onClick={() => setBench(b)} className={cx('px-2 py-0.5 rounded font-data-mono-sm text-data-mono-sm', b === bench ? 'font-semibold bg-surface-container-high text-primary' : 'text-outline hover:text-on-surface transition-colors')}>{b}</button>
            ))}
          </div>
          <div className="flex items-center bg-surface-container-lowest rounded p-0.5">
            {d.header.timeframes.map((t) => (
              <button key={t} type="button" onClick={() => setTf(t)} className={cx('py-0.5 rounded font-data-mono-sm text-data-mono-sm', t === tf ? 'px-2 font-bold bg-primary text-on-primary' : 'px-1.5 text-outline hover:text-on-surface')}>{t}</button>
            ))}
          </div>
          <div className="hidden xl:flex items-center bg-surface-container-lowest rounded px-2 py-1 gap-1">
            <Icon name="tune" className="text-[14px] text-primary" />
            <span className="font-data-mono-sm text-data-mono-sm text-outline">RRG:</span>
            <span className="font-data-mono-sm text-data-mono-sm text-on-surface font-medium">{d.header.smoothing}</span>
          </div>
          <div className="flex items-center gap-1">
            <Link to="/screener" className="px-2 py-1 bg-surface-container hover:bg-surface-container-high text-on-surface rounded font-label-sm text-label-sm flex items-center gap-1 transition-colors"><Icon name="filter_alt" className="text-[15px]" /><span>Screener</span></Link>
            <Link to="/auto-trade" className="px-2 py-1 bg-surface-container hover:bg-surface-container-high text-on-surface rounded font-label-sm text-label-sm flex items-center gap-1 transition-colors"><Icon name="smart_toy" className="text-[15px]" /><span>Rule (/autotrade)</span></Link>
            <button type="button" onClick={() => downloadCsv(`sectors-${bench}-${tf}.csv`, ['Ticker', 'Sector', 'Weight', '1D', '5D', '1M', 'RS-Ratio', 'Phase', '>200SMA', 'RSI', 'RVOL', 'Lead Sub-Industry'], d.stack.map((r) => [...r.slice(0, 11), r[12]]))} className="px-2 py-1 bg-primary text-on-primary hover:bg-primary-fixed-dim rounded font-label-sm text-label-sm font-semibold flex items-center gap-1 transition-colors">
              <Icon name="download" className="text-[15px]" /><span>CSV</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-space-xs">
        {[
          { label: 'Leading Sector', chip: ['LEADING', 'bg-secondary-container/20 text-secondary'], glow: 'from-secondary/10', s: c.leading, flowTone: 'text-secondary', rsTone: 'text-primary', deltaTone: 'text-secondary' },
          { label: 'Weakest Sector', chip: ['LAGGING', 'bg-error-container/30 text-error'], glow: 'from-tertiary-container/10', s: c.weakest, flowTone: 'text-error', rsTone: 'text-on-surface-variant', deltaTone: 'text-error' },
        ].map((x) => (
          <div key={x.label} className="bg-surface-container-low p-space-sm rounded flex flex-col justify-between shadow-sm relative overflow-hidden group hover:bg-surface-container transition-colors">
            <div className={cx('absolute right-0 top-0 w-24 h-24 bg-gradient-to-br to-transparent pointer-events-none rounded-bl-full', x.glow)} />
            <div className="flex items-center justify-between text-outline">
              <span className="font-label-sm text-label-sm uppercase tracking-wider">{x.label}</span>
              <span className={cx('font-data-mono-sm text-data-mono-sm px-1 rounded font-bold', x.chip[1])}>{x.chip[0]}</span>
            </div>
            <div className="my-1 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg font-bold text-on-surface">{x.s.symbol}</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant truncate">{x.s.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-1 pt-1 bg-surface-container-lowest/60 p-1.5 rounded">
              <div><span className="font-label-sm text-label-sm text-outline block">1M Flow Net</span><span className={cx('font-data-mono-md text-data-mono-md font-semibold', x.flowTone)}>{x.s.flow}</span></div>
              <div><span className="font-label-sm text-label-sm text-outline block">RS-Ratio</span><span className={cx('font-data-mono-md text-data-mono-md font-semibold', x.rsTone)}>{x.s.rs} <span className={cx('text-data-mono-sm', x.deltaTone)}>{x.s.rsDelta}</span></span></div>
            </div>
          </div>
        ))}
        <div className="bg-surface-container-low p-space-sm rounded flex flex-col justify-between shadow-sm relative overflow-hidden group hover:bg-surface-container transition-colors">
          <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-br from-primary-container/10 to-transparent pointer-events-none rounded-bl-full" />
          <div className="flex items-center justify-between text-outline">
            <span className="font-label-sm text-label-sm uppercase tracking-wider">Capital Velocity</span>
            <span className="font-data-mono-sm text-data-mono-sm px-1 rounded bg-primary/20 text-primary font-bold">SURGE</span>
          </div>
          <div className="my-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg font-bold text-on-surface">{c.velocity.symbol}</span>
            <span className="font-body-sm text-body-sm text-on-surface-variant truncate">{c.velocity.name}</span>
          </div>
          <div className="grid grid-cols-2 gap-1 pt-1 bg-surface-container-lowest/60 p-1.5 rounded">
            <div><span className="font-label-sm text-label-sm text-outline block">Velocity Index</span><span className="font-data-mono-md text-data-mono-md text-secondary font-semibold">{c.velocity.index}</span></div>
            <div><span className="font-label-sm text-label-sm text-outline block">Rotation Path</span><span className="font-data-mono-md text-data-mono-md text-primary font-semibold">{c.velocity.path}</span></div>
          </div>
        </div>
        <div className="bg-surface-container-low p-space-sm rounded flex flex-col justify-between shadow-sm hover:bg-surface-container transition-colors">
          <div className="flex items-center justify-between text-outline">
            <span className="font-label-sm text-label-sm uppercase tracking-wider">Def / Cyc Ratio</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">RISK-ON</span>
          </div>
          <div className="my-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg font-bold text-secondary">{c.defCyc.value}</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary">{c.defCyc.spread}</span>
          </div>
          <div className="space-y-1 bg-surface-container-lowest/60 p-1.5 rounded">
            <div className="flex justify-between font-label-sm text-label-sm"><span className="text-outline">Risk Appetite:</span><span className="font-data-mono-sm text-data-mono-sm text-on-surface font-semibold">{c.defCyc.appetite} / 100</span></div>
            <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden"><div className="bg-secondary h-full rounded-full" style={{ width: `${c.defCyc.appetite}%` }} /></div>
          </div>
        </div>
        <div className="bg-surface-container-low p-space-sm rounded flex flex-col justify-between shadow-sm hover:bg-surface-container transition-colors">
          <div className="flex items-center justify-between text-outline">
            <span className="font-label-sm text-label-sm uppercase tracking-wider">Sector Breadth</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">EXPANDING</span>
          </div>
          <div className="my-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg font-bold text-on-surface">{c.breadth.above}<span className="text-outline font-normal text-headline-md"> / {c.breadth.total}</span></span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary">{c.breadth.pct}</span>
          </div>
          <div className="flex justify-between font-label-sm text-label-sm bg-surface-container-lowest/60 p-1.5 rounded">
            <span className="text-outline">Fed Liquidity Delta</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary font-semibold">{c.breadth.liquidity}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-xs">
        <section className="xl:col-span-8 bg-surface-container-low p-space-sm rounded shadow-sm flex flex-col gap-space-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-sm">
              <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Relative Rotation Graph (RRG™)</span>
              <span className="font-data-mono-sm text-data-mono-sm text-outline bg-surface-container px-2 py-0.5 rounded">{bench} Baseline (100, 100)</span>
            </div>
            <div className="flex items-center gap-space-sm">
              <span className="flex items-center gap-1 font-label-sm text-label-sm text-on-surface-variant"><span className="w-1.5 h-1.5 rounded-full bg-secondary" />Clockwise Vector Trail (5-Day Orbit)</span>
              <button type="button" onClick={() => document.documentElement.requestFullscreen?.()} className="p-1 hover:bg-surface-container-high rounded text-outline hover:text-on-surface transition-colors" title="Expand Full Canvas"><Icon name="fullscreen" className="text-[16px]" /></button>
            </div>
          </div>
          <div className="relative w-full h-[440px] bg-surface-container-lowest rounded overflow-hidden">
            <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
              <div className="bg-primary/[0.03] p-2"><span className="font-label-sm text-label-sm text-primary font-bold uppercase">Improving</span><span className="block font-data-mono-sm text-data-mono-sm text-outline">Lagging Trend · Rising Mo</span></div>
              <div className="bg-secondary/[0.05] p-2 text-right"><span className="font-label-sm text-label-sm text-secondary font-bold uppercase">Leading</span><span className="block font-data-mono-sm text-data-mono-sm text-outline">Strong Trend · High Mo</span></div>
              <div className="bg-error/[0.03] p-2 flex flex-col justify-end"><span className="font-label-sm text-label-sm text-error font-bold uppercase">Lagging</span><span className="block font-data-mono-sm text-data-mono-sm text-outline">Weak Trend · Falling Mo</span></div>
              <div className="bg-tertiary/[0.03] p-2 flex flex-col justify-end text-right"><span className="font-label-sm text-label-sm text-tertiary font-bold uppercase">Weakening</span><span className="block font-data-mono-sm text-data-mono-sm text-outline">Strong Trend · Dropping Mo</span></div>
            </div>
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/2 left-0 right-0 h-px bg-outline-variant/60 flex items-center justify-between px-2">
                <span className="font-data-mono-sm text-data-mono-sm text-outline bg-surface-container-lowest px-1 -translate-y-2">94.0 (Low RS-Ratio)</span>
                <span className="font-data-mono-sm text-data-mono-sm text-outline bg-surface-container-lowest px-1 -translate-y-2">106.0 (High RS-Ratio)</span>
              </div>
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-outline-variant/60 flex flex-col items-center justify-between py-2">
                <span className="font-data-mono-sm text-data-mono-sm text-outline bg-surface-container-lowest px-1 translate-x-10 whitespace-nowrap">106.0 (High Mo)</span>
                <span className="font-data-mono-sm text-data-mono-sm text-on-surface bg-surface-container px-1 rounded whitespace-nowrap">RS-MOMENTUM (100.0)</span>
                <span className="font-data-mono-sm text-data-mono-sm text-outline bg-surface-container-lowest px-1 translate-x-10 whitespace-nowrap">94.0 (Low Mo)</span>
              </div>
            </div>
            <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 600">
              <defs>
                {Object.values(Q).map((q) => (
                  <marker key={q.marker} id={q.marker} markerHeight="10" markerWidth="10" orient="auto" refX="6" refY="5" viewBox="0 0 10 10">
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill={q.stroke} />
                  </marker>
                ))}
              </defs>
              {[250, 750].map((x) => <line key={x} stroke="#2c3543" strokeDasharray="2,4" strokeWidth="1" x1={x} x2={x} y1="0" y2="600" />)}
              {[150, 450].map((y) => <line key={y} stroke="#2c3543" strokeDasharray="2,4" strokeWidth="1" x1="0" x2="1000" y1={y} y2={y} />)}
              {d.rrg.trails.map((t, i) => (
                <g key={i}>
                  <path d={t.path} fill="none" markerEnd={`url(#${Q[t.quadrant].marker})`} stroke={Q[t.quadrant].stroke} strokeDasharray={t.dashed ? '3,3' : undefined} strokeLinecap="round" strokeWidth={t.width} />
                  {t.dots.map(([x, y, r, o]) => <circle key={`${x}-${y}`} cx={x} cy={y} fill={Q[t.quadrant].stroke} opacity={o} r={r} />)}
                </g>
              ))}
            </svg>
            {d.rrg.labels.map((l) => (
              <button key={l.symbol} type="button" onClick={() => setFocus(l.symbol)} className="absolute" style={{ left: `${l.left}%`, top: `${l.top}%` }}>
                <div className={cx('flex items-center gap-1 bg-surface-container-high/90 px-1.5 py-0.5 rounded shadow cursor-pointer hover:scale-105 transition-transform', focus === l.symbol && 'ring-1 ring-primary')}>
                  <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', Q[l.quadrant].label)}>{l.symbol}</span>
                  <span className="font-data-mono-sm text-[12px] text-on-surface">{l.value}</span>
                </div>
              </button>
            ))}
            <div className="absolute bottom-2 left-2 bg-surface-container-high/95 backdrop-blur-md p-space-sm rounded shadow-lg max-w-xs">
              <div className="flex items-center justify-between gap-space-md pb-1">
                <span className="font-data-mono-sm text-data-mono-sm font-bold text-on-surface flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-secondary" />{focus} VECTOR FOCUS</span>
                <span className="font-data-mono-sm text-[12px] text-primary">{f.quadrant}</span>
              </div>
              <div className="grid grid-cols-3 gap-space-sm font-data-mono-sm text-data-mono-sm">
                <div><span className="text-outline block text-[11px]">RS-RATIO</span><span className="text-on-surface font-bold">{f.ratio}</span></div>
                <div><span className="text-outline block text-[11px]">RS-MOM</span><span className="text-secondary font-bold">{f.mom}</span></div>
                <div><span className="text-outline block text-[11px]">HEADING</span><span className="text-primary font-bold">{f.heading}</span></div>
              </div>
              <div className="mt-1 pt-1 border-t border-surface-bright/50 flex justify-between items-center text-[12px] text-outline font-body-sm gap-2">
                <span>5-Day Arc Velocity:</span><span className="font-data-mono-sm text-secondary">{f.velocity}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between pt-space-xs font-data-mono-sm text-data-mono-sm text-outline gap-2">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-secondary" />Leading: Accelerating Outperformance</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-tertiary" />Weakening: Trend Intact, Decelerating</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-error" />Lagging: Persistent Underperformance</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-primary" />Improving: Bottoming / Reversal Inflow</span>
          </div>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">Algorithm: Julius de Kempenaer JdK Model</span>
        </section>
        <section className="xl:col-span-4 bg-surface-container-low p-space-sm rounded shadow-sm flex flex-col justify-between gap-space-xs">
          <div>
            <div className="flex items-start justify-between">
              <div>
                <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Capital Flow Velocity</span>
                <p className="font-data-mono-sm text-data-mono-sm text-outline">Real-Time Institutional Net Delta (1M Cumulative)</p>
              </div>
              <button type="button" onClick={() => dispatch(pushToast('Flow snapshot refreshed'))} className="p-1 hover:bg-surface-container-high rounded text-outline"><Icon name="refresh" className="text-[16px]" /></button>
            </div>
            <div className="space-y-space-sm pt-space-md">
              {d.flows.map((x) => {
                const w = (Math.abs(x.value) / maxFlow) * 50;
                return (
                  <div key={x.symbol} className="font-data-mono-sm text-data-mono-sm">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-space-sm"><span className="font-bold text-on-surface w-9">{x.symbol}</span><span className="text-on-surface-variant">{x.name}</span></span>
                      <span className={cx('font-bold', x.value >= 0 ? 'text-secondary' : 'text-tertiary')}>{money(x.value)}</span>
                    </div>
                    <div className="relative h-1.5 mt-1">
                      <div className="absolute top-0 bottom-0 rounded-sm" style={x.value >= 0 ? { left: '50%', width: `${Math.max(w, 1.2)}%`, background: 'rgb(var(--c-secondary))' } : { right: '50%', width: `${Math.max(w, 1.2)}%`, background: 'rgb(var(--c-tertiary))' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="bg-surface-container-lowest rounded p-space-xs font-data-mono-sm text-data-mono-sm">
            <div className="flex items-center justify-between"><span className="flex items-center gap-1 text-on-surface-variant"><Icon name="visibility" className="text-[14px]" />Dark Pool Institutional Prints</span><span className="text-secondary font-bold">{d.darkPool.status}</span></div>
            <div className="flex items-center justify-between"><span className="text-on-surface">20D Whale Block Ratio:</span><span className="text-secondary font-bold">{d.darkPool.ratio}</span></div>
            <span className="text-outline text-[12px] flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-secondary" />{d.darkPool.last}</span>
          </div>
        </section>
      </div>

      <section className="bg-surface-container-low rounded shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-space-sm">
          <div className="flex items-center gap-space-sm">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">GICS Sector Cross-Sectional Technical Stack</h2>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">{stack.length} Sectors</span>
          </div>
          <div className="flex items-center gap-space-xs">
            <div className="flex items-center bg-surface-container rounded px-space-sm py-0.5">
              <Icon name="search" className="text-[15px] text-outline mr-1" />
              <input value={filter} onChange={(e) => setFilter(e.target.value)} className="bg-transparent font-data-mono-sm text-data-mono-sm text-on-surface focus:outline-none w-28 placeholder:text-outline" placeholder="Filter sector ..." />
            </div>
            <button type="button" onClick={() => setSort(sort == null ? 6 : null)} className="px-space-sm py-0.5 rounded bg-surface-container text-on-surface-variant font-label-sm text-label-sm flex items-center gap-1"><Icon name="view_column" className="text-[15px]" />{sort == null ? 'Columns' : 'Sorted: RS'}</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-data-mono-sm text-data-mono-sm">
            <thead>
              <tr className="bg-surface-container-lowest text-outline font-label-sm text-label-sm uppercase">
                {['Ticker & Sector Name', 'Weight (SPY)', '1D Δ', '5D Δ', '1M Δ', 'RS-Ratio', 'RRG Phase', '> 200 SMA', 'RSI (14)', 'RVOL (20D)', '30D RS Sparkline', 'Top Sub-Industry Lead', ''].map((h, i) => (
                  <th key={h + i} onClick={() => [1, 2, 3, 4, 5, 7, 8, 9].includes(i) && setSort(i + 1)} className={cx('py-1.5 px-space-sm font-medium', [1, 2, 3, 4, 5, 7, 8, 9].includes(i) && 'text-right cursor-pointer hover:text-on-surface', i === 6 && 'text-center')}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {stack.map((r) => (
                <tr key={r[0]} className="hover:bg-surface-container transition-colors">
                  <td className="py-1.5 px-space-sm"><span className="inline-block w-10 px-1 py-0.5 rounded bg-surface-container text-on-surface font-bold text-center mr-2">{r[0]}</span><span className="font-body-sm text-body-sm text-on-surface">{r[1]}</span></td>
                  <td className="py-1.5 px-space-sm text-right text-on-surface">{r[2]}</td>
                  {[3, 4, 5].map((i) => <td key={i} className={cx('py-1.5 px-space-sm text-right', signTone(r[i]), i === 5 && 'font-bold')}>{r[i]}</td>)}
                  <td className={cx('py-1.5 px-space-sm text-right font-bold', parseFloat(r[6]) >= 100 ? (r[7] === 'WEAKENING' ? 'text-tertiary' : 'text-secondary') : r[7] === 'LAGGING' ? 'text-error' : 'text-primary')}>{r[6]}</td>
                  <td className="py-1.5 px-space-sm text-center"><span className={cx('px-1.5 py-0.5 rounded text-[12px] font-bold', PHASE[r[7]].chip)}>{r[7]}</span></td>
                  <td className="py-1.5 px-space-sm text-right text-on-surface">{r[8]}</td>
                  <td className={cx('py-1.5 px-space-sm text-right', parseFloat(r[9]) >= 60 ? 'text-secondary' : parseFloat(r[9]) < 40 ? 'text-error' : 'text-on-surface')}>{r[9]}</td>
                  <td className="py-1.5 px-space-sm text-right text-on-surface">{r[10]}</td>
                  <td className="py-1.5 px-space-sm"><svg className={cx('w-24 h-4', PHASE[r[7]].spark)} fill="none" preserveAspectRatio="none" viewBox="0 0 100 20"><path d={r[11]} stroke="currentColor" strokeWidth="1.5" /></svg></td>
                  <td className="py-1.5 px-space-sm text-on-surface">{r[12]}</td>
                  <td className="py-1.5 px-space-sm text-right"><Link to="/screener" className="text-outline hover:text-primary">Drill</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-xs">
        <section className="xl:col-span-7 bg-surface-container-low p-space-sm rounded shadow-sm flex flex-col justify-between gap-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-sm">
              <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Sub-Industry Alpha Dispersion</span>
              <span className="font-data-mono-sm text-data-mono-sm text-outline">1M Performance Spreads</span>
            </div>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{d.dispersion.delta}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm">
            {[['top', 'TOP INDUSTRY GROUPS', 'arrow_upward', 'text-secondary'], ['bottom', 'BOTTOM INDUSTRY GROUPS', 'arrow_downward', 'text-tertiary']].map(([k, title, icon, tone]) => (
              <div key={k} className="bg-surface-container-lowest rounded p-space-xs">
                <div className={cx('flex items-center justify-between font-label-sm text-label-sm font-bold pb-1', tone)}><span className="flex items-center gap-1"><Icon name={icon} className="text-[14px]" />{title}</span><span>1M ALPHA</span></div>
                {d.dispersion[k].map(([name, group, v]) => (
                  <div key={name} className="flex items-center justify-between py-1 font-data-mono-sm text-data-mono-sm">
                    <div className="min-w-0"><span className="block text-on-surface truncate">{name}</span><span className="text-[12px] text-outline">{group}</span></div>
                    <span className={cx('font-bold', tone)}>{v}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
            <span>Sub-Industry Dispersion Sigma: <span className="text-on-surface font-bold">{d.dispersion.sigma}</span></span>
            <Link to="/screener" className="text-primary hover:underline">Explore full sub-industry breakdown →</Link>
          </div>
        </section>
        <section className="xl:col-span-5 bg-surface-container-low p-space-sm rounded shadow-sm flex flex-col justify-between gap-space-sm">
          <div className="flex items-center justify-between">
            <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Regime Rotation Playbook &amp; Strategy Triggers</span>
            <div className="flex items-center gap-space-xs">
              <span className="px-1.5 rounded bg-surface-container-high text-primary font-data-mono-sm text-[12px] font-bold">AUTONOMOUS OMS</span>
              <span className="font-data-mono-sm text-data-mono-sm text-outline">{d.playbook.confidence}</span>
            </div>
          </div>
          {d.playbook.items.map((p) => (
            <div key={p.title} className="flex items-center gap-space-sm bg-surface-container-lowest rounded p-space-sm">
              <span className="p-1.5 rounded bg-secondary-container/20 text-secondary"><Icon name={p.icon} className="text-[18px]" /></span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-space-xs"><span className="font-label-md text-label-md text-on-surface font-semibold">{p.title}</span><span className={cx('font-data-mono-sm text-[12px] font-bold', p.badgeTone === 'primary' ? 'text-primary' : 'text-secondary')}>{p.badge}</span></div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{p.text}</p>
              </div>
              <button type="button" onClick={() => navigate('/strategy-lab')} className="px-space-sm py-1 rounded bg-surface-container-high hover:bg-surface-bright text-on-surface font-label-sm text-label-sm">Preview</button>
            </div>
          ))}
          <span className="font-data-mono-sm text-data-mono-sm text-outline flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-secondary" />{d.playbook.checks}</span>
          <button type="button" onClick={() => { dispatch(pushToast('Sector rotation basket deployed to OMS (paper)', 'up')); navigate('/auto-trade'); }} className="self-start px-space-md py-1.5 rounded bg-primary text-on-primary font-label-md text-label-md font-semibold flex items-center gap-1 hover:bg-primary-fixed-dim">
            <Icon name="bolt" className="text-[16px]" /> Deploy Sector Rotation Basket (OMS)
          </button>
        </section>
      </div>
    </div>
  );
}

export default function SectorsPage() {
  const query = useGetSectorsQuery();
  return <QueryState query={query}>{(d) => <SectorsView d={d} />}</QueryState>;
}
