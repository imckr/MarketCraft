import type { Candle } from './indicators'

export type Exchange = 'weex' | 'coingecko' | 'binance'

const BINANCE_BASE_URL = 'https://api.binance.com'
const WEEX_BASE_URL = 'https://api-contract.weex.com'
const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3'

// CoinGecko coin IDs mapping
const COINGECKO_COIN_IDS: Record<string, string> = {
  'BTCUSDT': 'bitcoin',
  'ETHUSDT': 'ethereum',
  'SOLUSDT': 'solana',
  'DOGEUSDT': 'dogecoin',
  'XRPUSDT': 'ripple',
  'ADAUSDT': 'cardano',
  'BNBUSDT': 'binancecoin',
  'LTCUSDT': 'litecoin'
}

/**
 * Fetch historical candlestick data from specified exchange
 */
export async function fetchHistoricalCandles(
  symbol: string,
  interval: string,
  limit: number = 500,
  exchange: Exchange = 'weex'
): Promise<Candle[]> {
  switch (exchange) {
    case 'weex':
      return fetchWeexCandles(symbol, interval, limit)
    case 'coingecko':
      return fetchCoinGeckoCandles(symbol, interval, limit)
    case 'binance':
      return fetchBinanceCandles(symbol, interval, limit)
    default:
      return fetchWeexCandles(symbol, interval, limit)
  }
}

/**
 * Fetch candles from Binance
 */
async function fetchBinanceCandles(
  symbol: string,
  interval: string,
  limit: number
): Promise<Candle[]> {
  const intervalMap: Record<string, string> = {
    '1m': '1m',
    '5m': '5m',
    '15m': '15m',
    '1H': '1h',
    '4H': '4h',
    '1D': '1d'
  }

  const binanceInterval = intervalMap[interval] || '1h'
  
  try {
    const url = `${BINANCE_BASE_URL}/api/v3/klines?symbol=${symbol}&interval=${binanceInterval}&limit=${limit}`
    const response = await fetch(url)
    
    if (!response.ok) {
      throw new Error(`Binance API error: ${response.status}`)
    }

    const data = await response.json()
    
    // Parse Binance kline format:
    // [openTime, open, high, low, close, volume, closeTime, ...]
    return data.map((kline: any[]) => ({
      timestamp: kline[0],
      open: parseFloat(kline[1]),
      high: parseFloat(kline[2]),
      low: parseFloat(kline[3]),
      close: parseFloat(kline[4]),
      volume: parseFloat(kline[5])
    }))
  } catch (error) {
    console.error(`[Binance] Error fetching candles for ${symbol}:`, error)
    throw error
  }
}

/**
 * Fetch candles from WEEX
 */
async function fetchWeexCandles(
  symbol: string,
  interval: string,
  limit: number
): Promise<Candle[]> {
  // Convert symbol format: BTCUSDT -> cmt_btcusdt
  const weexSymbol = `cmt_${symbol.toLowerCase()}`
  
  // WEEX requires lowercase intervals
  const intervalMap: Record<string, string> = {
    '1m': '1m',
    '5m': '5m',
    '15m': '15m',
    '1H': '1h',  // WEEX uses lowercase
    '4H': '4h',
    '1D': '1d'
  }

  const weexInterval = intervalMap[interval] || '1h'
  
  try {
    const url = `${WEEX_BASE_URL}/capi/v2/market/candles?symbol=${weexSymbol}&granularity=${weexInterval}&limit=${limit}`
    const response = await fetch(url)
    
    if (!response.ok) {
      throw new Error(`WEEX API error: ${response.status}`)
    }

    const data = await response.json()
    
    // WEEX returns array directly, not wrapped in data property
    const candles = Array.isArray(data) ? data : (data.data || [])
    
    if (!candles.length) {
      console.warn(`[WEEX] No candles returned for ${weexSymbol}`)
      return []
    }

    console.log(`[WEEX] Got ${candles.length} candles for ${weexSymbol}`)

    // Parse WEEX candle format: [timestamp, open, high, low, close, baseVolume, quoteVolume]
    const parsed = candles.map((candle: any) => ({
      timestamp: parseInt(candle[0]),
      open: parseFloat(candle[1]),
      high: parseFloat(candle[2]),
      low: parseFloat(candle[3]),
      close: parseFloat(candle[4]),
      volume: parseFloat(candle[5] || '0')
    }))
    
    // WEEX returns candles in RANDOM order - must sort by timestamp ascending
    parsed.sort((a: Candle, b: Candle) => a.timestamp - b.timestamp)
    return parsed
  } catch (error) {
    console.error(`[WEEX] Error fetching candles for ${symbol}:`, error)
    throw error
  }
}

/**
 * Fetch candles from CoinGecko
 * Free tier: 365 days history, auto granularity based on days requested
 * - 1-2 days: 30 min candles
 * - 3-30 days: 4 hour candles
 * - 31+ days: 4 day candles
 */
async function fetchCoinGeckoCandles(
  symbol: string,
  interval: string,
  limit: number
): Promise<Candle[]> {
  const coinId = COINGECKO_COIN_IDS[symbol]
  if (!coinId) {
    console.warn(`[CoinGecko] Unknown symbol: ${symbol}`)
    return []
  }

  // Map interval to days for CoinGecko
  // CoinGecko ONLY accepts: 1, 7, 14, 30, 90, 180, 365, max
  // Granularity: 1-2 days=30min, 3-30 days=4hr, 31+ days=4days
  // CRITICAL: Do NOT exceed 30 days for < 1D timeframes or we get 4-day candles!
  const daysMap: Record<string, number> = {
    '1m': 1,      // 1 day = 48 candles at 30min
    '5m': 1,      // 1 day = 48 candles at 30min
    '15m': 30,    // 30 days = ~180 candles at 4hr (max for 4hr granularity)
    '1H': 30,     // 30 days = ~180 candles at 4hr (max for 4hr granularity)
    '4H': 30,     // 30 days = ~180 candles at 4hr (max for 4hr granularity)
    '1D': 365     // 365 days = ~90 candles at 4day
  }

  const days = daysMap[interval] || 30

  try {
    const url = `${COINGECKO_BASE_URL}/coins/${coinId}/ohlc?vs_currency=usd&days=${days}`
    console.log(`[CoinGecko] Fetching: ${url}`)
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'StrategyMarket/1.0'
      }
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[CoinGecko] Error response: ${errorText}`)
      throw new Error(`CoinGecko API error: ${response.status}`)
    }

    const data = await response.json()
    
    if (!Array.isArray(data) || data.length === 0) {
      console.warn(`[CoinGecko] No OHLC data returned for ${coinId}`)
      return []
    }

    console.log(`[CoinGecko] Got ${data.length} candles for ${coinId}`)

    // CoinGecko OHLC format: [timestamp, open, high, low, close]
    // Note: CoinGecko doesn't provide volume in OHLC endpoint
    const candles = data.map((ohlc: number[]) => ({
      timestamp: ohlc[0],
      open: ohlc[1],
      high: ohlc[2],
      low: ohlc[3],
      close: ohlc[4],
      volume: 0 // CoinGecko OHLC doesn't include volume
    }))

    // Limit to requested number of candles
    return candles.slice(-limit)
  } catch (error) {
    console.error(`[CoinGecko] Error fetching OHLC for ${symbol}:`, error)
    throw error
  }
}

/**
 * Fetch candles for multiple symbols from specified exchange
 */
export async function fetchMultiSymbolCandles(
  symbols: string[],
  interval: string,
  limit: number = 500,
  exchange: Exchange = 'weex'
): Promise<Map<string, Candle[]>> {
  const results = new Map<string, Candle[]>()
  
  // CoinGecko has rate limits, use smaller batch size
  const batchSize = exchange === 'coingecko' ? 2 : 5
  const delay = exchange === 'coingecko' ? 1500 : 200 // CoinGecko: 30 calls/min
  
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize)
    const promises = batch.map(symbol => 
      fetchHistoricalCandles(symbol, interval, limit, exchange)
        .then(candles => ({ symbol, candles }))
        .catch(() => ({ symbol, candles: [] }))
    )
    
    const batchResults = await Promise.all(promises)
    batchResults.forEach(({ symbol, candles }) => {
      results.set(symbol, candles)
    })
    
    if (i + batchSize < symbols.length) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  return results
}
