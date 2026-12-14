import Icon from './Icon';

/** Skeleton placeholder sized like a terminal panel. */
export function PanelSkeleton({ className = 'h-40' }) {
  return <div className={`skeleton bg-surface-container-low rounded-lg ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-space-sm">
      <PanelSkeleton className="h-12" />
      <div className="grid grid-cols-12 gap-gutter">
        <PanelSkeleton className="col-span-12 xl:col-span-4 h-80" />
        <PanelSkeleton className="col-span-12 xl:col-span-8 h-80" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-gutter">
        {Array.from({ length: 5 }, (_, i) => <PanelSkeleton key={i} className="h-24" />)}
      </div>
      <PanelSkeleton className="h-64" />
    </div>
  );
}

export function ErrorPanel({ error, onRetry }) {
  return (
    <div className="bg-surface-container-low rounded-lg p-space-xl flex flex-col items-center justify-center gap-space-sm text-center min-h-[240px]">
      <Icon name="cloud_off" className="text-[32px] text-error" />
      <h2 className="font-headline-sm text-headline-sm text-on-surface">Feed unavailable</h2>
      <p className="font-data-mono-sm text-data-mono-sm text-outline max-w-md">
        {typeof error?.data === 'string' ? error.data : 'The data endpoint did not respond.'}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="px-space-md py-1 rounded bg-primary-container text-surface-container-lowest font-label-md text-label-md font-semibold hover:brightness-110">
          Retry
        </button>
      )}
    </div>
  );
}

/**
 * Renders loading / error states for an RTK Query result and hands the data
 * to `children` once available.
 */
export default function QueryState({ query, children, skeleton = <PageSkeleton /> }) {
  if (query.isLoading) return skeleton;
  if (query.isError) return <ErrorPanel error={query.error} onRetry={query.refetch} />;
  if (!query.data) return null;
  return children(query.data);
}
