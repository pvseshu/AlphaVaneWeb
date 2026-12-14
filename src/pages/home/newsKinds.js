/** Story types set by the AI with the rating (AlphaVaneAPI news/pipeline.py KINDS). */
export const KINDS = [
  { value: 'NEWS', label: 'News', tip: 'Something actually happened or was officially said', cls: 'border-primary/50 text-primary' },
  { value: 'RUMOR', label: 'Rumor', tip: 'Unconfirmed report from unnamed sources', cls: 'border-warn/50 text-warn' },
  { value: 'VIEW', label: 'View', tip: 'Opinion, prediction or analysis (at most 3 stars)', cls: 'border-outline text-on-surface-variant' },
  { value: 'PREVIEW', label: 'Preview', tip: 'A known event that is still coming (at most 3 stars)', cls: 'border-outline text-on-surface-variant' },
  { value: 'RECAP', label: 'Recap', tip: 'Report of price moves that already happened', cls: 'border-outline text-on-surface-variant' },
];
