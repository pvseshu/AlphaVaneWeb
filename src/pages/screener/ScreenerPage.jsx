import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import Rich from '../../components/common/Rich';
import QueryState from '../../components/common/QueryState';
import { useGetScreenerQuery, useSubmitOrderMutation } from '../../services/api';
import { routeOrder } from '../../services/routeOrder';
import { pushToast, selectUi } from '../../features/ui/uiSlice';
import { selectWatchlist, toggleWatch } from '../../features/watchlist/watchlistSlice';
import { downloadCsv } from '../../utils/csv';
import { TEXT } from '../../utils/tones';
import { cx } from '../../utils/cx';

const PAGE = 8;
const PRESET_COUNT = { default: 'text-on-surface', neutral: 'text-outline', up: 'text-secondary', primary: 'text-primary', tertiary: 'text-tertiary' };
const LANG = { pandas: 'Pandas', polars: 'Polars', sql: 'SQL' };

function buildCode(lang, conds) {
  const body = conds.map((c) => c.code[lang]);
  if (lang === 'sql') return ['-- AlphaVane AST Generator v4.2', 'SELECT * FROM universe', 'WHERE', ...body.map((b, i) => `  ${i ? 'AND ' : ''}${b}`), ';'];
  if (lang === 'polars') return ['# AlphaVane AST Generator v4.2', 'df_screened = df.filter(', ...body.map((b, i) => `  ${b}${i < body.length - 1 ? ' &' : ''}`), ')'];
  return ['# AlphaVane AST Generator v4.2', 'df_screened = df[', ...body.map((b, i) => `  ${b}${i < body.length - 1 ? ' &' : ''}`), ']'];
}

function ScreenerView({ d, refetch, fetching }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const watchlist = useSelector(selectWatchlist);
  const { tradingMode } = useSelector(selectUi);
  const [submitOrder] = useSubmitOrderMutation();
  const [preset, setPreset] = useState(d.presets.find((p) => p.active)?.label);
  const [query, setQuery] = useState(d.query);
  const [removed, setRemoved] = useState([]);
  const [density, setDensity] = useState('Compact');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [lang, setLang] = useState('pandas');
  const [copied, setCopied] = useState(false);

  const active = d.conditions.filter((c) => !removed.includes(c.id));
  const matches = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return d.candidates
      .filter((c) => c.fails.every((f) => removed.includes(f)))
      .filter((c) => !q || c.ticker.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
      .sort((a, b) => b.alpha - a.alpha);
  }, [d.candidates, removed, filter]);
  const pages = Math.max(1, Math.ceil(matches.length / PAGE));
  const current = Math.min(page, pages);
  const rows = matches.slice((current - 1) * PAGE, current * PAGE);
  const code = buildCode(lang, active);

  const sectorStats = d.sectors.map((s) => {
    const n = matches.filter((m) => m.sector === s.key).length;
    return { ...s, n, pct: matches.length ? Math.round((n / matches.length) * 100) : 0 };
  });

  const order = async (c) => {
    await routeOrder(submitOrder, { ticker: c.ticker, side: 'BUY', qty: 50, type: 'LIMIT', price: parseFloat(String(c.price).replace(/[$,]/g, '')), mode: tradingMode }, dispatch, `${tradingMode === 'paper' ? 'Paper' : 'LIVE'} BUY 50 ${c.ticker} @ ${c.price} LMT routed`, 'up');
  };

  return (
    <div className="flex flex-col w-full space-y-space-md">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-sm bg-surface-container-low p-space-md rounded-lg shadow-sm">
        <div className="flex items-center gap-space-md">
          <div className="p-space-xs bg-primary-container/15 text-primary rounded flex items-center justify-center"><Icon name="filter_alt" className="text-[24px]" /></div>
          <div>
            <div className="flex items-center gap-space-xs">
              <h1 className="font-headline-md text-headline-md font-semibold text-on-surface tracking-tight">Multi-Factor Condition Screener</h1>
              <span className="font-data-mono-sm text-data-mono-sm px-1.5 py-0.5 rounded bg-surface-container-high text-primary-fixed-dim">/screener</span>
              <span className="inline-flex items-center gap-1 font-data-mono-sm text-data-mono-sm px-2 py-0.5 rounded-full bg-secondary/10 text-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" /> LIVE TICKER FEED
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-outline mt-0.5">Real-time parametric pipeline with sub-millisecond AST parser and factor vectorization.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-space-xs">
          <button type="button" disabled={fetching} onClick={() => { refetch(); dispatch(pushToast(`Query executed: ${matches.length} matches across ${d.universe.toLocaleString()} instruments`, 'up')); }} className="flex items-center gap-space-xs px-space-md py-1.5 bg-primary-container text-on-primary-container font-label-md text-label-md font-semibold rounded hover:bg-primary hover:text-on-primary transition-colors shadow-sm disabled:opacity-60">
            <Icon name={fetching ? 'progress_activity' : 'play_arrow'} className={cx('text-[16px]', fetching && 'animate-spin')} /><span>Run Query (0.4s)</span>
          </button>
          <button type="button" onClick={() => navigate('/alerts')} className="flex items-center gap-space-xs px-space-sm py-1.5 bg-surface-container text-on-surface hover:bg-surface-container-high font-label-md text-label-md rounded transition-colors">
            <Icon name="webhook" className="text-[16px]" /><span>Auto-Trade Hook</span>
          </button>
          <button type="button" onClick={() => downloadCsv('screener.csv', ['Ticker', 'Name', 'Price', '1D', 'RVOL', 'RSI', 'Alpha', 'Bull', 'Bear', 'ER'], matches.map((c) => [c.ticker, c.name, c.price, c.d1, c.rvol, c.rsi, c.alpha, c.bull, c.bear, c.er]))} className="flex items-center gap-space-xs px-space-sm py-1.5 bg-surface-container text-on-surface hover:bg-surface-container-high font-label-md text-label-md rounded transition-colors">
            <Icon name="file_download" className="text-[16px]" /><span>Export CSV</span>
          </button>
          <div className="h-5 w-px bg-surface-variant mx-1" />
          <button type="button" className="flex items-center gap-space-xs px-space-sm py-1.5 bg-surface-container text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm rounded transition-colors">
            <Icon name="view_column" className="text-[15px]" /><span>Columns 18/24</span>
          </button>
          <div className="flex items-center bg-surface-container rounded p-0.5">
            {['Compact', 'Relaxed'].map((x) => (
              <button key={x} type="button" onClick={() => setDensity(x)} className={cx('px-2 py-1 font-label-sm text-label-sm rounded', density === x ? 'bg-surface-container-high text-primary shadow-sm' : 'text-outline hover:text-on-surface')}>{x}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-space-xs overflow-x-auto pb-0.5 text-nowrap">
        <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider pl-1 pr-1 flex items-center gap-1"><Icon name="tune" className="text-[14px]" /> Presets:</span>
        {d.presets.map((p) => {
          const on = p.label === preset;
          return (
            <button key={p.label} type="button" onClick={() => { setPreset(p.label); setRemoved([]); dispatch(pushToast(`Preset loaded: ${p.label}`)); }} className={cx('flex items-center gap-space-xs px-space-sm py-1 rounded font-label-sm text-label-sm transition-colors', on ? 'bg-primary/10 text-primary hover:bg-primary/20' : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container')}>
              {on && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
              <span>{p.label}</span>
              <span className={cx('font-data-mono-sm text-data-mono-sm px-1 rounded', on ? 'bg-surface-container-highest/70 text-on-surface' : cx('bg-surface-container-high', PRESET_COUNT[p.tone]))}>{p.count}</span>
            </button>
          );
        })}
        <button type="button" onClick={() => dispatch(pushToast('Preset saved to workspace library', 'up'))} className="flex items-center gap-1 px-space-sm py-1 text-outline hover:text-primary font-label-sm text-label-sm rounded transition-colors ml-auto">
          <Icon name="bookmark_add" className="text-[14px]" /><span>+ Save Current Preset</span>
        </button>
      </div>

      <div className="bg-surface-container-low rounded-lg p-space-md shadow-sm space-y-space-sm">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-space-sm pb-space-xs">
          <div className="flex-1 flex items-center bg-surface-container-lowest px-space-sm py-1.5 rounded focus-within:ring-1 focus-within:ring-primary-container transition-all">
            <Icon name="auto_awesome" className="text-primary text-[18px] mr-space-xs" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} className="bg-transparent text-on-surface font-body-md text-body-md placeholder-outline focus:outline-none w-full" placeholder="Natural Language Query: e.g. 'Show large cap tech stocks with RSI < 65, bull stacked EMAs and 20D RVOL > 2.5x'..." type="text" />
            <button type="button" onClick={() => { setRemoved([]); dispatch(pushToast(`Parsed into ${d.conditions.length} AST clauses`)); }} className="font-data-mono-sm text-data-mono-sm px-2 py-0.5 rounded bg-primary-container/20 text-primary hover:bg-primary-container hover:text-on-primary-container transition-colors uppercase tracking-wider">Parse</button>
          </div>
          <div className="flex items-center gap-space-sm bg-surface-container px-space-md py-1.5 rounded shrink-0">
            <div className="flex items-center gap-1.5">
              <Icon name="insights" className="text-[16px] text-secondary" />
              <span className="font-body-sm text-body-sm text-outline">Universe Scanned:</span>
              <span className="font-data-mono-sm text-data-mono-sm font-bold text-on-surface">{d.universe.toLocaleString()}</span>
            </div>
            <span className="text-outline">/</span>
            <div className="flex items-center gap-1.5">
              <span className="font-body-sm text-body-sm text-outline">Matches:</span>
              <span className="font-data-mono-md text-data-mono-md font-bold text-secondary">{matches.length}</span>
              <span className="font-data-mono-sm text-data-mono-sm text-outline-variant">({((matches.length / d.universe) * 100).toFixed(2)}% Pass)</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-space-xs pt-1">
          {active.map((c, i) => (
            <div key={c.id} className="flex items-center justify-between bg-surface-container px-space-sm py-1.5 rounded text-on-surface group hover:bg-surface-container-high transition-colors">
              <div className="flex items-center gap-1.5 overflow-hidden">
                {i > 0 && <span className="font-data-mono-sm text-data-mono-sm px-1 rounded bg-primary/20 text-primary uppercase font-bold">AND</span>}
                <span className={cx('font-data-mono-sm text-data-mono-sm px-1.5 rounded uppercase', c.categoryTone === 'up' ? 'bg-secondary-container/20 text-secondary font-bold' : 'bg-surface-variant text-primary-fixed-dim')}>{c.category}</span>
                <span className="font-label-md text-label-md text-on-surface font-medium truncate">{c.field}</span>
                <span className="font-body-sm text-body-sm text-outline">{c.op}</span>
                {Array.isArray(c.value) ? (
                  <>
                    <Rich value={[[c.value[0], c.valueTone]]} />
                    <span className="font-body-sm text-body-sm text-outline">&amp;</span>
                    <Rich value={[[c.value[1], c.valueTone]]} />
                  </>
                ) : (
                  <span className="font-data-mono-sm text-data-mono-sm"><Rich value={[[c.value, c.valueTone]]} /></span>
                )}
              </div>
              <button type="button" onClick={() => { setRemoved((r) => [...r, c.id]); setPage(1); }} className="text-outline hover:text-error transition-colors p-0.5 rounded" title="Remove condition">
                <Icon name="close" className="text-[14px]" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between pt-1 font-label-sm text-label-sm">
          <div className="flex items-center gap-space-xs">
            <button type="button" onClick={() => setRemoved((r) => r.slice(0, -1))} disabled={!removed.length} className="flex items-center gap-1 px-space-sm py-1 bg-surface-container hover:bg-surface-container-high text-primary rounded transition-colors disabled:opacity-50">
              <Icon name="add_circle" className="text-[14px]" /><span>Add Condition</span>
            </button>
            <button type="button" onClick={() => dispatch(pushToast('OR clause group editor opened'))} className="flex items-center gap-1 px-space-sm py-1 bg-surface-container hover:bg-surface-container-high text-on-surface-variant rounded transition-colors">
              <Icon name="alt_route" className="text-[14px]" /><span>Add Clause Group (OR)</span>
            </button>
            <button type="button" onClick={() => { setRemoved([]); setFilter(''); setQuery(d.query); }} className="flex items-center gap-1 px-space-sm py-1 bg-surface-container hover:bg-surface-container-high text-outline hover:text-error rounded transition-colors">
              <Icon name="delete_sweep" className="text-[14px]" /><span>Reset Parameters</span>
            </button>
          </div>
          <div className="flex items-center gap-space-sm text-outline">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-secondary" /><span>Engine Execution: SIMD Vectorized</span></span>
            <span>·</span>
            <span>AST Depth: {Math.min(3, active.length)}</span>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-low rounded-lg shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-space-md py-space-xs bg-surface-container">
          <div className="flex items-center gap-space-sm">
            <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Screened Candidates</span>
            <span className="font-data-mono-sm text-data-mono-sm px-1.5 rounded bg-surface-container-highest text-secondary font-bold">{matches.length} Active Matches</span>
            <span className="text-outline text-body-sm font-body-sm">Sorted by Quant Alpha Descending</span>
          </div>
          <div className="flex items-center gap-space-xs">
            <div className="flex items-center bg-surface-container-lowest px-space-xs py-0.5 rounded">
              <Icon name="filter_list" className="text-outline text-[15px] mr-1" />
              <input value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }} className="bg-transparent font-label-sm text-label-sm text-on-surface placeholder-outline focus:outline-none w-28" placeholder="Filter candidates..." type="text" />
            </div>
            <button type="button" onClick={refetch} className="p-1 hover:bg-surface-container-high rounded text-outline hover:text-on-surface" title="Toggle Auto-Refresh"><Icon name="sync" className={cx('text-[16px]', fetching && 'animate-spin')} /></button>
            <button type="button" onClick={() => document.documentElement.requestFullscreen?.()} className="p-1 hover:bg-surface-container-high rounded text-outline hover:text-on-surface" title="Maximize View"><Icon name="fullscreen" className="text-[16px]" /></button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-lowest text-outline font-label-sm text-label-sm uppercase tracking-wider">
                {['Ticker / Security', 'Price', '1D Delta', 'RVOL (20D)', 'RSI (14)', 'EMA Alignment', 'MACD Telemetry', 'Quant Alpha', 'Factor Hits', 'Earnings In', 'Trend (5D)', 'Execution'].map((h, i) => (
                  <th key={h} className={cx('py-2 px-space-sm font-medium', [1, 2, 3, 4, 9, 11].includes(i) && 'text-right', [7, 8, 10].includes(i) && 'text-center')}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40 font-body-sm text-body-sm">
              {rows.map((c) => {
                const pad = density === 'Relaxed' ? 'py-3' : 'py-2';
                const watched = watchlist.includes(c.ticker);
                return (
                  <tr key={c.ticker} className="hover:bg-surface-container transition-colors group">
                    <td className={cx(pad, 'px-space-sm')}>
                      <div className="flex items-center gap-space-xs">
                        <button type="button" onClick={() => dispatch(toggleWatch(c.ticker))} className={cx('p-0.5', watched ? 'text-secondary' : 'text-outline hover:text-secondary')}>
                          <Icon name="star" fill={watched} className="text-[15px]" />
                        </button>
                        <Link to={`/stock/${c.ticker}`} className="flex flex-col">
                          <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface hover:text-primary">{c.ticker}</span>
                          <span className="text-outline text-body-sm font-body-sm truncate max-w-[120px]">{c.name}</span>
                        </Link>
                      </div>
                    </td>
                    <td className={cx(pad, 'px-space-sm font-data-mono-md text-data-mono-md text-right text-on-surface font-semibold')}>{c.price}</td>
                    <td className={cx(pad, 'px-space-sm font-data-mono-sm text-data-mono-sm text-right font-bold', c.d1.startsWith('-') ? 'text-error' : 'text-secondary')}>{c.d1}</td>
                    <td className={cx(pad, 'px-space-sm font-data-mono-sm text-data-mono-sm text-right')}>
                      <span className={cx('px-1.5 py-0.5 rounded font-semibold', c.rvolHot ? 'bg-secondary/15 text-secondary' : 'bg-surface-variant text-on-surface')}>{c.rvol}</span>
                    </td>
                    <td className={cx(pad, 'px-space-sm font-data-mono-sm text-data-mono-sm text-right text-on-surface')}>{c.rsi}</td>
                    <td className={cx(pad, 'px-space-sm')}>
                      <span className={cx('px-1.5 py-0.5 rounded bg-surface-variant font-data-mono-sm text-data-mono-sm', c.emaTone === 'up' ? 'text-secondary' : c.emaTone === 'primary' ? 'text-primary' : 'text-on-surface-variant')}>{c.ema}</span>
                    </td>
                    <td className={cx(pad, 'px-space-sm')}>
                      <div className={cx('flex items-center gap-1 font-label-sm text-label-sm', c.macd[2] === 'up' ? 'text-secondary' : 'text-on-surface')}>
                        <Icon name={c.macd[0]} className={cx('text-[14px]', c.macd[2] !== 'up' && 'text-primary')} />
                        <span>{c.macd[1]}</span>
                      </div>
                    </td>
                    <td className={cx(pad, 'px-space-sm text-center')}>
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary-container/20 text-secondary font-data-mono-sm text-data-mono-sm font-bold">
                        <Icon name="bolt" className="text-[13px]" /><span>{c.alpha.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className={cx(pad, 'px-space-sm text-center')}>
                      <span className="font-data-mono-sm text-data-mono-sm text-secondary font-medium">{c.bull} Bull</span>{' '}
                      <span className="text-outline text-body-sm font-body-sm">/ {c.bear} Bear</span>
                    </td>
                    <td className={cx(pad, 'px-space-sm font-data-mono-sm text-data-mono-sm text-right text-on-surface-variant')}>{c.er}</td>
                    <td className={cx(pad, 'px-space-sm text-center')}>
                      <svg className={cx('w-16 h-4 mx-auto', c.down ? 'text-tertiary' : 'text-secondary')} fill="none" viewBox="0 0 64 16">
                        <path d={c.spark} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" />
                      </svg>
                    </td>
                    <td className={cx(pad, 'px-space-sm text-right')}>
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => navigate(`/strategy-lab?ticker=${c.ticker}`)} className="p-1 hover:bg-surface-container-highest text-primary rounded" title="Send to Strategy Lab"><Icon name="biotech" className="text-[16px]" /></button>
                        <button type="button" onClick={() => order(c)} className="px-2 py-0.5 bg-primary text-on-primary font-label-sm text-label-sm font-semibold rounded hover:bg-primary-container transition-colors">Order</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={12} className="py-space-xl text-center font-data-mono-sm text-data-mono-sm text-outline">No candidates pass the active conditions.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-space-md py-space-xs bg-surface-container-lowest text-outline font-label-sm text-label-sm">
          <div className="flex items-center gap-space-sm">
            <span>Displaying {matches.length ? (current - 1) * PAGE + 1 : 0}-{Math.min(current * PAGE, matches.length)} of {matches.length} matching assets</span>
            <span>·</span>
            <span className="text-secondary font-data-mono-sm text-data-mono-sm">Vector latency: 3.2ms</span>
          </div>
          <div className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm">
            <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className="px-2 py-0.5 rounded bg-surface-container text-outline hover:text-on-surface disabled:opacity-30">&lt; Prev</button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
              <button key={p} type="button" onClick={() => setPage(p)} className={cx('px-2 py-0.5 rounded', p === current ? 'bg-primary-container text-on-primary-container font-bold' : 'bg-surface-container text-on-surface hover:bg-surface-container-high')}>{p}</button>
            ))}
            <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className="px-2 py-0.5 rounded bg-surface-container text-outline hover:text-on-surface disabled:opacity-30">Next &gt;</button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-md">
        <div className="bg-surface-container-low p-space-md rounded-lg shadow-sm space-y-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-xs"><Icon name="pie_chart" className="text-primary text-[18px]" /><h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Sector Distribution</h2></div>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">Top 4 Clusters</span>
          </div>
          <div className="space-y-space-xs pt-1">
            {sectorStats.map((s) => (
              <div key={s.key}>
                <div className="flex items-center justify-between font-label-sm text-label-sm mb-1">
                  <span className="text-on-surface flex items-center gap-1.5"><span className={cx('w-2 h-2 rounded-full', s.dot)} /> {s.label}</span>
                  <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', TEXT[s.tone])}>{s.pct}% ({s.n})</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden"><div className={cx('h-full', s.dot)} style={{ width: `${s.pct}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="p-space-xs bg-surface-container rounded flex items-center justify-between mt-2">
            <span className="font-body-sm text-body-sm text-outline">Cluster Overlap:</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary font-semibold">Low Systemic Co-variance</span>
          </div>
        </div>
        <div className="bg-surface-container-low p-space-md rounded-lg shadow-sm space-y-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-xs"><Icon name="query_stats" className="text-secondary text-[18px]" /><h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Basket Factor Profile</h2></div>
            <span className="font-data-mono-sm text-data-mono-sm px-1.5 rounded bg-secondary/15 text-secondary uppercase">Bull Bias</span>
          </div>
          <div className="grid grid-cols-2 gap-space-xs pt-1">
            {d.profile.map((p) => (
              <div key={p.label} className="bg-surface-container p-space-xs rounded">
                <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider block">{p.label}</span>
                <span className={cx('font-data-mono-lg text-data-mono-lg font-bold mt-0.5 block', TEXT[p.tone])}>{p.value}</span>
                <span className={cx('font-data-mono-sm text-data-mono-sm', p.subCls)}>{p.sub}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between text-outline font-label-sm text-label-sm pt-1">
            <span>Portfolio Optimization:</span>
            <button type="button" onClick={() => navigate('/portfolio')} className="text-primary hover:underline flex items-center gap-0.5"><span>Push to Optimizer</span><Icon name="arrow_outward" className="text-[13px]" /></button>
          </div>
        </div>
        <div className="bg-surface-container-low p-space-md rounded-lg shadow-sm space-y-space-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-space-xs"><Icon name="code" className="text-primary text-[18px]" /><h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Formula / Python Pipeline</h2></div>
              <div className="flex items-center gap-1">
                {Object.keys(LANG).map((k) => (
                  <button key={k} type="button" onClick={() => setLang(k)} className={cx('px-1.5 py-0.5 font-data-mono-sm text-data-mono-sm rounded', lang === k ? 'bg-surface-container-high text-primary' : 'text-outline hover:text-on-surface')}>{LANG[k]}</button>
                ))}
              </div>
            </div>
            <p className="font-body-sm text-body-sm text-outline mb-space-xs">Vectorized AST ready for backtest engine injection:</p>
            <div className="bg-surface-container-lowest p-space-sm rounded font-data-mono-sm text-data-mono-sm text-on-surface overflow-x-auto space-y-1">
              {code.map((line, i) => (
                <div key={i} className={cx(i === 0 && 'text-outline', line.startsWith('  ') && 'pl-3', 'whitespace-pre')}>
                  {line.trim().replace(/('[a-z_0-9]+')/g, '\u0000$1\u0000').split('\u0000').map((part, j) => (part.startsWith("'") ? <span key={j} className="text-secondary">{part}</span> : <span key={j} className={i === 1 && j === 0 ? 'text-primary' : undefined}>{part}</span>))}
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={async () => {
                try { await navigator.clipboard.writeText(code.join('\n')); } catch { /* clipboard unavailable */ }
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="flex items-center gap-1 font-label-sm text-label-sm text-primary hover:text-primary-fixed-dim transition-colors"
            >
              <Icon name={copied ? 'check' : 'content_copy'} className="text-[15px]" /><span>{copied ? 'Copied!' : 'Copy Snippet'}</span>
            </button>
            <button type="button" onClick={() => navigate('/strategy-lab')} className="flex items-center gap-1 font-label-sm text-label-sm px-space-sm py-1 bg-surface-container hover:bg-surface-container-high text-on-surface rounded transition-colors">
              <Icon name="terminal" className="text-[15px]" /><span>Run in Strategy Lab</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ScreenerPage() {
  const query = useGetScreenerQuery();
  return <QueryState query={query}>{(d) => <ScreenerView d={d} refetch={query.refetch} fetching={query.isFetching} />}</QueryState>;
}
