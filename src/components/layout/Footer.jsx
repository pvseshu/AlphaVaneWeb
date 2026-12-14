export default function Footer() {
  return (
    <footer className="banner w-full bg-surface-container-lowest py-space-xs px-space-md flex items-center justify-between text-outline">
      <div className="flex items-center gap-space-sm font-data-mono-sm text-data-mono-sm">
        <span className="text-primary font-medium">Prepared by Seshu</span>
        <span>·</span>
        <span>Not financial advice</span>
        <span>·</span>
        <span>Hypothetical backtest results</span>
      </div>
      <div className="flex items-center gap-space-md font-data-mono-sm text-data-mono-sm">
        <span>CORE ENGINE: v9.4-PROD</span>
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
          FEED SYNCED
        </span>
      </div>
    </footer>
  );
}
