import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import Segmented from '../../components/common/Segmented';
import { useGetNewsItemQuery, useGetNewsSearchQuery } from '../../services/api';
import { cx } from '../../utils/cx';
import { firstTime, lastTime } from '../../utils/localTime';
import KindTag from './KindTag';
import { KINDS } from './newsKinds';

/**
 * Full-screen News Explorer (real data only): every stored story, each shown once, with filters for
 * time range, AI star level, bull/bear side, text, ticker and source. Click a story for its details,
 * including every other source that carried it (the merged duplicates). Data: AlphaVaneAPI news/explorer.py.
 */

const RANGES = [
  { value: '24', label: '24H' },
  { value: '168', label: '7D' },
  { value: '720', label: '30D' },
  { value: 'all', label: 'All' },
  { value: 'custom', label: 'Dates' },
];
const STAR_LEVELS = ['5', '4', '3', '2', '1', 'unrated'];
const SIDES = [
  { value: 'BULL', label: 'Bull', on: 'bg-secondary/20 text-secondary border-secondary/40' },
  { value: 'BEAR', label: 'Bear', on: 'bg-error-container/20 text-error border-error/40' },
  { value: 'MIXED', label: 'Mixed', on: 'bg-primary/20 text-primary border-primary/40' },
  { value: 'NEUTRAL', label: 'Neutral', on: 'bg-surface-container-highest text-on-surface border-outline' },
];
const SIDE_CHIP = {
  BULL: 'bg-secondary/20 text-secondary',
  BEAR: 'bg-error-container/20 text-error',
  MIXED: 'bg-primary/20 text-primary',
  NEUTRAL: 'bg-surface-container-highest text-on-surface-variant',
};
const ROW_BG = ['bg-surface-container-lowest', 'bg-surface-container'];
const INPUT = 'bg-surface-container-lowest border border-outline-variant/40 rounded px-space-xs py-1 font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary';

function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function toggle(list, v) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

function Stars({ n }) {
  if (!n) return <span className="font-data-mono-sm text-[11px] text-outline">not rated</span>;
  return (
    <span className="font-data-mono-sm text-[13px] tracking-tight text-warn whitespace-nowrap" aria-label={`${n} of 5 stars`}>
      {'★'.repeat(n)}
      <span className="text-surface-bright">{'★'.repeat(5 - n)}</span>
    </span>
  );
}

function Chip({ active, onClick, children, on = 'bg-primary/20 text-primary border-primary/40' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'px-space-xs py-0.5 rounded border font-label-md text-label-md flex items-center gap-1 transition-colors',
        active ? on : 'border-outline-variant/40 text-outline hover:text-on-surface',
      )}
    >
      {children}
    </button>
  );
}

function Detail({ id }) {
  const { data: d, isFetching, isError } = useGetNewsItemQuery(id);
  if (isError) return <p className="p-space-sm text-error font-label-sm text-label-sm">Could not load the details.</p>;
  if (!d || isFetching) return <p className="p-space-sm text-outline font-label-sm text-label-sm">Loading…</p>;
  return (
    <div className="px-space-md pb-space-sm pt-space-xs grid grid-cols-1 lg:grid-cols-2 gap-space-sm font-body-sm text-body-sm">
      <div className="space-y-1">
        {d.summary && <p className="text-on-surface-variant">{d.summary}</p>}
        <p className="text-outline">
          First <span className="text-on-surface">{firstTime(d)}</span>
          {d.updated && <> · latest copy <span className="text-on-surface">{lastTime(d)}</span></>} · source <span className="text-on-surface">{d.source}</span>
        </p>
        {d.sectors?.length > 0 && <p className="text-outline">Sectors: <span className="text-on-surface">{d.sectors.join(', ')}</span></p>}
        <p className="text-outline">
          {d.ratedBy ? <>Rated by <span className="text-on-surface">{d.ratedBy}</span> on {d.ratedAt}</> : d.status}
        </p>
        <a href={d.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
          Open the article <Icon name="open_in_new" className="text-[14px]" />
        </a>
      </div>
      <div>
        <p className="text-outline mb-1">
          {d.duplicates.length ? `Same story also from ${d.duplicates.length} other source${d.duplicates.length > 1 ? 's' : ''} (merged, shown once):` : 'No other source carried this story.'}
        </p>
        <ul className="space-y-0.5 max-h-40 overflow-y-auto">
          {d.duplicates.map((x) => (
            <li key={x.url} className="flex gap-space-xs">
              <span className="text-outline whitespace-nowrap font-data-mono-sm text-[11px] mt-0.5">{x.how}</span>
              <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-on-surface-variant hover:text-primary truncate" title={x.title}>
                {x.source}: {x.title}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function NewsExplorer({ initialSort = 'impact', onClose }) {
  const [range, setRange] = useState('168');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [stars, setStars] = useState([]);
  const [sides, setSides] = useState([]);
  const [kinds, setKinds] = useState([]);
  const [text, setText] = useState('');
  const [ticker, setTicker] = useState('');
  const [source, setSource] = useState('');
  const [show, setShow] = useState('market');
  const [sort, setSort] = useState(initialSort);
  const [paging, setPaging] = useState({ key: '', page: 1 });
  const [open, setOpen] = useState(null);
  const q = useDebounced(text);
  const tk = useDebounced(ticker);

  const filters = {
    ...(range === 'custom' ? { from, to } : { hours: range }),
    stars: stars.join(','),
    side: sides.join(','),
    kind: kinds.join(','),
    q,
    ticker: tk,
    source,
    show,
    sort,
    size: 50,
  };
  // The page belongs to one set of filters: any filter change starts again at page 1.
  const key = JSON.stringify(filters);
  const page = paging.key === key ? paging.page : 1;
  const setPage = (p) => setPaging({ key, page: p });
  const { data, isFetching, isError } = useGetNewsSearchQuery({ ...filters, page });

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const counts = data?.counts;
  const clear = () => {
    setStars([]); setSides([]); setKinds([]); setText(''); setTicker(''); setSource(''); setShow('market');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-space-sm bg-surface-container-lowest/80 backdrop-blur-md" onDoubleClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="w-full max-w-7xl h-[94vh] bg-surface-container-low border border-outline-variant/50 rounded-xl shadow-md overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="News Explorer"
      >
        {/* Header */}
        <div className="px-space-md py-space-sm bg-surface-container-lowest border-b border-outline-variant/30 flex items-center justify-between">
          <div className="flex items-center gap-space-sm">
            <Icon name="travel_explore" className="text-[20px] text-primary" />
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">News Explorer</h2>
            <span className="font-label-sm text-label-sm text-outline">
              {data ? `${data.total.toLocaleString()} stories` : ''}{isFetching ? ' · loading…' : ''}
            </span>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-surface-container-high text-outline hover:text-on-surface" aria-label="Close">
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        {/* Filters */}
        <div className="px-space-md py-space-sm border-b border-outline-variant/30 space-y-space-xs">
          <div className="flex flex-wrap items-center gap-space-sm">
            <Segmented options={RANGES} value={range} onChange={setRange} itemClassName="px-space-xs py-0.5 rounded font-label-md text-label-md" />
            {range === 'custom' && (
              <div className="flex items-center gap-1 font-label-sm text-label-sm text-outline">
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={INPUT} aria-label="From date" />
                to
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={INPUT} aria-label="To date" />
              </div>
            )}
            <Segmented
              options={[{ value: 'impact', label: 'Most important' }, { value: 'newest', label: 'Newest' }]}
              value={sort}
              onChange={setSort}
              itemClassName="px-space-xs py-0.5 rounded font-label-md text-label-md"
            />
            <select value={show} onChange={(e) => setShow(e.target.value)} className={INPUT} aria-label="Which stories">
              <option value="market">Market news (rated + waiting)</option>
              <option value="rated">Rated only</option>
              <option value="all">Everything (incl. not market news)</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-space-xs">
            <span className="font-label-sm text-label-sm text-outline mr-1">Rating</span>
            {STAR_LEVELS.map((s) => (
              <Chip key={s} active={stars.includes(s)} onClick={() => setStars(toggle(stars, s))} on="bg-warn/15 text-warn border-warn/40">
                {s === 'unrated' ? 'Not rated' : `${s}★`}
                <span className="font-data-mono-sm text-[11px] opacity-70">{counts?.stars?.[s] ?? ''}</span>
              </Chip>
            ))}
            <span className="font-label-sm text-label-sm text-outline ml-space-sm mr-1">Type</span>
            {KINDS.map((k) => (
              <Chip key={k.value} active={kinds.includes(k.value)} onClick={() => setKinds(toggle(kinds, k.value))}>
                <span title={k.tip}>{k.label}</span>
                <span className="font-data-mono-sm text-[11px] opacity-70">{counts?.kind?.[k.value] ?? ''}</span>
              </Chip>
            ))}
            <span className="font-label-sm text-label-sm text-outline ml-space-sm mr-1">Side</span>
            {SIDES.map((s) => (
              <Chip key={s.value} active={sides.includes(s.value)} onClick={() => setSides(toggle(sides, s.value))} on={s.on}>
                {s.label}
                <span className="font-data-mono-sm text-[11px] opacity-70">{counts?.side?.[s.value] ?? ''}</span>
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-space-xs">
            <div className="relative">
              <Icon name="search" className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[16px] text-outline" />
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search headlines (e.g. tariff, Huang)" className={cx(INPUT, 'pl-7 w-72')} />
            </div>
            <input value={ticker} onChange={(e) => setTicker(e.target.value.toUpperCase())} placeholder="Ticker" className={cx(INPUT, 'w-24 uppercase font-data-mono-sm')} />
            <select value={source} onChange={(e) => setSource(e.target.value)} className={cx(INPUT, 'max-w-56')} aria-label="Source">
              <option value="">All sources</option>
              {data?.sources?.map((s) => (
                <option key={s.name} value={s.name}>{s.name} ({s.count})</option>
              ))}
            </select>
            <button type="button" onClick={clear} className="font-label-sm text-label-sm text-primary hover:underline ml-auto">Clear filters</button>
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          {isError && <p className="p-space-md text-error font-body-sm text-body-sm">Could not load the news (is AlphaVaneAPI running?).</p>}
          {data && data.items.length === 0 && <p className="p-space-md text-outline font-body-sm text-body-sm">No stories match these filters.</p>}
          <ul className="divide-y divide-outline-variant/20">
            {data?.items.map((it, i) => (
              <li key={it.id} className={ROW_BG[i % 2]}>
                <button
                  type="button"
                  onClick={() => setOpen(open === it.id ? null : it.id)}
                  className="w-full text-left px-space-md py-space-xs grid grid-cols-[92px_64px_1fr] lg:grid-cols-[92px_64px_1fr_220px_170px] gap-space-sm items-start hover:bg-surface-container-high transition-colors"
                  aria-expanded={open === it.id}
                >
                  <Stars n={it.stars} />
                  <span className="flex flex-col items-start gap-0.5">
                    {it.side && <span className={cx('px-1 rounded font-data-mono-sm text-[11px] font-bold', SIDE_CHIP[it.side])}>{it.side}</span>}
                    <KindTag kind={it.kind} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-body-sm text-body-sm text-on-surface font-medium leading-snug">{it.title}</span>
                    {it.why && <span className="block font-label-sm text-label-sm text-on-surface-variant">{it.why}</span>}
                    {it.tickers?.length > 0 && (
                      <span className="flex flex-wrap gap-1 mt-0.5">
                        {it.tickers.map((t) => (
                          <Link key={t} to={`/stock/${t}`} onClick={(e) => e.stopPropagation()} className="px-1 rounded font-data-mono-sm text-[11px] bg-surface-container-highest border border-outline-variant/50 text-on-surface hover:text-primary hover:border-primary/50">
                            {t}
                          </Link>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="hidden lg:block font-label-sm text-label-sm text-outline truncate">
                    {it.source}
                    {it.alsoCount > 0 && <span className="text-primary"> · +{it.alsoCount} sources</span>}
                  </span>
                  <span className="hidden lg:block font-data-mono-sm text-[11px] text-outline text-right" title="First = when the story first appeared; latest = most recent copy or update">
                    first {firstTime(it)}
                    {it.updated && <span className="block">latest {lastTime(it)}</span>}
                  </span>
                </button>
                {open === it.id && <Detail id={it.id} />}
              </li>
            ))}
          </ul>
        </div>

        {/* Footer: pages */}
        <div className="px-space-md py-space-xs border-t border-outline-variant/30 bg-surface-container-lowest flex items-center justify-between font-label-sm text-label-sm text-outline">
          <span>Stars and bull/bear are an AI estimate from the headline, not a tested signal. Esc or double-click outside closes.</span>
          {data && data.pages > 1 && (
            <div className="flex items-center gap-space-xs">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-space-xs py-0.5 rounded hover:bg-surface-container-high disabled:opacity-40">
                ‹ Prev
              </button>
              <span>Page {data.page} of {data.pages}</span>
              <button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="px-space-xs py-0.5 rounded hover:bg-surface-container-high disabled:opacity-40">
                Next ›
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
