/**
 * Semantic tone -> Tailwind classes. Mock data carries tones ("up", "down", ...) rather
 * than raw class names, mirroring how a real API would return directional signals.
 * Full class strings are kept literal so Tailwind's JIT picks them up.
 */
export const TEXT = {
  up: 'text-secondary',
  strongUp: 'text-secondary-container',
  down: 'text-error',
  strongDown: 'text-tertiary-container',
  tertiary: 'text-tertiary',
  neutral: 'text-outline',
  muted: 'text-on-surface-variant',
  primary: 'text-primary',
  default: 'text-on-surface',
  warn: 'text-warn',
};

export const BG = {
  up: 'bg-secondary',
  strongUp: 'bg-secondary-container',
  down: 'bg-error',
  strongDown: 'bg-tertiary-container',
  neutral: 'bg-outline',
  primary: 'bg-primary',
  muted: 'bg-surface-container-highest',
  warn: 'bg-warn',
};

/** Soft chip fill + text for each tone. */
export const CHIP = {
  strongUp: 'bg-secondary-container/20 text-secondary-container',
  up: 'bg-secondary/20 text-secondary',
  neutral: 'bg-surface-container-highest text-on-surface-variant',
  muted: 'bg-surface-container-highest text-outline',
  down: 'bg-error-container/20 text-error',
  strongDown: 'bg-tertiary-container/20 text-tertiary-container',
  primary: 'bg-primary/20 text-primary',
  primaryContainer: 'bg-primary-container/20 text-primary',
  plain: 'bg-surface-container text-on-surface-variant',
  high: 'bg-surface-container-high text-outline',
  warn: 'bg-warn/20 text-warn',
};

/** Recommendation scale used across Signals, Home and Stock pages. */
export const RATING_TONE = {
  'STRONG BUY': 'strongUp',
  BUY: 'up',
  HOLD: 'neutral',
  SELL: 'down',
  'STRONG SELL': 'strongDown',
};

export const text = (tone) => TEXT[tone] ?? TEXT.default;
export const bg = (tone) => BG[tone] ?? BG.neutral;
export const chip = (tone) => CHIP[tone] ?? CHIP.plain;
export const ratingChip = (rating) => chip(RATING_TONE[rating?.toUpperCase()] ?? 'neutral');
