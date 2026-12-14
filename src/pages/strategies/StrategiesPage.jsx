import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useGetStrategiesQuery } from '../../services/api';
import { pushToast } from '../../features/ui/uiSlice';
import { MAX_COMPARE, selectCompare, selectPinned, toggleCompare, togglePin } from '../../features/strategies/strategiesSlice';
import { TEXT } from '../../utils/tones';
import { cx } from '../../utils/cx';

const CATEGORY_TEXT = {
  up: 'text-secondary',
  primary: 'text-primary',
  tertiary: 'text-tertiary',
  primaryContainer: 'text-primary-container',
  neutral: 'text-outline',
};
const STATUS = {
  active: ['ACTIVE IN AUTO-TRADE', 'bg-secondary-container/20 text-secondary-fixed'],
  paper: ['PAPER READY', 'bg-surface-container text-primary font-medium'],
  backtested: ['BACKTESTED 5Y', 'bg-surface-container text-outline'],
};
const MATRIX_CELL = {
  upBold: 'text-secondary font-bold',
  up: 'text-secondary',
  strongUp: 'text-secondary-container',
  tertiary: 'text-tertiary',
  neutral: 'text-outline',
  default: 'text-on-surface',
  primary: 'text-primary',
};
const SORTERS = {
  sharpe: (a, b) => b.metrics.sharpe - a.metrics.sharpe,
  cagr: (a, b) => b.metrics.cagr - a.metrics.cagr,
  drawdown: (a, b) => Math.abs(a.metrics.maxDD) - Math.abs(b.metrics.maxDD),
  winrate: (a, b) => b.metrics.winRate - a.metrics.winRate,
  pf: (a, b) => b.metrics.profitFactor - a.metrics.profitFactor,
};
const pct = (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;

function Header({ d, cat, setCat, counts, query, setQuery, sort, setSort }) {
  const navigate = useNavigate();
  const compare = useSelector(selectCompare);
  return (
    <div className="flex flex-col gap-space-sm bg-surface-container-low rounded-lg p-space-md shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-md min-w-0">
          <div className="flex items-center gap-space-xs">
            <Icon name="schema" className="text-primary text-[22px]" />
            <h1 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface truncate">Quantitative Strategies Library</h1>
          </div>
          <span className="font-data-mono-sm text-data-mono-sm uppercase px-space-sm py-0.5 rounded bg-surface-container-high text-primary-fixed-dim">{d.header.route}</span>
          <div className="flex items-center gap-space-xs px-space-sm py-0.5 rounded bg-surface-container text-outline">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
            <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{d.header.online}</span>
          </div>
        </div>
        <div className="flex items-center gap-space-xs flex-wrap">
          <button
            type="button"
            disabled={compare.length === 0}
            onClick={() => navigate(`/compare?strategies=${compare.join(',')}`)}
            className="flex items-center gap-space-xs px-space-md py-1 bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-md text-label-md rounded transition-colors disabled:opacity-40"
          >
            <Icon name="compare_arrows" className="text-[16px]" />
            <span>Compare Selected</span>
            <span className="font-data-mono-sm text-data-mono-sm px-1 rounded bg-surface-container-lowest text-primary">{compare.length}/{MAX_COMPARE}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([JSON.stringify(d.strategies, null, 2)], { type: 'application/json' });
              const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'strategy-pack.json' });
              a.click();
              URL.revokeObjectURL(a.href);
            }}
            className="flex items-center gap-space-xs px-space-md py-1 bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-md text-label-md rounded transition-colors"
          >
            <Icon name="download" className="text-[16px]" />
            <span>Pack JSON</span>
          </button>
          <button type="button" onClick={() => navigate('/auto-trade')} className="flex items-center gap-space-xs px-space-md py-1 bg-surface-container hover:bg-surface-container-highest text-secondary font-label-md text-label-md rounded transition-colors">
            <Icon name="smart_toy" className="text-[16px]" />
            <span>Deploy Auto-Trade</span>
          </button>
          <button type="button" onClick={() => navigate('/strategy-lab')} className="flex items-center gap-space-xs px-space-md py-1 bg-primary text-on-primary font-label-md text-label-md rounded font-semibold hover:bg-primary-fixed transition-colors shadow-sm">
            <Icon name="biotech" className="text-[16px]" />
            <span>Launch Strategy Lab</span>
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between flex-wrap gap-space-sm pt-space-xs">
        <div className="flex items-center gap-1 overflow-x-auto">
          {d.categories.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCat(c.key)}
              className={cx(
                'px-space-md py-1 rounded font-label-md text-label-md transition-colors',
                cat === c.key ? 'bg-surface-container-high text-primary font-semibold' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high',
              )}
            >
              {c.label} ({counts[c.key]})
            </button>
          ))}
        </div>
        <div className="flex items-center gap-space-xs flex-wrap">
          <div className="flex items-center bg-surface-container-lowest rounded px-space-sm py-1 w-48 focus-within:w-60 transition-all">
            <Icon name="search" className="text-outline text-[16px] mr-space-xs" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} className="bg-transparent text-on-surface font-label-md text-label-md placeholder-outline focus:outline-none w-full" placeholder="Filter ticker, indicator..." type="text" />
          </div>
          <div className="flex items-center gap-1 bg-surface-container-lowest px-space-sm py-1 rounded">
            <span className="font-label-sm text-label-sm text-outline uppercase">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-transparent font-data-mono-sm text-data-mono-sm text-on-surface focus:outline-none cursor-pointer">
              <option className="bg-surface-container-high" value="sharpe">Sharpe (High → Low)</option>
              <option className="bg-surface-container-high" value="cagr">5Y Ann. CAGR</option>
              <option className="bg-surface-container-high" value="drawdown">Lowest Max DD</option>
              <option className="bg-surface-container-high" value="winrate">Win Rate %</option>
              <option className="bg-surface-container-high" value="pf">Profit Factor</option>
            </select>
          </div>
          <div className="flex items-center gap-1 bg-surface-container-lowest px-space-sm py-1 rounded">
            <span className="font-label-sm text-label-sm text-outline uppercase">Bench:</span>
            <span className="font-data-mono-sm text-data-mono-sm text-primary font-medium">{d.header.benchmark}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Composite({ c }) {
  const dep = c.deployment;
  return (
    <div className="relative overflow-hidden rounded-lg bg-surface-container-low p-space-md shadow-sm">
      <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-primary-container/10 blur-3xl pointer-events-none" />
      <div className="flex flex-col lg:flex-row items-stretch justify-between gap-space-md relative z-10">
        <div className="flex flex-col justify-between space-y-space-sm min-w-0 max-w-2xl">
          <div className="flex items-center gap-space-sm flex-wrap">
            <span className="px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm uppercase font-semibold text-secondary-container bg-secondary-container/15">{c.badge}</span>
            <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">{c.title}</h2>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">{c.engine}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-sm">
            {c.stats.map((s) => (
              <div key={s.label} className="bg-surface-container-lowest p-space-sm rounded">
                <span className="font-label-sm text-label-sm text-outline uppercase block">{s.label}</span>
                <div className="flex items-baseline gap-space-xs">
                  <span className={cx('font-data-mono-lg text-data-mono-lg font-bold', TEXT[s.tone])}>{s.value}</span>
                  <span className={cx('font-data-mono-sm text-data-mono-sm', TEXT[s.subTone])}>{s.sub}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col justify-between bg-surface-container-lowest p-space-sm rounded lg:w-96 flex-shrink-0">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm uppercase text-outline">Live Execution Deployment</span>
            <Link to="/sectors" className="font-data-mono-sm text-data-mono-sm text-primary hover:underline flex items-center gap-0.5">
              <span>Heatmap</span>
              <Icon name="grid_view" className="text-[14px]" />
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-space-xs text-center my-space-xs">
            <div className="flex flex-col">
              <span className="font-data-mono-md text-data-mono-md font-semibold text-on-surface">{dep.capital}</span>
              <span className="font-label-sm text-label-sm text-outline">Deployed Cap</span>
            </div>
            <div className="flex flex-col">
              <span className="font-data-mono-md text-data-mono-md font-semibold text-secondary">{dep.rules}</span>
              <span className="font-label-sm text-label-sm text-outline">Auto-Execution</span>
            </div>
            <div className="flex flex-col">
              <span className="font-data-mono-md text-data-mono-md font-semibold text-secondary-fixed">{dep.winRate}</span>
              <span className="font-label-sm text-label-sm text-outline">30D Win Rate</span>
            </div>
          </div>
          <div className="h-8 w-full flex items-center relative">
            <svg className="w-full h-8 overflow-visible" preserveAspectRatio="none" viewBox="0 0 280 32">
              <path d={dep.benchPath} fill="none" stroke="#424753" strokeDasharray="2 2" strokeWidth="1.2" />
              <path d={dep.equityPath} fill="none" stroke="#45fda3" strokeWidth="2" />
            </svg>
            <div className="absolute right-0 bottom-0 text-right">
              <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{dep.cumulative}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StrategyCard({ s, onCode }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const pinned = useSelector(selectPinned).includes(s.id);
  const compare = useSelector(selectCompare);
  const checked = compare.includes(s.id);
  const [statusLabel, statusCls] = STATUS[s.status];
  const m = s.metrics;

  return (
    <div className="bg-surface-container-low rounded-lg p-space-md flex flex-col justify-between hover:bg-surface-container-high transition-all shadow-sm">
      <div className="space-y-space-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-xs">
            <Link to={`/strategies/${s.id}`} className="font-data-mono-sm text-data-mono-sm text-primary font-bold hover:underline">#{s.id}</Link>
            <span className={cx('px-space-sm rounded font-label-sm text-label-sm uppercase bg-surface-container font-medium', CATEGORY_TEXT[s.categoryTone])}>{s.categoryLabel}</span>
          </div>
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }, (_, i) => (
              <Icon key={i} name="star" className={cx('text-[14px]', i < s.stars ? 'text-secondary' : 'text-outline')} />
            ))}
            <button type="button" onClick={() => dispatch(togglePin(s.id))} className="text-outline hover:text-on-surface ml-1" title="Favorite Strategy">
              <Icon name={pinned ? 'bookmark' : 'bookmark_border'} className={cx('text-[16px]', pinned && 'text-primary')} />
            </button>
            <input
              type="checkbox"
              checked={checked}
              disabled={!checked && compare.length >= MAX_COMPARE}
              onChange={() => dispatch(toggleCompare(s.id))}
              className="accent-primary h-3.5 w-3.5 ml-1 cursor-pointer disabled:cursor-not-allowed"
              title="Select for comparison"
            />
          </div>
        </div>
        <Link to={`/strategies/${s.id}`} className="block group">
          <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface group-hover:text-primary transition-colors">{s.name}</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-1">{s.description}</p>
        </Link>
        <div className="flex items-center gap-space-xs flex-wrap">
          <span className={cx('px-space-sm rounded font-data-mono-sm text-data-mono-sm', statusCls)}>{statusLabel}</span>
          <span className={cx('px-space-sm rounded font-data-mono-sm text-data-mono-sm bg-surface-container', s.riskTone === 'tertiary' ? 'text-tertiary' : 'text-outline')}>{s.risk}</span>
          <span className="px-space-sm rounded font-data-mono-sm text-data-mono-sm bg-surface-container text-on-surface-variant">{s.universe}</span>
        </div>
        <div className="grid grid-cols-4 gap-1 py-space-xs bg-surface-container-lowest rounded p-space-xs">
          <div className="text-center">
            <span className="font-label-sm text-label-sm text-outline block">5Y CAGR</span>
            <span className="font-data-mono-md text-data-mono-md font-bold text-secondary">{pct(m.cagr)}</span>
          </div>
          <div className="text-center">
            <span className="font-label-sm text-label-sm text-outline block">SHARPE</span>
            <span className="font-data-mono-md text-data-mono-md font-bold text-primary">{m.sharpe.toFixed(2)}</span>
          </div>
          <div className="text-center">
            <span className="font-label-sm text-label-sm text-outline block">MAX DD</span>
            <span className={cx('font-data-mono-md text-data-mono-md font-semibold', s.ddTone === 'up' ? 'text-secondary' : 'text-tertiary')}>{pct(m.maxDD)}</span>
          </div>
          <div className="text-center">
            <span className="font-label-sm text-label-sm text-outline block">WIN RATE</span>
            <span className="font-data-mono-md text-data-mono-md font-semibold text-on-surface">{m.winRate.toFixed(1)}%</span>
          </div>
        </div>
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-space-xs font-data-mono-sm text-data-mono-sm text-outline">
            <span>PF: {m.profitFactor.toFixed(2)}x</span>
            <span>·</span>
            <span>Hold: {m.hold}</span>
          </div>
          <div className="w-24 h-4">
            <svg className="w-full h-full" viewBox="0 0 100 20">
              <path d={s.spark} fill="none" stroke="#45fda3" strokeWidth="1.8" />
            </svg>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-wrap text-outline font-data-mono-sm text-data-mono-sm">
          {s.tags.map((t) => (
            <span key={t} className="bg-surface-container px-1 py-0.5 rounded text-on-surface-variant">{t}</span>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-space-xs pt-space-sm mt-space-xs bg-surface-container-high/40 rounded p-1">
        <button type="button" onClick={() => onCode(s)} className="flex items-center gap-1 text-outline hover:text-on-surface font-label-sm text-label-sm px-space-xs py-0.5">
          <Icon name="code" className="text-[14px]" />
          <span>Code</span>
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => dispatch(pushToast(`${s.id} staged for Auto-Trade deployment (paper)`, 'up'))}
            className="px-space-sm py-1 bg-surface-container text-on-surface font-label-sm text-label-sm rounded hover:bg-surface-variant"
          >
            Deploy
          </button>
          <button type="button" onClick={() => navigate(`/strategy-lab?strategy=${s.id}`)} className="px-space-sm py-1 bg-primary text-on-primary font-label-sm text-label-sm font-semibold rounded hover:bg-primary-fixed">
            Backtest
          </button>
        </div>
      </div>
    </div>
  );
}

function RegimeMatrix({ r, onPairing }) {
  return (
    <div className="bg-surface-container-low rounded-lg p-space-md shadow-sm space-y-space-md">
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <div className="flex items-center gap-space-sm">
          <Icon name="view_timeline" className="text-primary text-[20px]" />
          <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Macro Regime Resilience &amp; Cross-Factor Exposure Matrix</h3>
        </div>
        <div className="font-data-mono-sm text-data-mono-sm text-outline">{r.subtitle}</div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-lowest text-outline font-label-sm text-label-sm uppercase">
              <th className="py-space-xs px-space-sm">Archetype Category</th>
              {r.columns.map((c) => <th key={c} className="py-space-xs px-space-sm text-right">{c}</th>)}
            </tr>
          </thead>
          <tbody className="font-data-mono-sm text-data-mono-sm divide-y divide-surface-container-high/40">
            {r.rows.map((row) => (
              <tr key={row.label} className="hover:bg-surface-container transition-colors">
                <td className="py-space-xs px-space-sm font-label-md text-label-md text-on-surface font-medium flex items-center gap-1.5">
                  <span className={cx('w-2 h-2 rounded-full', row.dot)} /> {row.label}
                </td>
                {row.cells.map(([v, tone], i) => (
                  <td key={i} className={cx('py-space-xs px-space-sm text-right', MATRIX_CELL[tone])}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-space-sm bg-surface-container-lowest p-space-sm rounded">
        <div className="flex items-center gap-space-sm">
          <Icon name="lightbulb" className="text-secondary text-[20px]" />
          <span className="font-body-sm text-body-sm text-on-surface">
            <strong className="text-secondary font-semibold">Optimal Regime Pairing:</strong> Pair{' '}
            <span className="font-data-mono-sm text-primary font-bold">{r.pairing.aLabel}</span> with{' '}
            <span className="font-data-mono-sm text-secondary font-bold">{r.pairing.bLabel}</span> to reduce composite portfolio drawdown by{' '}
            <strong>{r.pairing.ddReduction}</strong> while elevating Sharpe to <strong>{r.pairing.sharpe}</strong>.
          </span>
        </div>
        <button type="button" onClick={onPairing} className="px-space-md py-1 bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-sm text-label-sm rounded transition-colors whitespace-nowrap">
          Apply Pairing Filter
        </button>
      </div>
    </div>
  );
}

function CodeModal({ strategy, template, onClose }) {
  const [copied, setCopied] = useState(false);
  if (!strategy) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(template.source);
    } catch {
      /* clipboard may be unavailable in insecure contexts */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-space-md" onClick={onClose}>
      <div className="bg-surface-container-low rounded-lg w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[870px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-space-md bg-surface-container-lowest">
          <div className="flex items-center gap-space-sm">
            <Icon name="terminal" className="text-primary text-[20px]" />
            <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">{strategy.id}: {strategy.name} Source Preview</span>
          </div>
          <div className="flex items-center gap-space-xs">
            <span className="font-data-mono-sm text-data-mono-sm px-space-sm py-0.5 rounded bg-surface-container text-primary">{template.runtime}</span>
            <button type="button" className="text-outline hover:text-on-surface p-1" onClick={onClose}>
              <Icon name="close" className="text-[20px]" />
            </button>
          </div>
        </div>
        <div className="p-space-md overflow-y-auto bg-surface font-data-mono-sm text-data-mono-sm text-on-surface-variant space-y-2">
          {template.header.map((h) => <div key={h} className="text-outline">{h}</div>)}
          <pre className="bg-surface-container-lowest p-space-sm rounded overflow-x-auto text-primary-fixed-dim">
            <code>{template.source}</code>
          </pre>
        </div>
        <div className="flex items-center justify-between p-space-sm bg-surface-container-lowest">
          <span className="font-data-mono-sm text-data-mono-sm text-outline">{template.footer}</span>
          <button type="button" onClick={copy} className="px-space-md py-1 bg-primary text-on-primary font-label-sm text-label-sm font-semibold rounded hover:bg-primary-fixed">
            {copied ? 'Copied!' : 'Copy Snippet'}
          </button>
        </div>
      </div>
    </div>
  );
}

function StrategiesView({ d }) {
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('sharpe');
  const [sortApplied, setSortApplied] = useState(false);
  const [pairOnly, setPairOnly] = useState(false);
  const [codeFor, setCodeFor] = useState(null);

  const counts = useMemo(() => {
    const c = { all: d.strategies.length };
    d.strategies.forEach((s) => { c[s.category] = (c[s.category] ?? 0) + 1; });
    return c;
  }, [d.strategies]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = d.strategies.filter((s) => cat === 'all' || s.category === cat);
    if (pairOnly) out = out.filter((s) => [d.regimeMatrix.pairing.a, d.regimeMatrix.pairing.b].includes(s.id));
    if (q) out = out.filter((s) => [s.id, s.name, s.description, s.universe, s.categoryLabel, ...s.tags].join(' ').toLowerCase().includes(q));
    // Matches the design: library renders in catalogue order until the user picks a sort.
    return sortApplied ? [...out].sort(SORTERS[sort]) : out;
  }, [d, cat, query, sort, sortApplied, pairOnly]);

  return (
    <div className="flex flex-col w-full space-y-space-md">
      <Header
        d={d}
        cat={cat}
        setCat={setCat}
        counts={counts}
        query={query}
        setQuery={setQuery}
        sort={sort}
        setSort={(v) => { setSort(v); setSortApplied(true); }}
      />
      <Composite c={d.composite} />
      {pairOnly && (
        <div className="flex items-center justify-between bg-surface-container px-space-md py-1 rounded font-data-mono-sm text-data-mono-sm">
          <span className="text-secondary">Pairing filter active: {d.regimeMatrix.pairing.aLabel} + {d.regimeMatrix.pairing.bLabel}</span>
          <button type="button" onClick={() => setPairOnly(false)} className="text-primary hover:underline">Clear</button>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-sm">
        {list.map((s) => <StrategyCard key={s.id} s={s} onCode={setCodeFor} />)}
        {list.length === 0 && (
          <div className="col-span-full bg-surface-container-low rounded-lg p-space-xl text-center font-data-mono-sm text-data-mono-sm text-outline">No strategies match this filter.</div>
        )}
      </div>
      <RegimeMatrix r={d.regimeMatrix} onPairing={() => { setPairOnly(true); setCat('all'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
      <CodeModal strategy={codeFor} template={d.codeTemplate} onClose={() => setCodeFor(null)} />
    </div>
  );
}

export default function StrategiesPage() {
  const query = useGetStrategiesQuery();
  return <QueryState query={query}>{(d) => <StrategiesView d={d} />}</QueryState>;
}
