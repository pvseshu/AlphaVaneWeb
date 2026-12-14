import { useLayoutEffect, useRef, useState } from 'react';
import Icon from '../../components/common/Icon';
import TickerLogo from '../../components/common/TickerLogo';
import { cx } from '../../utils/cx';

/**
 * 13F quarter picker as a diverging stacked bar chart (API: smart-money/fund-history[?ticker=]).
 * Up from zero: funds that opened (NEW, solid) or grew (ADDED, light) a position; down: funds that cut (REDUCED, light)
 * or closed (SOLD OUT, solid) one. A tick marks the net. Click a bar to load that quarter below.
 * Colours: green / red checked with the dataviz validator (light #2e7d32 / #d32f2f, dark #10a866 / #ff5261); their
 * colour-blind separation is in the 6-8 band, which is fine here because direction is also shown by position
 * (above / below zero), the legend and the tooltip text.
 */
const BUY = 'text-[#2e7d32] dark:text-[#10a866]';
const SELL = 'text-[#d32f2f] dark:text-[#ff5261]';
const fmt = (n) => (n == null ? '—' : n.toLocaleString('en-US'));
const bigUsd = (v) => (v >= 1e12 ? `$${(v / 1e12).toFixed(2)}T` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${fmt(v)}`);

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

export default function QuarterBars({ data, selected, onSelect, ticker }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const qs = data.quarters;
  const n = qs.length;
  const sel = Math.max(0, qs.findIndex((q) => q.quarter === selected));
  const H = 200;
  const P = { l: 48, r: 8, t: 10, b: 24 };
  const plotH = H - P.t - P.b;
  const slot = (w - P.l - P.r) / Math.max(n, 1);
  const bw = Math.max(3, Math.min(24, slot * 0.7));
  const up = (q) => q.new + q.added;
  const dn = (q) => q.reduced + q.soldOut;
  const maxUp = Math.max(1, ...qs.map(up));
  const maxDn = Math.max(1, ...qs.map(dn));
  const k = plotH / (maxUp + maxDn);
  const zeroY = P.t + maxUp * k;
  const x = (i) => P.l + slot * i + slot / 2;
  const gap = 1.5;
  const seg = (y, h) => (h > gap ? { y: y + gap / 2, height: h - gap } : { y, height: Math.max(h, 0) });
  const yearEvery = slot * 4 < 34 ? 2 : 1;
  const step = (d) => { const i = Math.min(n - 1, Math.max(0, sel + d)); onSelect(qs[i].quarter); };
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left - P.l) / slot);
    setHover(i >= 0 && i < n ? i : null);
  };
  const cur = qs[sel];
  const hq = hover != null ? qs[hover] : null;
  const net = (q) => up(q) - dn(q);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-space-sm mb-space-xs">
        <div className="flex items-center gap-space-sm min-w-0">
          {ticker && <TickerLogo ticker={ticker} size={32} />}
          <div className="flex flex-col leading-tight">
            <span className="font-label-md text-label-md font-semibold text-on-surface">
              {ticker ? `${ticker} · watched funds buying vs selling, each quarter` : 'All stocks · watched funds buying vs selling, each quarter'}
            </span>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">Click a bar to open that quarter below · ← → to step</span>
          </div>
        </div>
        <div className="flex items-center gap-space-md font-label-sm text-label-sm text-on-surface-variant">
          <span className="flex items-center gap-1"><Swatch cls={BUY} />New</span>
          <span className="flex items-center gap-1"><Swatch cls={BUY} light />Added</span>
          <span className="flex items-center gap-1"><Swatch cls={SELL} light />Reduced</span>
          <span className="flex items-center gap-1"><Swatch cls={SELL} />Sold out</span>
          <span className="flex items-center gap-1"><span className="inline-block w-3 h-0.5 bg-on-surface" />Net</span>
        </div>
      </div>
      <div ref={ref} className="relative w-full select-none" tabIndex={0} role="listbox" aria-label="Quarter"
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } }}>
        <svg width={w} height={H} className="block cursor-pointer" onMouseMove={move} onMouseLeave={() => setHover(null)}
          onClick={() => hover != null && onSelect(qs[hover].quarter)}>
          {/* selected quarter column */}
          <rect x={x(sel) - slot / 2} y={P.t - 4} width={slot} height={plotH + 8} rx="3" className="fill-primary/15" />
          {hover != null && hover !== sel && <rect x={x(hover) - slot / 2} y={P.t - 4} width={slot} height={plotH + 8} rx="3" className="fill-on-surface/5" />}
          {[[maxUp, P.t], [0, zeroY], [-maxDn, H - P.b]].map(([v, yy]) => (
            <text key={yy} x={P.l - 6} y={yy + 4} textAnchor="end" className="fill-outline font-data-mono-sm text-[10px]">{v > 0 ? `+${fmt(v)}` : fmt(v)}</text>
          ))}
          {qs.map((q, i) => {
            const cx_ = x(i) - bw / 2;
            const fade = hover != null && hover !== i && sel !== i ? 0.55 : 1;
            if (!q.compared) {
              return <circle key={q.quarter} cx={x(i)} cy={zeroY} r="2" className="fill-outline" />;
            }
            return (
              <g key={q.quarter} opacity={fade}>
                <rect x={cx_} width={bw} rx="1.5" {...seg(zeroY - q.new * k, q.new * k)} fill="currentColor" className={BUY} />
                <rect x={cx_} width={bw} rx="1.5" {...seg(zeroY - up(q) * k, q.added * k)} fill="currentColor" fillOpacity="0.5" className={BUY} />
                <rect x={cx_} width={bw} rx="1.5" {...seg(zeroY, q.reduced * k)} fill="currentColor" fillOpacity="0.5" className={SELL} />
                <rect x={cx_} width={bw} rx="1.5" {...seg(zeroY + q.reduced * k, q.soldOut * k)} fill="currentColor" className={SELL} />
                <line x1={x(i) - bw / 2 - 2} x2={x(i) + bw / 2 + 2} y1={zeroY - net(q) * k} y2={zeroY - net(q) * k} strokeWidth="2" className="stroke-on-surface" />
              </g>
            );
          })}
          <line x1={P.l} x2={w - P.r} y1={zeroY} y2={zeroY} className="stroke-outline" strokeWidth="1" />
          {qs.map((q, i) => (q.quarter.slice(5, 7) === '03' && (+q.quarter.slice(0, 4)) % yearEvery === 0 ? (
            <text key={`y${q.quarter}`} x={x(i)} y={H - 6} textAnchor="middle" className={cx('font-data-mono-sm text-[10px]', i === sel ? 'fill-primary font-bold' : 'fill-outline')}>
              {`'${q.quarter.slice(2, 4)}`}
            </text>
          ) : null))}
        </svg>
        {hq && (
          <div className="absolute top-0 pointer-events-none z-10 min-w-[210px] rounded border border-outline-variant/40 bg-surface-container-highest/95 shadow-md px-space-sm py-1.5 font-data-mono-sm text-data-mono-sm text-on-surface"
            style={{ left: x(hover) > w - 240 ? x(hover) - 228 : x(hover) + 14 }}>
            <div className="font-semibold">Quarter end {hq.quarter}</div>
            <div className="text-outline mb-1">{hq.funds} funds filed{hq.prevQuarter ? ` · vs ${hq.prevQuarter}` : ''}</div>
            {hq.compared ? (
              <>
                {[['New', hq.new, BUY, false], ['Added', hq.added, BUY, true], ['Reduced', hq.reduced, SELL, true], ['Sold out', hq.soldOut, SELL, false], ['Held (±2%)', hq.held]].map(([lab, v, cls, light]) => (
                  <div key={lab} className="flex items-center justify-between gap-space-md">
                    <span className="flex items-center gap-1 text-outline">{cls ? <Swatch cls={cls} light={light} /> : <span className="w-2.5" />}{lab}</span>
                    <span>{fmt(v)}</span>
                  </div>
                ))}
                <div className="flex justify-between gap-space-md mt-0.5 pt-0.5 border-t border-outline-variant/40 font-bold">
                  <span>Net buying</span>
                  <span className={net(hq) > 0 ? 'text-secondary' : net(hq) < 0 ? 'text-error' : ''}>{net(hq) > 0 ? '+' : ''}{fmt(net(hq))}</span>
                </div>
              </>
            ) : <div className="text-outline">First quarter loaded: nothing to compare with.</div>}
            {ticker && (
              <div className="text-outline mt-0.5">{hq.holders} funds holding · {bigUsd(hq.value)}</div>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-space-xs mt-1 font-data-mono-sm text-data-mono-sm">
        <button type="button" onClick={() => step(-1)} disabled={sel === 0} className="p-0.5 rounded text-on-surface-variant hover:bg-surface-container-high disabled:opacity-30" aria-label="Previous quarter">
          <Icon name="chevron_left" className="text-[18px]" />
        </button>
        <span className="text-on-surface font-semibold">Quarter end {cur?.quarter}</span>
        <button type="button" onClick={() => step(1)} disabled={sel === n - 1} className="p-0.5 rounded text-on-surface-variant hover:bg-surface-container-high disabled:opacity-30" aria-label="Next quarter">
          <Icon name="chevron_right" className="text-[18px]" />
        </button>
        {cur && (
          <span className="text-outline">
            {cur.funds} funds filed
            {cur.compared ? (
              <> · <span className={BUY}>+{fmt(up(cur))} buying</span> / <span className={SELL}>−{fmt(dn(cur))} selling</span> ·{' '}
                <span className={cx('font-bold', net(cur) > 0 ? 'text-secondary' : net(cur) < 0 ? 'text-error' : 'text-on-surface')}>net {net(cur) > 0 ? '+' : ''}{fmt(net(cur))}</span>
              </>
            ) : ' · first quarter loaded'}
          </span>
        )}
      </div>
    </div>
  );
}
