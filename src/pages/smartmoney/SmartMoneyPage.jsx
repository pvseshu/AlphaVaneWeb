import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import Segmented from '../../components/common/Segmented';
import TickerLogo from '../../components/common/TickerLogo';
import { IS_DEMO } from '../../services/dataMode';
import {
  useGetSmartMoneyFundHistoryQuery,
  useGetSmartMoneyFundQuery,
  useGetSmartMoneyHoldersQuery,
  useGetSmartMoneyFundsQuery,
  useGetSmartMoneyInsidersQuery,
  useGetSmartMoneyOverviewQuery,
  useGetSmartMoneyStakesQuery,
} from '../../services/api';
import { cx } from '../../utils/cx';
import QuarterBars from './QuarterBars';
import InsiderBars from './InsiderBars';
import FocusBars from './FocusBars';
import { ACTION_CHIP, change, daysAgo, num, pct, price, toneOf, usd } from './format';

/**
 * Smart Money: what insiders (Form 4), big investors (13F) and 5% owners (13D / 13G) are doing,
 * straight from SEC filings. Every list counts each insider trade once (joint filers merged) and dates
 * things by the day they became public (filed), so nothing here uses information you could not have had.
 */
const PANEL = 'bg-surface-container-low rounded-lg p-space-md';
const TH = 'py-1.5 px-space-sm font-label-sm text-label-sm uppercase tracking-wider text-outline text-left whitespace-nowrap select-none';
const TD = 'py-1.5 px-space-sm font-data-mono-sm text-data-mono-sm whitespace-nowrap';

/** Plain-English help for every column header, per table (shown on hover). */
const SINCE = 'How the stock moved from the trade price to the latest close. After a buy, green = the stock is up since they bought.';
const HOLDING = 'How much this trade changed the person\'s own stake. +100% = they doubled what they owned; NEW = their first shares.';
const ACTION = 'What the fund did vs its previous quarter: NEW = bought for the first time · ADDED = bought more (2%+) · REDUCED = sold part · SOLD OUT = sold all · HELD = about the same.';
const TIPS = {
  clusters: {
    Ticker: 'Stock symbol. Click it to see every insider trade in this stock.',
    Company: 'Company name.',
    Insiders: 'How many different officers or directors bought in the last 30 days. Several people buying at once is a stronger signal than one.',
    Bought: 'Total dollars they paid, all their buys added up.',
    'Last filed': 'Day the newest of these buys became public (filed with the SEC).',
  },
  topBuys: {
    Ticker: 'Stock symbol. Click it to see every insider trade in this stock.',
    Insider: 'The person who bought, and their job at the company.',
    Value: 'Dollars paid for this buy (shares × price).',
    Holding: HOLDING,
    Since: SINCE,
  },
  activists: {
    Filed: 'Day the filing became public.',
    Ticker: 'Stock symbol. Click it to see every 5% filing for this stock.',
    Holder: 'The investor who now owns 5% or more.',
    '% owned': 'Share of the whole company they own, as written in the filing.',
  },
  insiders: {
    Filed: 'Day the trade became public. Insiders must file within 2 business days of trading.',
    Traded: 'Day the trade actually happened.',
    Ticker: 'Stock symbol. Click it to see only this stock.',
    Insider: 'The person who traded. When several people or funds file the same trade together, it is shown once.',
    Role: 'Their position: CEO, CFO, director, officer, or 10% owner (a big shareholder, not an employee).',
    Side: 'BUY = bought on the open market with their own money. SELL = sold on the market (often planned in advance or for taxes, so a weaker signal).',
    Shares: 'Number of shares in this trade.',
    Price: 'Price per share they paid or received.',
    Value: 'Dollars in this trade (shares × price).',
    Holding: HOLDING,
    Since: SINCE,
  },
  holders: {
    '#': 'Ranked by the size of the position.',
    Fund: 'A watched investment firm. Funds managing $100M+ must report their US stock holdings every quarter (form 13F).',
    Action: ACTION,
    Shares: 'Shares the fund held at the end of the quarter.',
    Change: 'Change in shares vs the previous quarter.',
    Value: 'Value of the position at the end of the quarter, as filed.',
    '% of fund': 'How much of the fund\'s whole portfolio this stock is. A big % means a big bet.',
    'Rank in fund': '1 = the fund\'s biggest holding.',
    'Holding since': 'How many quarters in a row the fund has held it.',
    Filed: 'Day the 13F became public. Funds have up to 45 days after the quarter ends, so this is a delayed snapshot.',
  },
  stocks: {
    Ticker: 'Stock symbol. Click it to see which funds hold it.',
    Company: 'Company name.',
    'Funds holding': 'How many of the watched funds own it at the end of the quarter.',
    New: 'Funds that bought it for the first time this quarter.',
    Added: 'Funds that bought more (2%+ more shares).',
    Reduced: 'Funds that sold part of their position.',
    'Sold out': 'Funds that sold all of it.',
    Net: 'Funds buying (new + added) minus funds selling (reduced + sold out). Positive = more funds buying.',
    'Value held': 'Total value all watched funds hold at the end of the quarter.',
    '$ change': 'Dollars these funds bought minus sold this quarter (shares changed × price).',
    'Max weight': 'The biggest share of any one fund\'s portfolio this stock takes up. High = someone holds it as a big bet.',
  },
  fund: {
    Ticker: 'Stock symbol. Click it to see this stock in Smart Money.',
    Company: 'Company name.',
    Weight: 'How much of this fund\'s whole portfolio the stock is.',
    Value: 'Value of the position at the end of the quarter, as filed.',
    Shares: 'Shares held at the end of the quarter.',
    Change: ACTION,
    'Shares Δ': 'Change in shares vs the previous quarter.',
  },
  stakes: {
    Filed: 'Day the filing became public.',
    Event: 'Day they crossed 5% (or their stake changed). 13D must be filed within 5 business days; 13G (passive) can wait until 45 days after the quarter ends.',
    Ticker: 'Stock symbol. Click it to see every 5% filing for this stock.',
    Company: 'Company name.',
    'Holder(s)': 'The investor(s) filing. Related funds often file together, so one filing can list several names.',
    Form: '13D = may push for changes (activist). 13G = passive investor. /A = an update to an earlier filing.',
    '% owned': 'Share of the whole company they own, as written in the filing.',
    Shares: 'Shares they own, as written in the filing.',
  },
};

/** Header text with a dotted underline; hovering shows the help in a card (fixed position, so scroll boxes do not clip it). */
function HeadTip({ tip, children }) {
  const [pos, setPos] = useState(null);
  if (!tip) return children;
  return (
    <span className="border-b border-dotted border-outline/70 cursor-help"
      onMouseEnter={(e) => { const r = e.currentTarget.getBoundingClientRect(); setPos({ x: Math.max(8, Math.min(r.left, window.innerWidth - 300)), y: r.bottom + 6 }); }}
      onMouseLeave={() => setPos(null)}>
      {children}
      {pos && (
        <span role="tooltip" style={{ left: pos.x, top: pos.y }}
          className="fixed z-50 w-[280px] whitespace-normal normal-case tracking-normal text-left font-body-sm text-body-sm font-normal text-on-surface bg-surface-container-highest border border-outline-variant/50 rounded-md shadow-lg px-space-sm py-1.5 pointer-events-none">
          {tip}
        </span>
      )}
    </span>
  );
}

/** A plain (not sortable) header cell with help from `tips`. */
function Th({ tips, className, children }) {
  return <th className={cx(TH, className)}><HeadTip tip={tips?.[children]}>{children}</HeadTip></th>;
}
// Plain-English hover help for each tab / data source (who files it, what it tells you, how fresh it is).
const TABS = [
  { value: 'overview', label: 'Overview', icon: 'dashboard',
    what: 'The highlights from all three sources on one screen.',
    why: 'Start here: clusters of insiders buying, the biggest buys, and what the big funds changed last quarter.' },
  { value: 'insiders', label: 'Insiders', icon: 'badge', form: 'Form 4', cov: 'insiders',
    what: 'CEOs, directors and other top people buying or selling shares of their own company.',
    why: 'They know the business best. Buying with their own money is usually a confident sign; selling is often just taxes or diversification.',
    when: 'Must be reported within 2 business days of the trade, so it is almost real time.' },
  { value: 'funds', label: 'Big Investors', icon: 'account_balance', form: '13F', cov: 'funds',
    what: 'The stock list of big funds (Berkshire, Bridgewater and others) at the end of each quarter.',
    why: 'Shows which stocks the professionals are adding to or getting out of.',
    when: 'Must be reported within 45 days after the quarter ends, so it is a delayed snapshot.' },
  { value: 'stakes', label: '5% Stakes', icon: 'pie_chart', form: '13D / 13G', cov: 'stakes',
    what: 'Anyone who now owns 5% or more of a company.',
    why: '13D = activist: may push management for changes (often moves the price). 13G = passive: just a large holder.',
    when: '13D must be reported within 5 business days of crossing 5%. 13G (passive) can wait until 45 days after the quarter ends.' },
];

const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Text search matches the start of any word ("nami" finds "Namibox", not "dyNAMIcs").
const match = (q, ...fields) => {
  if (!q) return true;
  const re = new RegExp(`(^|[^a-z0-9])${esc(q)}`);
  return fields.some((f) => f && re.test(String(f).toLowerCase()));
};

function useSort(rows, initial, tips) {
  const [sort, setSort] = useState(initial);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const { key, dir } = sort;
    return [...rows].sort((a, b) => {
      const x = typeof key === 'function' ? key(a) : a[key];
      const y = typeof key === 'function' ? key(b) : b[key];
      if (x == null) return 1;
      if (y == null) return -1;
      return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'asc' ? 1 : -1);
    });
  }, [rows, sort]);
  const th = (label, key, cls = '') => (
    <th
      className={cx(TH, 'cursor-pointer hover:text-on-surface', cls)}
      onClick={() => setSort((s) => ({ key, dir: s?.key === key && s.dir === 'desc' ? 'asc' : 'desc' }))}
    >
      <HeadTip tip={tips?.[label]}>{label}</HeadTip>
      {sort?.key === key && <Icon name={sort.dir === 'desc' ? 'arrow_downward' : 'arrow_upward'} className="text-[12px] align-middle ml-0.5" />}
    </th>
  );
  return [sorted, th];
}

/** A ticker opens that stock inside Smart Money (same tab, or `tab` from the Overview); "Open X" at the top goes to the stock page. */
function TickerLink({ t, fallback, tab }) {
  const [params] = useSearchParams();
  if (!t) return <span className="text-outline">{fallback ?? '—'}</span>;
  const to = tab ?? params.get('tab') ?? 'insiders';
  return (
    <Link to={`/smart-money?tab=${to}&q=${encodeURIComponent(t)}`} onClick={(e) => { e.stopPropagation(); window.scrollTo({ top: 0, behavior: 'instant' }); }}
      title={`Show ${t} in Smart Money`} className="inline-flex items-center gap-2 font-bold text-on-surface hover:text-primary align-middle">
      <TickerLogo ticker={t} size={24} className="rounded-sm" />
      {t}
    </Link>
  );
}

function Empty({ text }) {
  return <div className="py-space-lg text-center font-data-mono-sm text-data-mono-sm text-outline">{text}</div>;
}

function Note({ children }) {
  return (
    <div className="flex items-start gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
      <Icon name="info" className="text-[15px] text-outline mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function SecLink({ url }) {
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" className="text-outline hover:text-primary" title="Open the original SEC filing">
      <Icon name="open_in_new" className="text-[14px]" />
    </a>
  ) : null;
}

/* ------------------------------------------------------------------ header */
function Coverage({ cov }) {
  if (!cov) return null;
  const items = TABS.filter((t) => t.cov).map((t) => [t, cov[t.cov]]);
  const latest = items.map(([, c]) => c?.last).filter(Boolean).sort().pop();
  const missing = items.some(([, c]) => !c);
  return (
    <span tabIndex={0} className="relative group inline-flex items-center gap-1 px-space-sm py-0.5 rounded bg-surface-container font-data-mono-sm text-data-mono-sm text-on-surface-variant cursor-help outline-none">
      <Icon name={missing ? 'warning' : 'verified'} className={`text-[14px] ${missing ? 'text-warn' : 'text-primary'}`} />
      SEC · updated {latest ?? '—'}
      <span className="pointer-events-none absolute left-0 top-full mt-1 z-30 hidden group-hover:block group-focus:block w-[26rem] p-space-sm rounded-lg bg-surface-container-highest shadow-lg font-body-sm text-body-sm text-on-surface">
        <span className="block font-semibold">Where this data comes from</span>
        <span className="block text-on-surface-variant">By law, insiders and big investors must report their trades to the SEC (the US market regulator). We read those public filings for you.</span>
        {items.map(([t, c]) => (
          <span key={t.value} className="mt-space-sm flex gap-space-xs">
            <Icon name={t.icon} className="text-[16px] text-primary mt-0.5" />
            <span className="flex-1">
              <span className="flex justify-between gap-space-sm"><span className="font-semibold">{t.label} <span className="font-normal text-outline">({t.form})</span></span>
                <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant whitespace-nowrap">{c ? `since ${c.first.slice(0, 4)} · ${c.last}` : 'not loaded'}</span></span>
              <span className="block text-on-surface-variant">{t.what}</span>
              <span className="flex items-start gap-1 mt-0.5 text-on-surface-variant"><Icon name="schedule" className="text-[14px] mt-0.5 text-outline" /><span>{t.when}</span></span>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ overview */
function OverviewTab({ d, open }) {
  const short = (d.coverage?.insiders?.days ?? 0) < 30;
  return (
    <div className="grid grid-cols-12 gap-gutter">
      {d.focus?.windows && <section className={cx(PANEL, 'col-span-12')}><FocusBars focus={d.focus} /></section>}
      <section className={cx(PANEL, 'col-span-12 xl:col-span-6')}>
        <div className="flex items-center justify-between mb-space-xs">
          <h2 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-1"><Icon name="group_add" className="text-secondary text-[18px]" />Cluster insider buying · 30 days</h2>
          <button type="button" onClick={() => open('insiders')} className="font-label-sm text-label-sm text-primary hover:underline">All insider trades →</button>
        </div>
        <Note>2 or more different officers / directors bought on the open market. Historically the strongest of these signals.{short && ' Insider data loaded so far is shorter than 30 days.'}</Note>
        {d.clusters.length ? (
          <table className="w-full mt-space-xs">
            <thead><tr><Th tips={TIPS.clusters}>Ticker</Th><Th tips={TIPS.clusters}>Company</Th><Th tips={TIPS.clusters} className="text-right">Insiders</Th><Th tips={TIPS.clusters} className="text-right">Bought</Th><Th tips={TIPS.clusters}>Last filed</Th></tr></thead>
            <tbody>
              {d.clusters.slice(0, 10).map((c) => (
                <tr key={c.ticker} className="hover:bg-surface-container">
                  <td className={TD}><TickerLink tab="insiders" t={c.ticker} /> {c.senior && <span className="ml-1 px-1 rounded bg-primary/20 text-primary text-[9px] font-bold" title="Includes CEO / CFO / President / Chair">EXEC</span>}</td>
                  <td className={cx(TD, 'max-w-[180px] truncate text-on-surface-variant')}>{c.company}</td>
                  <td className={cx(TD, 'text-right font-bold text-secondary')}>{c.insiders}</td>
                  <td className={cx(TD, 'text-right')}>{usd(c.value)}</td>
                  <td className={cx(TD, 'text-outline')}>{c.lastFiled}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty text="No cluster buying in the last 30 days." />}
      </section>

      <section className={cx(PANEL, 'col-span-12 xl:col-span-6')}>
        <div className="flex items-center justify-between mb-space-xs">
          <h2 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-1"><Icon name="paid" className="text-secondary text-[18px]" />Largest insider buys · 30 days</h2>
          <button type="button" onClick={() => open('insiders')} className="font-label-sm text-label-sm text-primary hover:underline">More →</button>
        </div>
        <Note>Officers and directors only, each trade counted once. “Since” = move from their buy price to the latest close.</Note>
        {d.topBuys.length ? (
          <table className="w-full mt-space-xs">
            <thead><tr><Th tips={TIPS.topBuys}>Ticker</Th><Th tips={TIPS.topBuys}>Insider</Th><Th tips={TIPS.topBuys} className="text-right">Value</Th><Th tips={TIPS.topBuys} className="text-right">Holding</Th><Th tips={TIPS.topBuys} className="text-right">Since</Th></tr></thead>
            <tbody>
              {d.topBuys.slice(0, 10).map((t) => (
                <tr key={t.key} className="hover:bg-surface-container">
                  <td className={TD}><TickerLink tab="insiders" t={t.ticker} fallback={t.company} /></td>
                  <td className={cx(TD, 'max-w-[200px] truncate')} title={`${t.insider} · ${t.role}`}>{t.insider} <span className="text-outline">· {t.role}</span></td>
                  <td className={cx(TD, 'text-right font-bold')}>{usd(t.value)}</td>
                  <td className={cx(TD, 'text-right text-secondary')}>{t.newPosition ? 'new' : pct(t.holdingChangePct, 0)}</td>
                  <td className={cx(TD, 'text-right', toneOf(t.sinceTradePct))}>{pct(t.sinceTradePct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty text="No officer / director buys in the last 30 days." />}
      </section>

      <section className={cx(PANEL, 'col-span-12')}>
        <div className="flex flex-wrap items-center justify-between gap-space-xs mb-space-xs">
          <h2 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-1"><Icon name="account_balance" className="text-primary text-[18px]" />Big investors · quarter ending {d.fundsQuarter ?? '—'}</h2>
          <button type="button" onClick={() => open('funds')} className="font-label-sm text-label-sm text-primary hover:underline">All funds and holdings →</button>
        </div>
        <Note>
          {d.fundsFiled} watched funds have filed this quarter{d.fundsPrevQuarter ? `, compared with ${d.fundsPrevQuarter}` : ''}. 13F shows holdings on the quarter-end date and is filed up to 45 days later, so treat it as slow context, not a timing signal.
        </Note>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter mt-space-xs">
          {[
            ['Most bought (funds adding − cutting)', d.mostBought, 'text-secondary'],
            ['Most sold', d.mostSold, 'text-error'],
            ['Most held', d.consensus, 'text-primary'],
          ].map(([title, list, tone]) => (
            <div key={title}>
              <div className={cx('font-label-sm text-label-sm uppercase tracking-wider mb-1', tone)}>{title}</div>
              {list.length ? list.slice(0, 8).map((s) => (
                <div key={s.key} className="flex items-center justify-between py-0.5 border-b border-surface-container font-data-mono-sm text-data-mono-sm">
                  <span className="truncate"><TickerLink tab="funds" t={s.ticker} fallback={s.company} /> <span className="text-outline">{s.company?.slice(0, 22)}</span></span>
                  <span className="shrink-0 text-on-surface-variant" title={`New: ${s.new.join(', ') || '—'}\nAdded: ${s.added.join(', ') || '—'}\nReduced: ${s.reduced.join(', ') || '—'}\nSold out: ${s.soldOut.join(', ') || '—'}`}>
                    {s.holders} held · <span className="text-secondary">+{s.new.length + s.added.length}</span> / <span className="text-error">−{s.reduced.length + s.soldOut.length}</span>
                  </span>
                </div>
              )) : <Empty text={d.fundsPrevQuarter ? 'None' : 'Needs a previous quarter to compare'} />}
            </div>
          ))}
        </div>
      </section>

      <section className={cx(PANEL, 'col-span-12 xl:col-span-7')}>
        <div className="flex items-center justify-between mb-space-xs">
          <h2 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-1"><Icon name="flag" className="text-tertiary text-[18px]" />New activist stakes (13D) · 30 days</h2>
          <button type="button" onClick={() => open('stakes')} className="font-label-sm text-label-sm text-primary hover:underline">All 5% stakes →</button>
        </div>
        {d.activists.length ? (
          <table className="w-full">
            <thead><tr><Th tips={TIPS.activists}>Filed</Th><Th tips={TIPS.activists}>Ticker</Th><Th tips={TIPS.activists}>Holder</Th><Th tips={TIPS.activists} className="text-right">% owned</Th><th className={TH} /></tr></thead>
            <tbody>
              {d.activists.slice(0, 8).map((s) => (
                <tr key={s.url} className="hover:bg-surface-container">
                  <td className={cx(TD, 'text-outline')}>{s.filed}</td>
                  <td className={TD}><TickerLink tab="stakes" t={s.ticker} fallback={s.company?.slice(0, 18)} /></td>
                  <td className={cx(TD, 'max-w-[260px] truncate')} title={s.holders.join(', ')}>{s.holders.join(', ')}</td>
                  <td className={cx(TD, 'text-right font-bold')}>{s.percent != null ? `${s.percent}%` : '—'}</td>
                  <td className={TD}><SecLink url={s.url} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty text="No new 13D filings in the last 30 days." />}
      </section>

      <section className={cx(PANEL, 'col-span-12 xl:col-span-5')}>
        <h2 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-1 mb-space-xs"><Icon name="menu_book" className="text-primary text-[18px]" />How to read this</h2>
        <ul className="space-y-1 font-body-sm text-body-sm text-on-surface-variant list-disc pl-space-md">
          <li><strong className="text-on-surface">Insider open-market buys</strong> (code P) are the most informative: insiders sell for many reasons but buy for one. Several insiders at once, CEOs / CFOs, and buys that grow their holding a lot count more.</li>
          <li><strong className="text-on-surface">Insider sales</strong> are mostly routine (taxes, diversification, pre-planned 10b5-1 sales) - a weak signal unless many insiders sell at once.</li>
          <li><strong className="text-on-surface">13F</strong> is a quarter-end snapshot filed up to 45 days late: the fund may already have changed its position.</li>
          <li><strong className="text-on-surface">13D</strong> = a 5%+ owner who may push for changes (activist). <strong className="text-on-surface">13G</strong> = passive 5%+ owner, often index funds.</li>
          <li>These are facts from filings, not forecasts. Use them with price trend, signals and your own judgement.</li>
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ insider trades */
const WINDOWS = [7, 30, 90, 180];
const MINS = [{ value: 0, label: 'Any $' }, { value: 100000, label: '≥ $100K' }, { value: 1000000, label: '≥ $1M' }];

/**
 * tk = the search box when it looks like a ticker. If the API knows that company, the tab shows ALL its trades
 * (every year loaded, old tickers included); otherwise it falls back to the recent all-market list filtered by the text.
 */
function InsidersTab({ q, tk, asOf }) {
  const general = useGetSmartMoneyInsidersQuery(undefined);
  const one = useGetSmartMoneyInsidersQuery(tk, { skip: !tk || IS_DEMO });
  if (tk && !IS_DEMO && one.isFetching) return <Loading text={`Loading every ${tk} insider trade on file…`} />;
  if (tk && one.data?.found) return <InsidersTable key={`c-${tk}`} d={one.data} q="" asOf={asOf} company />;
  return <QueryState query={general}>{(d) => <InsidersTable key="all" d={d} q={q} asOf={asOf} />}</QueryState>;
}

/** Searched one ticker: big logo + ticker + company name (name comes from the cached per-ticker insiders lookup). */
function TickerHead({ tk, company, children }) {
  const info = useGetSmartMoneyInsidersQuery(tk, { skip: !tk || IS_DEMO || !!company });
  const name = company ?? info.data?.company;
  return (
    <div className="flex flex-wrap items-center gap-space-sm mb-space-sm">
      <TickerLogo key={tk} ticker={tk} size={48} />
      <div className="flex flex-col leading-tight">
        <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
          {tk} {name && <span className="font-body-md text-body-md font-normal text-on-surface-variant">{name}</span>}
        </span>
        {children && <span className="font-data-mono-sm text-data-mono-sm text-outline">{children}</span>}
      </div>
    </div>
  );
}

function Loading({ text }) {
  return (
    <section className={cx(PANEL, 'flex flex-col gap-space-xs')}>
      <span className="font-data-mono-sm text-data-mono-sm text-outline">{text}</span>
      <div className="skeleton h-24 rounded bg-surface-container" />
    </section>
  );
}

const COMPANY_WINDOWS = [90, 365, 1095, 1825, 'all'];
const winLabel = (w) => (w === 'all' ? 'All years' : w >= 365 ? `${w / 365}y` : `${w}d`);
const bigUsd = (v) => (v >= 1e9 ? `$${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${v}`);

/** Company mode header: logo, name, old tickers, and one clickable card per year (buys vs sales). */
function CompanyHead({ d, year, setYear }) {
  return (
    <div className="mb-space-sm">
      <div className="flex flex-wrap items-center gap-space-sm mb-space-xs">
        <TickerLogo ticker={d.ticker} size={48} />
        <div className="flex flex-col leading-tight">
          <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
            {d.ticker} <span className="font-body-md text-body-md font-normal text-on-surface-variant">{d.company}</span>
          </span>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">
            Every Form 4 open-market trade on file · {d.first ?? '—'} → {d.last ?? '—'} · {num(d.counts.buys)} buys · {num(d.counts.sells)} sales
            {d.aliases?.length > 0 && <> · also filed as <strong className="text-on-surface-variant">{d.aliases.join(', ')}</strong></>}
          </span>
        </div>
      </div>
      {d.years.length > 0 && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          {d.years.map((y) => {
            const on = year === y.year;
            return (
              <button key={y.year} type="button" onClick={() => setYear(on ? null : y.year)} title={`Show only ${y.year}`}
                className={cx('shrink-0 min-w-[108px] text-left rounded px-space-xs py-1 border transition-colors font-data-mono-sm text-data-mono-sm',
                  on ? 'border-primary bg-surface-container-high' : 'border-transparent bg-surface-container hover:bg-surface-container-high')}>
                <div className={cx('font-bold', on ? 'text-primary' : 'text-on-surface')}>{y.year}</div>
                <div className={y.buys ? 'text-secondary' : 'text-outline'}>{y.buys} buy{y.buys === 1 ? '' : 's'}{y.buys ? ` · ${bigUsd(y.buyValue)}` : ''}</div>
                <div className={y.sells ? 'text-error' : 'text-outline'}>{y.sells} sale{y.sells === 1 ? '' : 's'}{y.sells ? ` · ${bigUsd(y.sellValue)}` : ''}</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InsidersTable({ d, q, asOf, company = false }) {
  const [side, setSide] = useState(company ? 'ALL' : 'BUY');
  const [days, setDaysRaw] = useState(company ? 'all' : 30);
  const [year, setYear] = useState(null);
  const [who, setWho] = useState('all');
  const [min, setMin] = useState(0);
  const [clusterOnly, setClusterOnly] = useState(false);
  const [pick, setPick] = useState(null);
  const setDays = (v) => { setYear(null); setDaysRaw(v); };
  const since = useMemo(() => {
    if (days === 'all') return '';
    const t = new Date(asOf ?? Date.now());
    t.setDate(t.getDate() - days);
    return t.toISOString().slice(0, 10);
  }, [days, asOf]);
  const base = useMemo(() => {
    let rows = d.trades.filter((t) => (year ? t.filed.startsWith(year) : t.filed >= since) && (side === 'ALL' || t.side === side) && t.value >= min);
    if (who === 'exec') rows = rows.filter((t) => t.roleKind === 'senior' || t.roleKind === 'insider');
    if (who === 'senior') rows = rows.filter((t) => t.roleKind === 'senior');
    rows = rows.filter((t) => match(q, t.ticker?.toLowerCase(), t.company?.toLowerCase(), t.insider?.toLowerCase()));
    if (clusterOnly) {
      const people = {};
      rows.filter((t) => t.side === 'BUY').forEach((t) => { (people[t.ticker] ??= new Set()).add(t.insider); });
      rows = rows.filter((t) => t.side === 'BUY' && people[t.ticker]?.size >= 2);
    }
    return rows;
  }, [d.trades, since, year, side, min, who, q, clusterOnly]);
  const filtered = useMemo(() => (pick ? base.filter((t) => t.ticker === pick) : base), [base, pick]);
  const [rows, th] = useSort(filtered, company ? { key: 'filed', dir: 'desc' } : { key: 'value', dir: 'desc' }, TIPS.insiders);
  const total = filtered.reduce((s, t) => s + (t.side === 'BUY' ? t.value : -t.value), 0);

  return (
    <section className={PANEL}>
      {company && <CompanyHead d={d} year={year} setYear={setYear} />}
      <div className="flex flex-wrap items-center gap-space-sm mb-space-sm">
        <Segmented options={[{ value: 'BUY', label: 'Buys' }, { value: 'SELL', label: 'Sales' }, { value: 'ALL', label: 'Both' }]} value={side} onChange={setSide} />
        <Segmented options={(company ? COMPANY_WINDOWS : WINDOWS).map((w) => ({ value: w, label: company ? winLabel(w) : `${w}d` }))} value={year ? null : days} onChange={setDays} />
        {year && <span className="px-space-xs py-0.5 rounded bg-primary/15 text-primary font-data-mono-sm text-data-mono-sm">Year {year}</span>}
        <Segmented options={[{ value: 'all', label: 'Everyone (+10% owners)' }, { value: 'exec', label: 'Officers & directors' }, { value: 'senior', label: 'CEO/CFO/Pres/Chair' }]} value={who} onChange={setWho} />
        <Segmented options={MINS} value={min} onChange={setMin} />
        <label className="flex items-center gap-1 font-label-sm text-label-sm text-on-surface-variant cursor-pointer">
          <input type="checkbox" checked={clusterOnly} onChange={(e) => setClusterOnly(e.target.checked)} className="accent-primary" /> 2+ insiders buying
        </label>
        {pick && (
          <button type="button" onClick={() => setPick(null)} className="flex items-center gap-1 pl-0.5 pr-space-xs py-0.5 rounded bg-primary/15 text-primary font-data-mono-sm text-data-mono-sm" title="Show all stocks again">
            <TickerLogo ticker={pick} size={16} />{pick}<Icon name="close" className="text-[14px]" />
          </button>
        )}
        <span className="ml-auto font-data-mono-sm text-data-mono-sm text-outline">{rows.length} trades · net {usd(total)}</span>
      </div>
      {!company && <InsiderBars trades={base} side={side} pick={pick} onPick={setPick} rangeLabel={`last ${days} days`} />}
      {!company && (
        <Note>
          This list holds the last {d.windowDays ?? 180} days of all companies. Type a ticker in the search box to see that company&apos;s full history (every year loaded).
        </Note>
      )}
      <Note>
        Open-market trades only (P = bought with own money, S = sold). Grants, option exercises and tax withholding are left out. Joint filers of one trade are merged.
        “Holding” = how much the trade grew (or cut) the insider’s position. “Since” = buy/sell price → latest close {asOf ? `(${asOf})` : ''}.
        {d.priceRejected > 0 && (
          <> <b className="font-semibold text-on-surface">{num(d.priceRejected)} trade{d.priceRejected === 1 ? '' : 's'} hidden</b> because the filed price was more than 5× away from that day’s market price (typos such as $203 for $0.203, or prices in a foreign currency).</>
        )}
      </Note>
      <div className="overflow-x-auto mt-space-xs max-h-[640px] overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-surface-container-low">
            <tr>
              {th('Filed', 'filed')}{th('Traded', 'traded')}{th('Ticker', 'ticker')}{th('Insider', 'insider')}{th('Role', 'role')}
              {th('Side', 'side')}{th('Shares', 'shares', 'text-right')}{th('Price', 'price', 'text-right')}{th('Value', 'value', 'text-right')}
              {th('Holding', 'holdingChangePct', 'text-right')}{th('Since', 'sinceTradePct', 'text-right')}<th className={TH} />
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 500).map((t) => (
              <tr key={t.key} className="hover:bg-surface-container border-b border-surface-container/60">
                <td className={cx(TD, 'text-outline')} title={daysAgo(t.filed, asOf)}>{t.filed}</td>
                <td className={cx(TD, 'text-outline')}>{t.traded}</td>
                <td className={TD}>
                  <TickerLink t={t.ticker} fallback={t.company?.slice(0, 16)} />
                  {t.filedAs && <span className="ml-1 px-1 rounded bg-surface-container text-[10px] text-outline" title={`Filed under the company's old ticker ${t.filedAs}`}>as {t.filedAs}</span>}
                </td>
                <td className={cx(TD, 'max-w-[220px] truncate')} title={t.insider}>{t.insider}</td>
                <td className={cx(TD, 'max-w-[160px] truncate text-on-surface-variant')} title={t.role}>
                  {t.roleKind === 'senior' && <span className="mr-1 px-1 rounded bg-primary/20 text-primary text-[9px] font-bold">EXEC</span>}{t.role}
                </td>
                <td className={cx(TD, 'font-bold', t.side === 'BUY' ? 'text-secondary' : 'text-error')}>{t.side}</td>
                <td className={cx(TD, 'text-right')}>{num(t.shares)}</td>
                <td className={cx(TD, 'text-right')}>{price(t.price)}</td>
                <td className={cx(TD, 'text-right font-bold')}>{usd(t.value)}</td>
                <td className={cx(TD, 'text-right', t.side === 'BUY' ? 'text-secondary' : 'text-error')}>
                  {t.newPosition ? 'new' : t.holdingChangePct == null ? '—' : `${t.side === 'BUY' ? '+' : '−'}${t.holdingChangePct.toFixed(0)}%`}
                </td>
                <td className={cx(TD, 'text-right', toneOf(t.sinceTradePct))}>{pct(t.sinceTradePct)}</td>
                <td className={TD}><SecLink url={t.url} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty text="No trades match these filters." />}
        {rows.length > 500 && <Empty text={`Showing the first 500 of ${rows.length}. ${company ? 'Pick a year above or narrow the filters.' : 'Narrow the filters or search a ticker.'}`} />}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 13F */
function FundsTab({ q, tk }) {
  const [quarter, setQuarter] = useState(null);
  const query = useGetSmartMoneyFundsQuery(quarter);
  return <QueryState query={query}>{(d) => <FundsView d={d} q={q} tk={tk} quarter={quarter} setQuarter={setQuarter} />}</QueryState>;
}

/** The quarter bar chart; for a searched ticker it shows that stock (falls back to all stocks if no fund ever held it). */
function QuarterChart({ tk, quarter, onSelect }) {
  const one = useGetSmartMoneyFundHistoryQuery(tk, { skip: !tk || IS_DEMO });
  const all = useGetSmartMoneyFundHistoryQuery('', { skip: IS_DEMO });
  const held = one.data?.quarters?.some((x) => x.holders || x.new || x.soldOut);
  const h = tk && held ? one.data : all.data;
  if (IS_DEMO) return null;
  if (!h || (tk && one.isFetching)) return <div className="skeleton h-[250px] rounded bg-surface-container" />;
  // searched a ticker no watched fund ever held: say so, never fall back to the all-stocks chart
  if (tk && one.data && !held) {
    const qs = one.data.quarters ?? [];
    return (
      <div className="flex items-center gap-space-sm rounded bg-surface-container px-space-sm py-space-sm">
        <TickerLogo ticker={tk} size={32} />
        <div className="flex flex-col leading-tight">
          <span className="font-label-md text-label-md font-semibold text-on-surface">{tk} · watched funds buying vs selling, each quarter</span>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">
            No watched fund has held {tk} in any quarter loaded{qs.length ? ` (${qs[0].quarter} → ${qs[qs.length - 1].quarter})` : ''}, so there is nothing to chart.
          </span>
        </div>
      </div>
    );
  }
  return <QuarterBars data={h} selected={quarter} onSelect={onSelect} ticker={tk && held ? tk : null} />;
}

function FundsView({ d, q, tk, setQuarter }) {
  const [view, setView] = useState('stocks');
  const [fund, setFund] = useState(null);
  if (!d.quarter) return <section className={PANEL}><Empty text="No 13F holdings loaded yet." /></section>;
  return (
    <div className="flex flex-col gap-space-sm">
      <section className={PANEL}>
        <QuarterChart tk={tk} quarter={d.quarter} onSelect={(v) => { setQuarter(v); setFund(null); }} />
        {IS_DEMO && (
          <div className="flex flex-wrap items-center gap-space-sm">
            <span className="font-label-sm text-label-sm text-outline uppercase">Quarter end</span>
            <Segmented options={d.quarters.map((x) => ({ value: x.quarter, label: `${x.quarter} (${x.funds})` }))} value={d.quarter} onChange={(v) => { setQuarter(v); setFund(null); }} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-space-sm mt-space-sm">
          <Segmented options={[{ value: 'stocks', label: 'By stock' }, { value: 'funds', label: 'By fund' }]} value={view} onChange={setView} />
        </div>
        <div className="mt-space-xs"><Note>{d.rules} {d.prevQuarter ? `Compared with ${d.prevQuarter}.` : 'No earlier quarter loaded, so changes cannot be shown.'} Bars count positions (one per fund and stock), not dollars: dollar values in older 13F filings are not consistent.</Note></div>
      </section>
      {view === 'stocks' ? <FundStocks d={d} q={q} tk={tk} onFund={(cik) => { setFund(cik); setView('funds'); }} /> : <FundList d={d} q={q} fund={fund} setFund={setFund} />}
    </div>
  );
}

/** Searched a ticker on the 13F tab: every watched fund holding it at the selected quarter (and who sold out). */
function FundHolders({ ticker, quarter, onFund }) {
  const query = useGetSmartMoneyHoldersQuery({ ticker, quarter }, { skip: IS_DEMO });
  const [rows, th] = useSort(query.data?.rows ?? [], null, TIPS.holders);
  if (IS_DEMO) return null;
  if (!query.data) return <div className="skeleton h-40 rounded bg-surface-container mb-space-sm" />;
  const h = query.data;
  const since = (r) => (!r.heldSince ? '—' : r.heldSince === h.firstQuarter ? `≤ ${r.heldSince}` : r.heldSince);
  return (
    <div className="mb-space-md">
      <div className="flex flex-wrap items-baseline justify-between gap-space-sm mb-1">
        <span className="font-label-md text-label-md font-semibold text-on-surface">
          All watched funds holding {h.ticker} · quarter end {h.quarter}
        </span>
        <span className="font-data-mono-sm text-data-mono-sm text-outline">
          {h.funds} funds · {num(h.shares)} shares · {usd(h.value)}{h.prevQuarter ? ` · change vs ${h.prevQuarter}` : ''}
        </span>
      </div>
      <div className="overflow-x-auto rounded border border-surface-container">
        <table className="w-full">
          <thead className="bg-surface-container">
            <tr>
              <Th tips={TIPS.holders}>#</Th>{th('Fund', 'fund')}{th('Action', 'action')}{th('Shares', 'shares', 'text-right')}
              {th('Change', 'sharesChangePct', 'text-right')}{th('Value', 'value', 'text-right')}
              {th('% of fund', 'weightPct', 'text-right')}{th('Rank in fund', 'rank', 'text-right')}
              {th('Holding since', 'quartersHeld', 'text-right')}{th('Filed', 'filed', 'text-right')}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.cik} className={cx('border-b border-surface-container/60 hover:bg-surface-container', r.shares <= 0 && 'opacity-60')}>
                <td className={cx(TD, 'text-outline')}>{i + 1}</td>
                <td className={TD}>
                  <button type="button" onClick={() => onFund(r.cik)} className="font-semibold text-on-surface hover:text-primary hover:underline" title="Open this fund's full portfolio">{r.fund}</button>
                </td>
                <td className={TD}><span className={cx('px-1 rounded text-[10px] font-bold', ACTION_CHIP[r.action])}>{r.action}</span></td>
                <td className={cx(TD, 'text-right font-bold')}>{r.shares > 0 ? num(r.shares) : '0'}</td>
                <td className={cx(TD, 'text-right', toneOf(r.sharesChange))} title={r.prevShares != null ? `Last quarter: ${num(r.prevShares)} shares` : ''}>
                  {r.action === 'NEW' ? 'new' : r.sharesChangePct == null ? '—' : `${r.sharesChange > 0 ? '+' : ''}${num(r.sharesChange)} (${change(r.sharesChangePct)})`}
                </td>
                <td className={cx(TD, 'text-right')}>{usd(r.value)}</td>
                <td className={cx(TD, 'text-right', r.weightPct >= 5 && 'font-bold text-primary')} title={r.weightPct >= 5 ? 'High conviction: 5%+ of the fund' : ''}>
                  {r.shares > 0 ? `${r.weightPct.toFixed(2)}%` : '—'}
                </td>
                <td className={cx(TD, 'text-right text-on-surface-variant')}>{r.rank ? `#${r.rank} of ${r.positions}` : '—'}</td>
                <td className={cx(TD, 'text-right text-on-surface-variant')} title={r.quartersHeld ? `${r.quartersHeld} quarters in a row` : ''}>
                  {since(r)}{r.quartersHeld ? <span className="text-outline"> · {r.quartersHeld}q</span> : ''}
                </td>
                <td className={cx(TD, 'text-right text-outline')}>{r.filed}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty text={`No watched fund held ${h.ticker} at ${h.quarter}.`} />}
      </div>
      <div className="font-data-mono-sm text-[10px] text-outline mt-1">
        Faded rows sold out this quarter. % of fund in bold = 5%+ (high conviction). “≤” = held since before the first quarter loaded. Click a fund for its whole portfolio.
      </div>
    </div>
  );
}

function FundStocks({ d, q, tk, onFund }) {
  const [only, setOnly] = useState('all');
  const filtered = useMemo(() => d.stocks.filter((s) => {
    if (!match(q, s.ticker?.toLowerCase(), s.company?.toLowerCase(), ...s.new, ...s.added, ...s.reduced, ...s.soldOut)) return false;
    if (only === 'bought') return s.netBuyers > 0;
    if (only === 'sold') return s.netBuyers < 0;
    if (only === 'new') return s.new.length > 0;
    return true;
  }), [d.stocks, q, only]);
  const [rows, th] = useSort(filtered, { key: 'holders', dir: 'desc' }, TIPS.stocks);
  const [open, setOpen] = useState(null);
  const qq = (q ?? '').toLowerCase();
  // searched a ticker: big logo + name, like the stock page
  const hit = qq ? d.stocks.find((x) => x.ticker?.toLowerCase() === qq) : null;
  // a ticker none of the watched funds hold (and no fund name matches either): header + pointer, no empty tables
  if (tk && !hit && !rows.length) {
    return (
      <section className={PANEL}>
        <TickerHead tk={tk}>No watched fund held {tk} at quarter end {d.quarter}.</TickerHead>
        <div className="flex flex-wrap items-center gap-space-sm rounded bg-surface-container px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface-variant">
          <Icon name="info" className="text-[16px] text-outline" />
          This tab follows a fixed list of big funds (13F). Smaller companies are often owned mainly by founders and private investors.
          <Link to={`/smart-money?tab=stakes&q=${tk}`} className="font-semibold text-primary hover:underline">See who owns 5%+ of {tk} →</Link>
        </div>
      </section>
    );
  }
  return (
    <section className={PANEL}>
      {tk && (
        <TickerHead tk={tk} company={hit?.company}>
          {hit ? (
            <>
              Quarter {d.quarter}{d.prevQuarter ? ` vs ${d.prevQuarter}` : ''} · held by {hit.holders} watched funds · {usd(hit.value)} ·{' '}
              <span className={toneOf(hit.netBuyers)}>net {hit.netBuyers > 0 ? '+' : ''}{hit.netBuyers} funds buying</span> · pick another quarter above to go back in time
            </>
          ) : `No watched fund held ${tk} at quarter end ${d.quarter}. The 13F tab follows a fixed list of big funds; see 5% Stakes for the company's large owners.`}
        </TickerHead>
      )}
      {tk && <FundHolders ticker={tk} quarter={d.quarter} onFund={onFund} />}
      <div className="flex flex-wrap items-center gap-space-sm mb-space-xs">
        <Segmented options={[{ value: 'all', label: 'All' }, { value: 'bought', label: 'Net bought' }, { value: 'sold', label: 'Net sold' }, { value: 'new', label: 'New positions' }]} value={only} onChange={setOnly} />
        <span className="ml-auto font-data-mono-sm text-data-mono-sm text-outline">{rows.length} stocks · click a row for fund names</span>
      </div>
      <div className="overflow-x-auto max-h-[640px] overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-surface-container-low">
            <tr>
              {th('Ticker', 'ticker')}<Th tips={TIPS.stocks}>Company</Th>{th('Funds holding', 'holders', 'text-right')}
              {th('New', (s) => s.new.length, 'text-right')}{th('Added', (s) => s.added.length, 'text-right')}
              {th('Reduced', (s) => s.reduced.length, 'text-right')}{th('Sold out', (s) => s.soldOut.length, 'text-right')}
              {th('Net', 'netBuyers', 'text-right')}{th('Value held', 'value', 'text-right')}{th('$ change', 'valueChange', 'text-right')}
              {th('Max weight', 'topWeightPct', 'text-right')}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 400).map((s) => (
              [
                <tr key={s.key} onClick={() => setOpen(open === s.key ? null : s.key)} className="hover:bg-surface-container cursor-pointer border-b border-surface-container/60">
                  <td className={TD}><TickerLink t={s.ticker} fallback="—" /></td>
                  <td className={cx(TD, 'max-w-[220px] truncate text-on-surface-variant')}>{s.company}</td>
                  <td className={cx(TD, 'text-right font-bold')}>{s.holders}</td>
                  <td className={cx(TD, 'text-right text-secondary')}>{s.new.length || ''}</td>
                  <td className={cx(TD, 'text-right text-secondary')}>{s.added.length || ''}</td>
                  <td className={cx(TD, 'text-right text-error')}>{s.reduced.length || ''}</td>
                  <td className={cx(TD, 'text-right text-error')}>{s.soldOut.length || ''}</td>
                  <td className={cx(TD, 'text-right font-bold', toneOf(s.netBuyers))}>{s.netBuyers > 0 ? `+${s.netBuyers}` : s.netBuyers}</td>
                  <td className={cx(TD, 'text-right')}>{usd(s.value)}</td>
                  <td className={cx(TD, 'text-right', toneOf(s.valueChange))}>{usd(s.valueChange)}</td>
                  <td className={cx(TD, 'text-right')} title="Largest share of one watched fund's portfolio">{s.topWeightPct ? `${s.topWeightPct.toFixed(1)}%` : '—'}</td>
                </tr>,
                open === s.key && (
                  <tr key={`${s.key}-x`} className="bg-surface-container-lowest">
                    <td colSpan={11} className="px-space-md py-space-xs font-body-sm text-body-sm">
                      {[['New', s.new, 'text-secondary'], ['Added', s.added, 'text-secondary'], ['Reduced', s.reduced, 'text-error'], ['Sold out', s.soldOut, 'text-error']].map(([l, xs, tone]) => xs.length > 0 && (
                        <div key={l}><span className={cx('font-bold', tone)}>{l}:</span> {xs.join(', ')}</div>
                      ))}
                      {!s.new.length && !s.added.length && !s.reduced.length && !s.soldOut.length && <span className="text-outline">No changes this quarter by the watched funds.</span>}
                    </td>
                  </tr>
                ),
              ]
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty text={qq ? `No 13F holdings match “${q}”.` : 'No stocks.'} />}
      </div>
    </section>
  );
}

function FundList({ d, q, fund, setFund }) {
  const funds = d.funds.filter((f) => match(q, f.fund.toLowerCase(), ...f.top.map((t) => t.ticker?.toLowerCase())));
  return (
    <div className="grid grid-cols-12 gap-gutter">
      <section className={cx(PANEL, 'col-span-12 xl:col-span-5 max-h-[720px] overflow-y-auto')}>
        {funds.map((f) => (
          <button key={f.cik} type="button" onClick={() => setFund(f.cik)}
            className={cx('w-full text-left p-space-xs rounded mb-1 border', fund === f.cik ? 'border-primary bg-surface-container' : 'border-transparent hover:bg-surface-container')}>
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface font-semibold">{f.fund}</span>
              <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{usd(f.totalValue)} · {f.positions} pos.</span>
            </div>
            <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm mt-0.5">
              <span className="text-outline truncate">{f.top.map((t) => `${t.ticker} ${t.weightPct.toFixed(0)}%`).join(' · ')}</span>
              <span className="shrink-0 ml-space-xs">
                {f.hasPrev ? (<><span className="text-secondary">{f.new} new · {f.added} add</span> · <span className="text-error">{f.reduced} cut · {f.soldOut} out</span></>) : <span className="text-outline">no prior quarter</span>}
              </span>
            </div>
            <div className="font-data-mono-sm text-[10px] text-outline">filed {f.filed}</div>
          </button>
        ))}
        {!funds.length && <Empty text="No fund matches the search." />}
      </section>
      <section className={cx(PANEL, 'col-span-12 xl:col-span-7')}>
        {fund ? <FundDetail cik={fund} quarter={d.quarter} /> : <Empty text="Pick a fund on the left to see every holding and what changed." />}
      </section>
    </div>
  );
}

function FundDetail({ cik, quarter }) {
  const query = useGetSmartMoneyFundQuery({ cik, quarter });
  const [only, setOnly] = useState('all');
  return (
    <QueryState query={query}>
      {(f) => {
        const list = f.holdings.filter((h) => only === 'all' || (only === 'changes' ? !['HELD', 'n/a'].includes(h.action) : h.action === only));
        return (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-space-xs mb-space-xs">
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">{f.fund}</h3>
                <div className="font-data-mono-sm text-data-mono-sm text-outline">Quarter {f.quarter} · filed {f.filed} · {usd(f.totalValue)}{f.prevQuarter ? ` · vs ${f.prevQuarter}` : ' · no earlier quarter loaded'}</div>
              </div>
              <Segmented options={[{ value: 'all', label: 'All' }, { value: 'changes', label: 'Changes' }, { value: 'NEW', label: 'New' }, { value: 'SOLD OUT', label: 'Sold out' }]} value={only} onChange={setOnly} />
            </div>
            <div className="max-h-[600px] overflow-y-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-surface-container-low"><tr><Th tips={TIPS.fund}>Ticker</Th><Th tips={TIPS.fund}>Company</Th><Th tips={TIPS.fund} className="text-right">Weight</Th><Th tips={TIPS.fund} className="text-right">Value</Th><Th tips={TIPS.fund} className="text-right">Shares</Th><Th tips={TIPS.fund}>Change</Th><Th tips={TIPS.fund} className="text-right">Shares Δ</Th></tr></thead>
                <tbody>
                  {list.map((h) => (
                    <tr key={h.key} className="hover:bg-surface-container border-b border-surface-container/60">
                      <td className={TD}><TickerLink t={h.ticker} fallback="—" /></td>
                      <td className={cx(TD, 'max-w-[200px] truncate text-on-surface-variant')}>{h.company}</td>
                      <td className={cx(TD, 'text-right')}>{h.weightPct ? `${h.weightPct.toFixed(2)}%` : '—'}</td>
                      <td className={cx(TD, 'text-right')}>{usd(h.value)}</td>
                      <td className={cx(TD, 'text-right')}>{num(h.shares)}</td>
                      <td className={TD}><span className={cx('px-1.5 py-0.5 rounded text-[10px] font-bold', ACTION_CHIP[h.action])}>{h.action}</span></td>
                      <td className={cx(TD, 'text-right', toneOf(h.sharesChangePct))}>{h.action === 'NEW' ? 'new' : change(h.sharesChangePct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!list.length && <Empty text="Nothing in this filter." />}
            </div>
          </div>
        );
      }}
    </QueryState>
  );
}

/* ------------------------------------------------------------------ 13D / 13G */
function StakesTab({ q, tk }) {
  const general = useGetSmartMoneyStakesQuery(undefined);
  const one = useGetSmartMoneyStakesQuery(tk, { skip: !tk || IS_DEMO });
  if (tk && !IS_DEMO && one.isFetching) return <Loading text={`Loading every ${tk} 5% filing on file…`} />;
  if (tk && one.data?.stakes?.length) return <StakesTable key={`c-${tk}`} d={one.data} q="" company />;
  return <QueryState query={general}>{(d) => <StakesTable key="all" d={d} q={q} />}</QueryState>;
}

function StakesTable({ d, q, company = false }) {
  const [kind, setKind] = useState(company ? 'ALL' : 'ACTIVIST');
  const [amend, setAmend] = useState(false);
  const filtered = useMemo(() => d.stakes.filter((s) => (kind === 'ALL' || s.kind === kind) && (amend || !s.amendment)
    && match(q, s.ticker?.toLowerCase(), s.company?.toLowerCase(), ...s.holders.map((h) => h.toLowerCase()))), [d.stakes, kind, amend, q]);
  const [rows, th] = useSort(filtered, { key: 'filed', dir: 'desc' }, TIPS.stakes);
  const first = d.stakes[0];
  const activists = d.stakes.filter((s) => s.kind === 'ACTIVIST').length;
  return (
    <section className={PANEL}>
      {company && first && (
        <TickerHead tk={first.ticker} company={first.company}>
          {d.stakes.length} filings of 5%+ ownership · {activists} activist (13D) · {d.stakes.length - activists} passive (13G) · latest {first.filed}
        </TickerHead>
      )}
      <div className="flex flex-wrap items-center gap-space-sm mb-space-xs">
        <Segmented options={[{ value: 'ACTIVIST', label: 'Activist (13D)' }, { value: 'PASSIVE', label: 'Passive (13G)' }, { value: 'ALL', label: 'Both' }]} value={kind} onChange={setKind} />
        <label className="flex items-center gap-1 font-label-sm text-label-sm text-on-surface-variant cursor-pointer">
          <input type="checkbox" checked={amend} onChange={(e) => setAmend(e.target.checked)} className="accent-primary" /> include amendments (/A)
        </label>
        <span className="ml-auto font-data-mono-sm text-data-mono-sm text-outline">{rows.length} filings</span>
      </div>
      <Note>Someone reported owning 5% or more of a company. 13D = may push for changes (activist), 13G = passive. Full share and percent details exist only for filings from Dec 2024.</Note>
      <div className="overflow-x-auto max-h-[640px] overflow-y-auto mt-space-xs">
        <table className="w-full">
          <thead className="sticky top-0 bg-surface-container-low">
            <tr>{th('Filed', 'filed')}{th('Event', 'eventDate')}{th('Ticker', 'ticker')}<Th tips={TIPS.stakes}>Company</Th><Th tips={TIPS.stakes}>Holder(s)</Th>{th('Form', 'form')}{th('% owned', 'percent', 'text-right')}{th('Shares', 'shares', 'text-right')}<th className={TH} /></tr>
          </thead>
          <tbody>
            {rows.slice(0, 500).map((s) => (
              <tr key={s.url} className="hover:bg-surface-container border-b border-surface-container/60">
                <td className={cx(TD, 'text-outline')}>{s.filed}</td>
                <td className={cx(TD, 'text-outline')}>{s.eventDate}</td>
                <td className={TD}>
                  <TickerLink t={s.ticker} fallback="—" />
                  {s.filedAs && <span className="ml-1 px-1 rounded bg-surface-container text-[10px] text-outline" title={`Filed under the company's old ticker ${s.filedAs}`}>as {s.filedAs}</span>}
                </td>
                <td className={cx(TD, 'max-w-[200px] truncate text-on-surface-variant')}>{s.company}</td>
                <td className={cx(TD, 'max-w-[260px] truncate')} title={s.holders.join(', ')}>{s.holders.join(', ')}</td>
                <td className={cx(TD, s.kind === 'ACTIVIST' ? 'text-tertiary font-bold' : 'text-on-surface-variant')}>{s.form.replace('SCHEDULE ', '')}</td>
                <td className={cx(TD, 'text-right font-bold')}>{s.percent != null ? `${s.percent}%` : '—'}</td>
                <td className={cx(TD, 'text-right')}>{num(s.shares)}</td>
                <td className={TD}><SecLink url={s.url} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty text="No filings match." />}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ page */
export default function SmartMoneyPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'overview';
  const q = (params.get('q') ?? '').trim();
  const overview = useGetSmartMoneyOverviewQuery();
  // the search box as a ticker (debounced so typing M-E-T-A does not fetch four companies)
  const [tk, setTk] = useState('');
  useEffect(() => {
    const v = /^[A-Za-z][A-Za-z0-9.-]{0,5}$/.test(q) ? q.toUpperCase() : '';
    const id = setTimeout(() => setTk(v), 350);
    return () => clearTimeout(id);
  }, [q]);
  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const ql = q.toLowerCase();
  return (
    <div className="flex flex-col gap-space-sm">
      <header className="bg-surface-container-low rounded-lg px-space-md py-space-sm">
        <div className="flex flex-wrap items-center gap-x-space-md gap-y-space-xs">
          <div className="flex items-center gap-space-sm">
            <h1 className="font-headline-md text-headline-md text-on-surface font-semibold flex items-center gap-space-xs"><Icon name="groups" className="text-primary" />Smart Money</h1>
            <Coverage cov={overview.data?.coverage} />
          </div>
          <div className="flex items-center gap-1" role="tablist">
            {TABS.map((t) => (
              <span key={t.value} className="relative group">
                <button type="button" role="tab" aria-selected={tab === t.value} onClick={() => set({ tab: t.value === 'overview' ? '' : t.value })}
                  className={`px-space-md py-1.5 rounded font-label-md text-label-md ${tab === t.value ? 'font-semibold bg-surface-container-high text-primary' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'}`}>
                  {t.label}
                </button>
                <span className="pointer-events-none absolute left-0 top-full mt-1 z-30 hidden group-hover:block w-80 p-space-sm rounded-lg bg-surface-container-highest shadow-lg font-body-sm text-body-sm text-on-surface">
                  <span className="flex items-center gap-1 font-semibold"><Icon name={t.icon} className="text-[16px] text-primary" />{t.label}{t.form && <span className="font-normal text-outline">· SEC {t.form}</span>}</span>
                  <span className="block mt-0.5">{t.what}</span>
                  <span className="block mt-space-xs text-on-surface-variant"><b className="font-semibold text-on-surface">Why it matters: </b>{t.why}</span>
                  {t.when && <span className="block mt-space-xs text-on-surface-variant"><b className="font-semibold text-on-surface">How fresh: </b>{t.when}</span>}
                </span>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-space-xs ml-auto">
            <div className="flex items-center gap-1.5 bg-surface-container-lowest border border-outline-variant rounded-md px-space-sm py-1.5 w-64 shadow-inner transition-colors hover:border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25">
              <Icon name="search" className="text-[18px] text-on-surface-variant" />
              <input value={q} onChange={(e) => set({ q: e.target.value })} placeholder="Ticker, company, insider or fund…"
                className="bg-transparent outline-none flex-1 font-data-mono-sm text-data-mono-sm text-on-surface placeholder:text-outline" />
              {q && <button type="button" onClick={() => set({ q: '' })} className="text-outline hover:text-on-surface"><Icon name="close" className="text-[14px]" /></button>}
            </div>
            {/^[A-Za-z.]{1,6}$/.test(q) && (
              <Link to={`/stock/${q.toUpperCase()}`} className="flex items-center gap-1.5 pl-1 pr-space-sm py-1 rounded bg-primary-container text-surface-container-lowest font-label-md text-label-md font-semibold hover:brightness-110">
                <span className="bg-white rounded p-0.5 flex"><TickerLogo key={q.toUpperCase()} ticker={q.toUpperCase()} size={22} /></span>Open {q.toUpperCase()}
              </Link>
            )}
          </div>
        </div>
      </header>
      {tab === 'overview' && (
        <QueryState query={overview}>{(d) => <OverviewTab d={d} open={(t) => set({ tab: t })} />}</QueryState>
      )}
      {tab === 'insiders' && <InsidersTab q={ql} tk={tk} asOf={overview.data?.asOf} />}
      {tab === 'funds' && <FundsTab q={ql} tk={tk} />}
      {tab === 'stakes' && <StakesTab q={ql} tk={tk} />}
    </div>
  );
}
