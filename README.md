<div align="center">
  <img src="public/favicon.png" alt="MarketCraft Logo" width="120" height="120" />
  <h1>MarketCraft - Craftsmanship for Trading Systems</h1>

  <p>
    <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js" alt="Next.js" /></a>
    <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-PostgreSQL-green?style=for-the-badge&logo=supabase" alt="Supabase" /></a>
    <a href="https://reown.com"><img src="https://img.shields.io/badge/Reown-AppKit-blue?style=for-the-badge" alt="Reown" /></a>
    <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=for-the-badge&logo=tailwind-css" alt="Tailwind" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript" alt="TypeScript" /></a>
  </p>
  <p>
    <a href="https://www.weex.com"><img src="https://img.shields.io/badge/WEEX-Exchange-blue?style=for-the-badge" alt="WEEX" /></a>
    <a href="https://www.coingecko.com"><img src="https://img.shields.io/badge/CoinGecko-API-8DC351?style=for-the-badge&logo=coingecko&logoColor=white" alt="CoinGecko" /></a>
    <a href="https://www.binance.com"><img src="https://img.shields.io/badge/Binance-Exchange-F0B90B?style=for-the-badge&logo=binance&logoColor=black" alt="Binance" /></a>
  </p>
</div>

---

## Overview

MarketCraft enables users to create trading strategies based on technical indicators, run historical backtests against real market data from multiple sources, and compare performance metrics. The platform uses wallet-based authentication and stores all data persistently in Supabase.

---

## Features

- **Multi-Source Backtesting** - Run strategies against WEEX, CoinGecko, and Binance simultaneously
- **Technical Indicators** - RSI, MACD, and EMA Cross with configurable parameters
- **Automated Risk Management** - ATR-based take profit and stop loss calculations
- **Performance Metrics** - Win rate, ROI, profit factor, max drawdown, Sharpe ratio
- **Wallet Authentication** - Connect via WalletConnect for strategy ownership
- **Real-time Comparison** - Side-by-side results across all three data sources

---

## Data Sources

| Source    | Type       | API                  |
| --------- | ---------- | -------------------- |
| WEEX      | Exchange   | Contract Trading API |
| CoinGecko | Aggregator | OHLC Public API      |
| Binance   | Exchange   | Spot Klines API      |

### Supported Trading Pairs

```
BTCUSDT, ETHUSDT, SOLUSDT, DOGEUSDT, XRPUSDT, ADAUSDT, BNBUSDT, LTCUSDT
```

---

## Technology Stack

- **Framework**: Next.js 16 with App Router
- **Database**: Supabase (PostgreSQL)
- **Authentication**: WalletConnect / Reown AppKit
- **Styling**: Tailwind CSS
- **Language**: TypeScript

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm, yarn, or pnpm
- Supabase project
- WalletConnect project ID

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd strategy-market

# Install dependencies
npm install

# Configure environment
cp .env.example .env
```

### Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key

# WalletConnect
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

### Database Setup

Run the schema file in your Supabase SQL Editor:

```bash
# Execute supabase/schema.sql in Supabase Dashboard
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── backtest/         # Backtest execution engine
│   │   └── strategies/       # Strategy CRUD operations
│   ├── dashboard/            # User strategies dashboard
│   ├── marketplace/          # Public strategy browser
│   ├── strategy/[id]/        # Strategy detail view
│   └── submit/               # Strategy creation form
├── components/
│   ├── navbar.tsx            # Navigation
│   ├── footer.tsx            # Footer
│   ├── strategy-card.tsx     # Strategy display component
│   └── strategy-form.tsx     # Strategy submission form
├── lib/
│   ├── backtest/
│   │   ├── fetcher.ts        # Multi-exchange data fetching
│   │   ├── indicators.ts     # Technical indicator calculations
│   │   └── simulator.ts      # Trade simulation engine
│   └── supabase.ts           # Database client and types
└── providers/
    └── web3-provider.tsx     # Wallet connection provider
```

---

## Backtesting Process

1. User submits strategy configuration via the form
2. Strategy is saved to Supabase with pending backtest status
3. Backtests are triggered for all three data sources in parallel
4. Historical candlestick data is fetched from each source
5. Technical indicators generate entry/exit signals
6. Trade simulation applies risk management rules
7. Performance metrics are calculated and stored
8. Results are displayed with source-by-source comparison

---

## Indicators

### RSI (Relative Strength Index)

Measures momentum with overbought/oversold levels. Configurable period and thresholds.

### MACD (Moving Average Convergence Divergence)

Identifies trend changes through moving average crossovers. Uses 12/26/9 periods.

### EMA Cross

Generates signals when fast and slow exponential moving averages cross.

---

## Metrics

| Metric        | Description                        |
| ------------- | ---------------------------------- |
| Win Rate      | Percentage of profitable trades    |
| Net P&L       | Total profit/loss as percentage    |
| ROI           | Return on investment               |
| Profit Factor | Gross profit divided by gross loss |
| Max Drawdown  | Largest peak-to-trough decline     |
| Sharpe Ratio  | Risk-adjusted return measure       |

---

## API Reference

| Endpoint                     | Method | Description                               |
| ---------------------------- | ------ | ----------------------------------------- |
| `/api/strategies`            | GET    | List all strategies with backtest results |
| `/api/strategies`            | POST   | Create new strategy                       |
| `/api/strategies/[id]`       | GET    | Get single strategy                       |
| `/api/strategies/[id]/retry` | POST   | Retry backtest execution                  |
| `/api/backtest`              | POST   | Internal backtest endpoint                |

---
