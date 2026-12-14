import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../components/common/Icon';
import Segmented from '../../components/common/Segmented';
import { useGetBreadthHistoryQuery } from '../../services/api';
import { cx } from '../../utils/cx';
import { BANDS, bandOf } from './BreadthGauge';

const RANGES = [
  { value: 63, label: '3M' }, { value: 126, label: '6M' }, { value: 252, label: '1Y' },
  { value: 504, label: '2Y' }, { value: 1260, label: '5Y' }, { value: 0, label: 'All' },
];
const W = 1000, H = 300, PAD_L = 34, PAD_B = 22;
const PW = W - PAD_L, PH = H - PAD_B;

const fmt = (d, opts = { month: 'short', day: 'numeric', year: 'numeric' }) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, opts);

function xTicks(pts) {
  // Month starts for short ranges, year starts for long ones.
  const long = pts.length > 600;
  const out = [];
  let last = '';
  pts.forEach((p, i) => {
    const key = long ? p.d.slice(0, 4) : p.d.slice(0, 7);
    if (i > 0 && key !== last) out.push({ i, label: long ? key : fmt(p.d, { month: 'short', year: '2-digit' }) });
    last = key;
  });
  const step = Math.ceil(out.length / 10);
  return out.filter((_, k) => k % step === 0);
}

function Stats({ pts }) {
  const vals = pts.map((p) => p.v);
  const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  const hiI = vals.indexOf(Math.max(...vals)), loI = vals.indexOf(Math.min(...vals));
  const counts = BANDS.map((b) => vals.filter((v) => bandOf(v) === b).length);
  const cell = (label, v, sub) => (
    <div className="flex flex-col px-space-sm py-1.5 rounded bg-surface-container">
      <span className="font-label-sm text-[11px] uppercase tracking-wider text-outline">{label}</span>
      <span className={cx('font-data-mono-md text-data-mono-md font-bold', bandOf(v).text)}>{v} <span className="font-normal text-[11px]">{bandOf(v).label}</span></span>
      {sub && <span className="font-data-mono-sm text-[11px] text-outline">{sub}</span>}
    </div>
  );
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-space-xs">
      {cell('Latest', vals[vals.length - 1], fmt(pts[pts.length - 1].d))}
      {cell('Average', avg, `${pts.length} days`)}
      {cell('High', vals[hiI], fmt(pts[hiI].d))}
      {cell('Low', vals[loI], fmt(pts[loI].d))}
      <div className="flex flex-col gap-1 px-space-sm py-1.5 rounded bg-surface-container col-span-2 md:col-span-1">
        <span className="font-label-sm text-[11px] uppercase tracking-wider text-outline">Time in each zone</span>
        <div className="flex h-2 rounded-full overflow-hidden">
          {BANDS.map((b, k) => counts[k] > 0 && (
            <div key={b.label} className={b.bg} style={{ width: `${(counts[k] / vals.length) * 100}%` }} title={`${b.label}: ${Math.round((counts[k] / vals.length) * 100)}%`} />
          ))}
        </div>
        <div className="flex justify-between font-data-mono-sm text-[10px]">
          {BANDS.map((b, k) => <span key={b.label} className={b.text} title={b.label}>{Math.round((counts[k] / vals.length) * 100)}%</span>)}
        </div>
      </div>
    </div>
  );
}

function HoverCard({ p, components, x }) {
  const b = bandOf(p.v);
  const left = x > W * 0.62;
  return (
    <div
      className="absolute top-2 z-10 w-60 rounded-lg bg-surface-container-low border border-outline-variant/40 shadow-lg p-space-sm pointer-events-none"
      style={left ? { right: `${((W - x) / W) * 100 + 1.5}%` } : { left: `${(x / W) * 100 + 1.5}%` }}
    >
      <div className="flex items-baseline justify-between">
        <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{fmt(p.d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
      </div>
      <div className="flex items-baseline gap-2 mb-1">
        <span className={cx('font-data-mono-lg text-[1.5rem] font-bold leading-tight', b.text)}>{p.v}</span>
        <span className={cx('px-1.5 rounded-full font-label-sm text-[11px] uppercase font-bold', b.chip)}>{b.label}</span>
      </div>
      {p.p?.map((val, k) => (
        <div key={components[k]} className="grid grid-cols-[1fr_56px_22px] items-center gap-1.5">
          <span className="font-body-sm text-[12px] text-on-surface-variant truncate">{components[k]}</span>
          <div className="h-1 rounded-full bg-surface-container-high overflow-hidden">
            <div className={cx('h-full', bandOf(val).bg)} style={{ width: `${val}%` }} />
          </div>
          <span className={cx('font-data-mono-sm text-[11px] text-right', bandOf(val).text)}>{val}</span>
        </div>
      ))}
    </div>
  );
}

function BigChart({ pts, components }) {
  const [hover, setHover] = useState(null);
  const x = (i) => PAD_L + (pts.length > 1 ? (i / (pts.length - 1)) * PW : 0);
  const y = (v) => PH - (v / 100) * PH;
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  const ticks = useMemo(() => xTicks(pts), [pts]);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const fx = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((fx - PAD_L) / PW) * (pts.length - 1));
    setHover(Math.min(Math.max(i, 0), pts.length - 1));
  };

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full h-[320px] cursor-crosshair" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="bh-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--c-primary))" stopOpacity="0.22" />
            <stop offset="100%" stopColor="rgb(var(--c-primary))" stopOpacity="0" />
          </linearGradient>
        </defs>
        {BANDS.map((b) => (
          <rect key={b.label} x={PAD_L} width={PW} y={y(b.to)} height={y(b.from) - y(b.to)} className={b.text} fill="currentColor" opacity="0.07" />
        ))}
        {[25, 45, 55, 75].map((g) => (
          <line key={g} x1={PAD_L} x2={W} y1={y(g)} y2={y(g)} className="text-outline" stroke="currentColor" strokeOpacity="0.3" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        ))}
        {ticks.map((t) => (
          <line key={t.i} x1={x(t.i)} x2={x(t.i)} y1="0" y2={PH} className="text-outline" stroke="currentColor" strokeOpacity="0.12" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={`${line} L${x(pts.length - 1)} ${PH} L${PAD_L} ${PH} Z`} fill="url(#bh-area)" />
        <path d={line} className="text-primary" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {hover != null && (
          <line x1={x(hover)} x2={x(hover)} y1="0" y2={PH} className="text-on-surface" stroke="currentColor" strokeOpacity="0.5" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      {/* Axis labels as HTML so they are not stretched by the SVG */}
      {[0, 25, 45, 55, 75, 100].map((g) => (
        <span key={g} className="absolute left-0 font-data-mono-sm text-[10px] text-outline -translate-y-1/2" style={{ top: `${(y(g) / H) * 320}px` }}>{g}</span>
      ))}
      {ticks.map((t) => (
        <span key={t.i} className="absolute bottom-0 font-data-mono-sm text-[10px] text-outline -translate-x-1/2" style={{ left: `${(x(t.i) / W) * 100}%` }}>{t.label}</span>
      ))}
      {hover != null && (
        <>
          <span
            className={cx('absolute w-2.5 h-2.5 rounded-full -translate-x-1/2 -translate-y-1/2 ring-2 ring-surface-container-low pointer-events-none', bandOf(pts[hover].v).bg)}
            style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(pts[hover].v) / H) * 320}px` }}
          />
          <HoverCard p={pts[hover]} components={components} x={x(hover)} />
        </>
      )}
    </div>
  );
}

export default function BreadthHistoryModal({ onClose }) {
  const { data, isLoading, isError } = useGetBreadthHistoryQuery();
  const [range, setRange] = useState(252);
  const box = useRef(null);
  const pts = useMemo(() => {
    const all = data?.points ?? [];
    return range ? all.slice(-range) : all;
  }, [data, range]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    box.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-space-md" onClick={onClose}>
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Breadth Index history"
        className="w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-surface-container-low border border-outline-variant/50 rounded-xl shadow-md p-space-md flex flex-col gap-space-sm outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-space-sm">
          <div className="flex items-center gap-space-xs">
            <Icon name="monitoring" className="text-[20px] text-primary" />
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Breadth Index history</h2>
              {data && <span className="font-data-mono-sm text-[11px] text-outline">{data.universe} · daily · hover the chart for each day’s 6 checks</span>}
            </div>
          </div>
          <div className="flex items-center gap-space-sm">
            <Segmented options={RANGES} value={range} onChange={setRange} />
            <button type="button" onClick={onClose} aria-label="Close" className="w-7 h-7 rounded-full flex items-center justify-center text-outline hover:text-on-surface hover:bg-surface-container-high">
              <Icon name="close" className="text-[18px]" />
            </button>
          </div>
        </div>

        {isLoading && <div className="h-[320px] flex items-center justify-center font-data-mono-sm text-outline">Loading history…</div>}
        {isError && <div className="h-[320px] flex items-center justify-center font-data-mono-sm text-error">Could not load the history.</div>}
        {pts.length > 1 && (
          <>
            <Stats pts={pts} />
            <BigChart pts={pts} components={data.components} />
            <div className="flex flex-wrap items-center gap-x-space-md gap-y-1 font-data-mono-sm text-[11px]">
              {BANDS.map((b) => (
                <span key={b.label} className="flex items-center gap-1 text-on-surface-variant">
                  <span className={cx('w-2.5 h-2.5 rounded-sm', b.bg)} />{b.label} <span className="text-outline">{b.from}–{b.to}</span>
                </span>
              ))}
            </div>
            {data.note && <p className="font-body-sm text-[12px] text-outline">{data.note}</p>}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
