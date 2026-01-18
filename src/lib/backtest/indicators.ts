// Technical indicators for backtesting

export interface Candle {
  timestamp: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

/**
 * Calculate Relative Strength Index (RSI)
 */
export function calculateRSI(candles: Candle[], period: number = 14): number[] {
  const closes = candles.map(c => c.close)
  const rsi: number[] = []
  
  if (closes.length < period + 1) {
    return []
  }

  // Calculate price changes
  const changes: number[] = []
  for (let i = 1; i < closes.length; i++) {
    changes.push(closes[i] - closes[i - 1])
  }

  // Calculate initial average gains and losses
  let avgGain = 0
  let avgLoss = 0
  
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) {
      avgGain += changes[i]
    } else {
      avgLoss += Math.abs(changes[i])
    }
  }
  
  avgGain /= period
  avgLoss /= period

  // Calculate RSI values
  for (let i = period; i < changes.length; i++) {
    if (i > period) {
      const change = changes[i]
      if (change > 0) {
        avgGain = (avgGain * (period - 1) + change) / period
        avgLoss = (avgLoss * (period - 1)) / period
      } else {
        avgGain = (avgGain * (period - 1)) / period
        avgLoss = (avgLoss * (period - 1) + Math.abs(change)) / period
      }
    }

    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss
    rsi.push(100 - (100 / (1 + rs)))
  }

  return rsi
}

/**
 * Calculate Simple Moving Average (SMA)
 */
export function calculateSMA(candles: Candle[], period: number): number[] {
  const closes = candles.map(c => c.close)
  const sma: number[] = []

  for (let i = period - 1; i < closes.length; i++) {
    const sum = closes.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0)
    sma.push(sum / period)
  }

  return sma
}

/**
 * Calculate Exponential Moving Average (EMA)
 */
export function calculateEMA(candles: Candle[], period: number): number[] {
  const closes = candles.map(c => c.close)
  const ema: number[] = []
  const multiplier = 2 / (period + 1)

  // Start with SMA
  let sum = 0
  for (let i = 0; i < period; i++) {
    sum += closes[i]
  }
  ema.push(sum / period)

  // Calculate EMA
  for (let i = period; i < closes.length; i++) {
    const value = (closes[i] - ema[ema.length - 1]) * multiplier + ema[ema.length - 1]
    ema.push(value)
  }

  return ema
}

/**
 * Calculate Average True Range (ATR)
 */
export function calculateATR(candles: Candle[], period: number = 14): number[] {
  const atr: number[] = []
  const trueRanges: number[] = []

  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high
    const low = candles[i].low
    const prevClose = candles[i - 1].close

    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    )
    trueRanges.push(tr)
  }

  // Initial ATR is SMA of true ranges
  let sum = 0
  for (let i = 0; i < period; i++) {
    sum += trueRanges[i]
  }
  atr.push(sum / period)

  // Smoothed ATR
  for (let i = period; i < trueRanges.length; i++) {
    const value = (atr[atr.length - 1] * (period - 1) + trueRanges[i]) / period
    atr.push(value)
  }

  return atr
}

/**
 * Calculate MACD
 */
export function calculateMACD(
  candles: Candle[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macd: number[]; signal: number[]; histogram: number[] } {
  const fastEMA = calculateEMA(candles, fastPeriod)
  const slowEMA = calculateEMA(candles, slowPeriod)
  
  // Align arrays (slow EMA starts later)
  const offset = slowPeriod - fastPeriod
  const macdLine: number[] = []
  
  for (let i = 0; i < slowEMA.length; i++) {
    macdLine.push(fastEMA[i + offset] - slowEMA[i])
  }

  // Calculate signal line (EMA of MACD)
  const signalLine: number[] = []
  const multiplier = 2 / (signalPeriod + 1)
  
  let sum = 0
  for (let i = 0; i < signalPeriod; i++) {
    sum += macdLine[i]
  }
  signalLine.push(sum / signalPeriod)

  for (let i = signalPeriod; i < macdLine.length; i++) {
    const value = (macdLine[i] - signalLine[signalLine.length - 1]) * multiplier + signalLine[signalLine.length - 1]
    signalLine.push(value)
  }

  // Calculate histogram
  const histogram: number[] = []
  const signalOffset = signalPeriod - 1
  for (let i = 0; i < signalLine.length; i++) {
    histogram.push(macdLine[i + signalOffset] - signalLine[i])
  }

  return { macd: macdLine, signal: signalLine, histogram }
}
