import { NextRequest, NextResponse } from 'next/server'
import { fetchHistoricalCandles, type Exchange } from '@/lib/backtest/fetcher'
import { runBacktest } from '@/lib/backtest/simulator'
import type { StrategyConfig, BacktestMetrics } from '@/lib/supabase'

export interface BacktestRequest {
  strategyId: string
  config: StrategyConfig
  exchange?: Exchange // Optional: run for specific exchange only
}

export interface BacktestResponse {
  strategyId: string
  exchange: Exchange
  status: 'completed' | 'failed'
  metrics: BacktestMetrics | null
  error?: string
}

export interface MultiExchangeBacktestResponse {
  strategyId: string
  weex: { status: 'completed' | 'failed'; metrics: BacktestMetrics | null }
  coingecko: { status: 'completed' | 'failed'; metrics: BacktestMetrics | null }
  binance: { status: 'completed' | 'failed'; metrics: BacktestMetrics | null }
}

// Helper to run backtest for a single exchange
async function runExchangeBacktest(
  config: StrategyConfig,
  exchange: Exchange
): Promise<BacktestMetrics | null> {
  const allMetrics: BacktestMetrics[] = []

  for (const pair of config.pairs) {
    try {
      console.log(`[Backtest][${exchange.toUpperCase()}] Fetching candles for ${pair}...`)
      
      const candles = await fetchHistoricalCandles(pair, config.timeframe, 500, exchange)
      
      if (candles.length < 50) {
        console.log(`[Backtest][${exchange.toUpperCase()}] Not enough candles for ${pair}: ${candles.length}`)
        continue
      }

      console.log(`[Backtest][${exchange.toUpperCase()}] Running on ${candles.length} candles for ${pair}...`)
      
      const metrics = await runBacktest(candles, config)
      
      if (metrics.totalTrades > 0) {
        allMetrics.push(metrics)
        console.log(`[Backtest][${exchange.toUpperCase()}] ${pair} results:`, metrics)
      }
    } catch (error) {
      console.error(`[Backtest][${exchange.toUpperCase()}] Error processing ${pair}:`, error)
    }
  }

  if (allMetrics.length === 0) {
    return {
      totalTrades: 0,
      winRate: 0,
      profitFactor: 0,
      maxDrawdown: 0,
      sharpeRatio: 0,
      avgWin: 0,
      avgLoss: 0,
      netPnl: 0,
      roi: 0
    }
  }

  // Aggregate metrics
  const totalTrades = allMetrics.reduce((sum, m) => sum + m.totalTrades, 0)
  return {
    totalTrades,
    winRate: allMetrics.reduce((sum, m) => sum + m.winRate * m.totalTrades, 0) / totalTrades,
    profitFactor: (() => {
      const pf = allMetrics.reduce((sum, m) => sum + (isFinite(m.profitFactor) ? m.profitFactor : 10), 0) / allMetrics.length
      return isFinite(pf) ? Math.min(pf, 10) : 10
    })(),
    maxDrawdown: Math.max(...allMetrics.map(m => m.maxDrawdown)),
    sharpeRatio: Math.min(allMetrics.reduce((sum, m) => sum + m.sharpeRatio, 0) / allMetrics.length, 10),
    avgWin: allMetrics.reduce((sum, m) => sum + m.avgWin * m.totalTrades, 0) / totalTrades,
    avgLoss: allMetrics.reduce((sum, m) => sum + m.avgLoss * m.totalTrades, 0) / totalTrades,
    netPnl: allMetrics.reduce((sum, m) => sum + m.netPnl, 0),
    roi: allMetrics.reduce((sum, m) => sum + m.roi, 0)
  }
}

// POST /api/backtest - Run backtest for a strategy on all 3 exchanges
export async function POST(request: NextRequest) {
  try {
    const body: BacktestRequest = await request.json()
    const { strategyId, config, exchange } = body

    if (!strategyId || !config) {
      return NextResponse.json({ error: 'Missing strategyId or config' }, { status: 400 })
    }

    console.log(`[Backtest] Starting backtest for strategy: ${strategyId}`)

    // If specific exchange requested, run only that
    if (exchange) {
      const metrics = await runExchangeBacktest(config, exchange)
      return NextResponse.json<BacktestResponse>({
        strategyId,
        exchange,
        status: 'completed',
        metrics
      })
    }

    // Run backtests on ALL 3 exchanges in parallel
    console.log(`[Backtest] Running on ALL 3 exchanges (WEEX, CoinGecko, Binance)...`)
    
    const [weexMetrics, coingeckoMetrics, binanceMetrics] = await Promise.all([
      runExchangeBacktest(config, 'weex').catch(err => {
        console.error('[Backtest][WEEX] Failed:', err)
        return null
      }),
      runExchangeBacktest(config, 'coingecko').catch(err => {
        console.error('[Backtest][COINGECKO] Failed:', err)
        return null
      }),
      runExchangeBacktest(config, 'binance').catch(err => {
        console.error('[Backtest][BINANCE] Failed:', err)
        return null
      })
    ])

    const response: MultiExchangeBacktestResponse = {
      strategyId,
      weex: {
        status: weexMetrics ? 'completed' : 'failed',
        metrics: weexMetrics
      },
      coingecko: {
        status: coingeckoMetrics ? 'completed' : 'failed',
        metrics: coingeckoMetrics
      },
      binance: {
        status: binanceMetrics ? 'completed' : 'failed',
        metrics: binanceMetrics
      }
    }

    console.log(`[Backtest] Completed for all 3 exchanges`)
    return NextResponse.json(response)
  } catch (error) {
    console.error('[Backtest] Error:', error)
    return NextResponse.json({
      strategyId: '',
      status: 'failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
