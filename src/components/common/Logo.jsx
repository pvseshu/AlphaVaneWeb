import { cx } from '../../utils/cx';

/**
 * AlphaVane mark, drawn inline so it follows the active theme / colour scheme:
 * accent-coloured tile, white signal trace, live "up" dot. (public/assets/logo.svg is the static favicon-style copy.)
 */
export default function Logo({ className }) {
  return (
    <svg className={cx('shrink-0', className)} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" className="fill-primary-container" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="6.5" fill="none" stroke="white" strokeOpacity="0.22" />
      <path d="M4 20h5l3-9 4 14 4-18 3 13h5" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="28" cy="20" r="2.2" className="fill-secondary-fixed" stroke="white" strokeWidth="0.8" />
    </svg>
  );
}
