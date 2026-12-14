import { cx } from '../../utils/cx';

/**
 * Segmented toggle used for timeframe pickers and tab strips throughout the terminal.
 * `options` may be strings or { value, label } objects.
 */
export default function Segmented({
  options,
  value,
  onChange,
  className = 'flex items-center bg-surface-container-lowest p-0.5 rounded',
  itemClassName = 'px-space-xs py-0.5 rounded font-data-mono-sm text-data-mono-sm',
  activeClassName = 'font-semibold bg-surface-container-high text-primary',
  inactiveClassName = 'text-outline hover:text-on-surface',
}) {
  return (
    <div className={className} role="tablist">
      {options.map((opt) => {
        const v = typeof opt === 'string' ? opt : opt.value;
        const label = typeof opt === 'string' ? opt : opt.label;
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(v)}
            className={cx(itemClassName, active ? activeClassName : inactiveClassName)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
