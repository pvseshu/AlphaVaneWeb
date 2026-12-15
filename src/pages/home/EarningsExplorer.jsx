import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import TickerLogo from '../../components/common/TickerLogo';
import Segmented from '../../components/common/Segmented';
import { useGetEarningsUpcomingQuery, useSearchEarningsQuery } from '../../services/api';
import { cx } from '../../utils/cx';
import { AvgMove, HourChip, Move, NotCompanies, PriceTag, RatingChip, SectionTitle } from './EarningsBits';
import DividendsBlock, { DividendsDrawer } from './DividendsBlock';
import EarningsWeekGrid from './EarningsWeekGrid';
import { dayLabel, fullDate, hourOf, isoDay, untilText } from './earningsUtil';

/**
 * Full-screen Earnings Explorer (real data only): every report of the top 2,000 US stocks over the
 * next 7 / 14 / 30 days, with filters for day, time (before open / after close), our rating, text,
 * and sorting. Click a row for its past earnings moves. Data: AlphaVaneAPI market/earnings.py.
 */

const RANGES = [
  { value: 7, label: '7 days' },
  { value: 14, label: '14 days' },
  { value: 30, label: '30 days' },
];
const SORTS = [
  { value: 'date', label: 'Date' },
  { value: 'cap', label: 'Market cap' },
  { value: 'move', label: 'Avg move' },
];
const VIEWS = [
  { value: 'list', label: 'List' },
  { value: 'calendar', label: 'Calendar' },
];
const TIMES = ['bmo', 'amc', 'dmh', ''];
const RATINGS = ['STRONG BUY', 'BUY', 'HOLD', 'SELL', 'STRONG SELL'];
const INPUT = 'bg-surface-container-lowest border border-outline-variant/40 rounded-full px-space-sm h-8 font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary';
const FILTER_CHIP = 'h-7 px-2.5 rounded-full border font-label-sm text-label-sm transition-colors inline-flex items-center gap-1';
const chipOn = (on) => (on ? 'bg-primary/15 text-primary border-primary/40 font-semibold' : 'border-outline-variant/40 text-on-surface-variant hover:border-outline');

function toggle(list, v) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

function DayCard({ iso, count, active, onClick }) {
  const d = isoDay(iso);
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'shrink-0 w-[84px] rounded-lg border px-2 py-1.5 text-left transition-colors',
        active ? 'border-primary bg-primary/10' : 'border-outline-variant/40 bg-surface-container-lowest hover:border-outline',
      )}
    >
      <div className={cx('font-label-sm text-[11px] uppercase tracking-wider', active ? 'text-primary' : 'text-outline')}>
        {d.toLocaleDateString(undefined, { weekday: 'short' })}
      </div>
      <div className="font-headline-sm text-[18px] leading-tight font-semibold text-on-surface">{d.getDate()}</div>
      <div className="font-label-sm text-[11px] text-on-surface-variant">{count} report{count === 1 ? '' : 's'}</div>
    </button>
  );
}

const LABEL = 'font-label-sm text-label-sm text-outline uppercase tracking-wider mb-1';
const RESULT_TONE = { beat: 'text-secondary', miss: 'text-error', inline: 'text-on-surface-variant' };

/** Small "label  value" pair used in the summary cards. */
function Stat({ label, value, tone, hint }) {
  return (
    <>
      <span className="text-outline" title={hint}>{label}</span>
      <span className={cx('text-right font-semibold', tone ?? 'text-on-surface')}>{value}</span>
    </>
  );
}

export function Detail({ it }) {
  const r = it.runUp || {};
  return (
    <div className="px-space-md py-space-md bg-surface-container-lowest space-y-space-md">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-lg">
        <div>
          <div className={LABEL}>Company</div>
          <div className="font-body-md text-body-md text-on-surface">{it.name}</div>
          <div className="font-label-sm text-label-sm text-outline">{it.industry || '—'}{it.rank ? ` · #${it.rank.toLocaleString('en-US')} by market cap` : ''} ({it.marketCapText})</div>
          <Link to={`/stock/${it.ticker}`} className="inline-flex items-center gap-1 mt-space-xs font-label-md text-label-md text-primary hover:underline">
            Open {it.ticker} <Icon name="arrow_forward" className="text-[16px]" />
          </Link>
        </div>
        <div>
          <div className={LABEL}>Stock price before the news</div>
          <div className="grid grid-cols-[auto_auto] justify-start gap-x-space-lg gap-y-0.5 font-data-mono-sm text-data-mono-sm whitespace-nowrap">
            <span className="col-span-2 font-label-sm text-[11px] text-on-surface-variant">This time, so far</span>
            <span className="text-outline">Last 1 week</span>
            <span className="text-right"><Move value={r.now1wValue} span={r.now1wSpan} strong /></span>
            <span className="text-outline">Last 2 weeks</span>
            <span className="text-right"><Move value={r.now2wValue} span={r.now2wSpan} strong /></span>
            {r.count > 0 && (
              <>
                <span className="col-span-2 mt-1 font-label-sm text-[11px] text-on-surface-variant">Before its last {r.count} reports</span>
                <span className="text-outline" title="Reports where the stock was up in the 5 trading days before the news">Went up the week before</span>
                <span className="text-right text-on-surface font-semibold">{r.upCount} of {r.count}</span>
                <span className="text-outline">Usual week before</span>
                <span className="text-right"><Move value={r.avg1wValue} /></span>
                <span className="text-outline">Usual 2 weeks before</span>
                <span className="text-right"><Move value={r.avg2wValue} /></span>
              </>
            )}
          </div>
        </div>
        <div>
          <div className={LABEL}>This report</div>
          <div className="grid grid-cols-[auto_auto] justify-start gap-x-space-lg gap-y-0.5 font-data-mono-sm text-data-mono-sm whitespace-nowrap">
            <Stat label="EPS expected" value={it.epsEstimate} />
            <Stat label="Revenue expected" value={it.revenueEstimate} />
            <Stat label="Avg reaction" value={it.avgMove} hint="Average size of the reaction-day move, past reports" />
            <Stat label="Normal day" value={it.normalMove} />
            <span className="text-outline">Our rating</span><span className="text-right"><RatingChip rating={it.rating} always /></span>
          </div>
        </div>
      </div>

      <div>
        <SectionTitle
          icon="query_stats"
          right={it.graded > 0 && <span className="font-label-sm text-[11px] text-on-surface-variant">{it.beatText} EPS estimates</span>}
        >
          Last {it.pastMoves.length || ''} reports
        </SectionTitle>
        {it.pastMoves.length ? (
          <div className="overflow-x-auto rounded border border-outline-variant/20">
            <table className="w-full font-data-mono-sm text-data-mono-sm">
              <thead className="bg-surface-container">
                <tr className="text-on-surface-variant text-[11px] [&>th]:px-2 [&>th]:pt-1.5 [&>th]:font-medium">
                  <th rowSpan={2} className="text-left align-bottom pb-1">Released</th>
                  <th colSpan={3} className="text-center border-b border-outline-variant/30">Earnings per share</th>
                  <th colSpan={3} className="text-center border-b border-outline-variant/30 border-l border-l-outline-variant/30">Stock price move</th>
                </tr>
                <tr className="text-outline text-[11px] [&>th]:px-2 [&>th]:py-1 [&>th]:font-normal [&>th]:text-right">
                  <th>Expected</th>
                  <th>Posted</th>
                  <th>Surprise</th>
                  <th className="border-l border-l-outline-variant/30" title="From the close 10 trading days before the news to the last close before it">In the 2 weeks before</th>
                  <th title="From the close 5 trading days before the news to the last close before it">In the week before</th>
                  <th title="The first trading day after the news (after-close reports: the next day)">Day after the news</th>
                </tr>
              </thead>
              <tbody>
                {it.pastMoves.map((m, i) => (
                  <tr key={m.date} className={cx('[&>td]:px-2 [&>td]:py-1 [&>td]:text-right', i % 2 && 'bg-surface-container/40')}>
                    <td className="!text-left whitespace-nowrap text-on-surface-variant" title={m.hourLabel}>
                      {fullDate(m.date)}
                      {m.hour && <span className="ml-1.5 text-[10px] text-outline">{hourOf(m.hour).short}</span>}
                    </td>
                    <td className="text-on-surface-variant">{m.epsEstimate}</td>
                    <td className="text-on-surface">{m.epsReported}</td>
                    <td className={RESULT_TONE[m.result] ?? 'text-outline'}>{m.surprise}</td>
                    <td className="border-l border-l-outline-variant/20"><Move value={m.run2wValue} span={m.spans?.run2w} /></td>
                    <td><Move value={m.run1wValue} span={m.spans?.run1w} /></td>
                    <td><Move value={m.moveValue} span={m.spans?.move} strong /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="font-body-sm text-body-sm text-outline">No past report in the data yet.</div>
        )}
        <div className="font-label-sm text-[11px] text-outline mt-1">
          ▲ went up · ▼ went down · grey = under 1%, basically flat. Hover a number to see the exact dates and prices.
          Dates are the public release dates.
        </div>
      </div>

      <DividendsBlock key={it.ticker} ticker={it.ticker} reportDates={[it.date, ...it.pastMoves.map((m) => m.date)]} />
    </div>
  );
}

/**
 * The earnings board: range, day strip, filters and the list.
 * Used by the Earnings Explorer popup and the List tab of the Earnings Calendar page.
 *   scroll   true in the popup: the list scrolls inside the board
 */
function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Search matches with no report date announced yet (they cannot sit on a day, so they get a short note). */
function NoDate({ items }) {
  if (!items.length) return null;
  return (
    <div className="border-b border-outline-variant/30">
      {items.map((n) => (
        <div key={n.ticker} className="flex items-center gap-space-sm px-space-md py-2 opacity-70">
          <TickerLogo ticker={n.ticker} size={32} />
          <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{n.ticker}</span>
          <span className="font-body-sm text-body-sm text-on-surface-variant truncate">{n.name}</span>
          <span className="ml-auto font-label-sm text-label-sm text-outline">no report date announced yet</span>
        </div>
      ))}
    </div>
  );
}

/**
 *   view / onViewChange   optional: the page's own tabs pick list or calendar (the board then hides its toggle)
 */
export function EarningsBoard({ scroll = false, initialDays = 7, view: viewProp, onViewChange }) {
  const [days, setDays] = useState(initialDays);
  const [day, setDay] = useState('all');
  const [times, setTimes] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('date');
  const [viewState, setViewState] = useState('list');
  const view = viewProp ?? viewState;
  const setView = (v) => (viewProp ? onViewChange?.(v) : setViewState(v));
  const [pick, setPick] = useState(null); // the company shown in the side panel (list and calendar)
  const [fund, setFund] = useState(null); // an ETF / fund from the search: dividends only
  const { data, isFetching, isError } = useGetEarningsUpcomingQuery(days);

  const dayCounts = data?.dayCounts ?? [];
  // a day picked in a longer range may not exist in a shorter one: fall back to all days
  const activeDay = day === 'all' || dayCounts.some((d) => d.date === day) ? day : 'all';

  // Searching also asks earnings/search (any US stock, next report however far away): a match the board does not
  // hold (outside the top 2,000, or reporting after this range) joins the same list / calendar as any other row.
  const term = useDebounced(q.trim());
  const search = useSearchEarningsQuery(term, { skip: !term });
  const fresh = !!term && search.data?.query?.toLowerCase() === term.toLowerCase();
  const all = useMemo(() => {
    if (!data) return [];
    const s = q.trim().toLowerCase();
    const mine = data.items.filter((it) => !s || it.ticker.toLowerCase().startsWith(s) || it.name.toLowerCase().includes(s) || it.industry.toLowerCase().includes(s));
    if (!fresh) return mine;
    const have = new Set(data.items.map((it) => `${it.ticker}-${it.date}`));
    // ticker starts with the text, or a word of the name does ("nami" finds NAMI, not "Dynamic")
    const word = new RegExp(`(^|[^a-z0-9])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
    const extra = search.data.items.filter((it) => !have.has(`${it.ticker}-${it.date}`)
      && (it.ticker.toLowerCase().startsWith(s) || word.test(it.name.toLowerCase())));
    return [...mine, ...extra].sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : (y.marketCap ?? 0) - (x.marketCap ?? 0)));
  }, [data, q, fresh, search.data]);
  const noDate = fresh ? search.data.noDate ?? [] : [];
  const notCo = fresh ? search.data.notCompanies ?? [] : [];

  // every filter except the day: the calendar shows all days, the list narrows to the picked day
  const base = useMemo(() => all.filter(
    (it) =>
      (!times.length || times.includes(it.hour in { bmo: 1, amc: 1, dmh: 1 } ? it.hour : '')) &&
      (!ratings.length || ratings.includes(it.rating)),
  ), [all, times, ratings]);
  const rows = useMemo(() => {
    let r = base.filter((it) => activeDay === 'all' || it.date === activeDay);
    if (sort === 'cap') r = [...r].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
    if (sort === 'move') r = [...r].sort((a, b) => (b.avgMoveValue ?? -1) - (a.avgMoveValue ?? -1));
    return r;
  }, [base, activeDay, sort]);
  // day headers in the list count what is shown (search matches can add days outside the range)
  const rowCounts = useMemo(() => {
    const c = {};
    rows.forEach((it) => { c[it.date] = (c[it.date] ?? 0) + 1; });
    return Object.entries(c).map(([date, count]) => ({ date, count }));
  }, [rows]);

  return (
    <div className={cx('flex flex-col', scroll && 'flex-1 min-h-0')}>
      {/* Toolbar: summary, range */}
      <div className="px-space-md pt-space-sm flex flex-wrap items-center gap-space-sm">
        <div className="font-label-md text-label-md text-on-surface-variant mr-auto">
          {data ? `${data.total} reports · ${data.universe}` : 'Loading…'}
          {isFetching && data ? ' · updating…' : ''}
        </div>
        {!viewProp && (
          <Segmented
            options={VIEWS}
            value={view}
            onChange={(v) => { setView(v); setPick(null); }}
            className="flex items-center bg-surface-container p-0.5 rounded-full"
            itemClassName="px-space-sm h-7 rounded-full font-label-md text-label-md"
          />
        )}
        <Segmented
          options={RANGES}
          value={days}
          onChange={(v) => { setDays(v); setDay('all'); }}
          className="flex items-center bg-surface-container p-0.5 rounded-full"
          itemClassName="px-space-sm h-7 rounded-full font-label-md text-label-md"
        />
      </div>

      {data?.stale && (
        <div className="mx-space-md mt-space-sm px-space-sm py-1.5 rounded bg-warn/10 border border-warn/30 flex items-center gap-space-xs font-label-md text-label-md text-on-surface">
          <Icon name="warning" className="text-[16px] text-warn" />
          {data.staleNote}
        </div>
      )}

      {/* Day strip (list view) */}
        {view === 'list' && <div className="px-space-md pt-space-sm flex gap-space-xs overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setDay('all')}
            className={cx(
              'shrink-0 w-[84px] rounded-lg border px-2 py-1.5 text-left transition-colors',
              activeDay === 'all' ? 'border-primary bg-primary/10' : 'border-outline-variant/40 bg-surface-container-lowest hover:border-outline',
            )}
          >
            <div className={cx('font-label-sm text-[11px] uppercase tracking-wider', activeDay === 'all' ? 'text-primary' : 'text-outline')}>All days</div>
            <div className="font-headline-sm text-[18px] leading-tight font-semibold text-on-surface">{data?.total ?? '–'}</div>
            <div className="font-label-sm text-[11px] text-on-surface-variant">reports</div>
          </button>
          {dayCounts.map((d) => (
            <DayCard key={d.date} iso={d.date} count={d.count} active={activeDay === d.date} onClick={() => setDay(d.date)} />
          ))}
        </div>}

      {/* Filters */}
      <div className="px-space-md py-space-sm border-b border-outline-variant/30 flex flex-wrap items-center gap-space-sm">
        <div className="relative">
          <Icon name="search" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[16px] text-outline" />
          <input className={cx(INPUT, 'pl-8 w-60')} placeholder="Ticker, company or industry" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex items-center gap-1">
          <span className="font-label-sm text-label-sm text-outline mr-1">Time</span>
          {TIMES.map((t) => (
            <button key={t || 'tba'} type="button" title={hourOf(t).title} onClick={() => setTimes(toggle(times, t))} className={cx(FILTER_CHIP, chipOn(times.includes(t)))}>
              <Icon name={hourOf(t).icon} className="text-[14px]" />
              {hourOf(t).short}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          <span className="font-label-sm text-label-sm text-outline mr-1">Our rating</span>
          {RATINGS.map((r) => (
            <button key={r} type="button" onClick={() => setRatings(toggle(ratings, r))} className={cx(FILTER_CHIP, chipOn(ratings.includes(r)))}>
              {r.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
            </button>
          ))}
        </div>
          {view === 'list' && <div className="ml-auto flex items-center gap-space-xs">
            <span className="font-label-sm text-label-sm text-outline">Sort</span>
            <Segmented
              options={SORTS}
              value={sort}
              onChange={setSort}
              className="flex items-center bg-surface-container p-0.5 rounded-full"
              itemClassName="px-space-sm h-7 rounded-full font-label-md text-label-md"
            />
          </div>}
      </div>

      <div className={cx('relative', scroll && 'flex-1 min-h-0 overflow-y-auto')}>
        {isError && <div className="p-space-md text-error font-body-md">Could not load earnings.</div>}
        {term && search.isFetching && !fresh && <div className="px-space-md py-space-xs font-label-sm text-label-sm text-outline">Searching all US stocks…</div>}
        <NoDate items={noDate} />
        <NotCompanies items={notCo} onRoot={setQ} onDividends={setFund} className="border-b border-outline-variant/30" />
        {fund && <DividendsDrawer fund={fund} onClose={() => setFund(null)} />}
        {view === 'calendar' && data && (
          <EarningsWeekGrid rows={base} picked={pick ? `${pick.ticker}-${pick.date}` : null}
            onPick={(it) => setPick((p) => (p && p.ticker === it.ticker && p.date === it.date ? null : it))}
            onOpenDay={(iso) => { setView('list'); setPick(null); setDay(iso); }} />
        )}
        {view === 'list' && data && !rows.length && !notCo.length && <div className="p-space-lg text-center text-outline font-body-md">{q.trim() ? `No top-2,000 report in this range matches “${q.trim()}”.` : 'No reports match these filters.'}</div>}
        {view === 'list' && rows.length > 0 && (
          <ListTable rows={rows} sort={sort} activeDay={activeDay} dayCounts={q.trim() ? rowCounts : dayCounts} picked={pick} onPick={setPick} />
        )}
      </div>
      {pick && <EarningsDrawer it={pick} onClose={() => setPick(null)} />}
    </div>
  );
}

/**
 * The one side panel for a company's earnings detail (Agenda, List, Calendar, search, Explorer popup):
 * header with the report day + current price, then Detail (past reports, dividends).
 */
export function EarningsDrawer({ it, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-surface-container-lowest/40" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="h-full w-full max-w-5xl bg-surface-container-low border-l border-outline-variant/50 shadow-md overflow-y-auto" role="dialog" aria-label={`${it.ticker} earnings`}>
        <div className="sticky top-0 z-10 px-space-md py-space-sm bg-surface-container-lowest border-b border-outline-variant/30 flex items-center gap-space-md">
          <TickerLogo ticker={it.ticker} size={44} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{it.ticker}</span>
              <HourChip hour={it.hour} />
              <RatingChip rating={it.rating} always />
              {/* the report day, highlighted: the one date this whole panel is about */}
              <span title={`Next earnings report: ${it.fiscal}`}
                className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full bg-primary/15 ring-1 ring-primary/60 text-primary font-label-md text-label-md font-semibold whitespace-nowrap">
                <Icon name="event" className="text-[16px] leading-none" />
                Earnings day: {dayLabel(it.date, true)}, {isoDay(it.date).getFullYear()}
                <span className="font-normal text-on-surface-variant">· {untilText(it.date)}</span>
              </span>
            </div>
            <div className="font-label-md text-label-md text-on-surface-variant truncate">
              {it.name} · {it.fiscal} report
            </div>
          </div>
          <PriceTag ticker={it.ticker} className="ml-auto" />
          <button type="button" onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-high text-outline hover:text-on-surface" aria-label="Close">
            <Icon name="close" className="text-[20px] leading-none" />
          </button>
        </div>
        <Detail it={it} />
      </aside>
    </div>
  );
}

function ListTable({ rows, sort, activeDay, dayCounts, picked, onPick }) {
  return (
    <table className="w-full border-separate border-spacing-0">
      <thead className="sticky top-0 z-10 bg-surface-container-low">
        <tr className="font-label-sm text-label-sm text-outline uppercase tracking-wider text-left">
          <th className="px-space-md py-2 font-medium border-b border-outline-variant/30">Company</th>
          <th className="px-2 py-2 font-medium border-b border-outline-variant/30">Time</th>
          <th className="px-2 py-2 font-medium border-b border-outline-variant/30">Quarter</th>
          <th className="px-2 py-2 font-medium border-b border-outline-variant/30 text-right">EPS est.</th>
          <th className="px-2 py-2 font-medium border-b border-outline-variant/30 text-right">Revenue est.</th>
          <th className="px-2 py-2 font-medium border-b border-outline-variant/30 text-right">Price</th>
          <th className="px-2 py-2 font-medium border-b border-outline-variant/30 text-right" title="How the stock moved in the last week (and 2 weeks) before this report. Hover a number for dates and prices.">Last week</th>
          <th className="px-2 py-2 font-medium border-b border-outline-variant/30">Our rating</th>
          <th className="px-space-md py-2 font-medium border-b border-outline-variant/30 text-right" title="Average size of the reaction-day move, last 12 reports">Avg earnings move</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((it, i) => {
          const showDay = sort === 'date' && activeDay === 'all' && (i === 0 || rows[i - 1].date !== it.date);
          const key = `${it.ticker}-${it.date}`;
          const isOpen = !!picked && picked.ticker === it.ticker && picked.date === it.date;
          return (
            <Fragment key={key}>
              {showDay && (
                <tr>
                  <td colSpan={9} className="px-space-md pt-space-sm pb-1 bg-surface-container-low">
                    <span className="font-label-md text-label-md font-semibold text-on-surface">{dayLabel(it.date, true)}</span>
                    <span className="ml-2 font-label-sm text-label-sm text-outline">
                      {((n) => (n == null ? '' : `${n} report${n === 1 ? '' : 's'}`))(dayCounts.find((d) => d.date === it.date)?.count)}
                    </span>
                  </td>
                </tr>
              )}
              <tr
                onClick={() => onPick(it)}
                className={cx('cursor-pointer transition-colors', isOpen ? 'bg-primary/5' : i % 2 ? 'bg-surface-container' : 'bg-surface-container-lowest', 'hover:bg-surface-container-high')}
              >
                <td className="px-space-md py-2.5 border-b border-outline-variant/15">
                  <div className="flex items-center gap-space-md">
                    <Icon name="chevron_right" className={cx('text-[16px]', isOpen ? 'text-primary' : 'text-outline')} />
                    <TickerLogo ticker={it.ticker} size={40} className="mx-1" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{it.ticker}</span>
                        <span className="font-label-sm text-[11px] text-outline">{it.marketCapText}</span>
                      </div>
                      <div className="font-label-sm text-label-sm text-on-surface-variant truncate max-w-[320px]">{it.name}</div>
                    </div>
                  </div>
                </td>
                <td className="px-2 py-1.5 border-b border-outline-variant/15">
                  <div className="flex flex-col items-start gap-0.5">
                    <HourChip hour={it.hour} />
                    {(sort !== 'date' || activeDay !== 'all') && <span className="font-label-sm text-[11px] text-outline">{dayLabel(it.date)}</span>}
                  </div>
                </td>
                <td className="px-2 py-1.5 border-b border-outline-variant/15 font-data-mono-sm text-data-mono-sm text-on-surface-variant">{it.fiscal}</td>
                <td className="px-2 py-1.5 border-b border-outline-variant/15 font-data-mono-sm text-data-mono-sm text-on-surface text-right">{it.epsEstimate}</td>
                <td className="px-2 py-1.5 border-b border-outline-variant/15 font-data-mono-sm text-data-mono-sm text-on-surface text-right">{it.revenueEstimate}</td>
                <td className="px-2 py-1.5 border-b border-outline-variant/15 text-right">
                  <div className="font-data-mono-sm text-data-mono-sm text-on-surface">{it.price}</div>
                  <div className={cx('font-data-mono-sm text-[11px]', it.changeTone === 'up' ? 'text-secondary' : 'text-error')}>{it.change}</div>
                </td>
                <td className="px-2 py-1.5 border-b border-outline-variant/15 text-right">
                  <div className="font-data-mono-sm text-data-mono-sm"><Move value={it.runUp?.now1wValue} span={it.runUp?.now1wSpan} strong /></div>
                  <div className="font-data-mono-sm text-[11px] text-outline whitespace-nowrap">
                    2 wks <Move value={it.runUp?.now2wValue} span={it.runUp?.now2wSpan} />
                  </div>
                </td>
                <td className="px-2 py-1.5 border-b border-outline-variant/15"><RatingChip rating={it.rating} always /></td>
                <td className="px-space-md py-1.5 border-b border-outline-variant/15"><AvgMove item={it} /></td>
              </tr>
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

/** Home "Weekly Earnings" expand: the board in a full-screen popup. */
export default function EarningsExplorer({ onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-space-sm bg-surface-container-lowest/80 backdrop-blur-md" onDoubleClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="w-full max-w-7xl h-[94vh] bg-surface-container-low border border-outline-variant/50 rounded-xl shadow-md overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label="Earnings Explorer"
      >
        <div className="px-space-md py-space-sm bg-surface-container-lowest border-b border-outline-variant/30 flex items-center justify-between">
          <div className="flex items-center gap-space-sm">
            <span className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center">
              <Icon name="event_available" className="text-[18px] text-primary leading-none" />
            </span>
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold leading-tight">Earnings Explorer</h2>
          </div>
          <div className="flex items-center gap-space-sm">
            <Link to="/earnings" onClick={onClose} className="font-label-md text-label-md text-primary hover:underline inline-flex items-center gap-1">
              Open calendar page <Icon name="arrow_forward" className="text-[16px]" />
            </Link>
            <button type="button" onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-high text-outline hover:text-on-surface" aria-label="Close">
              <Icon name="close" className="text-[20px] leading-none" />
            </button>
          </div>
        </div>

        <EarningsBoard scroll />

        <div className="px-space-md py-1.5 border-t border-outline-variant/30 font-label-sm text-label-sm text-outline flex justify-between gap-space-md">
          <span>{FOOTNOTE}</span>
          <span className="whitespace-nowrap">Esc or double-click outside closes</span>
        </div>
      </div>
    </div>
  );
}

export const FOOTNOTE =
  "Avg earnings move = the average size of the stock's reaction-day move over its last 12 reports (not an options-implied move). Last week = how the stock moved into this report.";
