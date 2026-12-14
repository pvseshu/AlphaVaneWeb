# AlphaVane Terminal (AlphaVaneWeb)

A React + Redux implementation of the **StockPulse / AlphaVane trading platform** designs
(`stitch_stockpulse_trading_platform_ui`). The app runs in two data modes, chosen by the URL:

| URL | Data |
| --- | --- |
| `/demo`, `/demo/signals`, `/demo/stock/NVDA` … | **Demo data**: the bundled JSON in `public/mock-api/` |
| `/`, `/signals`, `/stock/NVDA` … | **Real data**: the backend at `VITE_API_BASE_URL` (default `/api`) |

Every in-app link stays in the mode you opened. The **DEMO DATA / REAL DATA** badge in the top bar
shows the current mode and switches to the other one on the same screen.

## Running the application

### Prerequisites

* **Node.js 20.19+ or 22.12+** (developed on Node 24). Check with `node -v`.
* **npm 10+** (comes with Node). Check with `npm -v`.
* An internet connection on first load, because the fonts and icons come from Google Fonts.

### 1. Install dependencies

From the project folder:

```bash
cd AlphaVaneWeb
npm install
```

### 2. Start the development server

```bash
npm run dev
```

Open **<http://localhost:5177/demo>** for demo data, or **<http://localhost:5177>** for real data. The page reloads automatically when you edit files.
To use a different port, run `npm run dev -- --port 3000`.

### 3. Build and preview a production bundle (optional)

```bash
npm run build      # writes the optimized app to dist/
npm run preview    # serves dist/ at http://localhost:4173
```

To host it yourself, deploy the `dist/` folder to any static host. Configure the host to send unknown
paths to `index.html`, because the app uses client-side routes such as `/stock/NVDA`.

### Other scripts

| Command | Purpose |
| --- | --- |
| `npm run lint` | Run oxlint over the source |

### Configuration

Real-data mode (every route outside `/demo`) calls `/api/<resource>` by default. Configure it in a
`.env.local` file in the project root:

```bash
# Dev server: forward /api/* to your backend (avoids CORS)
VITE_API_PROXY_TARGET=http://localhost:8080

# Or call a backend at another URL directly (the backend must allow CORS)
VITE_API_BASE_URL=https://your-api.example.com/api
```

`/demo` always reads `public/mock-api/` and ignores both settings.

Restart `npm run dev` after changing environment variables.

### Troubleshooting

* **Port already in use:** stop the other process or start on another port (`npm run dev -- --port 5174`).
* **Icons show as text (e.g. "dashboard"):** the Material Symbols font hasn't loaded. Check your internet connection.
* **"Feed unavailable … Real data API is not reachable":** no backend is answering at `/api`. Start it and set
  `VITE_API_PROXY_TARGET`, or use `/demo`.
* **"Feed unavailable" under `/demo`:** the requested JSON file is missing from `public/mock-api/`.
* **Odd install errors:** delete `node_modules` and `package-lock.json`, then run `npm install` again.

### Pages to try

With demo data, open `/demo`, `/demo/signals`, `/demo/stock/AAPL`, `/demo/stock/NVDA`, `/demo/strategies/STRAT-01`,
`/demo/strategy-lab`, `/demo/auto-trade/AT-051`, `/demo/portfolio/AT-052` and `/demo/grid-stress`.
The same paths without `/demo` show real data.

## Stack

| Concern | Choice |
| --- | --- |
| UI | React 19 + Vite |
| State | Redux Toolkit (RTK Query for server data, slices for client state) |
| Routing | React Router 7 (code-split per workspace) |
| Styling | Tailwind CSS 3, using the design system's tokens (`tailwind.config.js`) |
| Fonts / Icons | Space Grotesk, JetBrains Mono, Material Symbols Outlined |

## Data API (demo and real)

`src/services/dataMode.js` decides the mode once at page load from the URL. The RTK Query slice
(`src/services/api.js`) then uses one of two transports with the same resource paths:

**Real data** (`src/services/realBaseQuery.js`) calls `GET {VITE_API_BASE_URL}/<resource>` (default
`/api/<resource>`) and sends writes as real `POST`/`PATCH` requests with a JSON body. The backend
must return the same JSON shape as the matching file in `public/mock-api/`, so those files are the
contract for the real API.

**Demo data** (`src/services/mockBaseQuery.js`)

* `fetch`es `/mock-api/<resource>.json` with 120–420 ms of simulated latency;
* returns `{ error: { status: 404 } }` for unknown resources (e.g. `/stock/MSFT`);
* acknowledges writes (`submitOrder`, `toggleRule`, `runBacktest`) without persisting them.

The resources the real backend must serve:

| Endpoint (hook) | Resource |
| --- | --- |
| `useGetMarketHeaderQuery` | `market/header` |
| `useSearchInstrumentsQuery` | `market/instruments` |
| `useGetHomeDashboardQuery` | `home/dashboard` |
| `useGetSignalsQuery` | `signals/universe` |
| `useGetStrategiesQuery` / `useGetStrategyQuery(id)` | `strategies/library`, `strategies/{id}` |
| `useGetBacktestQuery(id)` / `useGetPostMortemQuery(id)` | `lab/backtests/{id}`, `lab/post-mortem/{id}` |
| `useGetScreenerQuery` | `screener/conditions` |
| `useGetComparisonQuery` | `compare/relative-strength` |
| `useGetSectorsQuery` | `sectors/rotation` |
| `useGetStockQuery(ticker)` | `stocks/{TICKER}` (AAPL, NVDA) |
| `useGetAutoTradeQuery` / `useGetAutoTradeRuleQuery(id)` | `auto-trade/engine`, `auto-trade/rules/{id}` |
| `useGetPortfolioQuery` / `useGetPortfolioScenarioQuery(id)` | `portfolio/ledger`, `portfolio/scenarios/{id}` |
| `useGetAlertsQuery` | `alerts/dispatcher` |
| `useGetSystemQuery` | `system/telemetry` |
| `useGetGridStressQuery` | `dev/grid-stress` |

## Client state (Redux slices)

* `ui`: sidebar collapse, paper/live mode, global kill switch and its dialog, toasts
* `watchlist`: starred tickers (Signals, Screener, Stock detail, Grid Stress)
* `strategies`: pinned strategies, compare selection (max 3)
* `alerts`: user-composed alert rules, arm-all, mute

## Routes and design mapping

Every route also works under `/demo` (for example `/demo/signals`) with demo data.

| Route | Design |
| --- | --- |
| `/` | home_market_dashboard |
| `/signals` (`?rating=BUY` …) | signals_500_s_p_universe_signals |
| `/strategies` | strategies_library_strategies |
| `/strategies/STRAT-01` | strategy_deep_dive_strat_01 |
| `/strategy-lab` | strategy_lab_backtester_lab |
| `/strategy-lab/post-mortem/AT-051` | strategy_lab_post_mortem_backtest_at_051_lab |
| `/screener` | condition_screener_screener |
| `/compare` | multi_ticker_relative_strength_factor_comparison_compare |
| `/sectors` | sector_industry_rotation_sectors |
| `/stock/AAPL` | stock_detail_aapl (execution layout) |
| `/stock/NVDA` | stock_detail_nvda (intelligence layout) |
| `/auto-trade` | auto_trade_automation_engine |
| `/auto-trade/AT-051` | auto_trade_engine_aapl_vs_qqq_spread_rule (inspection modal) |
| `/auto-trade/AT-051/settled` | auto_trade_engine_post_unwind_rule_status_at_051 |
| `/auto-trade/AT-052` | auto_trade_engine_re_deployed_rule_at_052 |
| `/portfolio` | portfolio_execution_ledger_portfolio |
| `/portfolio/AT-051` | portfolio_execution_ledger_aapl_vs_qqq_pair_at_051 |
| `/portfolio/settled` | portfolio_execution_ledger_pair_at_051_emergency_unwind_settled |
| `/portfolio/AT-052` | portfolio_execution_ledger_rule_at_052_armed_triggers |
| `/alerts` | signal_alerts_webhook_dispatcher_alerts |
| `/system` | system_settings_oms_gateway_telemetry_system |
| `/grid-stress` | datagrid_stress_test_dev_grid_stress |

`/earnings` and `/watchlists` appear in the sidebar but have no design, so they render a placeholder page.

The AT-051 → AT-052 storyline is connected end to end. From the AT-051 inspector, **Unwind**
settles the pair. The settled modal links to the portfolio ledger and the lab post-mortem, and
**Clone / Re-Deploy** opens the AT-052 controller.

## Project layout

```text
src/
  app/store.js                 Redux store
  services/                    RTK Query API, data mode, real + demo transports
  features/                    ui, watchlist, strategies, alerts slices
  components/layout/           AppShell, Sidebar, TopBar, Footer, KillSwitchDialog, Toasts
  components/common/           Icon, Segmented, Sparkline, Rich, QueryState
  pages/<workspace>/           one folder per screen
  utils/                       tones (semantic → Tailwind classes), csv, cx
public/mock-api/               demo JSON responses (also the response contract for the real API)
```
