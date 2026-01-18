'use client'

import { useState } from 'react'
import { useAppKitAccount } from '@reown/appkit/react'
import { useRouter } from 'next/navigation'
import { ChevronRight, ChevronLeft, Loader2 } from 'lucide-react'
import type { StrategyConfig } from '@/lib/supabase'

// Only pairs supported by WEEX (cmt_*usdt format)
const TRADING_PAIRS = [
  'BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'DOGEUSDT', 
  'XRPUSDT', 'ADAUSDT', 'BNBUSDT', 'LTCUSDT'
]

const TIMEFRAMES = ['1m', '5m', '15m', '1H', '4H', '1D'] as const
const INDICATORS = ['RSI', 'MACD', 'EMA_CROSS'] as const
const CONDITIONS = ['above', 'below', 'cross_above', 'cross_below'] as const

export function StrategyForm() {
  const { address, isConnected } = useAppKitAccount()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [pairs, setPairs] = useState<string[]>(['BTCUSDT'])
  const [timeframe, setTimeframe] = useState<typeof TIMEFRAMES[number]>('1H')
  const [indicator, setIndicator] = useState<typeof INDICATORS[number]>('RSI')
  const [condition, setCondition] = useState<typeof CONDITIONS[number]>('below')
  const [threshold, setThreshold] = useState(30)
  const [rsiPeriod, setRsiPeriod] = useState(14)
  const [takeProfitMultiplier, setTakeProfitMultiplier] = useState(3)
  const [stopLossMultiplier, setStopLossMultiplier] = useState(2)
  const [positionSizePercent, setPositionSizePercent] = useState(25)

  const handlePairToggle = (pair: string) => {
    if (pairs.includes(pair)) {
      if (pairs.length > 1) {
        setPairs(pairs.filter(p => p !== pair))
      }
    } else {
      setPairs([...pairs, pair])
    }
  }

  const handleSubmit = async () => {
    if (!isConnected || !address) {
      setError('Please connect your wallet first')
      return
    }

    setLoading(true)
    setError(null)

    const config: StrategyConfig = {
      pairs,
      timeframe,
      entry: {
        indicator,
        params: { period: rsiPeriod },
        condition,
        threshold
      },
      exit: {
        takeProfitMultiplier,
        stopLossMultiplier
      },
      risk: {
        positionSizePercent,
        maxOpenPositions: 1
      }
    }

    try {
      const response = await fetch('/api/strategies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          config,
          walletAddress: address
        })
      })

      if (!response.ok) {
        throw new Error('Failed to create strategy')
      }

      const data = await response.json()
      router.push(`/strategy/${data.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (!isConnected) {
    return (
      <div className="text-center py-20 border border-dashed border-white/10">
        <div className="w-16 h-16 mx-auto mb-4 bg-white/5 flex items-center justify-center">
          <span className="text-3xl">🔒</span>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Connect Your Wallet</h3>
        <p className="text-white/40">You need to connect your wallet to submit a strategy</p>
      </div>
    )
  }

  return (
    <div>
      {/* Progress Steps */}
      <div className="flex items-center justify-center mb-10">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center">
            <div
              className={`w-10 h-10 flex items-center justify-center font-medium text-sm transition-all ${
                step >= s
                  ? 'bg-white text-black'
                  : 'bg-white/5 text-white/30 border border-white/10'
              }`}
            >
              {s}
            </div>
            {s < 3 && (
              <div className={`w-16 h-px ${step > s ? 'bg-white' : 'bg-white/10'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="pb-6 border-b border-white/10">
            <h2 className="text-xl font-bold text-white mb-1">Basic Information</h2>
            <p className="text-white/40 text-sm">Give your strategy a name and description</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white/60 mb-2">Strategy Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My RSI Reversal Strategy"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder:text-white/20 focus:outline-none focus:border-white/30 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/60 mb-2">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your strategy..."
                rows={3}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white placeholder:text-white/20 focus:outline-none focus:border-white/30 transition-colors resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/60 mb-3">Trading Pairs</label>
              <div className="flex flex-wrap gap-2">
                {TRADING_PAIRS.map((pair) => (
                  <button
                    key={pair}
                    onClick={() => handlePairToggle(pair)}
                    className={`px-3 py-2 text-sm font-mono transition-all ${
                      pairs.includes(pair)
                        ? 'bg-white text-black'
                        : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {pair}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-white/60 mb-3">Timeframe</label>
              <div className="flex gap-2">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={`px-4 py-2 text-sm font-mono transition-all ${
                      timeframe === tf
                        ? 'bg-white text-black'
                        : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Entry Conditions */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="pb-6 border-b border-white/10">
            <h2 className="text-xl font-bold text-white mb-1">Entry Conditions</h2>
            <p className="text-white/40 text-sm">Define when to enter a trade</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white/60 mb-3">Indicator</label>
              <div className="flex gap-2">
                {INDICATORS.map((ind) => (
                  <button
                    key={ind}
                    onClick={() => setIndicator(ind)}
                    className={`px-4 py-2 text-sm transition-all ${
                      indicator === ind
                        ? 'bg-white text-black'
                        : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {ind.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {indicator === 'RSI' && (
              <div>
                <label className="block text-sm font-medium text-white/60 mb-2">RSI Period</label>
                <input
                  type="number"
                  value={rsiPeriod}
                  onChange={(e) => setRsiPeriod(Number(e.target.value))}
                  min={2}
                  max={50}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 text-white focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-white/60 mb-3">Condition</label>
              <div className="grid grid-cols-2 gap-2">
                {CONDITIONS.map((cond) => (
                  <button
                    key={cond}
                    onClick={() => setCondition(cond)}
                    className={`px-4 py-2 text-sm transition-all ${
                      condition === cond
                        ? 'bg-white text-black'
                        : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {cond.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-white/60 mb-2">
                Threshold: <span className="text-white">{threshold}</span>
              </label>
              <input
                type="range"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                min={0}
                max={100}
                className="w-full accent-white"
              />
              <div className="flex justify-between text-xs text-white/30 mt-1">
                <span>0</span>
                <span>50</span>
                <span>100</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Risk Management */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="pb-6 border-b border-white/10">
            <h2 className="text-xl font-bold text-white mb-1">Risk Management</h2>
            <p className="text-white/40 text-sm">Set your stop loss, take profit, and position sizing</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white/60 mb-2">
                Take Profit: <span className="text-green-400">{takeProfitMultiplier}x ATR</span>
              </label>
              <input
                type="range"
                value={takeProfitMultiplier}
                onChange={(e) => setTakeProfitMultiplier(Number(e.target.value))}
                min={1}
                max={10}
                step={0.5}
                className="w-full accent-green-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/60 mb-2">
                Stop Loss: <span className="text-red-400">{stopLossMultiplier}x ATR</span>
              </label>
              <input
                type="range"
                value={stopLossMultiplier}
                onChange={(e) => setStopLossMultiplier(Number(e.target.value))}
                min={0.5}
                max={5}
                step={0.5}
                className="w-full accent-red-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/60 mb-2">
                Position Size: <span className="text-white">{positionSizePercent}%</span>
              </label>
              <input
                type="range"
                value={positionSizePercent}
                onChange={(e) => setPositionSizePercent(Number(e.target.value))}
                min={5}
                max={100}
                step={5}
                className="w-full accent-white"
              />
            </div>

            {/* Summary */}
            <div className="p-4 bg-white/5 border border-white/10">
              <h3 className="text-sm font-medium text-white/60 mb-3">Strategy Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/40">Name</span>
                  <span className="text-white">{name || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Pairs</span>
                  <span className="text-white font-mono text-xs">{pairs.join(', ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Entry</span>
                  <span className="text-white">{indicator} {condition} {threshold}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Risk:Reward</span>
                  <span className="text-white">1:{(takeProfitMultiplier / stopLossMultiplier).toFixed(1)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between mt-8 pt-6 border-t border-white/10">
        <button
          onClick={() => setStep(step - 1)}
          disabled={step === 1}
          className={`flex items-center space-x-2 px-4 py-2 transition-all ${
            step === 1
              ? 'text-white/20 cursor-not-allowed'
              : 'text-white/60 hover:text-white'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {step < 3 ? (
          <button
            onClick={() => setStep(step + 1)}
            disabled={step === 1 && !name}
            className="flex items-center space-x-2 px-6 py-2 bg-white text-black font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={loading || !name}
            className="flex items-center space-x-2 px-6 py-2 bg-green-500 text-black font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span>Submit & Backtest</span>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
