'use client'

import { useAppKitAccount } from '@reown/appkit/react'
import { useEffect, useState } from 'react'
import { StrategyCard } from '@/components/strategy-card'
import Link from 'next/link'
import { Plus, Loader2 } from 'lucide-react'
import type { Strategy, MultiExchangeBacktest } from '@/lib/supabase'

type StrategyWithBacktest = Strategy & { backtest: MultiExchangeBacktest }

export default function DashboardPage() {
  const { address, isConnected } = useAppKitAccount()
  const [strategies, setStrategies] = useState<StrategyWithBacktest[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isConnected && address) {
      fetchUserStrategies()
    } else {
      setLoading(false)
    }
  }, [isConnected, address])

  const fetchUserStrategies = async () => {
    try {
      const response = await fetch('/api/strategies')
      const data = await response.json()
      
      if (!Array.isArray(data)) {
        console.error('Invalid response:', data)
        setStrategies([])
        return
      }

      // Filter strategies by current user's wallet address
      const userStrategies = data.filter((s: StrategyWithBacktest) => {
        const strategyWallet = s.wallet_address?.toLowerCase()
        const userWallet = address?.toLowerCase()
        return strategyWallet === userWallet
      })
      
      console.log(`[Dashboard] Found ${userStrategies.length} strategies for ${address}`)
      setStrategies(userStrategies)
    } catch (error) {
      console.error('Error fetching strategies:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!isConnected) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-6 bg-white/5 border border-white/10 flex items-center justify-center">
            <span className="text-3xl">🔒</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Connect Your Wallet</h1>
          <p className="text-white/40">Connect your wallet to view your dashboard</p>
        </div>
      </div>
    )
  }

  // Calculate stats from actual data
  const completedBacktests = strategies.filter(s => 
    s.backtest?.binance?.status === 'completed' || s.backtest?.weex?.status === 'completed'
  ).length
  
  const bestWinRate = strategies.reduce((max, s) => {
    const binanceWin = s.backtest?.binance?.metrics?.winRate || 0
    const weexWin = s.backtest?.weex?.metrics?.winRate || 0
    return Math.max(max, binanceWin, weexWin)
  }, 0)
  
  const bestROI = strategies.reduce((max, s) => {
    const binanceROI = s.backtest?.binance?.metrics?.roi || 0
    const weexROI = s.backtest?.weex?.metrics?.roi || 0
    return Math.max(max, binanceROI, weexROI)
  }, 0)

  return (
    <div className="w-full min-h-screen">
      {/* Header */}
      <div className="w-full px-6 lg:px-12 py-8 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">Dashboard</h1>
            <p className="text-white/40 font-mono text-sm">
              {address?.slice(0, 6)}...{address?.slice(-4)}
            </p>
          </div>
          <Link
            href="/submit"
            className="flex items-center space-x-2 px-5 py-2 bg-white text-black font-medium transition-all hover:bg-white/90"
          >
            <Plus className="w-4 h-4" />
            <span>New Strategy</span>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="w-full px-6 lg:px-12 py-8 border-b border-white/10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-white/10">
          <div className="p-6 bg-black">
            <div className="text-3xl font-bold text-white mb-1">
              {strategies.length}
            </div>
            <div className="text-white/40 text-sm">Total Strategies</div>
          </div>
          <div className="p-6 bg-black">
            <div className="text-3xl font-bold text-green-400 mb-1">
              {completedBacktests}
            </div>
            <div className="text-white/40 text-sm">Backtests Complete</div>
          </div>
          <div className="p-6 bg-black">
            <div className="text-3xl font-bold text-blue-400 mb-1">
              {bestWinRate > 0 ? `${bestWinRate.toFixed(1)}%` : '-'}
            </div>
            <div className="text-white/40 text-sm">Best Win Rate</div>
          </div>
          <div className="p-6 bg-black">
            <div className="text-3xl font-bold text-white mb-1">
              {bestROI > 0 ? `+${bestROI.toFixed(1)}%` : '-'}
            </div>
            <div className="text-white/40 text-sm">Best ROI</div>
          </div>
        </div>
      </div>

      {/* Strategies */}
      <div className="w-full px-6 lg:px-12 py-12">
        <h2 className="text-sm font-medium text-white/40 uppercase tracking-wider mb-6">Your Strategies</h2>
        
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-white/30 animate-spin" />
          </div>
        ) : strategies.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {strategies.map((strategy) => (
              <StrategyCard key={strategy.id} strategy={strategy} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 border border-dashed border-white/10">
            <div className="w-16 h-16 mx-auto mb-4 bg-white/5 flex items-center justify-center">
              <span className="text-3xl">📊</span>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No Strategies Yet</h3>
            <p className="text-white/40 mb-6">Create your first strategy to get started</p>
            <Link
              href="/submit"
              className="inline-flex items-center space-x-2 px-6 py-3 bg-white text-black font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Strategy</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
