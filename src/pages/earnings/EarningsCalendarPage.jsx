import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../../components/common/Icon';
import Segmented from '../../components/common/Segmented';
import TickerLogo from '../../components/common/TickerLogo';
import { useGetEarningsUpcomingQuery, useSearchEarningsQuery } from '../../services/api';
import { IS_DEMO } from '../../services/dataMode';
import { cx } from '../../utils/cx';
import { DividendsDrawer } from '../home/DividendsBlock';
import { HourChip, Move, NotCompanies, PriceTag, RatingChip } from '../home/EarningsBits';
import { Detail, EarningsBoard, FOOTNOTE } from '../home/EarningsExplorer';
import { dayLabel, hourOf, isoDay, moveTone, untilText } from '../home/earningsUtil';

/**
 * Earnings Calendar page (real data only).
 *   Search  any stock (not only the top 2,000) by ticker or name -> its next report, however far away.
 *   Agenda  pick a week and a day; the day's reports split into "before the open" / "after the close",
 *           biggest companies first, each card with the estimate, usual move, beat record and last week's move.
 *   List    the full filterable table (same as the Earnings Explorer popup).
 * Click any company for the full detail (past 12 reports, momentum before them) in a side panel.
 */

const TABS = [
  { value: 'agenda', label: 'Agenda' },
  { value: 'list', label: 'List' },
];
const LANES = [
  { key: 'bmo', title: 'Before the open', note: 'news is out before trading starts: the move shows that same day' },
  { key: 'amc', title: 'After the close', note: 'news is out after trading ends: the move shows the next day' },
  { key: 'dmh', title: 'During the day', note: 'released while the market is open' },
  { key: '', title: 'Time not set', note: 'the company has not said if it is before the open or after the close' },
];
const SHOW = 12; // cards per lane before "Show all"

const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const laneOf = (h) => (h in { bmo: 1, amc: 1, dmh: 1 } ? h : '');
const byCap = (a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9);

/** Weekend reports are shown on the Friday before. */
function weekdayKey(iso) {
  const d = isoDay(iso);
  const back = d.getDay() === 6 ? 1 : d.getDay() === 0 ? 2 : 0;
  return toIso(addDays(d, -back));
}

/** Mon-Fri weeks covering from..to, skipping a week that is already over. */
function weeksOf(fromIso, toIsoStr) {
  const from = isoDay(fromIso);
  const to = isoDay(toIsoStr);
  let monday = addDays(from, -((from.getDay() + 6) % 7));
  const weeks = [];
  while (monday <= to) {
    const week = [0, 1, 2, 3, 4].map((i) => toIso(addDays(monday, i)));
    if (week[4] >= fromIso) weeks.push(week);
    monday = addDays(monday, 7);
  }
  return weeks;
}

const short = (iso, opts) => isoDay(iso).toLocaleDateString(undefined, opts);

/* ------------------------------------------------------------------ search */

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Search box for ANY stock: shows its next report date, however far away. */
function StockSearch({ onPick, onFund }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const q = useDebounced(text.trim());
  const { data, isFetching } = useSearchEarningsQuery(q, { skip: !q });

  useEffect(() => {
    const away = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, []);

  const pick = (it) => {
    onPick(it);
    setOpen(false);
  };
  const items = (q && data?.query?.toLowerCase() === q.toLowerCase() && data.items) || [];
  const noDate = (q && data?.query?.toLowerCase() === q.toLowerCase() && data.noDate) || [];
  const notCo = (q && data?.query?.toLowerCase() === q.toLowerCase() && data.notCompanies) || [];

  return (
    <div ref={box} className="relative w-full md:w-[420px]">
      <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
      <input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (e.key === 'Enter' && items[0]) pick(items[0]);
        }}
        placeholder="When does any stock report? Ticker or company"
        className="w-full h-11 pl-10 pr-3 rounded-full bg-surface-container-lowest border border-outline-variant/50 font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
      />
      {open && q && (
        <div className="absolute z-30 mt-1 w-full rounded-xl border border-outline-variant/50 bg-surface-container-low shadow-md overflow-hidden">
          {isFetching && !items.length && <div className="px-space-md py-space-sm font-body-sm text-outline">Searching…</div>}
          {items.map((it) => (
            <button
              key={it.ticker}
              type="button"
              onClick={() => pick(it)}
              className="w-full flex items-center gap-space-sm px-space-md py-2 text-left hover:bg-surface-container-high"
            >
              <TickerLogo ticker={it.ticker} size={32} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{it.ticker}</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant truncate">{it.name}</span>
                </div>
                <div className="font-label-sm text-label-sm text-outline">
                  {it.marketCapText}{it.rank ? ` · #${it.rank.toLocaleString('en-US')} by market cap` : ''}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-label-md text-label-md font-semibold text-on-surface">{short(it.date, { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                <div className="flex items-center justify-end gap-1 font-label-sm text-label-sm text-outline">
                  {untilText(it.date)} <HourChip hour={it.hour} />
                </div>
              </div>
            </button>
          ))}
          {noDate.map((n) => (
            <div key={n.ticker} className="flex items-center gap-space-sm px-space-md py-2 opacity-70">
              <TickerLogo ticker={n.ticker} size={32} />
              <div className="min-w-0 flex-1">
                <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{n.ticker}</span>{' '}
                <span className="font-body-sm text-body-sm text-on-surface-variant">{n.name}</span>
              </div>
              <span className="font-label-sm text-label-sm text-outline">no date announced yet</span>
            </div>
          ))}
          <NotCompanies items={notCo} onRoot={(t) => setText(t)} onDividends={(n) => { onFund(n); setOpen(false); }} className={cx((items.length > 0 || noDate.length > 0) && 'border-t border-outline-variant/30')} />
          {data?.query?.toLowerCase() === q.toLowerCase() && !items.length && !noDate.length && !notCo.length && (
            <div className="px-space-md py-space-sm font-body-sm text-outline">No US stock matches “{q}”.</div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ agenda */

/** Small bars: the stock's move on each past report day, oldest left. */
function PastBars({ moves }) {
  const list = [...(moves ?? [])].reverse();
  if (!list.length) return <span className="font-label-sm text-[11px] text-outline">no history</span>;
  const top = Math.max(...list.map((m) => Math.abs(m.moveValue)), 1);
  return (
    <div className="flex items-center gap-[2px] h-7" title={list.map((m) => `${m.date}: ${m.move}`).join('\n')}>
      {list.map((m) => {
        const h = Math.max(2, Math.round((Math.abs(m.moveValue) / top) * 13));
        const up = m.moveValue >= 0;
        return (
          <div key={m.date} className="w-[5px] h-full flex flex-col">
            <div className="flex-1 flex items-end">{up && <div className="w-full rounded-t-[1px] bg-secondary/80" style={{ height: h }} />}</div>
            <div className="flex-1 flex items-start border-t border-outline-variant/40">{!up && <div className="w-full rounded-b-[1px] bg-error/80" style={{ height: h }} />}</div>
          </div>
        );
      })}
    </div>
  );
}

function Card({ it, onPick }) {
  const weekend = [0, 6].includes(isoDay(it.date).getDay());
  return (
    <button
      type="button"
      onClick={() => onPick(it)}
      className="group text-left rounded-xl border border-outline-variant/30 bg-surface-container-lowest hover:border-primary/50 hover:bg-surface-container p-space-sm transition-colors flex flex-col gap-space-xs"
    >
      <div className="flex items-center gap-space-sm">
        <TickerLogo ticker={it.ticker} size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{it.ticker}</span>
            <RatingChip rating={it.rating} />
            {weekend && <span className="font-label-sm text-[10px] text-outline">{short(it.date, { weekday: 'short' })}</span>}
          </div>
          <div className="font-label-sm text-label-sm text-on-surface-variant truncate">{it.name}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-label-md text-label-md text-on-surface">{it.marketCapText}</div>
          <div className="font-label-sm text-[11px] text-outline">{it.fiscal}</div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1 pt-space-xs border-t border-outline-variant/20">
        <Fact label="EPS expected" value={it.epsEstimate} />
        <Fact label="Usual move" value={<span className={moveTone(it.moveVsNormal)}>{it.avgMove}</span>} title={`Average stock move on its last ${it.moveReports} report days (${it.moveVsNormal ?? '–'}× a normal day)`} />
        <Fact label="Beat EPS" value={it.graded ? `${it.beats}/${it.graded}` : '—'} title={it.beatText} />
        <Fact label="Last week" value={<Move value={it.runUp?.now1wValue} span={it.runUp?.now1wSpan} />} />
      </div>
      <div className="flex items-center justify-between">
        <span className="font-label-sm text-[11px] text-outline">Past report days</span>
        <PastBars moves={it.pastMoves} />
      </div>
    </button>
  );
}

function Fact({ label, value, title }) {
  return (
    <div title={title}>
      <div className="font-label-sm text-[10px] uppercase tracking-wider text-outline">{label}</div>
      <div className="font-data-mono-sm text-data-mono-sm font-semibold text-on-surface">{value}</div>
    </div>
  );
}

function Lane({ lane, items, onPick }) {
  const [all, setAll] = useState(false);
  const h = hourOf(lane.key);
  const shown = all ? items : items.slice(0, SHOW);
  return (
    <section>
      <div className="flex items-center gap-space-xs mb-space-xs">
        <span className={cx('w-7 h-7 rounded-full ring-1 flex items-center justify-center', h.tone)}>
          <Icon name={h.icon} className="text-[16px] leading-none" />
        </span>
        <h3 className="font-label-lg text-label-lg font-semibold text-on-surface">{lane.title}</h3>
        <span className="font-label-md text-label-md text-outline">{items.length}</span>
        <span className="hidden lg:inline font-label-sm text-label-sm text-outline">· {lane.note}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-space-sm">
        {shown.map((it) => (
          <Card key={`${it.ticker}-${it.date}`} it={it} onPick={onPick} />
        ))}
      </div>
      {items.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="mt-space-xs font-label-md text-label-md text-primary hover:underline">
          Show all {items.length}
        </button>
      )}
    </section>
  );
}

function DayTile({ iso, items, active, today, onClick }) {
  const past = iso < today;
  const top = items.slice(0, 4);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={past}
      className={cx(
        'rounded-xl border p-space-sm text-left transition-colors min-w-[120px]',
        active ? 'border-primary bg-primary/10' : 'border-outline-variant/40 bg-surface-container-lowest hover:border-outline',
        past && 'opacity-40 cursor-default',
      )}
    >
      <div className={cx('font-label-sm text-label-sm uppercase tracking-wider', active ? 'text-primary' : 'text-outline')}>
        {iso === today ? 'Today' : short(iso, { weekday: 'short' })}
      </div>
      <div className="font-headline-sm text-headline-sm font-semibold text-on-surface leading-tight">{short(iso, { month: 'short', day: 'numeric' })}</div>
      <div className="font-label-md text-label-md text-on-surface-variant">{items.length ? `${items.length} report${items.length === 1 ? '' : 's'}` : 'No reports'}</div>
      <div className="flex mt-space-xs h-6">
        {top.map((it, i) => (
          <span key={it.ticker} className={cx('rounded-full bg-surface-container-lowest', i && '-ml-1.5')} title={it.ticker}>
            <TickerLogo ticker={it.ticker} size={24} />
          </span>
        ))}
      </div>
    </button>
  );
}

function Agenda({ data, onPick }) {
  const today = data.from; // the API's today
  const weeks = useMemo(() => weeksOf(data.from, data.to), [data.from, data.to]);
  const byDay = useMemo(() => {
    const m = {};
    for (const it of data.items) (m[weekdayKey(it.date)] ??= []).push(it);
    for (const list of Object.values(m)) list.sort(byCap);
    return m;
  }, [data.items]);
  const firstDay = (w) => w.find((d) => d >= today && byDay[d]?.length) ?? w.find((d) => d >= today) ?? w[0];

  const [wi, setWi] = useState(0);
  const [picked, setPicked] = useState(null);
  const week = weeks[Math.min(wi, weeks.length - 1)] ?? [];
  const day = picked && week.includes(picked) ? picked : firstDay(week);
  const dayItems = byDay[day] ?? [];
  const weekItems = week.flatMap((d) => byDay[d] ?? []).sort(byCap);
  const goWeek = (n) => {
    setWi(n);
    setPicked(null);
  };

  return (
    <div className="p-space-md space-y-space-md">
      {/* Week navigation */}
      <div className="flex flex-wrap items-center gap-space-sm">
        <button type="button" disabled={wi === 0} onClick={() => goWeek(wi - 1)} className="w-8 h-8 rounded-full border border-outline-variant/40 flex items-center justify-center disabled:opacity-30 hover:border-outline" aria-label="Previous week">
          <Icon name="chevron_left" className="text-[20px]" />
        </button>
        <div className="font-headline-sm text-headline-sm font-semibold text-on-surface">
          {week.length ? `${short(week[0], { month: 'short', day: 'numeric' })} – ${short(week[4], { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}
        </div>
        <button type="button" disabled={wi >= weeks.length - 1} onClick={() => goWeek(wi + 1)} className="w-8 h-8 rounded-full border border-outline-variant/40 flex items-center justify-center disabled:opacity-30 hover:border-outline" aria-label="Next week">
          <Icon name="chevron_right" className="text-[20px]" />
        </button>
        <span className="font-label-md text-label-md text-outline">{weekItems.length} reports this week</span>
        {weekItems.length > 0 && (
          <div className="ml-auto flex items-center gap-1.5 flex-wrap">
            <span className="font-label-sm text-label-sm text-outline">Biggest:</span>
            {weekItems.slice(0, 6).map((it) => (
              <button key={it.ticker} type="button" onClick={() => onPick(it)} className="inline-flex items-center gap-1 h-7 pl-1 pr-2 rounded-full border border-outline-variant/40 hover:border-primary/50" title={`${it.name} · ${dayLabel(it.date)}`}>
                <TickerLogo ticker={it.ticker} size={20} />
                <span className="font-data-mono-sm text-data-mono-sm font-bold text-on-surface">{it.ticker}</span>
                <span className="font-label-sm text-[11px] text-outline">{short(it.date, { weekday: 'short' })}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Day tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-space-sm">
        {week.map((d) => (
          <DayTile key={d} iso={d} items={byDay[d] ?? []} active={d === day} today={today} onClick={() => setPicked(d)} />
        ))}
      </div>

      {/* The chosen day */}
      <div className="flex items-baseline gap-space-sm pt-space-xs">
        <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">{dayLabel(day, true)}</h2>
        <span className="font-label-md text-label-md text-outline">{dayItems.length} reports · biggest first</span>
      </div>
      {!dayItems.length && <div className="rounded-xl bg-surface-container-lowest p-space-lg text-center font-body-md text-outline">No reports on this day.</div>}
      {LANES.map((lane) => {
        const items = dayItems.filter((it) => laneOf(it.hour) === lane.key);
        return items.length ? <Lane key={`${day}-${lane.key || 'tba'}`} lane={lane} items={items} onPick={onPick} /> : null;
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ drawer + page */

/** Side panel with the full detail of one report. */
function Drawer({ it, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-surface-container-lowest/40" onDoubleClick={(e) => e.target === e.currentTarget && onClose()}>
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

function AgendaTab({ onPick }) {
  const { data, isError } = useGetEarningsUpcomingQuery(30);
  if (isError) return <div className="p-space-md text-error font-body-md">Could not load earnings.</div>;
  if (!data) return <div className="p-space-lg text-center text-outline font-body-md">Loading…</div>;
  return (
    <>
      {data.stale && (
        <div className="mx-space-md mt-space-sm px-space-sm py-1.5 rounded bg-warn/10 border border-warn/30 flex items-center gap-space-xs font-label-md text-label-md text-on-surface">
          <Icon name="warning" className="text-[16px] text-warn" />
          {data.staleNote}
        </div>
      )}
      <Agenda data={data} onPick={onPick} />
    </>
  );
}

export default function EarningsCalendarPage() {
  const [tab, setTab] = useState('agenda');
  const [picked, setPicked] = useState(null);
  const [fund, setFund] = useState(null); // an ETF / fund from the search: dividends only
  return (
    <div className="space-y-space-md">
      <div className="flex flex-wrap items-center gap-space-md">
        <span className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center">
          <Icon name="event_available" className="text-[22px] text-primary leading-none" />
        </span>
        <div className="mr-auto">
          <h1 className="font-headline-lg text-headline-lg text-on-surface font-semibold leading-tight">Earnings Calendar</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Who reports when, what is expected and how the stock usually moves. Public release dates.
          </p>
        </div>
        {!IS_DEMO && <StockSearch onPick={setPicked} onFund={setFund} />}
      </div>

      {IS_DEMO ? (
        <div className="bg-surface-container-low rounded-lg p-space-xl text-center font-body-md text-on-surface-variant">
          The earnings calendar uses real data only. Open it without /demo to see it.
        </div>
      ) : (
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl overflow-hidden">
          <div className="px-space-md pt-space-sm flex items-center gap-space-sm">
            <Segmented
              options={TABS}
              value={tab}
              onChange={setTab}
              className="flex items-center bg-surface-container p-0.5 rounded-full"
              itemClassName="px-space-md h-8 rounded-full font-label-md text-label-md"
            />
            <span className="font-label-sm text-label-sm text-outline">
              {tab === 'agenda' ? 'Top 2,000 US-listed stocks (incl. ADRs), next 30 days. Search above for any other stock.' : ''}
            </span>
          </div>
          {tab === 'agenda' ? <AgendaTab onPick={setPicked} /> : <EarningsBoard initialDays={14} />}
          <div className="px-space-md py-1.5 border-t border-outline-variant/30 font-label-sm text-label-sm text-outline">
            {FOOTNOTE} Click a company for its past 12 reports and how the stock moved before them.
          </div>
        </div>
      )}

      {picked && <Drawer it={picked} onClose={() => setPicked(null)} />}
      {fund && <DividendsDrawer fund={fund} onClose={() => setFund(null)} />}
    </div>
  );
}
