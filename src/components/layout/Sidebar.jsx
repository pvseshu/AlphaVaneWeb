import { Link, NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../common/Icon';
import Logo from '../common/Logo';
import { cx } from '../../utils/cx';
import { selectUi, toggleSidebar } from '../../features/ui/uiSlice';
import { useGetMarketHeaderQuery } from '../../services/api';
import { DEV_NAV_ITEMS, NAV_ITEMS } from './navItems';

const LINK_BASE = 'flex items-center gap-space-sm px-space-md py-space-xs rounded transition-colors font-label-md text-label-md';
const LINK_IDLE = 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface';
const LINK_ACTIVE = 'bg-surface-container-high text-primary font-semibold';

function RailLink({ item, collapsed }) {
  return (
    <NavLink
      to={item.path}
      end={item.end}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) => cx(LINK_BASE, isActive ? LINK_ACTIVE : LINK_IDLE, collapsed && 'justify-center !px-0')}
    >
      <Icon name={item.icon} className="text-[18px]" />
      {!collapsed && <span>{item.label}</span>}
    </NavLink>
  );
}

export default function Sidebar() {
  const dispatch = useDispatch();
  const { sidebarCollapsed: collapsed } = useSelector(selectUi);
  const { data: header } = useGetMarketHeaderQuery();
  const oms = header?.oms ?? { label: 'OMS: LOW LATENCY', latency: '1.2ms' };

  return (
    <aside className={cx('banner fixed left-0 top-0 h-full bg-surface-container-lowest z-50 flex flex-col justify-between pb-space-sm transition-[width] duration-200', collapsed ? 'w-14' : 'w-60')}>
      <div className="flex flex-col min-h-0">
        {/* Brand bar: exactly the TopBar's height (h-12) and flush to the top, so the two read as one strip. */}
        <div className={cx('brandbar h-12 shrink-0 flex items-center bg-surface-container-lowest', collapsed ? 'justify-center' : 'justify-between pl-space-md pr-space-xs')}>
          {!collapsed && (
            <Link to="/" title="Go to Home" className="flex items-center gap-space-sm min-w-0 rounded hover:opacity-90">
              <Logo className="w-8 h-8" />
              <div className="flex flex-col min-w-0">
                <span className="font-headline-sm text-[1.0625rem] leading-[1.15rem] tracking-tight text-on-surface truncate">
                  <span className="font-bold">Alpha</span><span className="font-normal text-primary">Vane</span>
                </span>
                <span className="font-label-sm text-[0.6875rem] leading-3 uppercase tracking-[0.16em] text-outline truncate">Institutional · v4.2</span>
              </div>
            </Link>
          )}
          <button
            className="p-space-xs text-outline hover:text-on-surface hover:bg-surface-container-high rounded transition-colors"
            title={collapsed ? 'Expand menu' : 'Collapse menu'}
            type="button"
            onClick={() => dispatch(toggleSidebar())}
          >
            <Icon name={collapsed ? 'left_panel_open' : 'left_panel_close'} className="text-[18px]" />
          </button>
        </div>
        {!collapsed && (
          <div className="px-space-md pt-space-md pb-space-xs">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">Workspaces &amp; Engine</span>
          </div>
        )}
        <nav className={cx('flex-1 overflow-y-auto px-space-xs space-y-[2px]', collapsed && 'pt-space-md')}>
          {NAV_ITEMS.map((item) => <RailLink key={item.path} item={item} collapsed={collapsed} />)}
          <div className="pt-space-sm my-space-xs bg-surface-container-low h-px" />
          {DEV_NAV_ITEMS.map((item) => <RailLink key={item.path} item={item} collapsed={collapsed} />)}
        </nav>
      </div>
      <div className={cx('p-space-xs mx-space-xs bg-surface-container-low rounded flex items-center', collapsed ? 'justify-center' : 'justify-between')}>
        <div className="flex items-center gap-space-xs">
          <span className="inline-block w-2 h-2 rounded-full bg-secondary-container animate-pulse" />
          {!collapsed && <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{oms.label}</span>}
        </div>
        {!collapsed && <span className="font-data-mono-sm text-data-mono-sm text-secondary">{oms.latency}</span>}
      </div>
    </aside>
  );
}
