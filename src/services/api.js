import { createApi } from '@reduxjs/toolkit/query/react';
import { IS_DEMO } from './dataMode';
import { mockBaseQuery } from './mockBaseQuery';
import { realBaseQuery } from './realBaseQuery';

/**
 * Single API slice for the terminal. Each query maps to one resource path.
 * Under /demo it is served from public/mock-api/<path>.json; everywhere else it is
 * fetched from the real backend at VITE_API_BASE_URL/<path> (default /api/<path>).
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: IS_DEMO ? mockBaseQuery : realBaseQuery,
  tagTypes: ['Rule', 'Alert', 'Watchlist', 'Portfolio', 'Settings'],
  endpoints: (build) => ({
    // Shell
    getMarketHeader: build.query({ query: () => 'market/header' }),
    searchInstruments: build.query({ query: () => 'market/instruments' }),

    // Workspaces
    getHomeDashboard: build.query({ query: () => 'home/dashboard' }),
    // Breadth Index history for the Home page popup (real API: every day since 2010).
    getBreadthHistory: build.query({ query: () => 'home/breadth-history' }),
    // Real API only: AI-rated news (AlphaVaneAPI news/), polled by the Home page. Demo data has it inside home/dashboard.
    // args = { hours, sort } where sort is impact (default) | trending | newest
    getNewsBrief: build.query({
      query: ({ hours, sort } = {}) =>
        `news/brief?${new URLSearchParams(Object.entries({ hours, sort }).filter(([, v]) => v != null && v !== '')).toString()}`,
    }),
    getNewsHeadlines: build.query({ query: () => 'news/headlines' }),
    // News Explorer popup (real API only): params = { hours | from,to, stars, side, q, ticker, source, show, sort, page }
    getNewsSearch: build.query({
      query: (params) => `news/search?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString()}`,
    }),
    getNewsItem: build.query({ query: (id) => `news/items/${id}` }),
    // Real API only: reports of the top 2,000 stocks over the next `days` (AlphaVaneAPI market/earnings.py)
    getEarningsUpcoming: build.query({ query: (days = 7) => `earnings/upcoming?days=${days}` }),
    // Real API only: any stock's NEXT report, however far away (not only the top 2,000)
    searchEarnings: build.query({ query: (q) => `earnings/search?q=${encodeURIComponent(q)}` }),
    getDividends: build.query({ query: (t) => `earnings/dividends?ticker=${encodeURIComponent(t)}` }),
    getDividendScreen: build.query({ query: () => 'dividends/screen', keepUnusedDataFor: 600 }),
    getQuote: build.query({ query: (t) => `market/quote?ticker=${encodeURIComponent(t)}` }),
    getSignals: build.query({ query: () => 'signals/universe' }),
    getStrategies: build.query({ query: () => 'strategies/library' }),
    getStrategy: build.query({ query: (id) => `strategies/${id}` }),
    getBacktest: build.query({ query: (id) => `lab/backtests/${id}` }),
    getPostMortem: build.query({ query: (ruleId) => `lab/post-mortem/${ruleId}` }),
    getScreener: build.query({ query: () => 'screener/conditions' }),
    getComparison: build.query({ query: () => 'compare/relative-strength' }),
    getSectors: build.query({ query: () => 'sectors/rotation' }),
    // arg: 'AAPL' or { ticker: 'AAPL', layout: 'execution' } (the real API defaults to the intelligence layout)
    getStock: build.query({
      query: (arg) => {
        const { ticker, layout } = typeof arg === 'string' ? { ticker: arg } : arg;
        return `stocks/${ticker.toUpperCase()}${layout && !IS_DEMO ? `?layout=${layout}` : ''}`;
      },
      providesTags: ['Portfolio'],
    }),

    // Execution
    getAutoTrade: build.query({ query: (scenario) => `auto-trade/${scenario}`, providesTags: ['Rule'] }),
    getAutoTradeRule: build.query({ query: (id) => `auto-trade/rules/${id}` }),
    getPortfolio: build.query({ query: (scenario) => `portfolio/${scenario}`, providesTags: ['Portfolio'] }),
    getPortfolioScenario: build.query({ query: (id) => `portfolio/scenarios/${id}`, providesTags: ['Portfolio'] }),
    getAlerts: build.query({ query: () => 'alerts/dispatcher', providesTags: ['Alert'] }),
    getSystem: build.query({ query: () => 'system/telemetry' }),
    getGridStress: build.query({ query: () => 'dev/grid-stress' }),

    // Mutations (acknowledged by the mock transport)
    submitOrder: build.mutation({ query: (order) => ({ url: 'orders', method: 'POST', body: order }), invalidatesTags: ['Portfolio', 'Rule', 'Alert'] }),
    toggleRule: build.mutation({ query: (rule) => ({ url: `auto-trade/rules/${rule.id}`, method: 'PATCH', body: rule }), invalidatesTags: ['Rule', 'Portfolio'] }),
    runBacktest: build.mutation({ query: (params) => ({ url: 'lab/backtests', method: 'POST', body: params }) }),

    // Smart Money: SEC Form 4 / 13F / 13D-G filings (stocks.sec_ownership_filings). Query strings are real-API only.
    getSmartMoneyOverview: build.query({ query: () => 'smart-money/overview' }),
    // ticker (real API only): that company's trades of every year, matched on its SEC CIK (old tickers like FB included)
    getSmartMoneyInsiders: build.query({ query: (ticker) => (ticker && !IS_DEMO ? `smart-money/insiders?ticker=${encodeURIComponent(ticker)}` : 'smart-money/insiders') }),
    getSmartMoneyFunds: build.query({ query: (quarter) => `smart-money/funds${quarter && !IS_DEMO ? `?quarter=${quarter}` : ''}` }),
    // Real API only: per-quarter fund buying vs selling for the 13F bar chart, all stocks or one ticker
    getSmartMoneyFundHistory: build.query({ query: (ticker) => `smart-money/fund-history${ticker ? `?ticker=${encodeURIComponent(ticker)}` : ''}` }),
    // Real API only: every watched fund holding one stock at a quarter end (default latest)
    getSmartMoneyHolders: build.query({ query: ({ ticker, quarter }) => `smart-money/holders?ticker=${encodeURIComponent(ticker)}${quarter ? `&quarter=${quarter}` : ''}` }),
    getSmartMoneyFund: build.query({ query: ({ cik, quarter }) => `smart-money/funds/${cik}${quarter && !IS_DEMO ? `?quarter=${quarter}` : ''}` }),
    getSmartMoneyStakes: build.query({ query: (ticker) => (ticker && !IS_DEMO ? `smart-money/stakes?ticker=${encodeURIComponent(ticker)}` : 'smart-money/stakes') }),
    getStockSmartMoney: build.query({ query: (ticker) => `stocks/${ticker.toUpperCase()}/smart-money` }),
    // Real API only: the stock page's backtest table, loaded after the page (demo data has it inline).
    getStockStrategyFit: build.query({ query: (ticker) => `stocks/${ticker.toUpperCase()}/strategy-fit` }),
    getStockSignalLab: build.query({ query: (ticker) => `stocks/${ticker.toUpperCase()}/signal-lab` }),
    // Real API only: walk-forward test of the Trade Levels panel (market/levels_backtest.py), years = 1 | 2
    getStockLevelsBacktest: build.query({ query: ({ ticker, years = 1 }) => `stocks/${ticker.toUpperCase()}/levels-backtest?years=${years}` }),

    // Saved state (real API only - see components/layout/RealDataSync.jsx)
    getWatchlist: build.query({ query: () => 'watchlist', providesTags: ['Watchlist'] }),
    saveWatchlist: build.mutation({ query: (tickers) => ({ url: 'watchlist', method: 'PUT', body: { tickers } }) }),
    getSettings: build.query({ query: () => 'settings', providesTags: ['Settings'] }),
    saveSettings: build.mutation({ query: (values) => ({ url: 'settings', method: 'PUT', body: values }) }),
    createAlert: build.mutation({ query: (rule) => ({ url: 'alerts/rules', method: 'POST', body: rule }), invalidatesTags: ['Alert'] }),
    runAutoTrade: build.mutation({ query: () => ({ url: 'auto-trade/run', method: 'POST', body: {} }), invalidatesTags: ['Rule', 'Portfolio', 'Alert'] }),
  }),
});

export const {
  useGetMarketHeaderQuery,
  useSearchInstrumentsQuery,
  useGetHomeDashboardQuery,
  useGetBreadthHistoryQuery,
  useGetNewsBriefQuery,
  useGetEarningsUpcomingQuery,
  useSearchEarningsQuery,
  useGetDividendsQuery,
  useGetDividendScreenQuery,
  useGetQuoteQuery,
  useGetNewsHeadlinesQuery,
  useGetNewsSearchQuery,
  useGetNewsItemQuery,
  useGetSignalsQuery,
  useGetStrategiesQuery,
  useGetStrategyQuery,
  useGetBacktestQuery,
  useGetPostMortemQuery,
  useGetScreenerQuery,
  useGetComparisonQuery,
  useGetSectorsQuery,
  useGetStockQuery,
  useGetAutoTradeQuery,
  useGetAutoTradeRuleQuery,
  useGetPortfolioQuery,
  useGetPortfolioScenarioQuery,
  useGetAlertsQuery,
  useGetSystemQuery,
  useGetGridStressQuery,
  useSubmitOrderMutation,
  useToggleRuleMutation,
  useRunBacktestMutation,
  useGetSmartMoneyOverviewQuery,
  useGetSmartMoneyInsidersQuery,
  useGetSmartMoneyFundsQuery,
  useGetSmartMoneyFundQuery,
  useGetSmartMoneyFundHistoryQuery,
  useGetSmartMoneyHoldersQuery,
  useGetSmartMoneyStakesQuery,
  useGetStockSmartMoneyQuery,
  useGetStockStrategyFitQuery,
  useGetStockSignalLabQuery,
  useGetStockLevelsBacktestQuery,
  useGetWatchlistQuery,
  useSaveWatchlistMutation,
  useGetSettingsQuery,
  useSaveSettingsMutation,
  useCreateAlertMutation,
  useRunAutoTradeMutation,
} = api;
