import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';
import { cx } from '../../utils/cx';

const WIDTH = 300;
const GAP = 10;

/**
 * Small "i" trigger that opens a styled info card on hover / focus / tap.
 * The card is portalled to <body> so panels with overflow never clip it, and it flips above
 * the trigger and clamps to the viewport edges when there is no room.
 *
 *   <InfoTip accent="secondary" title="Strong Buy">...content...</InfoTip>
 *
 * accent: a theme colour token (secondary, primary, error, tertiary-container, outline) used for
 * the glow, top stripe and title.
 */
export default function InfoTip({ title, accent = 'primary', children, className, label = 'More information' }) {
  const trigger = useRef(null);
  const card = useRef(null);
  const hideTimer = useRef(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);

  const show = useCallback(() => { clearTimeout(hideTimer.current); setOpen(true); }, []);
  const hide = useCallback(() => { clearTimeout(hideTimer.current); hideTimer.current = setTimeout(() => setOpen(false), 120); }, []);
  useEffect(() => () => clearTimeout(hideTimer.current), []);

  const place = useCallback(() => {
    const t = trigger.current?.getBoundingClientRect();
    const h = card.current?.offsetHeight ?? 0;
    if (!t) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const width = Math.min(WIDTH, vw - 16);
    const left = Math.min(Math.max(8, t.left + t.width / 2 - width / 2), vw - width - 8);
    const below = t.bottom + GAP + h <= vh - 8 || t.top - GAP - h < 8;
    const top = below ? t.bottom + GAP : t.top - GAP - h;
    const arrow = Math.min(Math.max(14, t.left + t.width / 2 - left), width - 14);
    setPos({ left, top, width, below, arrow });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;  // placed again before paint on the next open
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); };
  }, [open, place]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onDown = (e) => {
      if (!trigger.current?.contains(e.target) && !card.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-expanded={open}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        // Inside a link card: tapping the icon toggles the tip instead of navigating.
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((o) => !o); }}
        className={cx(
          'inline-flex items-center justify-center w-5 h-5 rounded-full text-outline transition-all duration-150',
          'hover:text-on-surface hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
          open && 'text-on-surface bg-surface-container-highest',
          className,
        )}
      >
        <Icon name="info" className="text-[15px]" />
      </button>
      {open && createPortal(
        <div
          ref={card}
          role="tooltip"
          onMouseEnter={show}
          onMouseLeave={hide}
          style={{
            left: pos?.left ?? -9999, top: pos?.top ?? -9999, width: pos?.width ?? WIDTH,
            '--tip-accent': `var(--c-${accent})`,
          }}
          className={cx('infotip fixed z-[100] text-left', pos && (pos.below ? 'infotip-in-down' : 'infotip-in-up'))}
        >
          <span
            aria-hidden
            className={cx('infotip-arrow', pos?.below ? '-top-[6px] border-l border-t' : '-bottom-[6px] border-r border-b')}
            style={{ left: (pos?.arrow ?? 20) - 6 }}
          />
          <div className="relative rounded-xl overflow-hidden">
            <div className="h-[3px] infotip-stripe" />
            <div className="px-space-lg pt-space-md pb-space-lg flex flex-col gap-space-md">
              {title && <div className="font-headline-sm text-headline-sm infotip-title leading-tight">{title}</div>}
              {children}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

/** A labelled row inside an InfoTip: small caps label over body text. */
export function TipRow({ icon, label, children }) {
  return (
    <div className="flex gap-space-sm">
      {icon && <Icon name={icon} className="text-[16px] mt-0.5 infotip-title opacity-80 shrink-0" />}
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">{label}</span>
        <span className="font-body-sm text-body-sm text-on-surface-variant">{children}</span>
      </div>
    </div>
  );
}
