import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import Segmented from '../../components/common/Segmented';
import TickerLogo from '../../components/common/TickerLogo';
import { cx } from '../../utils/cx';

/**
 * Overview "Smart money focus" (API smart-money/overview -> focus.windows[30|90|180|365]): per stock, who is buying /
 * selling it, stacked by source: insiders ($10K+ each) · watched funds (13F, latest quarter vs 1 / 2 / 4 quarters back)
 * · new 5% owners (buying side only).
 * Options like the Insiders chart: measure (# players / $ value / % of company), Buying / Selling / Both (diverging:
 * buyers above the line, sellers below), window, and "2+ sources agree".
 * $ and % leave the 5% owners out of the bars: they report their whole stake, not what they just bought (tooltip only).
 * Colours = the source (dataviz categorical slots 1-3, validated light + dark). Direction = side of the zero line,
 * selling segments are the same hue, lighter. Orange and aqua are under 3:1 on white, so every number is also in the
 * tooltip and the legend names each colour.
 */
const SRC = [
  { key: 'ins', label: 'Insiders', cls: 'text-[#257de0] dark:text-[#338ced]', tab: 'insiders',
    up: { count: 'insBuy', value: 'insBuyValue', pct: 'insBuyPct' }, down: { count: 'insSell', value: 'insSellValue', pct: 'insSellPct' } },
  { key: 'funds', label: 'Funds (13F)', cls: 'text-[#f47230] dark:text-[#e76624]', tab: 'funds',
    up: { count: 'fundsAdd', value: 'fundsAddValue', pct: 'fundsAddPct' }, down: { count: 'fundsCut', value: 'fundsCutValue', pct: 'fundsCutPct' } },
  { key: 'stakes', label: 'New 5% owners', cls: 'text-[#00b894] dark:text-[#00a888]', tab: 'stakes',
    up: { count: 'stakes', value: null, pct: null }, down: null },
];
const WINDOWS = [{ value: '30', label: '30d' }, { value: '90', label: '90d' }, { value: '180', label: '180d' }, { value: '365', label: '1y' }];
const TOP = 25;
const usd = (v) => (v == null ? '—' : v >= 1e12 ? `$${(v / 1e12).toFixed(2)}T` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${Math.round(v)}`);
const pctTxt = (v) => (v == null ? '—' : v >= 10 ? `${v.toFixed(1)}%` : v >= 0.01 ? `${v.toFixed(2)}%` : '<0.01%');
const qTxt = (iso) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '?');
// one outlier (GOOGL's $23B of fund buying) would flatten every other bar: cap the scale, mark the cut bar
const capOf = (vals) => {
  const s = vals.filter((v) => v > 0).sort((a, b) => b - a);
  return s.length > 1 && s[0] > 3 * s[1] ? s[1] * 1.3 : s[0] ?? 0;
};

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

function Swatch({ cls, light }) {
  return <span className={cx('inline-block w-2.5 h-2.5 rounded-sm bg-current', cls, light && 'opacity-50')} />;
}

function Cut({ x, y, bw, label }) {
  return (
    <g>
      <path d={`M${x - bw / 2 - 2} ${y + 2} L${x + bw / 2 + 2} ${y - 3} M${x - bw / 2 - 2} ${y + 6} L${x + bw / 2 + 2} ${y + 1}`} strokeWidth="2.5" className="stroke-surface-container-low" />
      <text x={x + bw / 2 + 4} y={y + 4} className="fill-on-surface font-data-mono-sm text-[10px] font-bold">{label}</text>
    </g>
  );
}

function Names({ title, list, more }) {
  if (!list?.length) return null;
  return (
    <div className="mt-0.5">
      <span className="text-outline">{title}: </span>
      <span className="text-on-surface-variant">{list.join(' · ')}{more > list.length ? ` +${more - list.length}` : ''}</span>
    </div>
  );
}

// one row of the tooltip grid: source | players | $ | % of company, with a note (e.g. "4 new") under the label
function Row({ cls, light, label, n, value, pct, extra }) {
  const dim = n ? '' : 'text-outline';
  return (
    <>
      <span className="flex items-center gap-1 text-outline whitespace-nowrap"><Swatch cls={cls} light={light} />{label}
        {n > 0 && extra && <span className="text-[10px] text-outline/80">· {extra}</span>}</span>
      <span className={cx('text-right', n ? 'font-semibold' : dim)}>{n}</span>
      <span className={cx('text-right', dim)}>{n > 0 && value != null ? usd(value) : ''}</span>
      <span className={cx('text-right', dim)}>{n > 0 && pct != null ? pctTxt(pct) : ''}</span>
    </>
  );
}

function Grid({ title, children }) {
  return (
    <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 items-center">
      <span className="text-[10px] uppercase tracking-wider text-outline">{title}</span>
      <span className="text-[10px] text-outline text-right">players</span>
      <span className="text-[10px] text-outline text-right">$</span>
      <span className="text-[10px] text-outline text-right whitespace-nowrap">% of co.</span>
      {children}
    </div>
  );
}

export default function FocusBars({ focus }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const [metricPick, setMetric] = useState('count');
  const [side, setSide] = useState('BUY');
  const [days, setDays] = useState('30');
  const [agree, setAgree] = useState(false);
  const nav = useNavigate();
  const items = focus?.windows?.[days] ?? [];
  const showUp = side !== 'SELL';
  const showDn = side !== 'BUY';
  const minCap = focus?.pctMinCap ?? 50e6;
  const fq = focus?.fundQuarters?.[days];
  // data from before $ / % existed (an open page kept an older API answer): its lists were chosen by player count
  // and carry no fund dollars, so a $ or % ranking of it would be wrong - offer only "# players" until it reloads
  const hasMoney = !!focus?.fundQuarters;
  const metric = hasMoney ? metricPick : 'count';

  // value of one source on one side, in the chosen measure
  const val = (b, s, dir) => {
    const f = dir < 0 ? s.up : s.down;
    const k = f?.[metric];
    return k ? b[k] ?? 0 : 0;
  };
  const tot = (b, dir) => SRC.reduce((a, s) => a + val(b, s, dir), 0);

  const bars = useMemo(() => {
    const up = (x) => (showUp ? tot(x, -1) : 0);
    const dn = (x) => (showDn ? tot(x, 1) : 0);
    const src = (x) => (side === 'BUY' ? x.upSources : side === 'SELL' ? x.downSources : Math.max(x.upSources, x.downSources));
    return items
      .filter((x) => up(x) + dn(x) > 0 && (!agree || src(x) >= 2) && (metric !== 'pct' || (x.marketCap ?? 0) >= minCap))
      .map((x) => ({ ...x, u: up(x), d: dn(x) }))
      .sort((a, b) => (b.u + b.d) - (a.u + a.d) || src(b) - src(a) || b.insBuyValue - a.insBuyValue)
      .slice(0, TOP);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, side, agree, showUp, showDn, metric, minCap]);

  if (!focus?.windows) return null;
  const n = bars.length;
  const P = { l: 44, r: 8, t: 18, b: 18 };
  const maxUp = showUp ? capOf(bars.map((b) => b.u)) : 0;
  const maxDn = showDn ? capOf(bars.map((b) => b.d)) : 0;
  const H = side === 'ALL' ? 220 : 160;
  const plotH = H - P.t - P.b;
  const k = plotH / Math.max(1e-9, maxUp + maxDn);
  const zeroY = P.t + maxUp * k;
  const slot = (w - P.l - P.r) / Math.max(n, 1);
  const bw = Math.max(4, Math.min(28, slot * 0.62));
  const x = (i) => P.l + slot * i + slot / 2;
  const gap = 2; // surface gap between stacked segments
  const fmt = (v) => (metric === 'value' ? usd(v) : metric === 'pct' ? pctTxt(v) : `${v}`);
  const hb = hover != null ? bars[hover] : null;
  const what = side === 'BUY' ? 'buying' : side === 'SELL' ? 'selling' : 'buying and selling';
  const winTxt = days === '365' ? 'last 12 months' : `last ${days} days`;
  const fundTxt = fq?.from ? `funds: 13F ${qTxt(fq.from)} → ${qTxt(fq.to)}` : `funds: 13F quarter ${focus.quarter}`;
  const measure = {
    count: `Bar = number of different players · insiders ${winTxt}, ${usd(focus.minBuy)}+ each · ${fundTxt} · new 5% owners ${winTxt} (buying only)`,
    value: `Bar = dollars · insiders: what they paid / got (${winTxt}) · ${fundTxt}, shares changed × quarter-end price · 5% owners left out (they report their whole stake, not a purchase)`,
    pct: `Bar = % of the company changing hands · shares ÷ shares outstanding · companies worth ${usd(minCap)}+ only · ${fundTxt} · 5% owners left out (whole stake, see tooltip)`,
  }[metric];

  const open = (b) => {
    const v = (s) => (showUp ? val(b, s, -1) : 0) + (showDn ? val(b, s, 1) : 0);
    const best = SRC.reduce((a, s) => (v(s) > v(a) ? s : a), SRC[0]);
    window.scrollTo({ top: 0, behavior: 'instant' });
    nav(`/smart-money?tab=${best.tab}&q=${encodeURIComponent(b.ticker)}`);
  };
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left - P.l) / slot);
    setHover(i >= 0 && i < n ? i : null);
  };

  // one stack from the zero line outwards (dir -1 up, +1 down), shrunk to the capped scale when the bar is cut
  const stack = (b, i, dir) => {
    const total = dir < 0 ? b.u : b.d;
    const cap = dir < 0 ? maxUp : maxDn;
    const shrink = total > cap ? cap / total : 1;
    const segs = SRC.map((s) => ({ s, v: val(b, s, dir) * shrink })).filter((z) => z.v > 0);
    let y = zeroY;
    return segs.map(({ s, v }, j) => {
      const h = v * k;
      const last = j === segs.length - 1;
      const hh = Math.max(1.5, h - (last ? 0 : gap));
      const yy = dir < 0 ? y - h + (last ? 0 : gap) : y + (j ? 0 : 1);
      y += dir * h;
      return <rect key={`${s.key}${dir}`} x={x(i) - bw / 2} y={yy} width={bw} height={hh} rx={last ? 3 : 1} fill="currentColor" fillOpacity={dir > 0 && side === 'ALL' ? 0.5 : 1} className={s.cls} />;
    });
  };
  const hUp = (b) => Math.min(b.u, maxUp) * k;
  const hDn = (b) => Math.min(b.d, maxDn) * k;
  const legend = SRC.filter((s) => (showUp || s.down) && (metric === 'count' || s.up.value));

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-space-sm mb-space-xs">
        <div className="flex flex-col leading-tight max-w-[720px]">
          <span className="font-label-md text-label-md font-semibold text-on-surface flex items-center gap-1">
            <Icon name="track_changes" className="text-[18px] text-primary" />Smart money focus · stocks with the most {what}
            {metric === 'value' ? ' in $' : metric === 'pct' ? ' as % of the company' : ' players'}
          </span>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">{measure}. Click a bar to open the stock.</span>
        </div>
        <div className="flex flex-wrap items-center gap-space-sm">
          {hasMoney
            ? <Segmented options={[{ value: 'count', label: '# players' }, { value: 'value', label: '$ value' }, { value: 'pct', label: '% of company' }]} value={metric} onChange={setMetric} />
            : <span className="font-label-sm text-label-sm text-outline">Reload the page for $ / % views</span>}
          <Segmented options={[{ value: 'BUY', label: 'Buying' }, { value: 'SELL', label: 'Selling' }, { value: 'ALL', label: 'Both' }]} value={side} onChange={setSide} />
          <Segmented options={WINDOWS} value={days} onChange={setDays} />
          <label className="flex items-center gap-1 font-label-sm text-label-sm text-on-surface-variant cursor-pointer">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="accent-primary" /> 2+ sources agree
          </label>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-space-md mb-1 font-label-sm text-label-sm text-on-surface-variant">
        {legend.map((s) => (
          <span key={s.key} className="flex items-center gap-1">
            {showUp && <Swatch cls={s.cls} />}{side === 'ALL' && s.down && <Swatch cls={s.cls} light />}{side === 'SELL' && <Swatch cls={s.cls} />}{s.label}
          </span>
        ))}
        {side === 'ALL' && <span className="text-outline">· above the line = buying (solid), below = selling (light)</span>}
        {side === 'SELL' && <span className="text-outline">· insiders sold $10K+ · funds cut or sold out (5% filings show no selling)</span>}
      </div>
      {n === 0 ? (
        <div className="py-space-lg text-center font-data-mono-sm text-data-mono-sm text-outline">No stock matches in this window.</div>
      ) : (
        <div ref={ref} className="relative w-full select-none">
          <svg width={w} height={H} className="block cursor-pointer" onMouseMove={move} onMouseLeave={() => setHover(null)} onClick={() => hover != null && open(bars[hover])}>
            {hover != null && <rect x={x(hover) - slot / 2} y={P.t - 14} width={slot} height={plotH + 28} rx="3" className="fill-on-surface/5" />}
            {[[maxUp, zeroY - maxUp * k], [maxDn, zeroY + maxDn * k]].filter(([v]) => v > 0).map(([v, yy]) => (
              <g key={yy}>
                <line x1={P.l} x2={w - P.r} y1={yy} y2={yy} className="stroke-outline-variant/30" strokeDasharray="2 3" />
                <text x={P.l - 6} y={yy + 4} textAnchor="end" className="fill-outline font-data-mono-sm text-[10px]">{fmt(v)}</text>
              </g>
            ))}
            {bars.map((b, i) => (
              <g key={b.ticker} opacity={hover != null && hover !== i ? 0.55 : 1}>
                {showUp && stack(b, i, -1)}
                {showDn && stack(b, i, 1)}
                {showUp && b.u > 0 && b.u <= maxUp && slot >= 26 && <text x={x(i)} y={zeroY - hUp(b) - 4} textAnchor="middle" className="fill-on-surface-variant font-data-mono-sm text-[10px]">{fmt(b.u)}</text>}
                {showDn && b.d > 0 && b.d <= maxDn && slot >= 26 && <text x={x(i)} y={zeroY + hDn(b) + 12} textAnchor="middle" className="fill-on-surface-variant font-data-mono-sm text-[10px]">{fmt(b.d)}</text>}
                {showUp && b.u > maxUp && <Cut x={x(i)} y={zeroY - hUp(b) + 14} bw={bw} label={fmt(b.u)} />}
                {showDn && b.d > maxDn && <Cut x={x(i)} y={zeroY + hDn(b) - 14} bw={bw} label={fmt(b.d)} />}
              </g>
            ))}
            <line x1={P.l} x2={w - P.r} y1={zeroY} y2={zeroY} className="stroke-outline" strokeWidth="1" />
          </svg>
          <div className="relative h-9">
            {bars.map((b, i) => (
              <button key={b.ticker} type="button" onClick={() => open(b)} title={`${b.ticker} · ${b.company ?? ''}`}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                className="absolute top-0 flex flex-col items-center gap-0.5" style={{ left: x(i) - slot / 2, width: slot }}>
                {slot >= 22 && <TickerLogo ticker={b.ticker} size={18} />}
                <span className="font-data-mono-sm text-[10px] leading-none truncate max-w-full text-on-surface-variant">{b.ticker}</span>
              </button>
            ))}
          </div>
          {hb && (
            <div className="absolute top-0 pointer-events-none z-10 w-[400px] rounded border border-outline-variant/40 bg-surface-container-highest/95 shadow-md px-space-sm py-1.5 font-data-mono-sm text-data-mono-sm text-on-surface"
              style={{ left: x(hover) > w - 420 ? x(hover) - 412 : x(hover) + 16 }}>
              <div className="flex items-center gap-space-xs font-semibold"><TickerLogo ticker={hb.ticker} size={20} />{hb.ticker}
                <span className="ml-auto font-normal text-outline">{winTxt}</span></div>
              <div className="text-outline mb-1 truncate">{hb.company}{hb.marketCap ? ` · worth ${usd(hb.marketCap)}` : ''}</div>
              {showUp && (
                <Grid title="Buying">
                  <Row cls={SRC[0].cls} label="Insiders bought" n={hb.insBuy} value={hb.insBuyValue} pct={hb.insBuyPct} />
                  <Row cls={SRC[1].cls} label="Funds opened / added" n={hb.fundsAdd} value={hb.fundsAddValue} pct={hb.fundsAddPct} extra={hb.fundsNew ? `${hb.fundsNew} new` : null} />
                  <Row cls={SRC[2].cls} label="New 5% owners" n={hb.stakes}
                    extra={hb.activists ? `${hb.activists} activist` : null} />
                  {hb.stakes > 0 && <span className="col-span-4 text-[10px] text-outline pl-3.5">5% owners hold {pctTxt(hb.stakesPct)}{hb.stakesValue ? ` (~${usd(hb.stakesValue)} now)` : ''}: their whole stake, so not in the $ / % bars</span>}
                  {(showUp && (hb.upValue > 0 || hb.upPct > 0)) && <><span className="text-outline">Total bought</span><span className="text-right font-semibold">{hb.up}</span><span className="text-right font-semibold">{usd(hb.upValue)}</span><span className="text-right font-semibold">{hb.upPct ? pctTxt(hb.upPct) : ''}</span></>}
                </Grid>
              )}
              {showDn && (
                <div className={showUp ? 'mt-1' : ''}><Grid title="Selling">
                  <Row cls={SRC[0].cls} light={side === 'ALL'} label="Insiders sold" n={hb.insSell} value={hb.insSellValue} pct={hb.insSellPct} />
                  <Row cls={SRC[1].cls} light={side === 'ALL'} label="Funds cut / sold out" n={hb.fundsCut} value={hb.fundsCutValue} pct={hb.fundsCutPct} extra={hb.fundsSoldOut ? `${hb.fundsSoldOut} sold out` : null} />
                  {(hb.downValue > 0 || hb.downPct > 0) && <><span className="text-outline">Total sold</span><span className="text-right font-semibold">{hb.down}</span><span className="text-right font-semibold">{usd(hb.downValue)}</span><span className="text-right font-semibold">{hb.downPct ? pctTxt(hb.downPct) : ''}</span></>}
                </Grid></div>
              )}
              <div className="mt-1 pt-1 border-t border-outline-variant/40 text-[11px] leading-snug">
                {showUp && <Names title="Insiders bought" list={hb.insBuyNames} more={hb.insBuy} />}
                {showUp && <Names title="Funds added" list={hb.fundAddNames} more={hb.fundsAdd} />}
                {showUp && <Names title="5% owners" list={hb.stakeNames} more={hb.stakes} />}
                {showDn && <Names title="Insiders sold" list={hb.insSellNames} more={hb.insSell} />}
                {showDn && <Names title="Funds cut" list={hb.fundCutNames} more={hb.fundsCut} />}
              </div>
              <div className="text-outline mt-0.5">
                {fundTxt} · click to open in Smart Money
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
