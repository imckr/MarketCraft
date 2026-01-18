'use client'

import Link from 'next/link'
import { ArrowRight, BarChart3, Zap, Shield } from 'lucide-react'
import { useEffect, useState } from 'react'

interface Stats {
  totalStrategies: number
  avgWinRate: number
  avgProfitFactor: number
  totalTrades: number
}

export default function HomePage() {
  const [stats, setStats] = useState<Stats>({
    totalStrategies: 0,
    avgWinRate: 0,
    avgProfitFactor: 0,
    totalTrades: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/strategies')
      const strategies = await response.json()
      
      if (Array.isArray(strategies) && strategies.length > 0) {
        let totalWinRate = 0
        let totalProfitFactor = 0
        let totalTrades = 0
        let validCount = 0

        strategies.forEach((s: any) => {
          // Prefer WEEX metrics, fallback to Binance
          const metrics = s.backtest?.weex?.metrics || s.backtest?.binance?.metrics
          if (metrics) {
            totalWinRate += metrics.winRate || 0
            totalProfitFactor += metrics.profitFactor || 0
            totalTrades += metrics.totalTrades || 0
            validCount++
          }
        })

        setStats({
          totalStrategies: strategies.length,
          avgWinRate: validCount > 0 ? totalWinRate / validCount : 0,
          avgProfitFactor: validCount > 0 ? totalProfitFactor / validCount : 0,
          totalTrades
        })
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full">
      {/* Hero Section - Full Width */}
      <section className="relative min-h-[90vh] flex items-center justify-center w-full">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:60px_60px]" />
        
        {/* Subtle Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] via-transparent to-transparent" />

        <div className="relative z-10 w-full px-6 lg:px-12 text-center">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/5 border border-white/10 mb-8">
            <span className="w-2 h-2 bg-green-500" />
            <span className="text-sm text-white/50">Powered by WEEX API</span>
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-6 text-white tracking-tight">
            MarketCraft
          </h1>
          
          <p className="text-lg md:text-xl text-white/40 max-w-2xl mx-auto mb-12">
            A platform for submitting, backtesting, and comparing trading strategies across multiple data sources.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/submit"
              className="flex items-center space-x-2 px-8 py-4 bg-white text-black font-medium text-lg transition-all hover:bg-white/90"
            >
              <span>Submit Strategy</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
            
            <Link
              href="/marketplace"
              className="flex items-center space-x-2 px-8 py-4 bg-transparent border border-white/20 text-white font-medium text-lg transition-all hover:bg-white/5"
            >
              <span>Browse Marketplace</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section - Full Width */}
      <section className="w-full py-24 border-t border-white/10">
        <div className="w-full px-6 lg:px-12">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4 text-white">
            How It Works
          </h2>
          <p className="text-white/40 text-center mb-16 max-w-xl mx-auto">
            Submit your strategy parameters, we run backtests automatically, and you get detailed performance metrics
          </p>

          <div className="grid md:grid-cols-3 gap-px bg-white/10">
            {/* Feature 1 */}
            <div className="p-10 bg-black">
              <div className="w-12 h-12 bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-6">
                <Zap className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Submit Strategy</h3>
              <p className="text-white/40 leading-relaxed">
                Define your entry conditions, indicators, and risk parameters using our intuitive form wizard
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-10 bg-black">
              <div className="w-12 h-12 bg-green-500/10 border border-green-500/20 flex items-center justify-center mb-6">
                <BarChart3 className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Auto Backtest</h3>
              <p className="text-white/40 leading-relaxed">
                Your strategy is automatically backtested against historical data from major exchanges
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-10 bg-black">
              <div className="w-12 h-12 bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mb-6">
                <Shield className="w-6 h-6 text-orange-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">View Metrics</h3>
              <p className="text-white/40 leading-relaxed">
                Get detailed performance metrics: win rate, profit factor, Sharpe ratio, and drawdown analysis
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section - Real Data */}
      <section className="w-full py-20 border-t border-white/10">
        <div className="w-full px-6 lg:px-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-white/10">
            <div className="p-8 bg-black text-center">
              <div className="text-4xl font-bold text-white mb-2">
                {loading ? '...' : stats.totalStrategies}
              </div>
              <div className="text-white/40 text-sm">Strategies</div>
            </div>
            <div className="p-8 bg-black text-center">
              <div className={`text-4xl font-bold mb-2 ${stats.avgWinRate >= 50 ? 'text-green-400' : 'text-white'}`}>
                {loading ? '...' : `${stats.avgWinRate.toFixed(1)}%`}
              </div>
              <div className="text-white/40 text-sm">Avg Win Rate</div>
            </div>
            <div className="p-8 bg-black text-center">
              <div className={`text-4xl font-bold mb-2 ${stats.avgProfitFactor >= 1 ? 'text-blue-400' : 'text-white'}`}>
                {loading ? '...' : stats.avgProfitFactor.toFixed(2)}
              </div>
              <div className="text-white/40 text-sm">Profit Factor</div>
            </div>
            <div className="p-8 bg-black text-center">
              <div className="text-4xl font-bold text-white mb-2">
                {loading ? '...' : stats.totalTrades.toLocaleString()}
              </div>
              <div className="text-white/40 text-sm">Total Trades</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section - Full Width */}
      <section className="w-full py-24 border-t border-white/10">
        <div className="w-full px-6 lg:px-12 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-white">
            Ready to Test Your Strategy?
          </h2>
          <p className="text-white/40 mb-10 max-w-xl mx-auto">
            Connect your wallet and submit your first strategy in under 2 minutes
          </p>
          <Link
            href="/submit"
            className="inline-flex items-center space-x-2 px-10 py-4 bg-white text-black font-medium text-lg hover:bg-white/90 transition-all"
          >
            <span>Get Started</span>
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
    </div>
  )
}
