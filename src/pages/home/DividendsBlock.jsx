import { Fragment, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import TickerLogo from '../../components/common/TickerLogo';
import { useGetDividendsQuery } from '../../services/api';
import { cx } from '../../utils/cx';
import { PriceTag, SectionTitle } from './EarningsBits';
import { fullDate, isoDay } from './earningsUtil';

/**
 * Dividends section of the earnings side panel: yield, yearly amount, how often it pays, a per-year chart of
 * the whole history (click a year for its payments), and the payments table (latest 8, a year, or all).
 * Payments announced together with an earnings report are marked. Data: AlphaVaneAPI market/dividends.py.
 */

// dataviz categorical slots 1-2 (validated light + dark): regular = blue, special = orange
const REG = 'text-[#257de0] dark:text-[#338ced]';
const SPC = 'text-[#f47230] dark:text-[#e76624]';
const CHANGE_TONE = { raise: 'text-secondary', cut: 'text-error', split: 'text-outline' };
const CHANGE_TIP = {
  raise: 'Raised compared with the previous regular dividend',
  cut: 'Lowered compared with the previous regular dividend',
  split: 'The amount fell by the same ratio as a stock split. Amounts in the table are as paid, not adjusted.',
};
const CHIP = 'h-7 px-2.5 rounded-full border font-label-sm text-label-sm inline-flex items-center gap-1 transition-colors';
const chipOn = (on) => (on ? 'bg-primary/15 text-primary border-primary/40 font-semibold' : 'border-outline-variant/40 text-on-surface-variant hover:border-outline');

function Tile({ label, value, sub, tone, hint }) {
  return (
    <div className="min-w-[110px]" title={hint}>
      <div className="font-label-sm text-[11px] text-outline">{label}</div>
      <div className={cx('font-data-mono-md text-data-mono-md font-semibold', tone ?? 'text-on-surface')}>{value}</div>
      {sub && <div className="font-label-sm text-[11px] text-on-surface-variant whitespace-nowrap">{sub}</div>}
    </div>
  );
}

/**
 * Yield level: colour + a word (never colour alone). Very high yields get a warning tone: they usually mean the
 * price has fallen hard or the payout is at risk of a cut.
 */
export const YIELD_LEVELS = [
  { min: 10, label: 'Very high · check it is safe', tone: 'text-warn', chip: 'bg-warn/15 ring-warn/40 text-warn', icon: 'warning' },
  { min: 5, label: 'Very good yield', tone: 'text-secondary', chip: 'bg-secondary/20 ring-secondary/50 text-secondary', icon: 'star' },
  { min: 2, label: 'Medium yield', tone: 'text-primary', chip: 'bg-primary/10 ring-primary/30 text-primary', icon: null },
  { min: 0, label: 'Low yield', tone: 'text-on-surface', chip: 'bg-surface-container-high ring-outline-variant/40 text-on-surface-variant', icon: null },
];

function YieldTile({ data }) {
  const y = data.yieldValue;
  // a big cut in the last year matters more than the level: the yield is computed on the new, smaller payout
  const cut = data.growthValue != null && data.growthValue <= -25;
  const lv = cut
    ? { label: `Cut ${data.growth.replace('-', '−')} this year`, tone: 'text-error', chip: 'bg-error/15 ring-error/40 text-error', icon: 'trending_down' }
    : y == null ? null : YIELD_LEVELS.find((l) => y >= l.min);
  return (
    <div className="min-w-[150px]" title="Yearly dividend divided by the latest stock price. Low under 2%, medium 2-5%, very good 5-10%, very high 10%+ (check it is safe).">
      <div className="font-label-sm text-[11px] text-outline">Yield</div>
      <div className="flex items-center gap-1.5">
        <span className={cx('font-data-mono-md text-[20px] leading-tight font-bold', lv?.tone ?? 'text-on-surface')}>{data.yield}</span>
        {lv && (
          <span className={cx('inline-flex items-center gap-0.5 px-1.5 h-5 rounded-full ring-1 font-label-sm text-[10px] font-semibold whitespace-nowrap', lv.chip)}>
            {lv.icon && <Icon name={lv.icon} className="text-[12px] leading-none" />}
            {lv.label}
          </span>
        )}
      </div>
      <div className="font-label-sm text-[11px] text-on-surface-variant whitespace-nowrap">at {data.close}</div>
    </div>
  );
}

function todayIso() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

/** A dividend announced within 3 days of a report date came with the results. */
function withEarnings(declared, reportDates) {
  if (!declared) return false;
  const d = isoDay(declared);
  return reportDates.some((r) => Math.abs(isoDay(r) - d) <= 3 * 86_400_000);
}

const usd = (x) => {
  if (!x) return '$0';
  const s = x.toFixed(4).replace(/0+$/, '');
  return `$${x.toFixed(Math.max(2, s.split('.')[1]?.length ?? 0))}`;
};

/** Dividend per share by year (split-adjusted), regular + special stacked. Click a bar for that year's payments. */
function YearChart({ years, picked, onPick }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(...years.map((y) => y.regular + y.special), 1e-9);
  const hasSpecial = years.some((y) => y.special > 0);
  const H = 96;
  const full = years.filter((y) => !y.partial);
  const first = full[0];
  const last = full[full.length - 1];
  const h = hover != null ? years.find((y) => y.year === hover) : null;
  const prev = h ? years.find((y) => y.year === h.year - 1) : null;
  const yoy = h && prev && prev.regular ? (h.regular / prev.regular - 1) * 100 : null;
  return (
    <div className="mb-space-sm">
      <div className="flex items-center justify-between mb-1">
        <span className="font-label-sm text-[11px] text-on-surface-variant">
          Dividend per share each year, {years[0].year}–{years[years.length - 1].year} · click a year to see its payments
        </span>
        <span className="flex items-center gap-space-sm font-label-sm text-[11px] text-on-surface-variant">
          <span className="inline-flex items-center gap-1"><span className={cx('w-2.5 h-2.5 rounded-sm bg-current', REG)} />Regular</span>
          {hasSpecial && <span className="inline-flex items-center gap-1"><span className={cx('w-2.5 h-2.5 rounded-sm bg-current', SPC)} />Special</span>}
        </span>
      </div>
      <div className="relative">
        <div className="flex items-end gap-[2px] border-b border-outline-variant/50" style={{ height: H + 16 }}>
          {years.map((y) => {
            const rh = (y.regular / max) * H;
            const sh = (y.special / max) * H;
            const label = y === first || y === last || y.year === picked;
            return (
              <button
                key={y.year}
                type="button"
                onClick={() => onPick(picked === y.year ? null : y.year)}
                onMouseEnter={() => setHover(y.year)}
                onMouseLeave={() => setHover(null)}
                className={cx('flex-1 min-w-0 h-full flex flex-col justify-end items-center rounded-t-[4px] transition-colors',
                  picked === y.year ? 'bg-primary/10' : 'hover:bg-surface-container-high/60')}
                aria-label={`${y.year}: ${y.regularText}`}
              >
                <span className={cx('font-data-mono-sm text-[10px] leading-tight mb-0.5 whitespace-nowrap', label ? 'text-on-surface-variant' : 'invisible')}>
                  {usd(y.regular + y.special)}
                </span>
                <span className="w-full max-w-[34px] flex flex-col" style={{ opacity: y.partial ? 0.55 : 1 }}>
                  {sh > 0 && <span className={cx('w-full bg-current rounded-t-[4px] mb-[2px]', SPC)} style={{ height: Math.max(sh, 2) }} />}
                  <span className={cx('w-full bg-current', REG, sh > 0 ? '' : 'rounded-t-[4px]')} style={{ height: Math.max(rh, y.regular ? 2 : 0) }} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-[2px] mt-0.5">
          {years.map((y) => (
            <span key={y.year} className={cx('flex-1 min-w-0 text-center font-data-mono-sm text-[10px] leading-tight', picked === y.year ? 'text-primary font-semibold' : 'text-outline')}>
              {years.length > 10 ? `'${String(y.year).slice(2)}` : y.year}
              {y.partial && <span className="block text-[9px]">so far</span>}
              {y.split && <span className="block text-[9px]" title="A stock split this year: earlier years are adjusted to today's shares">split</span>}
            </span>
          ))}
        </div>
        {h && (
          <div className={cx('absolute top-0 z-10 w-56', years.indexOf(h) >= years.length / 2 ? 'left-0' : 'right-0')}>
          <div className="w-56 rounded-lg border border-outline-variant/50 bg-surface-container-lowest shadow-md px-space-sm py-1.5 font-data-mono-sm text-[12px] pointer-events-none">
            <div className="font-semibold text-on-surface mb-0.5">{h.year}{h.partial ? ' (so far)' : ''}</div>
            <div className="grid grid-cols-[1fr_auto] gap-x-space-md">
              <span className="text-outline">Regular</span><span className="text-right text-on-surface">{usd(h.regular)}</span>
              {h.special > 0 && <><span className="text-outline">Special</span><span className="text-right text-on-surface">{usd(h.special)}</span></>}
              <span className="text-outline">Payments</span><span className="text-right text-on-surface">{h.count}</span>
              {h.yieldPct != null && (
                <>
                  <span className="text-outline">Yield{h.partial ? ' so far' : ''}</span>
                  <span className={cx('text-right font-bold', YIELD_LEVELS.find((l) => h.yieldPct >= l.min)?.tone)}>{h.yieldPct.toFixed(2)}%</span>
                  <span className="text-outline">Avg price</span><span className="text-right text-on-surface-variant">{h.avgPrice}</span>
                </>
              )}
              {yoy != null && !h.partial && (
                <><span className="text-outline">vs {h.year - 1}</span><span className={cx('text-right', yoy > 0 ? 'text-secondary' : yoy < 0 ? 'text-error' : 'text-on-surface')}>{yoy >= 0 ? '+' : ''}{yoy.toFixed(1)}%</span></>
              )}
            </div>
            {h.yieldPct != null && <div className="mt-1 text-[11px] text-outline font-label-sm">Yield = the year's dividends / its average price.</div>}
            {h.split && <div className="mt-1 text-[11px] text-outline font-label-sm">Stock split this year; earlier years adjusted to today's shares.</div>}
          </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PaymentsTable({ items, reportDates, grouped }) {
  const today = todayIso();
  let lastYear = null;
  return (
    <div className={cx('overflow-auto rounded border border-outline-variant/20', grouped && 'max-h-[360px]')}>
      <table className="w-full font-data-mono-sm text-data-mono-sm">
        <thead className="bg-surface-container sticky top-0 z-[1]">
          <tr className="text-outline text-[11px] [&>th]:px-2 [&>th]:py-1 [&>th]:font-normal [&>th]:text-right">
            <th className="!text-left" title="Ex-dividend date: you must own the stock before this day to get the payment">Ex-date</th>
            <th title="Day the cash is paid">Paid</th>
            <th title="Day the company announced it">Announced</th>
            <th title="Dividend per share, as paid">Amount</th>
            <th title="Compared with the previous regular dividend">Change</th>
            <th className="!text-left">Type</th>
          </tr>
        </thead>
        <tbody>
          {items.map((d, i) => {
            const y = d.exDate.slice(0, 4);
            const head = grouped && y !== lastYear;
            lastYear = y;
            const withRep = withEarnings(d.declared, reportDates);
            return (
              <Fragment key={`${d.exDate}-${d.kind}`}>
                {head && (
                  <tr className="bg-surface-container/70">
                    <td colSpan={6} className="px-2 py-0.5 font-label-sm text-[11px] font-semibold text-on-surface-variant">{y}</td>
                  </tr>
                )}
                <tr className={cx('[&>td]:px-2 [&>td]:py-1 [&>td]:text-right', d.upcoming ? 'bg-primary/10' : i % 2 && 'bg-surface-container/40')}>
                  <td className="!text-left whitespace-nowrap text-on-surface-variant">
                    {fullDate(d.exDate)}
                    {d.upcoming && <span className="ml-1.5 text-[10px] font-semibold text-primary">{d.exDate >= today ? 'COMING' : 'TO BE PAID'}</span>}
                  </td>
                  <td className="whitespace-nowrap text-on-surface-variant">{d.payDate ? fullDate(d.payDate) : '—'}</td>
                  <td className="whitespace-nowrap text-on-surface-variant">
                    {d.declared ? fullDate(d.declared) : '—'}
                    {withRep && (
                      <span title="Announced with the earnings report" className="ml-1 inline-flex align-middle">
                        <Icon name="event" className="text-[14px] text-primary leading-none" />
                      </span>
                    )}
                  </td>
                  <td className="text-on-surface font-semibold">{d.amount}</td>
                  <td className={CHANGE_TONE[d.change] ?? 'text-outline'} title={CHANGE_TIP[d.change]}>{d.changeText || '—'}</td>
                  <td className={cx('!text-left', d.kind === 'Regular' ? 'text-on-surface-variant' : 'text-warn font-semibold')}>{d.kind}</td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function DividendsBlock({ ticker, reportDates = [] }) {
  const { data, isError, isFetching } = useGetDividendsQuery(ticker);
  const [view, setView] = useState('recent'); // 'recent' | 'all' | a year (number)
  if (isError) return null;
  const ready = data && !(isFetching && data.ticker !== ticker);

  const title = (
    <SectionTitle
      icon="payments"
      tone="text-secondary"
      right={ready && data.pays && <span className="font-label-sm text-[11px] text-on-surface-variant">{data.frequency}</span>}
    >
      Dividends
    </SectionTitle>
  );
  if (!ready) return <div>{title}<div className="font-body-sm text-body-sm text-outline">Loading…</div></div>;
  if (!data.items.length) {
    return <div>{title}<div className="font-body-sm text-body-sm text-outline">No dividend on record for {ticker}: it does not pay one.</div></div>;
  }

  const n = data.show ?? 8;
  const shown = view === 'all' ? data.items
    : typeof view === 'number' ? data.items.filter((d) => d.exDate.startsWith(String(view)))
      : data.items.slice(0, n);
  const anyWithRep = shown.some((d) => withEarnings(d.declared, reportDates));
  const nx = data.next;

  return (
    <div>
      {title}
      {data.stopped && (
        <div className="mb-space-xs px-space-sm py-1 rounded bg-warn/10 border border-warn/30 inline-flex items-center gap-space-xs font-label-md text-label-md text-on-surface">
          <Icon name="warning" className="text-[16px] text-warn" />
          No dividend since {fullDate(data.lastExDate)}: it looks stopped.
        </div>
      )}
      {data.pays && (
        <div className="flex flex-wrap gap-x-space-lg gap-y-space-xs mb-space-sm">
          <YieldTile data={data} />
          <Tile label="Per year" value={data.annual} sub={data.annualHow} hint="What one share pays in a year at today's rate" />
          <Tile label="Last regular" value={data.latest} sub={data.frequency.toLowerCase()} />
          <Tile
            label="vs a year ago"
            value={data.growth}
            tone={data.growthValue > 0 ? 'text-secondary' : data.growthValue < 0 ? 'text-error' : undefined}
            hint="Latest regular dividend compared with the one paid about a year earlier"
          />
          {nx
            ? <Tile label="Next ex-date" value={fullDate(nx.exDate)} sub={`${nx.amount}${nx.payDate ? ` · paid ${fullDate(nx.payDate)}` : ''}`} tone="text-primary" hint="Own the stock before this day to get the payment" />
            : <Tile label="Last ex-date" value={fullDate(data.lastExDate)} sub="next not announced yet" />}
        </div>
      )}

      {data.years?.length > 1 && (
        <YearChart years={data.years} picked={typeof view === 'number' ? view : null} onPick={(y) => setView(y ?? 'recent')} />
      )}

      {data.items.length > n && (
        <div className="flex flex-wrap items-center gap-space-xs mb-1.5">
          <button type="button" className={cx(CHIP, chipOn(view === 'recent'))} onClick={() => setView('recent')}>Latest {n}</button>
          <button type="button" className={cx(CHIP, chipOn(view === 'all'))} onClick={() => setView('all')}>
            All {data.items.length} payments since {data.since.slice(0, 4)}
          </button>
          {typeof view === 'number' && (
            <button type="button" className={cx(CHIP, chipOn(true))} onClick={() => setView('recent')} aria-label="Clear year">
              {view} <Icon name="close" className="text-[14px] leading-none" />
            </button>
          )}
        </div>
      )}

      {shown.length ? (
        <PaymentsTable items={shown} reportDates={reportDates} grouped={view === 'all'} />
      ) : (
        <div className="font-body-sm text-body-sm text-outline">No payment in {view}.</div>
      )}
      <div className="font-label-sm text-[11px] text-outline mt-1">
        {view === 'recent' ? `Last ${shown.length} payments` : view === 'all' ? 'Every payment' : `Payments in ${view}`}, newest first.
        {anyWithRep && <> <Icon name="event" className="text-[12px] text-primary align-middle" /> = announced with the earnings report.</>}
        {' '}Table amounts are as paid; the chart is adjusted for stock splits.
      </div>
    </div>
  );
}

/**
 * Side panel with only the dividends, for search matches that never report earnings (VOO, SCHD, GLD...).
 *   fund   a notCompanies row: { ticker, name, kind, why }
 */
export function DividendsDrawer({ fund, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-surface-container-lowest/40" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="h-full w-full max-w-4xl bg-surface-container-low border-l border-outline-variant/50 shadow-md overflow-y-auto" role="dialog" aria-label={`${fund.ticker} dividends`}>
        <div className="sticky top-0 z-10 px-space-md py-space-sm bg-surface-container-lowest border-b border-outline-variant/30 flex items-center gap-space-md">
          <TickerLogo ticker={fund.ticker} size={44} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{fund.ticker}</span>
              {fund.kind && <span className="px-1.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-[10px] font-bold uppercase tracking-wider">{fund.kind}</span>}
            </div>
            <div className="font-label-md text-label-md text-on-surface-variant truncate">{fund.name}</div>
          </div>
          <PriceTag ticker={fund.ticker} className="ml-auto mr-space-md pr-space-md border-r border-outline-variant/40" />
          <Link to={`/stock/${encodeURIComponent(fund.ticker)}`} className="inline-flex items-center gap-1 font-label-md text-label-md text-primary hover:underline">
            Open {fund.ticker} <Icon name="arrow_forward" className="text-[16px]" />
          </Link>
          <button type="button" onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-high text-outline hover:text-on-surface" aria-label="Close">
            <Icon name="close" className="text-[20px] leading-none" />
          </button>
        </div>
        <div className="px-space-md py-space-md bg-surface-container-lowest space-y-space-sm">
          {fund.why && (
            <div className="inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant">
              <Icon name="info" className="text-[16px] leading-none text-outline" />
              No earnings reports: {fund.why}. What it pays out is below.
            </div>
          )}
          <DividendsBlock key={fund.ticker} ticker={fund.ticker} />
        </div>
      </aside>
    </div>
  );
}

/**
 * Small "Div yield 4.30%" chip for the stock page header, coloured by level; click -> the dividends side panel.
 * Shows nothing for a stock that does not pay (or has stopped).
 */
export function YieldChip({ ticker, name }) {
  const { data } = useGetDividendsQuery(ticker);
  const [open, setOpen] = useState(false);
  if (!data || data.ticker !== ticker || !data.pays || data.yieldValue == null) return null;
  const cut = data.growthValue != null && data.growthValue <= -25;
  const lv = cut
    ? { chip: 'bg-error/15 ring-error/40 text-error', icon: 'trending_down' }
    : YIELD_LEVELS.find((l) => data.yieldValue >= l.min);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={`${data.frequency}, ${data.annual} a year${cut ? ` · cut ${data.growth} vs a year ago` : ''}. Click for the dividend history.`}
        className={cx('inline-flex items-center gap-1 px-1.5 h-5 rounded-full ring-1 font-label-sm text-[11px] font-semibold whitespace-nowrap hover:brightness-125 transition', lv.chip)}
      >
        <Icon name={lv.icon ?? 'payments'} className="text-[13px] leading-none" />
        Div yield {data.yield}
      </button>
      {open && createPortal(<DividendsDrawer fund={{ ticker, name }} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}
