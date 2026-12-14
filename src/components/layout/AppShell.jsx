import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import Footer from './Footer';
import KillSwitchDialog from './KillSwitchDialog';
import Toasts from './Toasts';
import RealDataSync from './RealDataSync';
import { cx } from '../../utils/cx';
import { selectUi } from '../../features/ui/uiSlice';

export default function AppShell() {
  const { sidebarCollapsed } = useSelector(selectUi);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <Sidebar />
      <div className={cx('min-h-screen flex flex-col justify-between transition-[padding] duration-200', sidebarCollapsed ? 'pl-14' : 'pl-60')}>
        <TopBar />
        {/* Top padding = fixed TopBar height (3rem) + page margin, so the first row never touches the bar. */}
        <main className="relative flex-1 w-full px-margin pb-margin pt-[calc(3rem+var(--sp-margin))] bg-surface">
          <Outlet />
        </main>
        <Footer />
      </div>
      <KillSwitchDialog />
      <Toasts />
      <RealDataSync />
    </>
  );
}
