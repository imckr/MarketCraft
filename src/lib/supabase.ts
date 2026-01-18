import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

// Public client (for frontend reads)
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Server-side client with service role (for backend writes)
export const supabaseAdmin = supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null

// Types for our database tables
export interface User {
  id: string
  wallet_address: string
  created_at: string
}

export interface Strategy {
  id: string
  user_id: string
  wallet_address: string
  name: string
  description: string | null
  config: StrategyConfig
  created_at: string
  updated_at: string
}

export interface Backtest {
  id: string
  strategy_id: string
  user_id: string
  exchange: 'weex' | 'coingecko' | 'binance'
  status: 'pending' | 'running' | 'completed' | 'failed'
  metrics: BacktestMetrics | null
  created_at: string
  completed_at: string | null
}

// Multi-exchange backtest results (3 sources: WEEX, CoinGecko, Binance)
export interface MultiExchangeBacktest {
  weex: {
    status: 'pending' | 'running' | 'completed' | 'failed'
    metrics: BacktestMetrics | null
  }
  coingecko: {
    status: 'pending' | 'running' | 'completed' | 'failed'
    metrics: BacktestMetrics | null
  }
  binance: {
    status: 'pending' | 'running' | 'completed' | 'failed'
    metrics: BacktestMetrics | null
  }
}

export interface StrategyConfig {
  pairs: string[]
  timeframe: '1m' | '5m' | '15m' | '1H' | '4H' | '1D'
  entry: {
    indicator: 'RSI' | 'MACD' | 'EMA_CROSS'
    params: Record<string, number>
    condition: 'above' | 'below' | 'cross_above' | 'cross_below'
    threshold: number
  }
  exit: {
    takeProfitMultiplier: number
    stopLossMultiplier: number
  }
  risk: {
    positionSizePercent: number
    maxOpenPositions: number
  }
}

export interface BacktestMetrics {
  totalTrades: number
  winRate: number
  profitFactor: number
  maxDrawdown: number
  sharpeRatio: number
  avgWin: number
  avgLoss: number
  netPnl: number
  roi: number
}

// Helper to get or create user by wallet address
export async function getOrCreateUser(walletAddress: string): Promise<string | null> {
  if (!supabaseAdmin) return null
  
  const normalizedAddress = walletAddress.toLowerCase()
  
  // Try to find existing user
  const { data: existingUser } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('wallet_address', normalizedAddress)
    .single()
  
  if (existingUser) {
    return existingUser.id
  }
  
  // Create new user
  const { data: newUser, error } = await supabaseAdmin
    .from('users')
    .insert({ wallet_address: normalizedAddress })
    .select('id')
    .single()
  
  if (error) {
    console.error('[Supabase] Error creating user:', error)
    return null
  }
  
  return newUser?.id || null
}
