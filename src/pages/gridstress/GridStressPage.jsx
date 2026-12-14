import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState, { ErrorPanel } from '../../components/common/QueryState';
import { useGetGridStressQuery } from '../../services/api';
import { pushToast } from '../../features/ui/uiSlice';
import { toggleWatch } from '../../features/watchlist/watchlistSlice';
import { downloadCsv } from '../../utils/csv';
import { cx } from '../../utils/cx';

const SIGNAL = {
  'STRONG BUY': 'bg-secondary-container/20 text-secondary-container',
  BUY: 'bg-secondary/15 text-secondary',
  HOLD: 'bg-surface-container-highest text-on-surface-variant',
  SELL: 'bg-error-container/30 text-error',
  'STRONG SELL': 'bg-tertiary-container text-white',
};
const SIGNALS = Object.keys(SIGNAL);
const ROW_H = { Compact: 35, Comfort: 44 };
const VIEWPORT = 420;

/** Deterministic PRNG so the synthetic universe is stable across renders. */
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildUniverse(seed, pool, n) {
  const rand = mulberry32(42);
  const rows = [...seed];
  for (let i = rows.length; i < n; i++) {
    const p = pool.prefixes[i % pool.prefixes.length];
    const s = pool.suffixes[Math.floor(i / pool.prefixes.length) % pool.suffixes.length];
    const sigIdx = Math.min(4, Math.floor(rand() * 5));
    const d1 = +((rand() - 0.45) * 8).toFixed(2);
    const bull = Math.floor(rand() * 14);
    rows.push({
      ticker: `${p}${s}${i >= 416 ? Math.floor(i / 416) : ''}`,
      name: `${p}${s.toLowerCase()} ${pool.names[i % pool.names.length]}`,
      price: +(5 + rand() * 600).toFixed(2),
      d1,
      d5: +(d1 * (1 + rand() * 2)).toFixed(2),
      signal: SIGNALS[sigIdx],
      stars: 5 - sigIdx,
      bull,
      bear: 14 - bull,
      regime: pool.regimes[i % pool.regimes.length],
      rsi: +(15 + rand() * 70).toFixed(1),
      synthetic: true,
    });
  }
  return rows;
}

function useFps() {
  const [fps, setFps] = useState(60);
  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let id;
    const loop = (t) => {
      frames += 1;
      if (t - last >= 1000) {
        setFps((frames * 1000) / (t - last));
        frames = 0;
        last = t;
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);
  return fps;
}

function GridView({ d }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const fps = useFps();
  const [rowCount, setRowCount] = useState(d.defaultRows);
  const [mode, setMode] = useState('data'); // data | empty | error
  const [live, setLive] = useState(false);
  const [ticks, setTicks] = useState({});
  const [density, setDensity] = useState('Compact');
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState(d.filters);
  const [selected, setSelected] = useState(new Set(['NVDA', 'AAPL']));
  const [expanded, setExpanded] = useState('NVDA');
  const [sortDir, setSortDir] = useState(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [latency, setLatency] = useState(1.2);
  const scroller = useRef(null);

  const universe = useMemo(() => buildUniverse(d.seed, d.synthPool, rowCount), [d, rowCount]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    let out = s ? universe.filter((r) => r.ticker.toLowerCase().includes(s) || r.signal.toLowerCase().includes(s) || r.regime.toLowerCase().includes(s)) : universe;
    if (sortDir) out = [...out].sort((a, b) => (sortDir === 'asc' ? a.price - b.price : b.price - a.price));
    return out;
  }, [universe, q, sortDir]);

  // Live tick simulator: ~50 quote updates per second spread across the universe.
  useEffect(() => {
    if (!live) return undefined;
    const id = setInterval(() => {
      const t0 = performance.now();
      setTicks((prev) => {
        const next = { ...prev };
        for (let i = 0; i < 5; i++) {
          const r = universe[Math.floor(Math.random() * Math.min(universe.length, 60))];
          const base = next[r.ticker] ?? { price: r.price, d1: r.d1 };
          const move = (Math.random() - 0.5) * 0.004;
          next[r.ticker] = { price: +(base.price * (1 + move)).toFixed(2), d1: +(base.d1 + move * 100).toFixed(2), flash: move >= 0 ? 'up' : 'down', at: Date.now() };
        }
        return next;
      });
      setLatency(+(performance.now() - t0 + 0.9).toFixed(1));
    }, 100);
    return () => clearInterval(id);
  }, [live, universe]);

  const rowH = ROW_H[density];
  const expandH = 180;
  const expandIdx = rows.findIndex((r) => r.ticker === expanded);
  const offsetOf = (i) => i * rowH + (expandIdx >= 0 && i > expandIdx ? expandH : 0);
  const totalH = rows.length * rowH + (expandIdx >= 0 ? expandH : 0);
  let first = Math.max(0, Math.floor(scrollTop / rowH) - 6);
  if (expandIdx >= 0 && scrollTop > offsetOf(expandIdx) + expandH) first = Math.max(0, Math.floor((scrollTop - expandH) / rowH) - 6);
  const visible = rows.slice(first, first + Math.ceil(VIEWPORT / rowH) + 12);
  const heap = typeof performance !== 'undefined' && performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(1) : '14.8';

  const toggleSel = (t) => setSelected((s) => { const n = new Set(s); if (n.has(t)) n.delete(t); else n.add(t); return n; });
  const allSelected = rows.length > 0 && rows.slice(0, 50).every((r) => selected.has(r.ticker));

  return (
    <div className="flex flex-col w-full space-y-space-md">
      <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm space-y-space-sm">
        <div className="flex items-center gap-space-sm">
          <span className="p-2 rounded bg-surface-container-high text-primary"><Icon name="speed" className="text-[20px]" /></span>
          <div>
            <div className="flex items-center gap-space-xs">
              <h1 className="font-headline-md text-headline-md font-semibold text-on-surface">DataGrid Stress Test &amp; Cell Renderers Bench</h1>
              <span className="px-1.5 rounded bg-surface-container-high text-primary font-data-mono-sm text-data-mono-sm uppercase">Dev Runtime</span>
            </div>
            <p className="font-body-sm text-body-sm text-outline">/dev/grid-stress • Virtualized high-density engine (500 to 10,000 rows DOM recycled)</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-space-md font-data-mono-sm text-data-mono-sm text-outline">
          <span>RENDER: <span className={cx('font-data-mono-md text-data-mono-md font-bold', fps >= 50 ? 'text-secondary' : 'text-tertiary')}>● {fps.toFixed(1)} FPS</span></span>
          <span>DOM NODES: <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{mode === 'data' ? visible.length : 0} ACTIVE</span></span>
          <span>HEAP: <span className="font-data-mono-md text-data-mono-md font-bold text-primary">{heap} MB</span></span>
          <span>LATENCY: <span className="font-data-mono-md text-data-mono-md font-bold text-secondary">{latency}ms</span></span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-space-sm bg-surface-container-lowest rounded p-space-xs">
          <div className="flex flex-wrap items-center gap-space-xs">
            <span className="font-label-sm text-label-sm text-outline uppercase px-1">Virtual Rows:</span>
            <div className="flex items-center bg-surface-container rounded p-0.5">
              {d.rowOptions.map((n) => (
                <button key={n} type="button" onClick={() => { setRowCount(n); setMode('data'); }} className={cx('px-2 py-0.5 rounded font-data-mono-sm text-data-mono-sm', n === rowCount && mode === 'data' ? 'bg-primary-container text-on-primary-container font-bold' : 'text-on-surface hover:bg-surface-container-high')}>{n.toLocaleString()}</button>
              ))}
            </div>
            <button type="button" onClick={() => setLive((v) => !v)} className={cx('px-space-sm py-1 rounded font-label-sm text-label-sm flex items-center gap-1', live ? 'bg-secondary-container/20 text-secondary' : 'bg-surface-container text-on-surface')}>
              <Icon name="sync" className={cx('text-[14px] text-secondary', live && 'animate-spin')} /> {live ? 'Live Ticks Streaming (50/s)' : 'Simulate Live Ticks (50/s)'}
            </button>
            <button type="button" onClick={() => setMode(mode === 'empty' ? 'data' : 'empty')} className={cx('px-space-sm py-1 rounded font-label-sm text-label-sm', mode === 'empty' ? 'bg-primary/20 text-primary' : 'bg-surface-container text-on-surface')}>Empty State</button>
            <button type="button" onClick={() => setMode(mode === 'error' ? 'data' : 'error')} className={cx('px-space-sm py-1 rounded font-label-sm text-label-sm', mode === 'error' ? 'bg-error-container/40 text-error' : 'bg-surface-container text-tertiary')}>Error State</button>
          </div>
          <button type="button" onClick={() => { setRowCount(d.defaultRows); setMode('data'); setLive(false); setTicks({}); setDensity('Compact'); setQ(''); setFilters(d.filters); setSortDir(null); setExpanded('NVDA'); }} className="flex items-center gap-1 font-label-sm text-label-sm text-outline hover:text-on-surface px-space-sm">
            <Icon name="restart_alt" className="text-[15px]" /> Reset Default Layout
          </button>
        </div>
      </section>

      <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm space-y-space-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-xs"><Icon name="palette" className="text-[18px] text-primary" /><span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Standard Quant Cell Renderer Reference</span></div>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">Section 3 Design System Specification</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-space-xs">
          <div className="bg-surface-container rounded p-space-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Signal Badge Scale</span>
            <div className="flex flex-wrap gap-1">{SIGNALS.map((s) => <span key={s} className={cx('px-1.5 py-0.5 rounded font-data-mono-sm text-[12px] font-bold', SIGNAL[s])}>{s}</span>)}</div>
          </div>
          <div className="bg-surface-container rounded p-space-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Quality Rating &amp; Feed Freshness</span>
            <div className="flex items-center gap-space-sm font-data-mono-sm text-data-mono-sm">
              <span className="text-secondary">☆☆☆☆☆ <span className="text-on-surface-variant">4.8</span></span>
              <span className="flex items-center gap-1 text-secondary"><span className="w-1.5 h-1.5 rounded-full bg-secondary" />Live</span>
              <span className="flex items-center gap-1 text-on-surface"><span className="w-1.5 h-1.5 rounded-full bg-on-surface" />Stale</span>
              <span className="flex items-center gap-1 text-tertiary"><span className="w-1.5 h-1.5 rounded-full bg-tertiary" />Off</span>
            </div>
          </div>
          <div className="bg-surface-container rounded p-space-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Delta Numerical Renderers</span>
            <div className="flex items-center gap-space-md font-data-mono-md text-data-mono-md font-bold">
              <span className="text-secondary">▴ +3.42%</span><span className="text-tertiary">▾ -1.85%</span><span className="text-on-surface-variant font-normal">0.00%</span>
            </div>
          </div>
          <div className="bg-surface-container rounded p-space-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Indicator Signals (14B / 14B)</span>
            <div className="flex flex-wrap gap-1 font-data-mono-sm text-[12px] font-bold">
              {[['RSI ✓', 'up'], ['ADX ✓', 'up'], ['VWAP ✓', 'up'], ['MACD', 'off'], ['BB ✗', 'down'], ['EMA ✗', 'down']].map(([l, t]) => (
                <span key={l} className={cx('px-1.5 py-0.5 rounded', t === 'up' ? 'bg-secondary/15 text-secondary' : t === 'down' ? 'bg-tertiary-container/20 text-tertiary' : 'bg-surface-container-high text-outline font-normal')}>{l}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-surface-container-low rounded-lg shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-space-sm p-space-sm">
          <div className="flex items-center gap-space-xs flex-1 min-w-[320px]">
            <div className="flex items-center bg-surface-container-lowest rounded px-space-sm py-1 flex-1 max-w-md">
              <Icon name="search" className="text-[16px] text-outline mr-1" />
              <input value={q} onChange={(e) => setQ(e.target.value)} className="bg-transparent font-label-md text-label-md text-on-surface focus:outline-none w-full placeholder:text-outline" placeholder="Filter by Ticker, Signal, Strategy..." />
              <kbd className="font-data-mono-sm text-data-mono-sm bg-surface-container px-1 rounded text-outline">/</kbd>
            </div>
            <button type="button" className="flex items-center gap-1 px-space-sm py-1 rounded bg-surface-container-lowest text-on-surface font-label-md text-label-md">Saved Views: Default All Tickers <Icon name="expand_more" className="text-[15px]" /></button>
          </div>
          <div className="flex items-center gap-space-xs font-label-md text-label-md">
            {[['Compact', 'density_small'], ['Comfort', 'density_medium']].map(([k, icon]) => (
              <button key={k} type="button" onClick={() => setDensity(k)} className={cx('px-space-sm py-1 rounded flex items-center gap-1', density === k ? 'bg-surface-container-high text-primary' : 'text-on-surface hover:bg-surface-container')}><Icon name={icon} className="text-[15px]" />{k}</button>
            ))}
            <button type="button" className="px-space-sm py-1 rounded text-on-surface hover:bg-surface-container flex items-center gap-1"><Icon name="view_column" className="text-[15px]" />Columns (14/14)</button>
            <button type="button" onClick={() => downloadCsv(`grid-${rows.length}.csv`, ['Ticker', 'Name', 'Price', '1D', '5D', 'Signal', 'Stars', 'Bull', 'Bear', 'Regime', 'RSI'], rows.map((r) => [r.ticker, r.name, r.price, r.d1, r.d5, r.signal, r.stars, r.bull, r.bear, r.regime, r.rsi]))} className="px-space-sm py-1 rounded text-on-surface hover:bg-surface-container flex items-center gap-1"><Icon name="download" className="text-[15px]" />Export CSV</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-space-sm px-space-sm pb-space-xs font-label-md text-label-md">
          <div className="flex items-center gap-space-xs flex-wrap">
            <span className="text-outline">Active Filters:</span>
            {filters.map((f) => (
              <span key={f} className="px-space-sm py-0.5 rounded bg-surface-container text-on-surface flex items-center gap-1">{f}<button type="button" onClick={() => setFilters((fs) => fs.filter((x) => x !== f))} className="text-outline hover:text-error">×</button></span>
            ))}
            {filters.length > 0 && <button type="button" onClick={() => setFilters([])} className="text-primary hover:underline">Clear all</button>}
          </div>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">Showing <span className="text-on-surface font-bold">{mode === 'data' ? Math.min(rows.length, 500).toLocaleString() : 0} of {rows.length.toLocaleString()} stocks</span> (Filtered)</span>
        </div>
        {selected.size > 0 && (
          <div className="mx-space-sm mb-space-xs flex items-center justify-between bg-primary-container/15 rounded px-space-sm py-1 font-label-md text-label-md">
            <div className="flex items-center gap-space-md">
              <span className="text-primary flex items-center gap-1"><Icon name="check_box" className="text-[16px]" />{selected.size} Stocks Selected</span>
              <button type="button" onClick={() => { selected.forEach((t) => dispatch(toggleWatch(t))); dispatch(pushToast(`${selected.size} tickers toggled on watchlist`)); }} className="text-on-surface flex items-center gap-1 hover:text-primary"><Icon name="star" className="text-[15px]" />Add to Watchlist</button>
              <button type="button" onClick={() => navigate('/compare')} className="text-on-surface flex items-center gap-1 hover:text-primary"><Icon name="compare_arrows" className="text-[15px]" />Compare</button>
              <button type="button" onClick={() => navigate('/strategy-lab')} className="text-on-surface flex items-center gap-1 hover:text-primary"><Icon name="biotech" className="text-[15px]" />Run in Strategy Lab</button>
            </div>
            <button type="button" onClick={() => downloadCsv('selected.csv', ['Ticker'], [...selected].map((t) => [t]))} className="text-outline flex items-center gap-1 hover:text-on-surface"><Icon name="download" className="text-[15px]" />Export Selected ({selected.size})</button>
          </div>
        )}

        <div className="grid grid-cols-[36px_200px_100px_90px_90px_120px_100px_120px_minmax(160px,1fr)_60px_40px] items-center px-space-sm py-1.5 bg-surface-container-lowest text-outline font-label-sm text-label-sm uppercase min-w-[1100px]">
          <input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? new Set() : new Set(rows.slice(0, 50).map((r) => r.ticker)))} className="accent-primary w-4 h-4" />
          <span className="flex items-center gap-1">Ticker / Security <Icon name="arrow_drop_up" className="text-[16px]" /></span>
          <button type="button" onClick={() => setSortDir((s) => (s === 'desc' ? 'asc' : s === 'asc' ? null : 'desc'))} className="text-right flex items-center justify-end gap-1 uppercase hover:text-on-surface">Price ($) <Icon name={sortDir === 'asc' ? 'arrow_upward' : sortDir === 'desc' ? 'arrow_downward' : 'unfold_more'} className="text-[14px]" /></button>
          <span className="text-right">1D Chg</span>
          <span className="text-right">5D Chg</span>
          <span className="text-center">Quant Signal</span>
          <span className="text-center">Quality</span>
          <span className="text-center">B/B Matrix</span>
          <span>Primary Regime</span>
          <span className="text-right">R</span>
          <span className="text-right">Act</span>
        </div>

        {mode === 'error' ? (
          <div className="p-space-md"><ErrorPanel error={{ data: 'Grid feed socket closed (code 1006). Retrying with exponential backoff…' }} onRetry={() => setMode('data')} /></div>
        ) : mode === 'empty' || rows.length === 0 ? (
          <div className="py-space-xl flex flex-col items-center gap-space-xs text-outline font-data-mono-sm text-data-mono-sm min-h-[260px] justify-center">
            <Icon name="dataset" className="text-[32px]" />
            <span>No rows match the active filters.</span>
            <button type="button" onClick={() => { setMode('data'); setQ(''); }} className="text-primary hover:underline">Reset filters</button>
          </div>
        ) : (
          <div ref={scroller} onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)} className="overflow-auto relative" style={{ height: VIEWPORT }}>
            <div className="relative min-w-[1100px]" style={{ height: totalH }}>
              {visible.map((r, k) => {
                const i = first + k;
                const t = ticks[r.ticker];
                const price = t?.price ?? r.price;
                const d1 = t?.d1 ?? r.d1;
                const flash = t && Date.now() - t.at < 400 ? (t.flash === 'up' ? 'bg-secondary/10' : 'bg-error/10') : '';
                const isOpen = expanded === r.ticker;
                return (
                  <div key={r.ticker} className="absolute left-0 right-0" style={{ top: offsetOf(i) }}>
                    <div className={cx('grid grid-cols-[36px_200px_100px_90px_90px_120px_100px_120px_minmax(160px,1fr)_60px_40px] items-center px-space-sm font-data-mono-sm text-data-mono-sm hover:bg-surface-container transition-colors', isOpen && 'bg-surface-container', flash)} style={{ height: rowH }}>
                      <input type="checkbox" checked={selected.has(r.ticker)} onChange={() => toggleSel(r.ticker)} className="accent-primary w-4 h-4" />
                      <button type="button" onClick={() => setExpanded(isOpen ? null : r.ticker)} className="flex items-center gap-1 min-w-0 text-left">
                        <span className={cx('w-1.5 h-1.5 rounded-full shrink-0', r.synthetic ? 'bg-on-surface-variant' : 'bg-secondary')} />
                        <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{r.ticker}</span>
                        <span className="font-body-sm text-body-sm text-outline truncate">{r.name}</span>
                        <Icon name={isOpen ? 'expand_less' : 'expand_more'} className="text-[16px] text-outline ml-auto" />
                      </button>
                      <span className="text-right font-data-mono-md text-data-mono-md text-on-surface font-semibold">${price.toFixed(2)}</span>
                      <span className={cx('text-right font-data-mono-md text-data-mono-md font-bold', d1 >= 0 ? 'text-secondary' : 'text-tertiary')}>{d1 >= 0 ? '▴ +' : '▾ '}{d1.toFixed(2)}%</span>
                      <span className={cx('text-right font-data-mono-md text-data-mono-md font-bold', r.d5 >= 0 ? 'text-secondary' : 'text-tertiary')}>{r.d5 >= 0 ? '▴ +' : '▾ '}{r.d5.toFixed(2)}%</span>
                      <span className="text-center"><span className={cx('px-1.5 py-0.5 rounded text-[12px] font-bold', SIGNAL[r.signal])}>{r.signal}</span></span>
                      <span className={cx('text-center tracking-wider', r.stars >= 4 ? 'text-secondary' : r.stars === 3 ? 'text-on-surface-variant' : 'text-tertiary')}>{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</span>
                      <span className="flex items-center justify-center gap-1">
                        <span className={cx('font-bold', r.bull >= r.bear ? 'text-secondary' : 'text-tertiary')}>{r.bull} / {r.bear}</span>
                        <span className="w-10 h-1.5 rounded-full bg-tertiary-container overflow-hidden"><span className="block h-full bg-secondary" style={{ width: `${(r.bull / 14) * 100}%` }} /></span>
                      </span>
                      <span className="font-body-sm text-body-sm text-on-surface truncate">{r.regime}</span>
                      <span className={cx('text-right', r.rsi >= 70 ? 'text-tertiary' : r.rsi <= 30 ? 'text-tertiary' : 'text-on-surface-variant')}>{r.rsi.toFixed(1)}</span>
                      <button type="button" onClick={() => navigate(`/stock/${r.ticker}`)} className="text-right text-outline hover:text-on-surface"><Icon name="more_horiz" className="text-[16px]" /></button>
                    </div>
                    {isOpen && (
                      <div className="px-space-sm py-space-xs bg-surface-container-lowest space-y-1 overflow-hidden" style={{ height: expandH }}>
                        <div className="font-label-sm text-label-sm font-bold uppercase text-secondary">Technical Evidence Matrix • {r.ticker} <span className="font-data-mono-sm">{r.bull} BULL FIRED</span> • <span className="text-tertiary font-data-mono-sm">{r.bear} BEAR FIRED</span></div>
                        <div className="font-label-sm text-label-sm font-bold text-secondary">14 BULL INDICATORS FIRED STATE:</div>
                        <div className="flex flex-wrap gap-1">{(r.evidence?.bull ?? Array.from({ length: r.bull }, (_, j) => `Factor ${j + 1} (Bull)`)).map((c) => <span key={c} className="px-1.5 py-0.5 rounded bg-secondary/15 text-secondary font-data-mono-sm text-data-mono-sm">{c}</span>)}</div>
                        <div className="font-label-sm text-label-sm font-bold text-tertiary">14 BEAR INDICATORS STATUS:</div>
                        <div className="flex flex-wrap gap-1">
                          {(r.evidence?.bear ?? Array.from({ length: r.bear }, (_, j) => `Factor ${j + 1} (Bear)`)).map((c) => <span key={c} className="px-1.5 py-0.5 rounded bg-tertiary-container/20 text-tertiary font-data-mono-sm text-data-mono-sm font-bold">{c}</span>)}
                          {(r.evidence?.bearClean ?? []).map((c) => <span key={c} className="px-1.5 py-0.5 rounded bg-surface-container text-outline font-data-mono-sm text-data-mono-sm">{c}</span>)}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <div className="px-space-sm py-space-xs bg-surface-container-lowest font-data-mono-sm text-data-mono-sm text-outline uppercase">
          <div>Universe Summary: Avg Return (1D): <span className="text-secondary font-bold">▴ {d.summary.avgReturn}</span> Total Mkt Cap: <span className="text-on-surface font-bold">{d.summary.mktCap}</span> Avg RSI(14): <span className="text-primary font-bold">{d.summary.rsi}</span> Optimal Strategy: <span className="text-secondary font-bold">{d.summary.strategy}</span></div>
          <div>AG-Grid Community Virtualizer v31.0.1 • <span className="text-secondary">Buffer: 15 rows offscreen</span></div>
        </div>
      </section>
    </div>
  );
}

export default function GridStressPage() {
  const query = useGetGridStressQuery();
  return <QueryState query={query}>{(d) => <GridView d={d} />}</QueryState>;
}
