/**
 * Light-mode colour schemes. The colours themselves live in index.css (keyed by `id` via
 * <html data-scheme="...">); `banner` / `accent` here are only for the picker's swatches.
 */
export const LIGHT_SCHEMES = [
  { id: 'graphite', label: 'Graphite', banner: '#1f2933', accent: '#006fcf' },
  { id: 'classic', label: 'Classic White', banner: '#ffffff', accent: '#006fcf' },
  { id: 'teal', label: 'Deep Teal', banner: '#0f3d3e', accent: '#00897b' },
  { id: 'indigo', label: 'Indigo', banner: '#2d2b55', accent: '#544ac4' },
  { id: 'report', label: 'Amex Blue', banner: '#00175a', accent: '#006fcf' },
  { id: 'sunset', label: 'Sunset', banner: '#2c2420', accent: '#ef6c00' },
];

export const DEFAULT_SCHEME = 'graphite';
export const SCHEME_STORAGE_KEY = 'alphavane-scheme';
