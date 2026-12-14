import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../common/Icon';
import { cx } from '../../utils/cx';
import { openKillSwitchDialog, selectUi, setScheme, setTradingMode, toggleTheme } from '../../features/ui/uiSlice';
import { LIGHT_SCHEMES } from '../../features/ui/schemes';
import { useGetMarketHeaderQuery, useSearchInstrumentsQuery } from '../../services/api';
import { IS_DEMO } from '../../services/dataMode';

/**
 * Demo mode only: a "DEMO DATA" badge that links back to the same screen with real data.
 * Real data is the normal mode and shows no badge; demo is opened by typing /demo in the URL.
 * A plain <a> on purpose: switching is a full page load so demo and real caches never mix.
 */
function DataModeBadge() {
  const { pathname, search } = useLocation();
  if (!IS_DEMO) return null;
  return (
    <a
      href={`${pathname}${search}`}
      title="Showing demo data. Click to switch to real data."
      className="h-8 px-3 rounded-full font-data-mono-sm text-data-mono-sm uppercase font-bold flex items-center gap-1 transition-colors bg-primary-container text-on-primary-container hover:brightness-110"
    >
      <Icon name="science" className="text-[14px] leading-none" />
      DEMO DATA
    </a>
  );
}

function SearchBox() {
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const { data: instruments = [] } = useSearchInstrumentsQuery();

  // "/" focuses the global search, as hinted by the <kbd> in the design.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return instruments
      .filter((i) => i.symbol.toLowerCase().startsWith(s) || i.name.toLowerCase().includes(s))
      .slice(0, 6);
  }, [q, instruments]);

  const go = (item) => {
    setQ('');
    setOpen(false);
    inputRef.current?.blur();
    navigate(item.route ?? `/stock/${item.symbol}`);
  };

  return (
    <div className="relative">
      <div className="flex items-center bg-surface-container-low rounded px-space-sm py-1 w-64 max-w-xs focus-within:bg-surface-container-high transition-colors">
        <Icon name="search" className="text-outline text-[18px] mr-space-xs" />
        <input
          ref={inputRef}
          className="bg-transparent text-on-surface font-label-md text-label-md placeholder-outline focus:outline-none w-full"
          placeholder="Ticker, ISIN, Strategy..."
          type="text"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches[0]) go(matches[0]);
            if (e.key === 'Escape') e.currentTarget.blur();
          }}
        />
        <kbd className="font-data-mono-sm text-data-mono-sm bg-surface-container px-1 py-0.5 rounded text-outline">/</kbd>
      </div>
      {open && matches.length > 0 && (
        <ul className="absolute left-0 top-full mt-1 w-80 bg-surface-container rounded-lg shadow-[0_8px_24px_var(--elev-shadow)] ring-1 ring-surface-container-high py-1 z-50">
          {matches.map((m) => (
            <li key={m.symbol}>
              <button
                type="button"
                onMouseDown={() => go(m)}
                className="w-full flex items-center justify-between px-space-md py-1 hover:bg-surface-container-high text-left"
              >
                <span className="flex items-center gap-space-sm min-w-0">
                  <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface w-14 shrink-0">{m.symbol}</span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant truncate">{m.name}</span>
                </span>
                <span className="font-data-mono-sm text-data-mono-sm text-outline uppercase">{m.type}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * US market status pill: "Market open · closes in 2h 14m" / "Market closed · opens Mon 7:30 AM".
 * Times are Arizona time (the app's clock). Older answers (demo JSON) only carry `label`.
 */
function MarketStatus({ session }) {
  const { open, state, detail, lastClose, label } = session;
  const title = [
    'US stock market: 9:30 AM - 4:00 PM New York time (7:30 AM - 2:00 PM Arizona). Exchange holidays are not shown.',
    lastClose && (open ? 'Index prices are live (about 1 minute delay).' : `Latest data: ${lastClose} close.`),
  ].filter(Boolean).join('\n');
  return (
    <div title={title} className="h-8 flex items-center gap-space-sm pl-2.5 pr-3 rounded-full bg-surface-container-low ring-1 ring-surface-container-high">
      <span className="relative flex w-2 h-2">
        {open && <span className="absolute inline-flex h-full w-full rounded-full bg-secondary opacity-60 animate-ping" />}
        <span className={cx('relative inline-flex w-2 h-2 rounded-full', open ? 'bg-secondary' : 'bg-outline')} />
      </span>
      {state ? (
        <span className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="font-label-md text-label-md font-semibold text-on-surface">{state}</span>
          <span className="font-label-sm text-label-sm text-outline">{detail}</span>
        </span>
      ) : (
        <span className="font-label-md text-label-md text-on-surface whitespace-nowrap">{label}</span>
      )}
    </div>
  );
}

/**
 * One menu for the look of the app: Day / Night mode, and (day mode) the colour scheme.
 * Picking a colour scheme while in night mode switches to day mode with that scheme.
 */
function AppearanceMenu({ theme, scheme, onTheme, onPick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = LIGHT_SCHEMES.find((x) => x.id === scheme) ?? LIGHT_SCHEMES[0];
  const dark = theme === 'dark';

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Appearance: day / night mode and colour scheme"
        aria-haspopup="menu"
        aria-expanded={open}
        className="h-8 flex items-center gap-1 pl-2 pr-1 rounded-full bg-surface-container-low ring-1 ring-surface-container-high text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
      >
        <Icon name={dark ? 'dark_mode' : 'light_mode'} className="text-[18px] leading-none" />
        {!dark && <span className="w-3 h-3 rounded-full ring-2 ring-white/80" style={{ background: current.accent }} />}
        <Icon name="expand_more" className="text-[16px] leading-none" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Appearance"
          className="absolute right-0 top-full mt-1 w-60 bg-surface-container rounded-lg shadow-[0_8px_24px_var(--elev-shadow)] ring-1 ring-surface-container-high py-1 z-50"
        >
          <div className="px-space-md pt-1 pb-space-xs font-label-sm text-label-sm text-outline uppercase tracking-wider">Mode</div>
          <div className="mx-space-md mb-space-sm grid grid-cols-2 gap-1 p-0.5 rounded-md bg-surface-container-low">
            {[['light', 'light_mode', 'Day'], ['dark', 'dark_mode', 'Night']].map(([id, icon, text]) => (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={theme === id}
                onClick={() => theme !== id && onTheme()}
                className={cx(
                  'flex items-center justify-center gap-1 py-1 rounded font-label-md text-label-md transition-colors',
                  theme === id ? 'bg-surface-container-high text-on-surface font-semibold shadow-sm' : 'text-outline hover:text-on-surface',
                )}
              >
                <Icon name={icon} className="text-[16px]" />
                {text}
              </button>
            ))}
          </div>
          <div className="border-t border-surface-container-high px-space-md pt-space-sm pb-space-xs font-label-sm text-label-sm text-outline uppercase tracking-wider">
            Colour scheme{dark && <span className="normal-case tracking-normal"> (day mode)</span>}
          </div>
          {LIGHT_SCHEMES.map((x) => (
            <button
              key={x.id}
              type="button"
              role="menuitemradio"
              aria-checked={!dark && x.id === scheme}
              onClick={() => {
                if (dark) onTheme();
                onPick(x.id);
                setOpen(false);
              }}
              className={cx(
                'w-full flex items-center gap-space-sm px-space-md py-1.5 text-left hover:bg-surface-container-high transition-colors',
                !dark && x.id === scheme && 'bg-surface-container-high',
              )}
            >
              {/* Swatch: banner colour with the accent as a stripe along the top */}
              <span className="relative w-7 h-5 rounded overflow-hidden ring-1 ring-black/15 shrink-0" style={{ background: x.banner }}>
                <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: x.accent }} />
              </span>
              <span className="flex-1 font-label-md text-label-md text-on-surface">{x.label}</span>
              {!dark && x.id === scheme && <Icon name="check" className="text-[18px] text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TopBar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { sidebarCollapsed, tradingMode, killSwitchEngaged, theme, scheme } = useSelector(selectUi);
  // Real mode: re-poll every minute (the API serves SPY/QQQ from a 1-minute in-memory Yahoo cache).
  const { data } = useGetMarketHeaderQuery(undefined, { pollingInterval: IS_DEMO ? 0 : 60_000 });
  const fg = data?.fearGreed;

  return (
    <header
      className={cx(
        'banner fixed top-0 right-0 h-12 bg-surface-container-lowest/95 backdrop-blur-md z-40 flex items-center justify-between px-space-md transition-[left] duration-200',
        sidebarCollapsed ? 'left-14' : 'left-60',
      )}
    >
      <div className="flex items-center gap-space-md flex-1">
        <SearchBox />
        {fg && (
          <div className="flex items-center gap-space-sm px-space-sm py-1 rounded bg-surface-container-low">
            <div className="flex flex-col">
              <span className="font-label-sm text-label-sm text-outline leading-none">FEAR &amp; GREED</span>
              <div className="flex items-center gap-space-xs mt-0.5">
                <span className="font-data-mono-sm text-data-mono-sm font-semibold text-secondary">{fg.value}</span>
                <span className="font-label-sm text-label-sm font-medium text-secondary-container uppercase tracking-tight">{fg.label}</span>
              </div>
            </div>
            <div className="w-12 h-1.5 rounded-full bg-surface-container-high overflow-hidden">
              <div className="h-full bg-secondary" style={{ width: `${fg.value}%` }} />
            </div>
          </div>
        )}
        <div className="flex items-center gap-space-xs">
          {data?.indices.map((ix) => (
            <button
              key={ix.symbol}
              type="button"
              onClick={() => navigate(`/stock/${ix.symbol}`)}
              title={ix.asOf ? `${ix.live ? 'Live (Yahoo, ~1 min delay)' : 'Last daily close'} · as of ${new Date(ix.asOf).toLocaleString()}` : undefined}
              className="flex items-center gap-space-xs bg-surface-container-low px-space-sm py-1 rounded hover:bg-surface-container-high transition-colors"
            >
              <span className={cx('w-1.5 h-1.5 rounded-full', ix.up ? 'bg-secondary' : 'bg-error', ix.live && 'animate-pulse')} />
              <span className="font-data-mono-sm text-data-mono-sm font-bold text-on-surface">{ix.symbol}</span>
              <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{ix.price}</span>
              <span className={cx('font-data-mono-sm text-data-mono-sm', ix.up ? 'text-secondary' : 'text-error')}>{ix.change}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-space-sm">
        <DataModeBadge />
        {data?.session && <MarketStatus session={data.session} />}
        <button
          type="button"
          title={tradingMode === 'paper'
            ? 'Simulated orders: nothing goes to a broker. Click to switch to live.'
            : 'Live orders. Click to switch back to simulated.'}
          onClick={() => dispatch(setTradingMode(tradingMode === 'paper' ? 'live' : 'paper'))}
          className={cx(
            'h-8 flex items-center gap-1.5 pl-2 pr-3 rounded-full font-label-md text-label-md transition-colors',
            tradingMode === 'paper'
              ? 'text-primary bg-primary-container/15 ring-1 ring-primary/25 hover:bg-primary-container/25'
              : 'bg-tertiary-container text-white font-bold',
          )}
        >
          {tradingMode === 'paper'
            ? <Icon name="shield" className="text-[16px] leading-none" />
            : <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
          {tradingMode === 'paper' ? 'Simulated' : 'Live'}
        </button>
        <button
          className={cx(
            'h-8 px-3 font-label-sm text-label-sm font-bold rounded-full flex items-center gap-space-xs transition-colors shadow-sm',
            killSwitchEngaged
              ? 'bg-tertiary-container text-white animate-pulse'
              : 'bg-error-container hover:bg-tertiary-container text-on-error',
          )}
          type="button"
          onClick={() => dispatch(openKillSwitchDialog())}
        >
          <Icon name="warning" className="text-[16px] leading-none" />
          <span>{killSwitchEngaged ? 'HALTED' : 'KILL SWITCH'}</span>
        </button>
        <AppearanceMenu
          theme={theme}
          scheme={scheme}
          onTheme={() => dispatch(toggleTheme())}
          onPick={(id) => dispatch(setScheme(id))}
        />
        <button
          className="relative w-8 h-8 shrink-0 flex items-center justify-center rounded-full bg-surface-container-low ring-1 ring-surface-container-high text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          type="button"
          onClick={() => navigate('/alerts')}
          title={data?.unreadAlerts > 0 ? `Alerts: ${data.unreadAlerts} unread` : 'Alerts'}
          aria-label="Alerts"
        >
          <Icon name="notifications" className="text-[18px] leading-none" />
          {data?.unreadAlerts > 0 && (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 flex items-center justify-center rounded-full bg-error text-white text-[10px] font-bold leading-none ring-2 ring-surface-container-lowest">
              {data.unreadAlerts > 9 ? '9+' : data.unreadAlerts}
            </span>
          )}
        </button>
        <img alt="Profile" className="w-8 h-8 shrink-0 rounded-full object-cover ring-1 ring-surface-container-high" src="/assets/avatar.jpg" />
      </div>
    </header>
  );
}
