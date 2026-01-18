'use client'

import { useEffect, useState } from 'react'
import { StrategyCard } from '@/components/strategy-card'
import type { Strategy, BacktestMetrics, MultiExchangeBacktest } from '@/lib/supabase'

type StrategyWithBacktest = Strategy & { backtest: MultiExchangeBacktest }

export default function MarketplacePage() {
  const [strategies, setStrategies] = useState<StrategyWithBacktest[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'winRate' | 'roi' | 'drawdown'>('all')

  useEffect(() => {
    fetchStrategies()
  }, [])

  const fetchStrategies = async () => {
    try {
      const response = await fetch('/api/strategies')
      const data = await response.json()
      setStrategies(data)
    } catch (error) {
      console.error('Error fetching strategies:', error)
    } finally {
      setLoading(false)
    }
  }

  const getSortedStrategies = () => {
    const sorted = [...strategies]
    
    // Helper to get metrics (prefer WEEX as primary, fallback to binance)
    const getMetrics = (s: StrategyWithBacktest) => 
      s.backtest?.weex?.metrics || s.backtest?.binance?.metrics
    
    switch (filter) {
      case 'winRate':
        return sorted.sort((a, b) => 
          (getMetrics(b)?.winRate || 0) - (getMetrics(a)?.winRate || 0)
        )
      case 'roi':
        return sorted.sort((a, b) => 
          (getMetrics(b)?.roi || 0) - (getMetrics(a)?.roi || 0)
        )
      case 'drawdown':
        return sorted.sort((a, b) => 
          (getMetrics(a)?.maxDrawdown || 100) - (getMetrics(b)?.maxDrawdown || 100)
        )
      default:
        return sorted
    }
  }

  return (
    <div className="w-full min-h-screen">
      {/* Header */}
      <div className="w-full px-6 lg:px-12 py-12 border-b border-white/10">
        <h1 className="text-4xl font-bold text-white mb-2">Marketplace</h1>
        <p className="text-white/40">
          Browse community-submitted trading strategies with verified backtest results
        </p>
      </div>

      {/* Filters */}
      <div className="w-full px-6 lg:px-12 py-6 border-b border-white/10">
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              filter === 'all' ? 'bg-white text-black' : 'bg-transparent border border-white/10 text-white/60 hover:bg-white/5'
            }`}
          >
            All Strategies
          </button>
          <button 
            onClick={() => setFilter('winRate')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              filter === 'winRate' ? 'bg-white text-black' : 'bg-transparent border border-white/10 text-white/60 hover:bg-white/5'
            }`}
          >
            Best Win Rate
          </button>
          <button 
            onClick={() => setFilter('roi')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              filter === 'roi' ? 'bg-white text-black' : 'bg-transparent border border-white/10 text-white/60 hover:bg-white/5'
            }`}
          >
            Highest ROI
          </button>
          <button 
            onClick={() => setFilter('drawdown')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              filter === 'drawdown' ? 'bg-white text-black' : 'bg-transparent border border-white/10 text-white/60 hover:bg-white/5'
            }`}
          >
            Low Drawdown
          </button>
        </div>
      </div>

      {/* Strategy Grid */}
      <div className="w-full px-6 lg:px-12 py-12">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        ) : strategies.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {getSortedStrategies().map((strategy) => (
              <StrategyCard key={strategy.id} strategy={strategy} />
            ))}
          </div>
        ) : (
          <div className="text-center py-24">
            <div className="w-16 h-16 mx-auto mb-6 bg-white/5 border border-white/10 flex items-center justify-center">
              <span className="text-3xl">📊</span>
            </div>
            <h3 className="text-2xl font-semibold text-white mb-2">No Strategies Yet</h3>
            <p className="text-white/40 mb-6">Be the first to submit a strategy!</p>
          </div>
        )}
      </div>
    </div>
  )
}
