# AlphaVane Terminal: Application Details

## What it is

AlphaVane Terminal is a trading workstation for quantitative and active traders. It covers the
whole trading workflow in one dark, data-dense application: understanding the market, finding
ideas, testing strategies, automating trades, managing risk, and learning from results.

The application has two addresses. Under **`/demo`** it runs on realistic demo data, so every screen
and flow can be used and demonstrated without a backend. Everywhere else it shows **real data** from
the backend.

## Why it exists

Traders usually switch between many separate tools: charting sites, screeners, backtesters,N
broker apps, alerting tools and risk spreadsheets. Moving between them loses context, wastes time
during market hours, and leaves no clear record of why a trade was taken.

AlphaVane puts the workflow in one loop:

```mermaid
flowchart LR
    A["1. Understand the market<br/>Home · Sectors"] --> B["2. Find ideas<br/>Signals · Screener · Compare"]
    B --> C["3. Research a stock<br/>Stock Detail"]
    C --> D["4. Test a strategy<br/>Strategies · Strategy Lab"]
    D --> E["5. Automate<br/>Auto-Trade · Alerts"]
    E --> F["6. Monitor & control risk<br/>Portfolio · System"]
    F --> G["7. Learn & improve<br/>Post-Mortem"]
    G -->|"calibrated rules"| E
    G -->|"new questions"| A
```

### Benefits for the user

| Benefit | How it is delivered |
| --- | --- |
| Faster decisions | Market mood, signals, catalysts and positions are visible at a glance |
| Evidence over gut feel | Every signal shows the indicators behind it and its historical hit rate |
| Safer automation | Rules go through a 6-step pipeline, with guardrails, paper trading and a global kill switch |
| Continuous improvement | Post-mortems compare real outcomes with alternatives and feed better settings back into rules |
| One source of truth | Positions, orders, alerts and audit logs all live in the same place |

## Who it is for

```mermaid
flowchart TB
    U1["Quant / systematic trader"] --> F1["Signals · Strategy Lab · Auto-Trade"]
    U2["Discretionary trader"] --> F2["Home · Sectors · Stock Detail · Screener"]
    U3["Portfolio / risk manager"] --> F3["Portfolio · Kill Switch · Guardrails"]
    U4["Operations / engineering"] --> F4["System · Alerts · Grid Stress"]
```

## Application map

```mermaid
flowchart TB
    Shell["App shell: sidebar · search · market ticker · paper/live switch · kill switch · alerts bell"]
    Shell --> Home
    Shell --> Research
    Shell --> Strategy
    Shell --> Execution
    Shell --> Ops

    subgraph Research["Market research"]
        Signals
        Screener
        Compare
        Sectors
        Stock["Stock Detail"]
    end
    subgraph Strategy["Strategy development"]
        Strategies
        Lab["Strategy Lab"]
        PM["Post-Mortem"]
    end
    subgraph Execution["Execution & risk"]
        Auto["Auto-Trade"]
        Portfolio
        Alerts
    end
    subgraph Ops["Operations"]
        System
        Grid["Grid Stress (dev)"]
    end

    Home --> Signals & Sectors
    Signals --> Stock
    Screener --> Stock
    Stock --> Lab
    Stock --> Auto
    Strategies --> Lab
    Lab --> Auto
    Auto --> Portfolio
    PM --> Auto
```

## Features: what we have and why

### Global features (available on every screen)

| Feature | What it does | Why we have it |
| --- | --- | --- |
| Universal search (press `/`) | Finds stocks, ETFs, strategies and rules, and jumps to them | Gets you anywhere in one keystroke without menus |
| Market ticker bar | Fear & greed index, SPY/QQQ prices, market session countdown | Keeps the overall market mood always in view |
| Paper / Live switch | Toggles the execution mode, clearly marked | Lets you practise safely and always know when real money is at risk |
| Global kill switch | Halts all routing and cancels working orders after a confirmation | One-click emergency stop when something goes wrong |
| Collapsible sidebar | Shrinks the menu to icons | More screen space for data on smaller monitors |
| Watchlist | Star a stock from any screen | Builds a personal shortlist while browsing |
| Notifications | Confirms actions (orders, alerts, deployments) | Instant feedback that an action succeeded |

### Home: Market Dashboard

**What:** macro indicators (VIX, yields, dollar, oil, bitcoin, gold), a fear & greed gauge, index
regime chart (SPY/QQQ/IWM/DIA), counts of stocks by rating, market breadth, sector heatmap,
"what flipped today", an AI daily brief, news and social buzz, and the week's earnings.

**Why:** a trader's first question each day is "what kind of market is this?". The dashboard
answers it in under a minute, and every tile links to the deeper screen behind it.

### Signals: Ranked Stock Universe

**What:** every S&P 500 stock ranked from Strong Buy to Strong Sell, with tabs, search, sorting,
pagination, CSV export, and quick actions (open in Lab, paper order, alert, watchlist). Expanding
a row shows the **evidence matrix**: which of 14 bullish and 14 bearish indicators fired.

**Why:** it turns hundreds of stocks into a prioritised list, and the evidence matrix and track
record ("Strong Buy averaged +3.8% over 20 days, 61% hit rate") make each rating explainable.

```mermaid
flowchart LR
    A["Price & volume data"] --> B["28 indicators<br/>RSI · ADX · MACD · VWAP · OBV ..."]
    B --> C["Bull / bear factor count"]
    C --> D["Quant score & rating<br/>Strong Buy → Strong Sell"]
    D --> E["Ranked Signals list"]
    D --> F["Evidence matrix<br/>why this rating"]
    E --> G["Action: Lab test · Paper order · Alert · Watch"]
```

### Stock Detail

**What:** two layouts for researching a single stock.

* **Execution view (AAPL):** price chart with overlays, KPIs, an order ticket (buy/sell,
  limit/market/stop, sizing), a Level 2 order book, factor scores, algorithm checklist,
  dark-pool prints and financials.
* **Intelligence view (NVDA):** live chart with buy/sell markers, a 90-day signal history,
  the full 28-criteria breakdown, the best-fitting strategies, an AI predictor, current
  position, earnings and sentiment.

**Why:** traders need to move from "this looks interesting" to "this is why, and here is my
order" without leaving the page.

### Screener

**What:** build a stock filter from conditions (RSI range, trend, volume, market cap, quant
score, earnings timing), or start from a preset or a plain-English query. It shows matching
stocks, their sector mix and basket profile, and generates the equivalent **Pandas, Polars
or SQL code**.

**Why:** it finds stocks that match a specific setup, and the generated code lets quants reuse
the same filter in their own research or backtests.

### Compare

**What:** compare up to 8 tickers against SPY: performance and relative-strength charts, a
correlation heatmap, pair-trade (spread) opportunities, a factor radar, and a valuation table.

**Why:** it shows which names truly lead, whether a basket is really diversified, and where
statistical pair trades exist.

### Sectors: Rotation

**What:** a Relative Rotation Graph showing each sector moving through Leading, Weakening,
Lagging and Improving, plus capital flows, a sector technical table, sub-industry leaders and
laggards, and ready-made rotation playbooks.

**Why:** money rotates between sectors. Being in the right sector often matters more than
picking the right stock.

```mermaid
quadrantChart
    title Sector rotation (RS-Ratio vs RS-Momentum)
    x-axis Low relative strength --> High relative strength
    y-axis Falling momentum --> Rising momentum
    quadrant-1 Leading
    quadrant-2 Improving
    quadrant-3 Lagging
    quadrant-4 Weakening
    XLK: [0.85, 0.85]
    XLC: [0.75, 0.8]
    XLV: [0.4, 0.75]
    XLF: [0.65, 0.3]
    XLE: [0.15, 0.15]
```

### Strategies: Library & Deep Dive

**What:** a library of 15 strategies with category filters, search, sorting, pinning, comparing
up to 3, a code preview, and a regime-resilience matrix. The deep dive (STRAT-01) shows entry
and exit rules, tunable parameters, equity and drawdown curves, Monte Carlo results, a monthly
returns heatmap, walk-forward stability and the recent trade ledger.

**Why:** choosing a strategy needs facts (returns, risk, consistency across market regimes),
not just a name. Each strategy can go straight to the Lab or to Auto-Trade.

### Strategy Lab: Backtester

**What:** choose a strategy, period and capital; adjust parameters with sliders (lookback,
trailing stop, stop loss, RSI band); run the backtest (also with Ctrl/⌘+Enter) or the optimizer.
Results include KPIs, an equity curve against benchmarks, drawdowns, walk-forward folds, Monte
Carlo ranges, monthly returns and sample trades.

**Why:** test before you risk money. The walk-forward and Monte Carlo checks guard against
strategies that only worked by luck (overfitting).

### Auto-Trade: Automation Engine

**What:** the list of automated rules with live status, P&L, and pause/resume/exit controls; a
live execution stream; daily-loss and capital guardrails; and a **rule inspector** showing each
rule's 6-step pipeline with live spread telemetry.

**Why:** automation removes emotion and reaction time, but only when it is transparent and
controlled. Every rule shows exactly what it will do and what will stop it.

```mermaid
flowchart LR
    S1["1. Universe<br/>which stocks / pair"] --> S2["2. Signal triggers<br/>when to enter"]
    S2 --> S3["3. Position sizing<br/>how much"]
    S3 --> S4["4. Stop & target<br/>when to exit"]
    S4 --> S5["5. Execution mode<br/>how to route orders"]
    S5 --> S6["6. Safety guardrails<br/>loss limits · blackouts · kill switch"]
    S6 --> L(["Rule armed"])
```

### Portfolio: Execution Ledger

**What:** account switch (paper, live, combined), KPIs (net value, daily/unrealised/realised
P&L, cash, risk ratios), sector allocation, performance against SPY, guardrails, open positions
with trim/close/hedge actions, pair-trade groupings, tax and wash-sale tracking, resting
orders and recent executions.

**Why:** one view of "what do I own, how is it doing, and what is waiting to execute",
including which rule opened each position.

### Alerts: Webhook Dispatcher

**What:** a registry of alert rules, a composer to create new ones (metric, condition,
threshold, destinations, throttle, sound), delivery to OMS, Slack, PagerDuty or custom webhooks,
a live dispatch log with JSON payloads, and destination health.

**Why:** you cannot watch every screen. Alerts bring the important moments to you on the
channel you use, and the log proves they were delivered.

```mermaid
flowchart LR
    T["Market tick"] --> R{"Alert rule<br/>condition met?"}
    R -- no --> T
    R -- yes --> TH{"Throttle window<br/>passed?"}
    TH -- no --> X["Suppressed"]
    TH -- yes --> D["Dispatch"]
    D --> O["Execution OMS"]
    D --> SL["Slack"]
    D --> P["PagerDuty"]
    D --> W["Custom webhook"]
    D --> LOG["Dispatch log & audit"]
```

### System: Gateways & Telemetry

**What:** broker gateway status (live API, FIX engine, paper simulator), pre-trade risk limits
(daily loss, gross exposure, concurrency, single-stock cap, fat-finger protection), hardware and
network latency, exchange connection pings, an audit log, and compliance export.

**Why:** a trading system is only as reliable as its plumbing. Operators can see connectivity
and risk limits immediately, and prove compliance.

### Grid Stress (developer tool)

**What:** a benchmark with 500 to 10,000 rows, simulated live price ticks, an FPS/memory meter,
empty and error states, and a reference sheet of the visual components.

**Why:** traders need large tables that stay smooth while prices update. This screen proves the
interface can handle that load.

## Built-in safety layers

Several independent layers stand between an idea and real money:

```mermaid
flowchart TB
    O["Order or rule signal"] --> P{"Paper or Live?"}
    P -- Paper --> SIM["Simulated fill, no real money"]
    P -- Live --> R1{"Pre-trade risk checks<br/>exposure · position cap · fat-finger"}
    R1 -- fail --> REJ["Rejected & logged"]
    R1 -- pass --> R2{"Rule guardrails<br/>daily loss · blackouts"}
    R2 -- fail --> REJ
    R2 -- pass --> K{"Global kill switch engaged?"}
    K -- yes --> REJ
    K -- no --> EX["Sent to broker"]
    EX --> AUD["Audit log"]
    REJ --> AUD
```

## The end-to-end story: AAPL vs QQQ pair trade

The screens are connected around one example trade that shows the product's full loop.

```mermaid
sequenceDiagram
    actor Trader
    participant AT as Auto-Trade
    participant PF as Portfolio
    participant LAB as Strategy Lab (Post-Mortem)

    Trader->>AT: Inspect rule AT-051 (AAPL long / QQQ short)
    AT-->>Trader: 6-step pipeline, spread +1.42σ, +$640 open profit
    Trader->>AT: Unwind (close both legs)
    AT->>PF: Position settled, +$638.40 realised
    Trader->>LAB: Run post-mortem on AT-051
    LAB-->>Trader: Captured 72% of possible gain. Recommend ratchet +2.0% to +1.8%
    Trader->>AT: Clone & re-deploy as AT-052 with calibrated settings
    AT->>PF: AT-052 armed, resting triggers registered
```

```mermaid
stateDiagram-v2
    [*] --> Active: AT-051 deployed
    Active --> Settled: Emergency unwind
    Settled --> Reviewed: Post-mortem
    Reviewed --> Armed: Clone as AT-052
    Armed --> Active: Entry trigger fires
    Settled --> Archived: Archive rule
```

| Step | Screen to open |
| --- | --- |
| Active rule | `/auto-trade/AT-051`, `/portfolio/AT-051` |
| Settled after unwind | `/auto-trade/AT-051/settled`, `/portfolio/settled` |
| Post-mortem review | `/strategy-lab/post-mortem/AT-051` |
| Re-deployed rule | `/auto-trade/AT-052`, `/portfolio/AT-052` |

## About the data

Under `/demo`, all numbers come from demo data designed to look realistic, and orders, rule changes
and alerts are acknowledged but not saved. On every other address the same screens load real data
from the backend, in the same format, so the screens work the same way in both modes.

## Current scope and next steps

**Available now:** all 22 designed screens and their variants, the connected AT-051 → AT-052 flow,
and interactive filters, forms and simulations.

**Not yet available:**

* real market data, broker connection and saved changes
* full detail data for stocks other than AAPL and NVDA, and strategies other than STRAT-01
* Earnings and Watchlists screens (placeholders only)
* login and user accounts

**Planned next:**

1. Connect real market data and a paper-trading broker.
2. Add accounts and save watchlists, presets and alert rules.
3. Design and build the Earnings and Watchlists screens.
4. Add automated tests for the key flows.
5. Improve tablet and mobile layouts.

*Not financial advice. Backtest results are hypothetical.*
