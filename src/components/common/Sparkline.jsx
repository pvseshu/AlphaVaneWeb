/** Axis-less micro trend line. `d` is an SVG path in the given viewBox. */
export default function Sparkline({ d, className, viewBox = '0 0 48 16', strokeWidth = 1.25, round = true, cap }) {
  return (
    <svg className={className} fill="none" viewBox={viewBox}>
      <path
        d={d}
        stroke="currentColor"
        strokeLinecap={cap ?? (round ? 'round' : undefined)}
        strokeLinejoin={round ? 'round' : undefined}
        strokeWidth={strokeWidth}
      />
    </svg>
  );
}

