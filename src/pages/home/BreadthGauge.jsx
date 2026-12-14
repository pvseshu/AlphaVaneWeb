import Icon from '../../components/common/Icon';
import InfoTip from '../../components/common/InfoTip';
import { cx } from '../../utils/cx';

/* Fear & Greed style bands. Full class strings so Tailwind keeps them. */
export const BANDS = [
  { from: 0, to: 25, label: 'Extreme Fear', text: 'text-error-container', bg: 'bg-error-container', chip: 'bg-error-container/15 text-error-container', edge: 'border-error-container', tint: 'bg-error-container/5' },
  { from: 25, to: 45, label: 'Fear', text: 'text-tertiary', bg: 'bg-tertiary', chip: 'bg-tertiary/15 text-tertiary', edge: 'border-tertiary', tint: 'bg-tertiary/5' },
  { from: 45, to: 55, label: 'Neutral', text: 'text-outline', bg: 'bg-outline', chip: 'bg-outline/15 text-outline', edge: 'border-outline', tint: 'bg-outline/5' },
  { from: 55, to: 75, label: 'Greed', text: 'text-secondary', bg: 'bg-secondary', chip: 'bg-secondary/15 text-secondary', edge: 'border-secondary', tint: 'bg-secondary/5' },
  { from: 75, to: 100, label: 'Extreme Greed', text: 'text-secondary-container', bg: 'bg-secondary-container', chip: 'bg-secondary-container/15 text-secondary-container', edge: 'border-secondary-container', tint: 'bg-secondary-container/5' },
];
// Same cut-offs as the API's fg_label: <25, <45, <=55, <=75, above.
export const bandOf = (v) => BANDS[v < 25 ? 0 : v < 45 ? 1 : v <= 55 ? 2 : v <= 75 ? 3 : 4];

/* ------------------------------ Semicircle gauge ------------------------------ */
const CX = 60, CY = 58, R = 46;
const pt = (v, r = R) => {
  const a = Math.PI * (1 - v / 100); // 0 -> left, 100 -> right
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
};
const arc = (a, b) => {
  const [x1, y1] = pt(a), [x2, y2] = pt(b);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

function BandGauge({ value }) {
  const active = bandOf(value);
  const [nx, ny] = pt(value, R - 14);
  const [dx, dy] = pt(value);
  return (
    <svg viewBox="0 0 120 64" className="w-full max-w-[200px]" aria-hidden>
      {BANDS.map((b) => (
        <path
          key={b.label}
          d={arc(b.from + 0.8, b.to - 0.8)}
          className={cx(b.text, 'transition-opacity duration-300')}
          stroke="currentColor"
          strokeWidth="9"
          fill="none"
          strokeLinecap="butt"
          opacity={b === active ? 1 : 0.22}
        />
      ))}
      <line x1={CX} y1={CY} x2={nx} y2={ny} className="text-on-surface" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx={CX} cy={CY} r="3.5" className="text-on-surface" fill="currentColor" />
      <circle cx={dx} cy={dy} r="5.5" className={active.text} fill="currentColor" stroke="rgb(var(--c-surface-container-lowest))" strokeWidth="2" />
    </svg>
  );
}

/* ---------------------------------- Tooltip ---------------------------------- */
function BreadthInfo({ house }) {
  const info = house.info;
  return (
    <InfoTip title="Breadth Index" accent="primary" label="How the Breadth Index is calculated">
      {info?.method && <p className="font-body-sm text-body-sm text-on-surface-variant">{info.method}</p>}
      {info?.components?.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">Today’s checks (0–100)</span>
          {info.components.map((c) => {
            const b = bandOf(c.value);
            return (
              <div key={c.label} title={c.hint} className="grid grid-cols-[1fr_72px_26px] items-center gap-2">
                <span className="font-body-sm text-body-sm text-on-surface-variant truncate">{c.label}</span>
                <div className="h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                  <div className={cx('h-full rounded-full', b.bg)} style={{ width: `${c.value}%` }} />
                </div>
                <span className={cx('font-data-mono-sm text-data-mono-sm text-right font-semibold', b.text)}>{c.value}</span>
              </div>
            );
          })}
          <div className="grid grid-cols-[1fr_72px_26px] items-center gap-2 pt-1 mt-0.5 border-t border-outline-variant/30">
            <span className="font-body-sm text-body-sm text-on-surface font-semibold">Average</span>
            <span />
            <span className={cx('font-data-mono-sm text-data-mono-sm text-right font-bold', bandOf(house.value).text)}>{house.value}</span>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-1">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">Scale</span>
        <div className="flex h-1.5 rounded-full overflow-hidden">
          {BANDS.map((b) => <div key={b.label} className={b.bg} style={{ width: `${b.to - b.from}%` }} />)}
        </div>
        <div className="flex justify-between font-data-mono-sm text-[10px] text-outline">
          <span>0 Extreme Fear</span><span>25</span><span>45</span><span>55</span><span>75</span><span>Extreme Greed 100</span>
        </div>
      </div>
    </InfoTip>
  );
}

/* ----------------------------------- Card ----------------------------------- */
export default function BreadthGauge({ house, onOpen }) {
  const band = bandOf(house.value);
  const chg = house.change;
  const open = (e) => {
    if (e.type === 'keydown' && (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' '))) return;
    e.preventDefault();
    onOpen?.();
  };
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={open}
      title="Click to see the Breadth Index history"
      className="group relative flex flex-col items-center text-center rounded-lg -m-1 p-1 cursor-pointer transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
    >
      <div className="flex items-center gap-1">
        <span className="font-label-sm text-label-sm text-on-surface font-semibold tracking-wider uppercase">{house.title}</span>
        <BreadthInfo house={house} />
      </div>
      <BandGauge value={house.value} />
      <div className="-mt-1 flex items-baseline gap-1.5">
        <span className={cx('font-data-mono-lg text-[1.75rem] leading-none font-bold', band.text)}>{house.value}</span>
        {chg != null && (
          <span className={cx('font-data-mono-sm text-data-mono-sm font-medium', chg > 0 ? 'text-secondary' : chg < 0 ? 'text-error' : 'text-outline')}>
            {chg > 0 ? '▲' : chg < 0 ? '▼' : '•'} {Math.abs(chg)}
          </span>
        )}
      </div>
      <span className={cx('mt-1 px-2 py-0.5 rounded-full font-label-sm text-label-sm uppercase tracking-wide font-bold', band.chip)}>{house.label}</span>
      <span className="mt-1 flex items-center gap-0.5 font-data-mono-sm text-[11px] text-outline group-hover:text-primary transition-colors">
        <Icon name="show_chart" className="text-[14px]" />View history
      </span>
    </div>
  );
}

