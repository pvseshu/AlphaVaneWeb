import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import Segmented from '../../components/common/Segmented';
import TickerLogo from '../../components/common/TickerLogo';
import { cx } from '../../utils/cx';

/**
 * Insider Trades tab: the stocks with the most insider activity for the filters above (date range, side, who, size),
 * as a diverging bar chart - buys up, sales down. Click a bar to filter the table to that stock; click it again to clear.
 * Same green / red as QuarterBars (checked with the dataviz validator; direction is also shown by position and legend).
 */
const BUY = 'text-[#2e7d32] dark:text-[#10a866]';
const SELL = 'text-[#d32f2f] dark:text-[#ff5261]';
const TOP = 25;
/** One huge stock would flatten every other bar: when the top value is over 3x the next, cap the scale (the cut bar gets a break mark + its real value). */
const capOf = (vals) => {
  const s = vals.filter((v) => v > 0).sort((a, b) => b - a);
  return s.length > 1 && s[0] > 3 * s[1] ? s[1] * 1.3 : s[0] ?? 0;
};
const usd = (v) => (v >= 1e9 ? `$${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${Math.round(v)}`);

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(900);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const pctTxt = (v) => (v == null ? '—' : v >= 10 ? `${v.toFixed(1)}%` : v >= 0.01 ? `${v.toFixed(2)}%` : '<0.01%');

/** Who traded, biggest first: their stake before -> after the period's trades (as % of shares outstanding). */
function People({ b }) {
  const list = Object.values(b.people).sort((p, q) => q.value - p.value);
  if (!list.some((p) => p.after != null)) return null;
  return (
    <div className="mt-1 pt-1 border-t border-outline-variant/40">
      <div className="flex justify-between gap-space-sm text-outline text-[10px] uppercase tracking-wider"><span>Insider</span><span>Stake before → after</span></div>
      {list.slice(0, 5).map((p) => {
        // "before" only when the trades chain into one holding (one filer line); a group filing for several funds
        // reports each fund's own holding, so before = after - net would be wrong there
        const calc = p.after != null && p.known ? p.after - p.net : null;
        const before = calc != null && p.first != null && Math.abs(calc - p.first) <= Math.max(0.01, Math.abs(p.first) * 0.05) ? Math.max(0, calc) : null;
        return (
          <div key={p.name} className="flex justify-between gap-space-sm">
            <span className="truncate max-w-[170px]" title={p.name}>{p.name}</span>
            <span className="whitespace-nowrap">
              {p.after == null ? <span className="text-outline">—</span> : (
                <>
                  {before != null ? <span className="text-outline">{pctTxt(before)} → </span> : <span className="text-outline" title="Several holdings (e.g. separate funds) in these filings, so the stake before is not shown">owns </span>}
                  <b>{pctTxt(p.after)}</b>
                  {p.known && p.net !== 0 && <span className={cx('ml-1', p.net > 0 ? BUY : SELL)}>({p.net > 0 ? '+' : '−'}{pctTxt(Math.abs(p.net))})</span>}
                </>
              )}
            </span>
          </div>
        );
      })}
      {list.length > 5 && <div className="text-outline">+ {list.length - 5} more</div>}
      <div className="text-outline text-[10px] mt-0.5 leading-snug">% of shares outstanding today. Stake = shares the filer reported owning after its latest trade; “owns” alone = several holdings (e.g. separate funds) in the filings, so no before.</div>
    </div>
  );
}

function Cut({ x, y, bw, label }) {
  return (
    <g>
      <path d={`M${x - bw / 2 - 2} ${y + 2} L${x + bw / 2 + 2} ${y - 3} M${x - bw / 2 - 2} ${y + 6} L${x + bw / 2 + 2} ${y + 1}`} strokeWidth="2.5" className="stroke-surface-container-low" />
      <text x={x + bw / 2 + 4} y={y + 4} className="fill-on-surface font-data-mono-sm text-[10px] font-bold">{label}</text>
    </g>
  );
}

export default function InsiderBars({ trades, side, pick, onPick, rangeLabel }) {
  const [ref, w] = useWidth();
  const [metric, setMetric] = useState('value');
  const [hover, setHover] = useState(null);

  const bars = useMemo(() => {
    const by = {};
    trades.forEach((t) => {
      if (!t.ticker) return;
      const b = (by[t.ticker] ??= { ticker: t.ticker, company: t.company, buy: 0, sell: 0, buyers: new Set(), sellers: new Set(), buys: 0, sells: 0, last: '', buyPct: null, sellPct: null, people: {} });
      if (t.side === 'BUY') { b.buy += t.value; b.buyers.add(t.insider); b.buys += 1; } else { b.sell += t.value; b.sellers.add(t.insider); b.sells += 1; }
      if (t.filed > b.last) b.last = t.filed;
      // % of the company: this trade's shares / shares outstanding (API sends it for trades of the last 12 months)
      if (t.pctOfCompany != null) {
        const k2 = t.side === 'BUY' ? 'buyPct' : 'sellPct';
        b[k2] = (b[k2] ?? 0) + t.pctOfCompany;
      }
      const p = (b.people[t.insider] ??= { name: t.insider, value: 0, net: 0, known: true, after: null, at: '', first: null, firstAt: '~' });
      p.value += t.value;
      if (t.pctOfCompany == null) p.known = false; else p.net += t.side === 'BUY' ? t.pctOfCompany : -t.pctOfCompany;
      const at = `${t.traded ?? t.filed}|${String(t.sharesAfter ?? 0).padStart(16, '0')}`;
      if (t.ownedAfterPct != null && at > p.at) { p.after = t.ownedAfterPct; p.at = at; }
      // stake just before this trade, as the filing reports it: used to check the trades chain into one holding
      if (t.ownedAfterPct != null && t.pctOfCompany != null && at < p.firstAt) {
        p.first = t.ownedAfterPct + (t.side === 'BUY' ? -t.pctOfCompany : t.pctOfCompany);
        p.firstAt = at;
      }
    });
    const up = (b) => (metric === 'value' ? b.buy : metric === 'pct' ? b.buyPct ?? 0 : b.buyers.size);
    const dn = (b) => (metric === 'value' ? b.sell : metric === 'pct' ? b.sellPct ?? 0 : b.sellers.size);
    const rank = (b) => (side === 'BUY' ? up(b) : side === 'SELL' ? dn(b) : up(b) + dn(b));
    return Object.values(by).map((b) => ({ ...b, up: up(b), dn: dn(b), score: rank(b) }))
      .filter((b) => b.score > 0).sort((a, b) => b.score - a.score).slice(0, TOP);
  }, [trades, side, metric]);

  const n = bars.length;
  const H = 130;
  const P = { l: 56, r: 8, t: 8, b: 4 };
  const plotH = H - P.t - P.b;
  const slot = (w - P.l - P.r) / Math.max(n, 1);
  const bw = Math.max(4, Math.min(28, slot * 0.62));
  const maxUp = capOf(bars.map((b) => b.up));
  const maxDn = capOf(bars.map((b) => b.dn));
  const hUp = (b) => Math.min(b.up, maxUp) * k;
  const hDn = (b) => Math.min(b.dn, maxDn) * k;
  const k = plotH / Math.max(1e-9, maxUp + maxDn);
  const zeroY = P.t + maxUp * k;
  const x = (i) => P.l + slot * i + slot / 2;
  const fmt = (v) => (metric === 'value' ? usd(v) : metric === 'pct' ? pctTxt(v) : `${v}`);
  const hb = hover != null ? bars[hover] : null;
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left - P.l) / slot);
    setHover(i >= 0 && i < n ? i : null);
  };
  const what = (side === 'BUY' ? 'buying' : side === 'SELL' ? 'selling' : 'buying + selling') + (metric === 'pct' ? ' as % of the company' : metric === 'people' ? ' (number of insiders)' : '');

  return (
    <div className="mb-space-sm rounded-lg bg-surface-container-lowest/60 p-space-sm">
      <div className="flex flex-wrap items-center justify-between gap-space-sm mb-space-xs">
        <div className="flex flex-col leading-tight">
          <span className="font-label-md text-label-md font-semibold text-on-surface">Top {n} stocks by insider {what} · {rangeLabel}</span>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">
            {pick ? <>Showing only <b className="text-primary">{pick}</b> below · click the bar again (or ✕) to show all</> : 'Click a bar to show only that stock in the table'}
            {metric === 'pct' && ' · % = shares traded ÷ shares outstanding (trades of the last 12 months)'}
          </span>
        </div>
        <div className="flex items-center gap-space-md">
          <div className="flex items-center gap-space-md font-label-sm text-label-sm text-on-surface-variant">
            {side !== 'SELL' && <span className="flex items-center gap-1"><span className={cx('inline-block w-2.5 h-2.5 rounded-sm bg-current', BUY)} />Bought</span>}
            {side !== 'BUY' && <span className="flex items-center gap-1"><span className={cx('inline-block w-2.5 h-2.5 rounded-sm bg-current', SELL)} />Sold</span>}
          </div>
          <Segmented options={[{ value: 'value', label: '$ value' }, { value: 'pct', label: '% of company' }, { value: 'people', label: '# insiders' }]} value={metric} onChange={setMetric} />
        </div>
      </div>
      {n === 0 ? (
        <div className="py-space-lg text-center font-data-mono-sm text-data-mono-sm text-outline">No insider trades for these filters.</div>
      ) : (
        <div ref={ref} className="relative w-full select-none">
          <svg width={w} height={H} className="block cursor-pointer" onMouseMove={move} onMouseLeave={() => setHover(null)}
            onClick={() => hover != null && onPick(bars[hover].ticker === pick ? null : bars[hover].ticker)}>
            {bars.map((b, i) => (b.ticker === pick ? <rect key="sel" x={x(i) - slot / 2} y={P.t - 4} width={slot} height={plotH + 8} rx="3" className="fill-primary/15" /> : null))}
            {hover != null && bars[hover].ticker !== pick && <rect x={x(hover) - slot / 2} y={P.t - 4} width={slot} height={plotH + 8} rx="3" className="fill-on-surface/5" />}
            {[[maxUp, P.t, '+'], [maxDn, H - P.b, '−']].filter(([v]) => v > 0).map(([v, yy, s]) => (
              <text key={yy} x={P.l - 6} y={yy + 4} textAnchor="end" className="fill-outline font-data-mono-sm text-[10px]">{s}{fmt(v)}</text>
            ))}
            {bars.map((b, i) => {
              const fade = (pick && pick !== b.ticker) || (hover != null && hover !== i) ? 0.5 : 1;
              return (
                <g key={b.ticker} opacity={fade}>
                  {b.up > 0 && <rect x={x(i) - bw / 2} y={zeroY - hUp(b)} width={bw} height={Math.max(1.5, hUp(b) - 1)} rx="2" fill="currentColor" className={BUY} />}
                  {b.dn > 0 && <rect x={x(i) - bw / 2} y={zeroY + 1} width={bw} height={Math.max(1.5, hDn(b) - 1)} rx="2" fill="currentColor" className={SELL} />}
                  {b.up > maxUp && <Cut x={x(i)} y={zeroY - hUp(b) + 14} bw={bw} label={fmt(b.up)} />}
                  {b.dn > maxDn && <Cut x={x(i)} y={zeroY + hDn(b) - 14} bw={bw} label={fmt(b.dn)} />}
                </g>
              );
            })}
            <line x1={P.l} x2={w - P.r} y1={zeroY} y2={zeroY} className="stroke-outline" strokeWidth="1" />
          </svg>
          {/* ticker logos + symbols under each bar (HTML so the logos load like the rest of the app) */}
          <div className="relative h-9">
            {bars.map((b, i) => (
              <button key={b.ticker} type="button" onClick={() => onPick(b.ticker === pick ? null : b.ticker)} title={`${b.ticker} · ${b.company ?? ''}`}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                className="absolute top-0 flex flex-col items-center gap-0.5" style={{ left: x(i) - slot / 2, width: slot }}>
                {slot >= 22 && <TickerLogo ticker={b.ticker} size={18} />}
                <span className={cx('font-data-mono-sm text-[10px] leading-none truncate max-w-full', b.ticker === pick ? 'text-primary font-bold' : 'text-on-surface-variant')}>{b.ticker}</span>
              </button>
            ))}
          </div>
          {hb && (
            <div className="absolute top-0 pointer-events-none z-10 min-w-[220px] max-w-[360px] rounded border border-outline-variant/40 bg-surface-container-highest/95 shadow-md px-space-sm py-1.5 font-data-mono-sm text-data-mono-sm text-on-surface"
              style={{ left: x(hover) > w - 380 ? x(hover) - 368 : x(hover) + 16 }}>
              <div className="flex items-center gap-space-xs font-semibold"><TickerLogo ticker={hb.ticker} size={20} />{hb.ticker}</div>
              <div className="text-outline mb-1 max-w-[240px] truncate">{hb.company}</div>
              {side !== 'SELL' && (
                <div className="flex items-center justify-between gap-space-md">
                  <span className="flex items-center gap-1 text-outline"><span className={cx('inline-block w-2.5 h-2.5 rounded-sm bg-current', BUY)} />Bought</span>
                  <span>{usd(hb.buy)} · {hb.buyers.size} insider{hb.buyers.size === 1 ? '' : 's'} · {hb.buys} trade{hb.buys === 1 ? '' : 's'}</span>
                </div>
              )}
              {side !== 'SELL' && hb.buyPct != null && <div className="text-right text-outline">= <b className="text-on-surface">{pctTxt(hb.buyPct)}</b> of the company bought</div>}
              {side !== 'BUY' && (
                <div className="flex items-center justify-between gap-space-md">
                  <span className="flex items-center gap-1 text-outline"><span className={cx('inline-block w-2.5 h-2.5 rounded-sm bg-current', SELL)} />Sold</span>
                  <span>{usd(hb.sell)} · {hb.sellers.size} insider{hb.sellers.size === 1 ? '' : 's'} · {hb.sells} trade{hb.sells === 1 ? '' : 's'}</span>
                </div>
              )}
              {side !== 'BUY' && hb.sellPct != null && <div className="text-right text-outline">= <b className="text-on-surface">{pctTxt(hb.sellPct)}</b> of the company sold</div>}
              <People b={hb} />
              <div className="text-outline mt-0.5">Last filed {hb.last} · click to {hb.ticker === pick ? 'show all' : 'filter the table'}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
