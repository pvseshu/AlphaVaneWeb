import { lazy, Suspense, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell';
import { PageSkeleton } from './components/common/QueryState';
import PlaceholderPage from './pages/PlaceholderPage';
import { selectScheme, selectTheme, THEME_STORAGE_KEY } from './features/ui/uiSlice';
import { SCHEME_STORAGE_KEY } from './features/ui/schemes';

// Each workspace is code-split so the terminal shell loads instantly.
const HomePage = lazy(() => import('./pages/home/HomePage'));
const SignalsPage = lazy(() => import('./pages/signals/SignalsPage'));
const StrategiesPage = lazy(() => import('./pages/strategies/StrategiesPage'));
const StrategyDeepDivePage = lazy(() => import('./pages/strategies/StrategyDeepDivePage'));
const StrategyLabPage = lazy(() => import('./pages/lab/StrategyLabPage'));
const PostMortemPage = lazy(() => import('./pages/lab/PostMortemPage'));
const ScreenerPage = lazy(() => import('./pages/screener/ScreenerPage'));
const ComparePage = lazy(() => import('./pages/compare/ComparePage'));
const SectorsPage = lazy(() => import('./pages/sectors/SectorsPage'));
const SmartMoneyPage = lazy(() => import('./pages/smartmoney/SmartMoneyPage'));
const AutoTradePage = lazy(() => import('./pages/autotrade/AutoTradePage'));
const RedeployedRulePage = lazy(() => import('./pages/autotrade/RedeployedRulePage'));
const PortfolioPage = lazy(() => import('./pages/portfolio/PortfolioPage'));
const AlertsPage = lazy(() => import('./pages/alerts/AlertsPage'));
const SystemPage = lazy(() => import('./pages/system/SystemPage'));
const GridStressPage = lazy(() => import('./pages/gridstress/GridStressPage'));
const StockDetailPage = lazy(() => import('./pages/stock/StockDetailPage'));
const EarningsCalendarPage = lazy(() => import('./pages/earnings/EarningsCalendarPage'));

const page = (el) => <Suspense fallback={<PageSkeleton />}>{el}</Suspense>;

export default function App() {
  const theme = useSelector(selectTheme);
  const scheme = useSelector(selectScheme);

  // Theme is a class on <html>: Tailwind tokens resolve to CSS variables defined per theme in index.css.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* storage unavailable (private mode) — theme still applies for this session */
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.scheme = scheme;
    try {
      localStorage.setItem(SCHEME_STORAGE_KEY, scheme);
    } catch {
      /* storage unavailable — scheme still applies for this session */
    }
  }, [scheme]);

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={page(<HomePage />)} />
        <Route path="signals" element={page(<SignalsPage />)} />
        <Route path="strategies" element={page(<StrategiesPage />)} />
        <Route path="strategies/:id" element={page(<StrategyDeepDivePage />)} />
        <Route path="strategy-lab" element={page(<StrategyLabPage />)} />
        <Route path="strategy-lab/post-mortem/:ruleId" element={page(<PostMortemPage />)} />
        <Route path="screener" element={page(<ScreenerPage />)} />
        <Route path="compare" element={page(<ComparePage />)} />
        <Route path="sectors" element={page(<SectorsPage />)} />
        <Route path="smart-money" element={page(<SmartMoneyPage />)} />
        <Route path="auto-trade" element={page(<AutoTradePage />)} />
        <Route path="auto-trade/AT-052" element={page(<RedeployedRulePage />)} />
        <Route path="auto-trade/:ruleId" element={page(<AutoTradePage />)} />
        <Route path="auto-trade/:ruleId/:phase" element={page(<AutoTradePage />)} />
        <Route path="portfolio" element={page(<PortfolioPage />)} />
        <Route path="portfolio/:scenario" element={page(<PortfolioPage />)} />
        <Route path="alerts" element={page(<AlertsPage />)} />
        <Route path="system" element={page(<SystemPage />)} />
        <Route path="grid-stress" element={page(<GridStressPage />)} />
        <Route path="stock" element={page(<StockDetailPage />)} />
        <Route path="stock/:ticker" element={page(<StockDetailPage />)} />
        <Route path="earnings" element={page(<EarningsCalendarPage />)} />
        <Route path="watchlists" element={<PlaceholderPage icon="list_alt" title="Watchlists" />} />
        <Route path="*" element={<PlaceholderPage icon="explore_off" title="Route not found" subtitle="No workspace is mapped to this path." />} />
      </Route>
    </Routes>
  );
}
