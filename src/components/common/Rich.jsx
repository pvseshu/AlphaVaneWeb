import { Fragment } from 'react';

/**
 * Inline rich-text for API payloads: an array of plain strings and [text, style] pairs.
 *   ["Johansen p=", ["0.018", "up"], " (Trace Stat)"]
 * Styles are semantic keys so the payload never carries raw class names.
 */
const STYLE = {
  up: 'text-secondary',
  upMedium: 'text-secondary font-medium',
  upSemibold: 'text-secondary font-semibold',
  upBold: 'text-secondary font-bold',
  primary: 'text-primary',
  primaryMedium: 'text-primary font-medium',
  primaryBold: 'text-primary font-bold',
  primarySemibold: 'text-primary font-semibold',
  default: 'text-on-surface',
  defaultSemibold: 'text-on-surface font-semibold',
  defaultBold: 'text-on-surface font-bold',
  defaultMono: 'text-on-surface font-data-mono-sm font-bold',
  muted: 'text-on-surface-variant',
  mutedMedium: 'text-on-surface-variant font-medium',
  tertiaryMedium: 'text-tertiary font-medium',
  errorSemibold: 'text-error font-semibold',
  outline: 'text-outline',
  outlineSemibold: 'text-outline font-semibold',
  outlineMedium: 'text-outline font-medium',
  error: 'text-error',
  tertiary: 'text-tertiary',
  strike: 'line-through text-outline',
};

export default function Rich({ value }) {
  if (value == null) return null;
  if (typeof value === 'string') return value;
  return value.map((part, i) =>
    typeof part === 'string' ? (
      <Fragment key={i}>{part}</Fragment>
    ) : (
      <span key={i} className={STYLE[part[1]] ?? ''}>
        {part[0]}
      </span>
    ),
  );
}
