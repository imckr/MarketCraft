'use client'

import Link from 'next/link'
import { useState } from 'react'
import { TrendingUp, TrendingDown, Clock, BarChart3 } from 'lucide-react'
import type { Strategy, BacktestMetrics, MultiExchangeBacktest } from '@/lib/supabase'

interface StrategyCardProps {
  strategy: Strategy & { backtest: MultiExchangeBacktest }
}

type Exchange = 'weex' | 'coingecko' | 'binance'

export function StrategyCard({ strategy }: StrategyCardProps) {
  const [selectedExchange, setSelectedExchange] = useState<Exchange>('weex') // WEEX is primary
  
  const exchangeData = strategy.backtest[selectedExchange]
  const metrics = exchangeData?.metrics
  const status = exchangeData?.status || 'pending'

  const getStatusBadge = () => {
    switch (status) {
      case 'completed':
        return <span className="px-2 py-0.5 text-xs bg-green-500/10 text-green-400 border border-green-500/20">Complete</span>
      case 'running':
        return <span className="px-2 py-0.5 text-xs bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">Running</span>
      case 'failed':
        return <span className="px-2 py-0.5 text-xs bg-red-500/10 text-red-400 border border-red-500/20">Failed</span>
      default:
        return <span className="px-2 py-0.5 text-xs bg-white/5 text-white/40 border border-white/10">Pending</span>
    }
  }

  return (
    <div className="group p-6 bg-black border border-white/10 hover:border-white/20 transition-all h-full">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <Link href={`/strategy/${strategy.id}`} className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-white group-hover:text-white/80 transition-colors truncate">
            {strategy.name}
          </h3>
          <p className="text-sm text-white/40 mt-1 line-clamp-2">
            {strategy.description || 'No description provided'}
          </p>
        </Link>
        <div className="ml-4 flex-shrink-0">
          {getStatusBadge()}
        </div>
      </div>

      {/* Exchange Toggle - WEEX, CoinGecko, Binance */}
      <div className="flex gap-1 mb-4">
        <button
          onClick={() => setSelectedExchange('weex')}
          className={`flex-1 px-2 py-1.5 text-xs font-medium transition-colors ${
            selectedExchange === 'weex'
              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
              : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10'
          }`}
        >
          WEEX
        </button>
        <button
          onClick={() => setSelectedExchange('coingecko')}
          className={`flex-1 px-2 py-1.5 text-xs font-medium transition-colors ${
            selectedExchange === 'coingecko'
              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
              : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10'
          }`}
        >
          CoinGecko
        </button>
        <button
          onClick={() => setSelectedExchange('binance')}
          className={`flex-1 px-2 py-1.5 text-xs font-medium transition-colors ${
            selectedExchange === 'binance'
              ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
              : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10'
          }`}
        >
          Binance
        </button>
      </div>

      {/* Trading Pairs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {strategy.config.pairs.slice(0, 3).map((pair) => (
          <span key={pair} className="px-2 py-1 bg-white/5 text-xs text-white/60 font-mono border border-white/5">
            {pair}
          </span>
        ))}
        {strategy.config.pairs.length > 3 && (
          <span className="px-2 py-1 bg-white/5 text-xs text-white/40">
            +{strategy.config.pairs.length - 3}
          </span>
        )}
      </div>

      {/* Metrics Grid */}
      {metrics ? (
        <Link href={`/strategy/${strategy.id}`}>
          <div className="grid grid-cols-2 gap-px bg-white/10">
            <div className="p-3 bg-black">
              <div className="flex items-center space-x-1.5 mb-1">
                <BarChart3 className="w-3 h-3 text-white/30" />
                <span className="text-xs text-white/30">Win Rate</span>
              </div>
              <span className={`text-lg font-semibold ${metrics.winRate >= 50 ? 'text-green-400' : 'text-red-400'}`}>
                {metrics.winRate.toFixed(1)}%
              </span>
            </div>

            <div className="p-3 bg-black">
              <div className="flex items-center space-x-1.5 mb-1">
                {metrics.netPnl >= 0 ? (
                  <TrendingUp className="w-3 h-3 text-green-400" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-red-400" />
                )}
                <span className="text-xs text-white/30">Net P&L</span>
              </div>
              <span className={`text-lg font-semibold ${metrics.netPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {metrics.netPnl >= 0 ? '+' : ''}{metrics.netPnl.toFixed(1)}%
              </span>
            </div>

            <div className="p-3 bg-black">
              <div className="flex items-center space-x-1.5 mb-1">
                <Clock className="w-3 h-3 text-white/30" />
                <span className="text-xs text-white/30">Trades</span>
              </div>
              <span className="text-lg font-semibold text-white">
                {metrics.totalTrades}
              </span>
            </div>

            <div className="p-3 bg-black">
              <div className="flex items-center space-x-1.5 mb-1">
                <TrendingDown className="w-3 h-3 text-white/30" />
                <span className="text-xs text-white/30">Max DD</span>
              </div>
              <span className="text-lg font-semibold text-orange-400">
                {metrics.maxDrawdown.toFixed(1)}%
              </span>
            </div>
          </div>
        </Link>
      ) : (
        <div className="flex items-center justify-center h-28 text-white/20 text-sm border border-dashed border-white/10">
          {status === 'running' ? 'Backtesting...' : 'Awaiting backtest'}
        </div>
      )}

      {/* Timeframe */}
      <div className="mt-4 flex items-center justify-between text-xs">
        <span className="text-white/30">Timeframe</span>
        <span className="text-white/60 font-mono">{strategy.config.timeframe}</span>
      </div>
    </div>
  )
}
