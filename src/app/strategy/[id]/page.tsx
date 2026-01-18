'use client'

import { use, useEffect, useState } from 'react'
import { ArrowLeft, TrendingUp, TrendingDown, BarChart3, Clock, Target, AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import type { Strategy, BacktestMetrics, MultiExchangeBacktest } from '@/lib/supabase'

type StrategyWithBacktest = Strategy & { backtest: MultiExchangeBacktest }
type Exchange = 'weex' | 'coingecko' | 'binance'

export default function StrategyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [strategy, setStrategy] = useState<StrategyWithBacktest | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedExchange, setSelectedExchange] = useState<Exchange>('weex') // WEEX is primary
  const [retrying, setRetrying] = useState<'weex' | 'coingecko' | 'binance' | 'all' | null>(null)

  useEffect(() => {
    fetchStrategy()
    const interval = setInterval(() => {
      const binanceRunning = strategy?.backtest?.binance?.status === 'running' || strategy?.backtest?.binance?.status === 'pending'
      const weexRunning = strategy?.backtest?.weex?.status === 'running' || strategy?.backtest?.weex?.status === 'pending'
      if (binanceRunning || weexRunning) {
        fetchStrategy()
      }
    }, 3000)
    return () => clearInterval(interval)
  }, [id, strategy?.backtest?.binance?.status, strategy?.backtest?.weex?.status])

  const fetchStrategy = async () => {
    try {
      const response = await fetch(`/api/strategies/${id}`)
      if (!response.ok) throw new Error('Strategy not found')
      const data = await response.json()
      setStrategy(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load strategy')
    } finally {
      setLoading(false)
    }
  }

  const retryBacktest = async (exchange: 'weex' | 'coingecko' | 'binance' | 'all') => {
    setRetrying(exchange)
    try {
      const response = await fetch(`/api/strategies/${id}/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exchange })
      })
      
      if (response.ok) {
        const data = await response.json()
        if (data.strategy) {
          setStrategy(data.strategy)
        }
      }
    } catch (err) {
      console.error('Retry failed:', err)
    } finally {
      setRetrying(null)
    }
  }

  if (loading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    )
  }

  if (error || !strategy) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-2">Strategy Not Found</h2>
          <p className="text-white/40 mb-6">{error}</p>
          <Link href="/marketplace" className="text-white/60 hover:text-white">← Back to Marketplace</Link>
        </div>
      </div>
    )
  }

  const exchangeData = strategy.backtest[selectedExchange]
  const metrics = exchangeData?.metrics
  const status = exchangeData?.status || 'pending'

  const weexStatus = strategy.backtest.weex?.status
  const coingeckoStatus = strategy.backtest.coingecko?.status
  const binanceStatus = strategy.backtest.binance?.status

  // Check if any backtest failed
  const anyFailed = weexStatus === 'failed' || coingeckoStatus === 'failed' || binanceStatus === 'failed' || 
                    (!strategy.backtest.weex?.metrics && weexStatus === 'completed') ||
                    (!strategy.backtest.coingecko?.metrics && coingeckoStatus === 'completed') ||
                    (!strategy.backtest.weex?.metrics && weexStatus === 'completed')

  return (
    <div className="w-full min-h-screen">
      {/* Header */}
      <div className="w-full px-6 lg:px-12 py-8 border-b border-white/10">
        <Link href="/marketplace" className="inline-flex items-center space-x-2 text-white/40 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back to Marketplace</span>
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">{strategy.name}</h1>
            <p className="text-white/40 max-w-2xl">{strategy.description || 'No description provided'}</p>
          </div>
          {/* Retry All Button */}
          <button
            onClick={() => retryBacktest('all')}
            disabled={retrying !== null}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 transition-all disabled:opacity-50"
          >
            <RotateCcw className={`w-4 h-4 text-white/60 ${retrying === 'all' ? 'animate-spin' : ''}`} />
            <span className="text-white/60 text-sm">Retry All</span>
          </button>
        </div>
      </div>

      <div className="w-full px-6 lg:px-12 py-12">
        {/* Exchange Toggle with Retry Buttons */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <span className="text-white/40 text-sm mr-2">Data Source:</span>
            <button
              onClick={() => setSelectedExchange('weex')}
              className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-all ${
                selectedExchange === 'weex'
                  ? 'bg-blue-500/20 text-blue-400 border-2 border-blue-500/50'
                  : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${weexStatus === 'completed' && strategy.backtest.weex?.metrics ? 'bg-green-400' : weexStatus === 'running' ? 'bg-yellow-400 animate-pulse' : weexStatus === 'failed' ? 'bg-red-400' : 'bg-white/30'}`} />
              WEEX
            </button>
            <button
              onClick={() => setSelectedExchange('coingecko')}
              className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-all ${
                selectedExchange === 'coingecko'
                  ? 'bg-green-500/20 text-green-400 border-2 border-green-500/50'
                  : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${coingeckoStatus === 'completed' && strategy.backtest.coingecko?.metrics ? 'bg-green-400' : coingeckoStatus === 'running' ? 'bg-yellow-400 animate-pulse' : coingeckoStatus === 'failed' ? 'bg-red-400' : 'bg-white/30'}`} />
              CoinGecko
            </button>
            <button
              onClick={() => setSelectedExchange('binance')}
              className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-all ${
                selectedExchange === 'binance'
                  ? 'bg-yellow-500/20 text-yellow-400 border-2 border-yellow-500/50'
                  : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${binanceStatus === 'completed' && strategy.backtest.binance?.metrics ? 'bg-green-400' : binanceStatus === 'running' ? 'bg-yellow-400 animate-pulse' : binanceStatus === 'failed' ? 'bg-red-400' : 'bg-white/30'}`} />
              Binance
            </button>
          </div>
          
          {/* Single Exchange Retry */}
          {(status === 'failed' || (status === 'completed' && !metrics)) && (
            <button
              onClick={() => retryBacktest(selectedExchange)}
              disabled={retrying !== null}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all disabled:opacity-50"
            >
              <RotateCcw className={`w-3 h-3 text-red-400 ${retrying === selectedExchange ? 'animate-spin' : ''}`} />
              <span className="text-red-400 text-xs">Retry {selectedExchange}</span>
            </button>
          )}
        </div>

        {/* Config Grid */}
        <div className="grid md:grid-cols-2 gap-px bg-white/10 mb-12">
          <div className="p-6 bg-black">
            <h2 className="text-sm font-medium text-white/40 uppercase tracking-wider mb-4">Configuration</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-white/40">Pairs</span>
                <div className="flex gap-2">
                  {strategy.config.pairs.map((pair) => (
                    <span key={pair} className="px-2 py-0.5 bg-white/5 text-white/70 text-sm font-mono">{pair}</span>
                  ))}
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-white/40">Timeframe</span>
                <span className="text-white font-mono">{strategy.config.timeframe}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/40">Entry</span>
                <span className="text-white">{strategy.config.entry.indicator} {strategy.config.entry.condition} {strategy.config.entry.threshold}</span>
              </div>
            </div>
          </div>

          <div className="p-6 bg-black">
            <h2 className="text-sm font-medium text-white/40 uppercase tracking-wider mb-4">Risk Management</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-white/40">Take Profit</span>
                <span className="text-green-400">{strategy.config.exit.takeProfitMultiplier}x ATR</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/40">Stop Loss</span>
                <span className="text-red-400">{strategy.config.exit.stopLossMultiplier}x ATR</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/40">Position Size</span>
                <span className="text-white">{strategy.config.risk.positionSizePercent}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Backtest Results Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium text-white/40 uppercase tracking-wider">
            Backtest Results ({selectedExchange.toUpperCase()})
          </h2>
          {status === 'running' && (
            <span className="flex items-center gap-2 text-yellow-400 text-sm">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Running...
            </span>
          )}
        </div>

        {/* Metrics Grid */}
        {status === 'running' || status === 'pending' ? (
          <div className="p-12 border border-dashed border-white/10 text-center">
            <RefreshCw className="w-8 h-8 text-white/30 mx-auto mb-4 animate-spin" />
            <h3 className="text-lg font-semibold text-white mb-2">
              {status === 'running' ? `Fetching ${selectedExchange.toUpperCase()} data...` : 'Backtest Pending...'}
            </h3>
          </div>
        ) : metrics ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-white/10">
            <div className="p-6 bg-black">
              <div className="flex items-center space-x-2 mb-2">
                <BarChart3 className="w-4 h-4 text-white/30" />
                <span className="text-sm text-white/40">Win Rate</span>
              </div>
              <span className={`text-3xl font-bold ${metrics.winRate >= 50 ? 'text-green-400' : 'text-red-400'}`}>
                {metrics.winRate.toFixed(1)}%
              </span>
            </div>

            <div className="p-6 bg-black">
              <div className="flex items-center space-x-2 mb-2">
                {metrics.netPnl >= 0 ? <TrendingUp className="w-4 h-4 text-green-400" /> : <TrendingDown className="w-4 h-4 text-red-400" />}
                <span className="text-sm text-white/40">Net P&L</span>
              </div>
              <span className={`text-3xl font-bold ${metrics.netPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {metrics.netPnl >= 0 ? '+' : ''}{metrics.netPnl.toFixed(1)}%
              </span>
            </div>

            <div className="p-6 bg-black">
              <div className="flex items-center space-x-2 mb-2">
                <Clock className="w-4 h-4 text-white/30" />
                <span className="text-sm text-white/40">Total Trades</span>
              </div>
              <span className="text-3xl font-bold text-white">{metrics.totalTrades}</span>
            </div>

            <div className="p-6 bg-black">
              <div className="flex items-center space-x-2 mb-2">
                <Target className="w-4 h-4 text-white/30" />
                <span className="text-sm text-white/40">Profit Factor</span>
              </div>
              <span className={`text-3xl font-bold ${metrics.profitFactor >= 1 ? 'text-green-400' : 'text-red-400'}`}>
                {metrics.profitFactor.toFixed(2)}
              </span>
            </div>

            <div className="p-6 bg-black">
              <div className="flex items-center space-x-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-orange-400" />
                <span className="text-sm text-white/40">Max Drawdown</span>
              </div>
              <span className="text-3xl font-bold text-orange-400">{metrics.maxDrawdown.toFixed(1)}%</span>
            </div>

            <div className="p-6 bg-black">
              <div className="flex items-center space-x-2 mb-2">
                <BarChart3 className="w-4 h-4 text-white/30" />
                <span className="text-sm text-white/40">Sharpe Ratio</span>
              </div>
              <span className="text-3xl font-bold text-white">{metrics.sharpeRatio.toFixed(2)}</span>
            </div>

            <div className="p-6 bg-black">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <span className="text-sm text-white/40">Avg Win</span>
              </div>
              <span className="text-3xl font-bold text-green-400">+{metrics.avgWin.toFixed(1)}%</span>
            </div>

            <div className="p-6 bg-black">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingDown className="w-4 h-4 text-red-400" />
                <span className="text-sm text-white/40">Avg Loss</span>
              </div>
              <span className="text-3xl font-bold text-red-400">-{metrics.avgLoss.toFixed(1)}%</span>
            </div>
          </div>
        ) : (
          <div className="p-12 border border-dashed border-white/10 text-center">
            <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">
              {status === 'failed' ? 'Backtest Failed' : 'No Results'}
            </h3>
            <p className="text-white/40 text-sm mb-4">
              {selectedExchange.toUpperCase()} data could not be fetched
            </p>
            <button
              onClick={() => retryBacktest(selectedExchange)}
              disabled={retrying !== null}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black font-medium text-sm hover:bg-white/90 transition-all disabled:opacity-50"
            >
              <RotateCcw className={`w-4 h-4 ${retrying === selectedExchange ? 'animate-spin' : ''}`} />
              Retry Backtest
            </button>
          </div>
        )}

        {/* Comparison callout if at least 2 exchanges have data */}
        {(strategy.backtest.weex?.metrics || strategy.backtest.coingecko?.metrics || strategy.backtest.binance?.metrics) && (
          <div className="mt-8 p-4 bg-white/5 border border-white/10">
            <h3 className="text-sm font-medium text-white/60 mb-3">Exchange Comparison</h3>
            <div className="grid grid-cols-4 gap-4 text-sm">
              <div></div>
              <div className="text-center text-blue-400 font-medium">WEEX</div>
              <div className="text-center text-green-400 font-medium">CoinGecko</div>
              <div className="text-center text-yellow-400 font-medium">Binance</div>
              
              <div className="text-white/40">Win Rate</div>
              <div className="text-center text-white">{strategy.backtest.weex?.metrics?.winRate?.toFixed(1) ?? '-'}%</div>
              <div className="text-center text-white">{strategy.backtest.coingecko?.metrics?.winRate?.toFixed(1) ?? '-'}%</div>
              <div className="text-center text-white">{strategy.backtest.binance?.metrics?.winRate?.toFixed(1) ?? '-'}%</div>
              
              <div className="text-white/40">Net P&L</div>
              <div className="text-center text-white">{strategy.backtest.weex?.metrics?.netPnl?.toFixed(1) ?? '-'}%</div>
              <div className="text-center text-white">{strategy.backtest.coingecko?.metrics?.netPnl?.toFixed(1) ?? '-'}%</div>
              <div className="text-center text-white">{strategy.backtest.binance?.metrics?.netPnl?.toFixed(1) ?? '-'}%</div>
              
              <div className="text-white/40">Trades</div>
              <div className="text-center text-white">{strategy.backtest.weex?.metrics?.totalTrades ?? '-'}</div>
              <div className="text-center text-white">{strategy.backtest.coingecko?.metrics?.totalTrades ?? '-'}</div>
              <div className="text-center text-white">{strategy.backtest.binance?.metrics?.totalTrades ?? '-'}</div>
              
              <div className="text-white/40">Profit Factor</div>
              <div className="text-center text-white">{strategy.backtest.weex?.metrics?.profitFactor?.toFixed(2) ?? '-'}</div>
              <div className="text-center text-white">{strategy.backtest.coingecko?.metrics?.profitFactor?.toFixed(2) ?? '-'}</div>
              <div className="text-center text-white">{strategy.backtest.binance?.metrics?.profitFactor?.toFixed(2) ?? '-'}</div>
              
              <div className="text-white/40">Max Drawdown</div>
              <div className="text-center text-white">{strategy.backtest.weex?.metrics?.maxDrawdown?.toFixed(1) ?? '-'}%</div>
              <div className="text-center text-white">{strategy.backtest.coingecko?.metrics?.maxDrawdown?.toFixed(1) ?? '-'}%</div>
              <div className="text-center text-white">{strategy.backtest.binance?.metrics?.maxDrawdown?.toFixed(1) ?? '-'}%</div>
            </div>
          </div>
        )}

        <div className="mt-12 text-center text-white/20 text-sm font-mono">ID: {id}</div>
      </div>
    </div>
  )
}
