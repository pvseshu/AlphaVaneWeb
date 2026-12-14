import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../../utils/cx';
import { ratingChip } from '../../utils/tones';

/*
 * Interactive daily candle chart, drawn in the browser from raw bars (chart.series from the API).
 *   - hover: crosshair + a details card for that day; the OHLC strip follows the cursor
 *   - drag on the chart: pan; mouse wheel: zoom around the cursor; double-click: back to the default range
 *   - navigator strip under the chart: drag the window to move it, drag its edges to resize, click to jump
 * Colours come from the theme tokens, so dark / light schemes both work.
 */

const C = {
  up: 'rgb(var(--c-secondary))',
  down: 'rgb(var(--c-tertiary-container))',
  grid: 'rgb(var(--c-outline-variant) / 0.35)',
  axis: 'rgb(var(--c-outline))',
  text: 'rgb(var(--c-on-surface-variant))',
  ema9: 'rgb(var(--c-primary))',
  ema21: 'rgb(var(--c-secondary))',
  vwap: 'rgb(var(--c-amber))',
  bb: 'rgb(var(--c-outline))',
  st: 'rgb(var(--c-secondary-container))',
  earn: 'rgb(var(--c-primary-container))',
  cross: 'rgb(var(--c-on-surface) / 0.45)',
  tagBg: 'rgb(var(--c-inverse-surface))',
  tagFg: 'rgb(var(--c-inverse-on-surface))',
};

const PRICE_H = 250;
const VOL_H = 56;
const AXIS_H = 20;
const NAV_H = 42;
const PAD_L = 6;
const AXIS_W = 58;
const MIN_BARS = 10;

const fmt = (x, d = 2) => (x == null ? '—' : x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
const fmtVol = (v) => (v >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : String(v));
const parseDay = (s) => new Date(`${s}T12:00:00`);
const longDate = (s) => parseDay(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

function niceTicks(lo, hi, count = 5) {
  const span = hi - lo || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
  return out;
}

function linePath(rows, key, x, y) {
  let d = '';
  let pen = false;
  rows.forEach((r, i) => {
    const v = r[key];
    if (v == null) { pen = false; return; }
    d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
  });
  return d;
}

// emaNames: labels of the two moving averages in the series (e9 = fast, e21 = slow); the Home page
// passes ['EMA 50', 'EMA 200']. studies.emaFast / studies.emaSlow = false hide one of them.
export default function CandleChart({ series, ranges, defaultRange, studies, emaNames = ['EMA 9', 'EMA 21'] }) {
  const showFast = studies.ema && studies.emaFast !== false;
  const showSlow = studies.ema && studies.emaSlow !== false;
  const total = series.length;
  const rangeBars = useMemo(() => Object.fromEntries(ranges.map(([k, n]) => [k, Math.min(n, total)])), [ranges, total]);
  const initial = useCallback(() => {
    const n = rangeBars[defaultRange] ?? Math.min(63, total);
    return { start: Math.max(0, total - n), end: total };
  }, [rangeBars, defaultRange, total]);

  const [view, setView] = useState(initial);
  const [hover, setHover] = useState(null); // { i, x, y } in plot pixels
  const [width, setWidth] = useState(800);
  const wrap = useRef(null);
  const svg = useRef(null);
  const drag = useRef(null);
  const [panning, setPanning] = useState(false);

  // A new ticker remounts this component (keyed by ticker in IntelligenceLayout), which resets the view.

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(320, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const plotW = width - PAD_L - AXIS_W;
  const n = view.end - view.start;
  const rows = useMemo(() => series.slice(view.start, view.end), [series, view]);
  const bw = plotW / n;
  const x = useCallback((i) => PAD_L + (i + 0.5) * bw, [bw]);

  const [lo, hi] = useMemo(() => {
    let a = Infinity, b = -Infinity;
    for (const r of rows) {
      a = Math.min(a, r.l ?? r.c); b = Math.max(b, r.h ?? r.c);
      if (studies.bb) { if (r.bbl != null) a = Math.min(a, r.bbl); if (r.bbu != null) b = Math.max(b, r.bbu); }
    }
    const pad = (b - a) * 0.08 || 1;
    return [a - pad, b + pad];
  }, [rows, studies.bb]);
  const y = useCallback((v) => 8 + (1 - (v - lo) / (hi - lo)) * (PRICE_H - 16), [lo, hi]);
  const yInv = (py) => lo + (1 - (py - 8) / (PRICE_H - 16)) * (hi - lo);
  const vmax = useMemo(() => Math.max(1, ...rows.map((r) => r.v)), [rows]);
  const ticks = useMemo(() => niceTicks(lo, hi, 5), [lo, hi]);

  const dateTicks = useMemo(() => {
    const want = Math.max(2, Math.floor(plotW / 110));
    const every = Math.max(1, Math.round(n / want));
    const out = [];
    for (let i = n - 1; i >= 0; i -= every) out.push(i);
    return out.reverse();
  }, [n, plotW]);
  const dateLabel = (s) => {
    const d = parseDay(s);
    return n > 260 ? d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // ---------- view changes ----------
  const setRange = (k) => { const m = rangeBars[k]; setView({ start: total - m, end: total }); };
  const zoomAt = useCallback((factor, anchorFrac) => {
    setView((v) => {
      const cur = v.end - v.start;
      const next = clamp(Math.round(cur * factor), MIN_BARS, total);
      if (next === cur) return v;
      let start = Math.round(v.start + (cur - next) * anchorFrac);
      start = clamp(start, 0, total - next);
      return { start, end: start + next };
    });
  }, [total]);
  const panBy = useCallback((bars) => {
    setView((v) => {
      const len = v.end - v.start;
      const start = clamp(v.start + bars, 0, total - len);
      return start === v.start ? v : { start, end: start + len };
    });
  }, [total]);

  // wheel zoom needs a non-passive listener to stop the page scrolling
  useEffect(() => {
    const el = svg.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left;
      if (e.clientY - r.top > PRICE_H + VOL_H + AXIS_H) return; // navigator: let the page scroll
      e.preventDefault();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { panBy(Math.round(e.deltaX / 8)); return; }
      zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, clamp((px - PAD_L) / plotW, 0, 1));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt, panBy, plotW]);

  // ---------- navigator geometry ----------
  const navTop = PRICE_H + VOL_H + AXIS_H + 6;
  const navX = (i) => PAD_L + (i / total) * plotW;
  const navIdx = (px) => clamp(Math.round(((px - PAD_L) / plotW) * total), 0, total);
  const navPath = useMemo(() => {
    let a = Infinity, b = -Infinity;
    series.forEach((r) => { a = Math.min(a, r.c); b = Math.max(b, r.c); });
    const yy = (v) => navTop + 4 + (1 - (v - a) / (b - a || 1)) * (NAV_H - 8);
    const step = Math.max(1, Math.floor(total / 400));
    let d = '';
    for (let i = 0; i < total; i += step) d += `${i ? 'L' : 'M'}${(PAD_L + ((i + 0.5) / total) * plotW).toFixed(1)} ${yy(series[i].c).toFixed(1)}`;
    return { line: d, area: `${d}L${PAD_L + plotW} ${navTop + NAV_H}L${PAD_L} ${navTop + NAV_H}Z` };
  }, [series, total, plotW, navTop]);

  // ---------- pointer handling ----------
  const local = (e) => {
    const r = svg.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const onPointerDown = (e) => {
    const [px, py] = local(e);
    svg.current.setPointerCapture(e.pointerId);
    if (py >= navTop) {
      const wl = navX(view.start), wr = navX(view.end);
      const mode = Math.abs(px - wl) < 7 ? 'left' : Math.abs(px - wr) < 7 ? 'right' : px > wl && px < wr ? 'move' : 'jump';
      if (mode === 'jump') {
        const len = view.end - view.start;
        const start = clamp(navIdx(px) - Math.round(len / 2), 0, total - len);
        setView({ start, end: start + len });
        drag.current = { mode: 'move', px, view: { start, end: start + len } };
      } else drag.current = { mode, px, view };
    } else {
      drag.current = { mode: 'pan', px, view };
      setPanning(true);
    }
  };
  const onPointerMove = (e) => {
    const [px, py] = local(e);
    const d = drag.current;
    if (d) {
      if (d.mode === 'pan') {
        const shift = Math.round((d.px - px) / bw);
        const len = d.view.end - d.view.start;
        const start = clamp(d.view.start + shift, 0, total - len);
        setView((v) => (v.start === start ? v : { start, end: start + len }));
      } else {
        const di = Math.round(((px - d.px) / plotW) * total);
        let { start, end } = d.view;
        if (d.mode === 'move') { const len = end - start; start = clamp(start + di, 0, total - len); end = start + len; }
        if (d.mode === 'left') start = clamp(start + di, 0, end - MIN_BARS);
        if (d.mode === 'right') end = clamp(end + di, start + MIN_BARS, total);
        setView((v) => (v.start === start && v.end === end ? v : { start, end }));
      }
    }
    if (py < PRICE_H + VOL_H && px >= PAD_L && px <= PAD_L + plotW) {
      setHover({ i: clamp(Math.floor((px - PAD_L) / bw), 0, n - 1), x: px, y: py });
    } else setHover(null);
  };
  const onPointerUp = (e) => { drag.current = null; setPanning(false); svg.current.releasePointerCapture?.(e.pointerId); };

  const activeRange = Object.entries(rangeBars).find(([, m]) => view.end === total && n === m)?.[0];
  const hb = hover ? rows[hover.i] : null;
  const shown = hb ?? rows[rows.length - 1];
  const last = series[total - 1];
  const H = navTop + NAV_H + 2;

  return (
    <div className="flex flex-col gap-space-xs">
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <div className="flex flex-wrap items-center gap-x-space-md gap-y-1 font-data-mono-sm text-data-mono-sm">
          <span className="text-on-surface font-semibold">{longDate(shown.d)}</span>
          <span className="text-on-surface-variant">O <b className="text-on-surface">{fmt(shown.o)}</b></span>
          <span className="text-on-surface-variant">H <b className="text-on-surface">{fmt(shown.h)}</b></span>
          <span className="text-on-surface-variant">L <b className="text-on-surface">{fmt(shown.l)}</b></span>
          <span className="text-on-surface-variant">C <b className={shown.c >= shown.o ? 'text-secondary' : 'text-tertiary-container'}>{fmt(shown.c)}</b></span>
          {shown.chg != null && <span className={shown.chg >= 0 ? 'text-secondary' : 'text-tertiary-container'}>{shown.chg >= 0 ? '+' : ''}{shown.chg.toFixed(2)}%</span>}
          {showFast && <span style={{ color: C.ema9 }}>{emaNames[0]} {fmt(shown.e9)}</span>}
          {showSlow && <span style={{ color: C.ema21 }}>{emaNames[1]} {fmt(shown.e21)}</span>}
          {studies.vwap && <span style={{ color: C.vwap }}>VWAP {fmt(shown.vwap)}</span>}
        </div>
        <div className="flex items-center gap-space-xs">
          <div className="flex items-center bg-surface-container rounded p-0.5">
            {ranges.map(([k]) => (
              <button key={k} type="button" onClick={() => setRange(k)}
                className={cx('px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm transition-colors',
                  k === activeRange ? 'bg-surface-container-high text-primary font-bold shadow-sm' : 'text-on-surface-variant hover:text-on-surface')}>
                {k}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={wrap} className="relative w-full select-none rounded bg-surface-container-lowest">
        <svg
          ref={svg}
          width={width}
          height={H}
          className={cx('block touch-none', panning ? 'cursor-grabbing' : 'cursor-crosshair')}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={() => { if (!drag.current) setHover(null); }}
          onDoubleClick={() => setView(initial())}
        >
          <defs>
            <clipPath id="cc-plot"><rect x={PAD_L} y={0} width={plotW} height={PRICE_H + VOL_H} /></clipPath>
            <linearGradient id="cc-nav" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" style={{ stopColor: C.ema9, stopOpacity: 0.35 }} />
              <stop offset="1" style={{ stopColor: C.ema9, stopOpacity: 0.02 }} />
            </linearGradient>
          </defs>

          {/* grid + price axis */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD_L} x2={PAD_L + plotW} y1={y(t)} y2={y(t)} style={{ stroke: C.grid }} strokeDasharray="3 4" />
              <text x={PAD_L + plotW + 6} y={y(t) + 4} style={{ fill: C.axis }} fontSize="11" fontFamily="JetBrains Mono">{fmt(t, t >= 1000 ? 0 : 2)}</text>
            </g>
          ))}
          <line x1={PAD_L} x2={PAD_L + plotW} y1={PRICE_H} y2={PRICE_H} style={{ stroke: C.grid }} />

          <g clipPath="url(#cc-plot)">
            {/* studies */}
            {studies.bb && <path d={linePath(rows, 'bbu', x, y)} fill="none" style={{ stroke: C.bb }} strokeDasharray="4 3" strokeWidth="1" />}
            {studies.bb && <path d={linePath(rows, 'bbl', x, y)} fill="none" style={{ stroke: C.bb }} strokeDasharray="4 3" strokeWidth="1" />}
            {studies.supertrend && <path d={linePath(rows, 'st', x, y)} fill="none" style={{ stroke: C.st }} strokeOpacity="0.7" strokeWidth="1.5" />}
            {studies.vwap && <path d={linePath(rows, 'vwap', x, y)} fill="none" style={{ stroke: C.vwap }} strokeWidth="1.2" />}
            {showSlow && <path d={linePath(rows, 'e21', x, y)} fill="none" style={{ stroke: C.ema21 }} strokeDasharray="3 2" strokeWidth="1.4" />}
            {showFast && <path d={linePath(rows, 'e9', x, y)} fill="none" style={{ stroke: C.ema9 }} strokeWidth="1.6" />}

            {/* hovered column highlight */}
            {hb && <rect x={x(hover.i) - bw / 2} width={bw} y={0} height={PRICE_H + VOL_H} style={{ fill: 'rgb(var(--c-on-surface) / 0.05)' }} />}

            {/* candles + volume */}
            {rows.map((r, i) => {
              const up = r.c >= r.o;
              const col = up ? C.up : C.down;
              const cx0 = x(i);
              const body = Math.max(1, bw * 0.68);
              const top = y(Math.max(r.o, r.c)), bot = y(Math.min(r.o, r.c));
              const vh = (r.v / vmax) * (VOL_H - 6);
              const dim = hb && hover.i !== i ? 0.75 : 1;
              return (
                <g key={r.d} opacity={dim}>
                  <line x1={cx0} x2={cx0} y1={y(r.h)} y2={y(r.l)} style={{ stroke: col }} strokeWidth={Math.min(1.4, Math.max(0.8, bw * 0.12))} />
                  <rect x={cx0 - body / 2} y={top} width={body} height={Math.max(1, bot - top)} rx={body > 4 ? 1 : 0}
                    style={{ fill: col, fillOpacity: up ? 0.95 : 0.9 }} />
                  <rect x={cx0 - body / 2} y={PRICE_H + VOL_H - vh} width={body} height={vh} style={{ fill: col, fillOpacity: 0.35 }} />
                </g>
              );
            })}

            {/* signal entries + earnings */}
            {rows.map((r, i) => (r.entry || r.earn) && (
              <g key={`m${r.d}`}>
                {r.entry && (
                  <polygon points={`${x(i)},${y(r.l) + 6} ${x(i) - 5},${y(r.l) + 15} ${x(i) + 5},${y(r.l) + 15}`}
                    style={{ fill: C.up, filter: 'drop-shadow(0 0 3px rgb(var(--c-secondary) / 0.6))' }} />
                )}
                {r.earn && (
                  <g>
                    <circle cx={x(i)} cy={Math.max(9, y(r.h) - 12)} r="7" style={{ fill: C.earn }} />
                    <text x={x(i)} y={Math.max(9, y(r.h) - 12) + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff" fontFamily="Space Grotesk">E</text>
                  </g>
                )}
              </g>
            ))}
          </g>

          {/* last price tag */}
          {last.c >= lo && last.c <= hi && (
            <g>
              <line x1={PAD_L} x2={PAD_L + plotW} y1={y(last.c)} y2={y(last.c)} style={{ stroke: last.c >= last.o ? C.up : C.down }} strokeDasharray="2 3" strokeOpacity="0.7" />
              <rect x={PAD_L + plotW + 1} y={y(last.c) - 9} width={AXIS_W - 2} height="18" rx="3" style={{ fill: last.c >= last.o ? C.up : C.down }} />
              <text x={PAD_L + plotW + 6} y={y(last.c) + 4} fontSize="11" fontWeight="700" fontFamily="JetBrains Mono" style={{ fill: 'rgb(var(--c-surface-container-lowest))' }}>{fmt(last.c)}</text>
            </g>
          )}

          {/* date axis */}
          {dateTicks.map((i) => (
            <text key={rows[i].d} x={x(i)} y={PRICE_H + VOL_H + 14} textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono" style={{ fill: C.axis }}>{dateLabel(rows[i].d)}</text>
          ))}

          {/* crosshair */}
          {hb && (
            <g pointerEvents="none">
              <line x1={x(hover.i)} x2={x(hover.i)} y1={0} y2={PRICE_H + VOL_H} style={{ stroke: C.cross }} strokeDasharray="3 3" />
              {hover.y < PRICE_H && (
                <>
                  <line x1={PAD_L} x2={PAD_L + plotW} y1={hover.y} y2={hover.y} style={{ stroke: C.cross }} strokeDasharray="3 3" />
                  <rect x={PAD_L + plotW + 1} y={hover.y - 9} width={AXIS_W - 2} height="18" rx="3" style={{ fill: C.tagBg }} />
                  <text x={PAD_L + plotW + 6} y={hover.y + 4} fontSize="11" fontFamily="JetBrains Mono" style={{ fill: C.tagFg }}>{fmt(yInv(hover.y))}</text>
                </>
              )}
              <rect x={clamp(x(hover.i) - 44, PAD_L, PAD_L + plotW - 88)} y={PRICE_H + VOL_H + 2} width="88" height="17" rx="3" style={{ fill: C.tagBg }} />
              <text x={clamp(x(hover.i), PAD_L + 44, PAD_L + plotW - 44)} y={PRICE_H + VOL_H + 14} textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono" style={{ fill: C.tagFg }}>
                {parseDay(hb.d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
              </text>
            </g>
          )}

          {/* navigator */}
          <g>
            <rect x={PAD_L} y={navTop} width={plotW} height={NAV_H} rx="4" style={{ fill: 'rgb(var(--c-surface-container) / 0.7)' }} />
            <path d={navPath.area} fill="url(#cc-nav)" />
            <path d={navPath.line} fill="none" style={{ stroke: C.ema9 }} strokeWidth="1" strokeOpacity="0.8" />
            <rect x={PAD_L} y={navTop} width={Math.max(0, navX(view.start) - PAD_L)} height={NAV_H} style={{ fill: 'rgb(var(--c-surface-container-lowest) / 0.65)' }} />
            <rect x={navX(view.end)} y={navTop} width={Math.max(0, PAD_L + plotW - navX(view.end))} height={NAV_H} style={{ fill: 'rgb(var(--c-surface-container-lowest) / 0.65)' }} />
            <rect x={navX(view.start)} y={navTop} width={Math.max(2, navX(view.end) - navX(view.start))} height={NAV_H} rx="3"
              className="cursor-grab" style={{ fill: 'rgb(var(--c-primary) / 0.08)', stroke: 'rgb(var(--c-primary) / 0.8)' }} strokeWidth="1.2" />
            {[view.start, view.end].map((i, k) => (
              <g key={k} className="cursor-ew-resize">
                <rect x={navX(i) - 4} y={navTop + NAV_H / 2 - 11} width="8" height="22" rx="3" style={{ fill: 'rgb(var(--c-primary))' }} />
                <line x1={navX(i) - 1.2} x2={navX(i) - 1.2} y1={navTop + NAV_H / 2 - 5} y2={navTop + NAV_H / 2 + 5} style={{ stroke: 'rgb(var(--c-on-primary))' }} strokeWidth="1" />
                <line x1={navX(i) + 1.2} x2={navX(i) + 1.2} y1={navTop + NAV_H / 2 - 5} y2={navTop + NAV_H / 2 + 5} style={{ stroke: 'rgb(var(--c-on-primary))' }} strokeWidth="1" />
              </g>
            ))}
          </g>
        </svg>

        {hb && <HoverCard r={hb} x={hover.x} y={hover.y} width={width} studies={studies} emaNames={emaNames} />}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-space-sm font-label-sm text-label-sm text-outline">
        <span>
          {longDate(rows[0].d)} → {longDate(rows[rows.length - 1].d)} · {n} trading days
        </span>
        <span className="flex items-center gap-space-md">
          <span className="flex items-center gap-1"><span className="inline-block w-0 h-0 border-x-[5px] border-x-transparent border-b-[8px] border-b-secondary" /> Buy entry</span>
          <span className="flex items-center gap-1"><span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-primary-container text-white text-[9px] font-bold">E</span> Earnings</span>
          <span>Drag to pan · scroll to zoom · double-click to reset</span>
        </span>
      </div>
    </div>
  );
}

function HoverCard({ r, x, y, width, studies, emaNames }) {
  const CARD_W = 236;
  const left = x + 18 + CARD_W > width ? x - 18 - CARD_W : x + 18;
  const top = clamp(y - 40, 4, PRICE_H + VOL_H - 240);
  const up = r.c >= r.o;
  const range = r.h != null && r.l != null ? r.h - r.l : null;
  const rows = [
    ['Open', fmt(r.o)], ['High', fmt(r.h)], ['Low', fmt(r.l)], ['Close', fmt(r.c), up ? 'text-secondary' : 'text-tertiary-container'],
    ['Day range', range != null ? `${fmt(range)} (${((range / r.l) * 100).toFixed(1)}%)` : '—'],
    ['Volume', `${fmtVol(r.v)}${r.volx != null ? ` · ${r.volx.toFixed(2)}× avg` : ''}`],
  ];
  const ind = [
    studies.ema && studies.emaFast !== false && [emaNames[0], fmt(r.e9)], studies.ema && studies.emaSlow !== false && [emaNames[1], fmt(r.e21)],
    studies.vwap && ['VWAP 20D', fmt(r.vwap)], studies.bb && ['BB upper', fmt(r.bbu)], studies.bb && ['BB lower', fmt(r.bbl)],
    studies.supertrend && ['Supertrend', fmt(r.st)], ['RSI 14', r.rsi != null ? r.rsi.toFixed(1) : '—'],
  ].filter(Boolean);
  return (
    <div
      className="infotip pointer-events-none absolute z-20"
      style={{ left, top, width: CARD_W, '--tip-accent': up ? 'var(--c-secondary)' : 'var(--c-tertiary-container)' }}
    >
      <div className="h-[3px] infotip-stripe rounded-t-xl" />
      <div className="px-space-md pt-space-sm pb-space-md flex flex-col gap-space-sm">
        <div className="flex items-start justify-between gap-space-sm">
          <div className="flex flex-col">
            <span className="font-headline-sm text-headline-sm text-on-surface leading-tight">{parseDay(r.d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider">{parseDay(r.d).toLocaleDateString('en-US', { weekday: 'long' })}</span>
          </div>
          {r.chg != null && (
            <span className={cx('px-1.5 py-0.5 rounded font-data-mono-sm text-data-mono-sm font-bold', r.chg >= 0 ? 'bg-secondary/15 text-secondary' : 'bg-tertiary-container/15 text-tertiary-container')}>
              {r.chg >= 0 ? '▲ +' : '▼ '}{r.chg.toFixed(2)}%
            </span>
          )}
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-space-md gap-y-0.5 m-0 font-data-mono-sm text-data-mono-sm">
          {rows.map(([k, v, tone]) => (
            <div key={k} className="contents">
              <dt className="text-outline">{k}</dt>
              <dd className={cx('m-0 text-right font-semibold', tone ?? 'text-on-surface')}>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="h-px bg-outline-variant/40" />
        <dl className="grid grid-cols-[auto_1fr] gap-x-space-md gap-y-0.5 m-0 font-data-mono-sm text-data-mono-sm">
          {ind.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-outline">{k}</dt>
              <dd className="m-0 text-right text-on-surface-variant">{v}</dd>
            </div>
          ))}
        </dl>
        {(r.sig || r.entry || r.earn) && (
          <div className="flex flex-wrap items-center gap-1">
            {r.sig && <span className={cx('px-1.5 py-0.5 rounded font-data-mono-sm text-data-mono-sm font-bold', ratingChip(r.sig))}>{r.sig}</span>}
            {r.entry && <span className="px-1.5 py-0.5 rounded font-label-sm text-label-sm bg-secondary/15 text-secondary">▲ New {r.entry === 'STRONG BUY' ? 'Strong Buy' : 'Buy'} entry</span>}
            {r.earn && (
              <span className="px-1.5 py-0.5 rounded font-label-sm text-label-sm bg-primary-container/20 text-primary">
                Earnings{r.earn.q ? ` ${r.earn.q}` : ''}{r.earn.eps != null ? ` · EPS ${r.earn.eps}` : ''}{r.earn.est != null ? ` vs ${r.earn.est}` : ''}{r.earn.sur != null ? ` (${r.earn.sur > 0 ? '+' : ''}${r.earn.sur}%)` : ''}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
