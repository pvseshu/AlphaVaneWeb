import { cx } from '../../utils/cx';

/** Material Symbols Outlined glyph. Pass `fill` for the filled variant. */
export default function Icon({ name, className, fill = false, style }) {
  return (
    <span
      className={cx('material-symbols-outlined', className)}
      style={fill ? { fontVariationSettings: "'FILL' 1", ...style } : style}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
