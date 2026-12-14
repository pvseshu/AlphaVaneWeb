/** @type {import('tailwindcss').Config} */
// Design tokens mirror the "Quantitative Intelligence Terminal" design system (DESIGN.md).
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // A few mock-api payloads carry swatch classes (legend dots / attribution bars) directly.
  safelist: [
    'bg-secondary', 'bg-secondary-fixed', 'bg-secondary-fixed-dim', 'bg-secondary-container',
    'bg-primary', 'bg-primary-container', 'bg-tertiary', 'bg-tertiary-container', 'bg-error', 'bg-outline',
    'bg-caution', 'bg-amber',
  ],
  theme: {
    extend: {
      colors: {
        // Values live in src/index.css as CSS variables (dark + light themes).
        'surface-container-low': 'rgb(var(--c-surface-container-low) / <alpha-value>)',
        'inverse-surface': 'rgb(var(--c-inverse-surface) / <alpha-value>)',
        'primary-fixed-dim': 'rgb(var(--c-primary-fixed-dim) / <alpha-value>)',
        'background': 'rgb(var(--c-background) / <alpha-value>)',
        'surface': 'rgb(var(--c-surface) / <alpha-value>)',
        'on-secondary-fixed': 'rgb(var(--c-on-secondary-fixed) / <alpha-value>)',
        'surface-container-high': 'rgb(var(--c-surface-container-high) / <alpha-value>)',
        'on-tertiary': 'rgb(var(--c-on-tertiary) / <alpha-value>)',
        'surface-tint': 'rgb(var(--c-surface-tint) / <alpha-value>)',
        'tertiary-fixed-dim': 'rgb(var(--c-tertiary-fixed-dim) / <alpha-value>)',
        'inverse-primary': 'rgb(var(--c-inverse-primary) / <alpha-value>)',
        'on-tertiary-container': 'rgb(var(--c-on-tertiary-container) / <alpha-value>)',
        'on-secondary-container': 'rgb(var(--c-on-secondary-container) / <alpha-value>)',
        'surface-variant': 'rgb(var(--c-surface-variant) / <alpha-value>)',
        'secondary-fixed': 'rgb(var(--c-secondary-fixed) / <alpha-value>)',
        'outline-variant': 'rgb(var(--c-outline-variant) / <alpha-value>)',
        'secondary-fixed-dim': 'rgb(var(--c-secondary-fixed-dim) / <alpha-value>)',
        'tertiary-fixed': 'rgb(var(--c-tertiary-fixed) / <alpha-value>)',
        'error': 'rgb(var(--c-error) / <alpha-value>)',
        'tertiary': 'rgb(var(--c-tertiary) / <alpha-value>)',
        'tertiary-container': 'rgb(var(--c-tertiary-container) / <alpha-value>)',
        'on-primary-fixed': 'rgb(var(--c-on-primary-fixed) / <alpha-value>)',
        'secondary': 'rgb(var(--c-secondary) / <alpha-value>)',
        'on-tertiary-fixed': 'rgb(var(--c-on-tertiary-fixed) / <alpha-value>)',
        'error-container': 'rgb(var(--c-error-container) / <alpha-value>)',
        'surface-dim': 'rgb(var(--c-surface-dim) / <alpha-value>)',
        'surface-container-lowest': 'rgb(var(--c-surface-container-lowest) / <alpha-value>)',
        'on-surface': 'rgb(var(--c-on-surface) / <alpha-value>)',
        'outline': 'rgb(var(--c-outline) / <alpha-value>)',
        'on-secondary-fixed-variant': 'rgb(var(--c-on-secondary-fixed-variant) / <alpha-value>)',
        'surface-bright': 'rgb(var(--c-surface-bright) / <alpha-value>)',
        'secondary-container': 'rgb(var(--c-secondary-container) / <alpha-value>)',
        'on-primary-container': 'rgb(var(--c-on-primary-container) / <alpha-value>)',
        'on-primary-fixed-variant': 'rgb(var(--c-on-primary-fixed-variant) / <alpha-value>)',
        'on-surface-variant': 'rgb(var(--c-on-surface-variant) / <alpha-value>)',
        'inverse-on-surface': 'rgb(var(--c-inverse-on-surface) / <alpha-value>)',
        'surface-container': 'rgb(var(--c-surface-container) / <alpha-value>)',
        'surface-container-highest': 'rgb(var(--c-surface-container-highest) / <alpha-value>)',
        'primary-container': 'rgb(var(--c-primary-container) / <alpha-value>)',
        'on-error': 'rgb(var(--c-on-error) / <alpha-value>)',
        'on-tertiary-fixed-variant': 'rgb(var(--c-on-tertiary-fixed-variant) / <alpha-value>)',
        'on-background': 'rgb(var(--c-on-background) / <alpha-value>)',
        'on-error-container': 'rgb(var(--c-on-error-container) / <alpha-value>)',
        'primary': 'rgb(var(--c-primary) / <alpha-value>)',
        'on-primary': 'rgb(var(--c-on-primary) / <alpha-value>)',
        'primary-fixed': 'rgb(var(--c-primary-fixed) / <alpha-value>)',
        'on-secondary': 'rgb(var(--c-on-secondary) / <alpha-value>)',
        'warn': 'rgb(var(--c-warn) / <alpha-value>)',
        'amber': 'rgb(var(--c-amber) / <alpha-value>)',
        'caution': 'rgb(var(--c-caution) / <alpha-value>)',
      },
      borderRadius: { DEFAULT: '0.25rem', lg: '0.5rem', xl: '0.75rem', full: '9999px' },
      spacing: {
        'space-xl': '1rem', 'space-xs': '0.25rem', 'space-sm': '0.375rem',
        'space-md': '0.5rem', 'space-lg': '0.75rem',
        // Layout rhythm is theme-dependent (light mode breathes more); values live in index.css.
        // `space-*` aliases exist because pages use both spellings (gap-gutter / gap-space-gutter).
        margin: 'var(--sp-margin)', 'space-margin': 'var(--sp-margin)',
        gutter: 'var(--sp-gutter)', 'space-gutter': 'var(--sp-gutter)',
      },
      fontFamily: {
        'label-sm': ['Space Grotesk'], 'data-mono-lg': ['JetBrains Mono'], 'data-mono-md': ['JetBrains Mono'],
        'body-md': ['Space Grotesk'], 'headline-sm': ['Space Grotesk'], 'headline-lg': ['Space Grotesk'],
        'body-sm': ['Space Grotesk'], 'data-mono-sm': ['JetBrains Mono'], 'label-md': ['Space Grotesk'],
        'headline-md': ['Space Grotesk'],
      },
      fontSize: {
        // Sizes bumped ~2px (2026-11-27) for readability; previous values in comments.
        'label-sm': ['0.8125rem', { lineHeight: '1.0625rem', letterSpacing: '0.04em', fontWeight: '500' }],      // was 11px
        'data-mono-lg': ['1.25rem', { lineHeight: '1.625rem', fontWeight: '500' }],                              // was 18px
        'data-mono-md': ['0.9375rem', { lineHeight: '1.375rem', fontWeight: '500' }],                            // was 13px
        'body-md': ['1rem', { lineHeight: '1.5rem', fontWeight: '400' }],                                        // was 14px
        'headline-sm': ['1.125rem', { lineHeight: '1.5rem', letterSpacing: '0em', fontWeight: '600' }],          // was 16px
        'headline-lg': ['1.75rem', { lineHeight: '2.125rem', letterSpacing: '-0.02em', fontWeight: '600' }],     // was 24px
        'body-sm': ['0.875rem', { lineHeight: '1.25rem', fontWeight: '400' }],                                   // was 12px
        'data-mono-sm': ['0.8125rem', { lineHeight: '1.125rem', fontWeight: '400' }],                            // was 11px
        'label-md': ['0.875rem', { lineHeight: '1.25rem', letterSpacing: '0.02em', fontWeight: '500' }],         // was 12px
        'headline-md': ['1.375rem', { lineHeight: '1.75rem', letterSpacing: '-0.01em', fontWeight: '600' }],     // was 20px
      },
    },
  },
  plugins: [],
};
