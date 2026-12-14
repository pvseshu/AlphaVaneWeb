import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import TickerLogo from '../../components/common/TickerLogo';
import { useGetQuoteQuery } from '../../services/api';
import { cx } from '../../utils/cx';
import { ratingChip } from '../../utils/tones';
import { hourOf, moveTone } from './earningsUtil';

/**
 * Search matches that are not companies (earnings/search -> notCompanies): VOO, GLD, warrants... They never report
 * earnings, so instead of an empty search say what they are and why, link to their stock page, and for a warrant /
 * preferred offer the company's own ticker (onRoot).
 */
export function NotCompanies({ items, onRoot, onDividends, className }) {
  if (!items?.length) return null;
  return (
    <div className={className}>
      {items.map((n) => (
        <div key={n.ticker} className="flex items-center gap-space-sm px-space-md py-2">
          <TickerLogo ticker={n.ticker} size={32} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{n.ticker}</span>
              <span className="px-1.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-[10px] font-bold uppercase tracking-wider">{n.kind}</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant truncate">{n.name}</span>
            </div>
            <div className="flex items-center gap-1 font-label-sm text-label-sm text-outline min-w-0">
              <Icon name="info" className="text-[14px] leading-none shrink-0" /><span className="truncate">{n.why}</span>
              {n.root && onRoot && (
                <button type="button" onClick={() => onRoot(n.root)} className="text-primary hover:underline">See {n.root}'s report →</button>
              )}
            </div>
          </div>
          {onDividends && !n.root && (
            <button type="button" onClick={() => onDividends(n)} className="shrink-0 inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-secondary/40 text-secondary hover:bg-secondary/10 font-label-md text-label-md">
              <Icon name="payments" className="text-[16px] leading-none" />Dividends
            </button>
          )}
          <Link to={`/stock/${encodeURIComponent(n.ticker)}`} className="shrink-0 font-label-md text-label-md text-primary hover:underline">Open {n.ticker} →</Link>
        </div>
      ))}
    </div>
  );
}

/** BMO / AMC / DAY / TBA chip. */
export function HourChip({ hour, className }) {
  const h = hourOf(hour);
  return (
    <span
      title={h.title}
      className={cx('inline-flex items-center gap-0.5 px-1.5 h-5 rounded-full ring-1 font-data-mono-sm text-[10px] font-bold leading-none', h.tone, className)}
    >
      <Icon name={h.icon} className="text-[12px] leading-none" />
      {h.short}
    </span>
  );
}

/** Our own signal rating; HOLD is left out to keep the rows calm. */
export function RatingChip({ rating, always = false }) {
  if (!rating || (rating === 'HOLD' && !always)) return null;
  return (
    <span className={cx('px-1.5 h-5 inline-flex items-center rounded font-data-mono-sm text-[10px] font-bold leading-none whitespace-nowrap', ratingChip(rating))}>
      {rating}
    </span>
  );
}

const FLAT = 1; // moves smaller than 1% are noise: shown grey, not red/green

/**
 * A stock price move: "▲ 2.9%" (green) / "▼ 7.3%" (red) / "▲ 0.3%" grey when under 1% (basically flat).
 * `span` = "Sep 10, 2026 $902.38 → Sep 24, 2026 $896.48", shown on hover.
 */
export function Move({ value, span, strong = false, className }) {
  if (value == null) return <span className={cx('text-outline', className)}>—</span>;
  const flat = Math.abs(value) < FLAT;
  const tone = flat ? 'text-on-surface-variant' : value > 0 ? 'text-secondary' : 'text-error';
  const words = flat ? 'flat' : value > 0 ? 'up' : 'down';
  return (
    <span
      className={cx('whitespace-nowrap', tone, strong && !flat && 'font-semibold', className)}
      title={`${words} ${Math.abs(value).toFixed(1)}%${span ? `\n${span}` : ''}`}
    >
      <span className="text-[0.8em] mr-0.5">{value >= 0 ? '▲' : '▼'}</span>
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

/** "±6.3%" with "4.6× a normal day" under it. */
export function AvgMove({ item, align = 'right' }) {
  const tip = item.pastMoves?.length
    ? `Stock move on past report days:\n${item.pastMoves
        .map((m) => `${m.date}: ${m.move}${m.result ? `  (EPS ${m.epsReported} vs ${m.epsEstimate}, ${m.result})` : ''}`)
        .join('\n')}\nA normal day: ${item.normalMove}${item.graded ? `\n${item.beatText} EPS estimates` : ''}`
    : 'No past report in the data yet';
  return (
    <div className={cx('leading-tight', align === 'right' ? 'text-right' : 'text-left')} title={tip}>
      <div className={cx('font-data-mono-md text-data-mono-md font-semibold', moveTone(item.moveVsNormal))}>{item.avgMove}</div>
      <div className="font-label-sm text-[11px] text-outline whitespace-nowrap">
        {item.moveVsNormal != null ? `${item.moveVsNormal}× normal day` : 'no history'}
      </div>
    </div>
  );
}

/** Heading of a main section in the earnings side panel: coloured, with an icon and an accent bar. */
export function SectionTitle({ icon, tone = 'text-primary', children, right }) {
  return (
    <div className="flex items-end justify-between gap-2 mb-1.5 pb-1 border-b border-outline-variant/30">
      <span className={cx('inline-flex items-center gap-1.5 font-label-md text-[13px] font-semibold uppercase tracking-wider', tone)}>
        <span className="w-1 h-4 rounded-full bg-current" />
        <Icon name={icon} className="text-[18px] leading-none" />
        {children}
      </span>
      {right}
    </div>
  );
}

/**
 * Current price for the side-panel headers: near-live from Yahoo (re-asked every minute while the panel is open),
 * else the last daily close. "Live" only when the quote is under 20 minutes old; otherwise the close it is from.
 */
export function PriceTag({ ticker, className }) {
  const { data } = useGetQuoteQuery(ticker, { pollingInterval: 60_000 });
  if (!data?.price || data.ticker !== ticker) return null;
  const at = data.asOf ? new Date(data.asOf.length === 10 ? `${data.asOf}T16:00:00` : data.asOf) : null;
  const fresh = data.live && at && Date.now() - at.getTime() < 20 * 60_000;
  const when = !at ? ''
    : fresh ? `Live · ${at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
      : `Close · ${at.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`;
  return (
    <div className={cx('text-right leading-tight', className)} title={data.live ? 'Yahoo Finance, about 1 minute delayed' : 'Last daily close in our data'}>
      <div className="flex items-baseline justify-end gap-1.5">
        <span className="font-data-mono-md text-[18px] font-semibold text-on-surface">{data.price}</span>
        {data.change && (
          <span className={cx('font-data-mono-sm text-data-mono-sm font-semibold', data.up ? 'text-secondary' : 'text-error')}>
            {data.up ? '▲' : '▼'}{data.change.replace(/^[+-]/, '')}
          </span>
        )}
      </div>
      <div className="flex items-center justify-end gap-1 font-label-sm text-[11px] text-outline">
        {fresh && <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />}
        {when}
      </div>
    </div>
  );
}
