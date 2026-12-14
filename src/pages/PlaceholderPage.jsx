import { Link } from 'react-router-dom';
import Icon from '../components/common/Icon';

/** Workspace stub for rail entries that do not have a design yet (Earnings, Watchlists, 404). */
export default function PlaceholderPage({ icon = 'construction', title, subtitle }) {
  return (
    <div className="bg-surface-container-low rounded-lg p-space-xl min-h-[60vh] flex flex-col items-center justify-center gap-space-sm text-center">
      <Icon name={icon} className="text-[36px] text-primary" />
      <h1 className="font-headline-lg text-headline-lg text-on-surface">{title}</h1>
      <p className="font-data-mono-sm text-data-mono-sm text-outline max-w-md">
        {subtitle ?? 'This workspace is provisioned in the terminal rail but has no mock feed wired yet.'}
      </p>
      <Link to="/" className="mt-space-sm px-space-md py-1 rounded border border-surface-container-high text-on-surface font-label-md text-label-md hover:bg-surface-container-high">
        Back to Home
      </Link>
    </div>
  );
}
