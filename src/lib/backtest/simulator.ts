import type { Candle } from './indicators'
import type { StrategyConfig, BacktestMetrics } from '@/lib/supabase'
import { calculateRSI, calculateATR, calculateEMA, calculateMACD } from './indicators'

interface Signal {
  type: 'LONG' | 'SHORT' | null
  entryPrice: number
  stopLoss: number
  takeProfit: number
  timestamp: number
}

interface TradeResult {
  entryPrice: number
  exitPrice: number
  type: 'LONG' | 'SHORT'
  result: 'WIN' | 'LOSS'
  pnlPercent: number
  timestamp: number
}

/**
 * Generate trading signals based on strategy config
 */
function generateSignals(candles: Candle[], config: StrategyConfig): Signal[] {
  const signals: Signal[] = []
  const atr = calculateATR(candles)
  
  // Offset for ATR (starts from index 14 by default)
  const atrOffset = 14
  
  switch (config.entry.indicator) {
    case 'RSI': {
      const period = config.entry.params.period || 14
      const rsi = calculateRSI(candles, period)
      const rsiOffset = period + 1
      
      for (let i = 1; i < rsi.length && (i + rsiOffset) < candles.length; i++) {
        const prevRSI = rsi[i - 1]
        const currRSI = rsi[i]
        const candle = candles[i + rsiOffset]
        const atrValue = atr[Math.min(i + rsiOffset - atrOffset, atr.length - 1)] || candle.close * 0.02
        
        let signal: Signal['type'] = null
        
        // Handle all 4 conditions
        switch (config.entry.condition) {
          case 'below':
            // RSI currently below threshold (oversold) - go LONG
            if (currRSI < config.entry.threshold && prevRSI >= config.entry.threshold) {
              signal = 'LONG'
            }
            break
          case 'above':
            // RSI currently above threshold (overbought) - go SHORT
            if (currRSI > config.entry.threshold && prevRSI <= config.entry.threshold) {
              signal = 'SHORT'
            }
            break
          case 'cross_below':
            // RSI crosses below threshold - go SHORT (bearish)
            if (currRSI < config.entry.threshold && prevRSI >= config.entry.threshold) {
              signal = 'SHORT'
            }
            break
          case 'cross_above':
            // RSI crosses above threshold - go LONG (bullish)
            if (currRSI > config.entry.threshold && prevRSI <= config.entry.threshold) {
              signal = 'LONG'
            }
            break
        }
        
        if (signal) {
          const entryPrice = candle.close
          signals.push({
            type: signal,
            entryPrice,
            stopLoss: signal === 'LONG' 
              ? entryPrice - atrValue * config.exit.stopLossMultiplier
              : entryPrice + atrValue * config.exit.stopLossMultiplier,
            takeProfit: signal === 'LONG'
              ? entryPrice + atrValue * config.exit.takeProfitMultiplier
              : entryPrice - atrValue * config.exit.takeProfitMultiplier,
            timestamp: candle.timestamp
          })
        }
      }
      break
    }
    
    case 'EMA_CROSS': {
      const fastPeriod = config.entry.params.fast || 9
      const slowPeriod = config.entry.params.slow || 21
      const fastEMA = calculateEMA(candles, fastPeriod)
      const slowEMA = calculateEMA(candles, slowPeriod)
      
      const offset = slowPeriod - 1
      
      for (let i = 1; i < slowEMA.length && (i + offset) < candles.length; i++) {
        const prevFast = fastEMA[i - 1 + (slowPeriod - fastPeriod)]
        const currFast = fastEMA[i + (slowPeriod - fastPeriod)]
        const prevSlow = slowEMA[i - 1]
        const currSlow = slowEMA[i]
        const candle = candles[i + offset]
        const atrValue = atr[Math.min(i + offset - atrOffset, atr.length - 1)] || candle.close * 0.02
        
        let signal: Signal['type'] = null
        
        if (config.entry.condition === 'cross_above' && prevFast <= prevSlow && currFast > currSlow) {
          signal = 'LONG'
        } else if (config.entry.condition === 'cross_below' && prevFast >= prevSlow && currFast < currSlow) {
          signal = 'SHORT'
        }
        
        if (signal) {
          const entryPrice = candle.close
          signals.push({
            type: signal,
            entryPrice,
            stopLoss: signal === 'LONG' 
              ? entryPrice - atrValue * config.exit.stopLossMultiplier
              : entryPrice + atrValue * config.exit.stopLossMultiplier,
            takeProfit: signal === 'LONG'
              ? entryPrice + atrValue * config.exit.takeProfitMultiplier
              : entryPrice - atrValue * config.exit.takeProfitMultiplier,
            timestamp: candle.timestamp
          })
        }
      }
      break
    }
    
    case 'MACD': {
      const { histogram } = calculateMACD(candles)
      const offset = 26 + 9 - 1 // slowPeriod + signalPeriod - 1
      
      for (let i = 1; i < histogram.length && (i + offset) < candles.length; i++) {
        const prevHist = histogram[i - 1]
        const currHist = histogram[i]
        const candle = candles[i + offset]
        const atrValue = atr[Math.min(i + offset - atrOffset, atr.length - 1)] || candle.close * 0.02
        
        let signal: Signal['type'] = null
        
        if (config.entry.condition === 'cross_above' && prevHist <= 0 && currHist > 0) {
          signal = 'LONG'
        } else if (config.entry.condition === 'cross_below' && prevHist >= 0 && currHist < 0) {
          signal = 'SHORT'
        }
        
        if (signal) {
          const entryPrice = candle.close
          signals.push({
            type: signal,
            entryPrice,
            stopLoss: signal === 'LONG' 
              ? entryPrice - atrValue * config.exit.stopLossMultiplier
              : entryPrice + atrValue * config.exit.stopLossMultiplier,
            takeProfit: signal === 'LONG'
              ? entryPrice + atrValue * config.exit.takeProfitMultiplier
              : entryPrice - atrValue * config.exit.takeProfitMultiplier,
            timestamp: candle.timestamp
          })
        }
      }
      break
    }
  }
  
  return signals
}

/**
 * Simulate trades based on signals
 */
function simulateTrades(
  candles: Candle[],
  signals: Signal[]
): TradeResult[] {
  const trades: TradeResult[] = []
  
  for (const signal of signals) {
    if (!signal.type) continue
    
    // Find candles after the signal
    const entryIndex = candles.findIndex(c => c.timestamp >= signal.timestamp)
    if (entryIndex === -1) continue
    
    // Simulate forward from entry
    for (let i = entryIndex + 1; i < candles.length; i++) {
      const candle = candles[i]
      
      if (signal.type === 'LONG') {
        // Check stop loss
        if (candle.low <= signal.stopLoss) {
          trades.push({
            entryPrice: signal.entryPrice,
            exitPrice: signal.stopLoss,
            type: 'LONG',
            result: 'LOSS',
            pnlPercent: ((signal.stopLoss - signal.entryPrice) / signal.entryPrice) * 100,
            timestamp: signal.timestamp
          })
          break
        }
        // Check take profit
        if (candle.high >= signal.takeProfit) {
          trades.push({
            entryPrice: signal.entryPrice,
            exitPrice: signal.takeProfit,
            type: 'LONG',
            result: 'WIN',
            pnlPercent: ((signal.takeProfit - signal.entryPrice) / signal.entryPrice) * 100,
            timestamp: signal.timestamp
          })
          break
        }
      } else {
        // SHORT position
        if (candle.high >= signal.stopLoss) {
          trades.push({
            entryPrice: signal.entryPrice,
            exitPrice: signal.stopLoss,
            type: 'SHORT',
            result: 'LOSS',
            pnlPercent: ((signal.entryPrice - signal.stopLoss) / signal.entryPrice) * 100,
            timestamp: signal.timestamp
          })
          break
        }
        if (candle.low <= signal.takeProfit) {
          trades.push({
            entryPrice: signal.entryPrice,
            exitPrice: signal.takeProfit,
            type: 'SHORT',
            result: 'WIN',
            pnlPercent: ((signal.entryPrice - signal.takeProfit) / signal.entryPrice) * 100,
            timestamp: signal.timestamp
          })
          break
        }
      }
    }
  }
  
  return trades
}

/**
 * Calculate backtest metrics from trade results
 */
function calculateMetrics(trades: TradeResult[]): BacktestMetrics {
  if (trades.length === 0) {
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
  
  const wins = trades.filter(t => t.result === 'WIN')
  const losses = trades.filter(t => t.result === 'LOSS')
  
  const totalWinPnl = wins.reduce((sum, t) => sum + t.pnlPercent, 0)
  const totalLossPnl = Math.abs(losses.reduce((sum, t) => sum + t.pnlPercent, 0))
  
  const avgWin = wins.length > 0 ? totalWinPnl / wins.length : 0
  const avgLoss = losses.length > 0 ? totalLossPnl / losses.length : 0
  
  // Calculate drawdown
  let peak = 0
  let maxDrawdown = 0
  let cumulative = 0
  
  for (const trade of trades) {
    cumulative += trade.pnlPercent
    if (cumulative > peak) peak = cumulative
    const drawdown = peak - cumulative
    if (drawdown > maxDrawdown) maxDrawdown = drawdown
  }
  
  // Calculate Sharpe ratio (simplified)
  const returns = trades.map(t => t.pnlPercent)
  const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length
  const stdDev = Math.sqrt(variance)
  const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0 // Annualized
  
  const netPnl = trades.reduce((sum, t) => sum + t.pnlPercent, 0)
  
  return {
    totalTrades: trades.length,
    winRate: (wins.length / trades.length) * 100,
    profitFactor: totalLossPnl > 0 ? totalWinPnl / totalLossPnl : totalWinPnl > 0 ? Infinity : 0,
    maxDrawdown,
    sharpeRatio,
    avgWin,
    avgLoss,
    netPnl,
    roi: netPnl
  }
}

/**
 * Run backtest for a strategy
 */
export async function runBacktest(
  candles: Candle[],
  config: StrategyConfig
): Promise<BacktestMetrics> {
  // Generate signals
  const signals = generateSignals(candles, config)
  
  // Simulate trades
  const trades = simulateTrades(candles, signals)
  
  // Calculate metrics
  return calculateMetrics(trades)
}
