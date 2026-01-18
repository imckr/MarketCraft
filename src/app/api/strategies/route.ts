import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin, getOrCreateUser } from '@/lib/supabase'
import type { StrategyConfig, Strategy, MultiExchangeBacktest } from '@/lib/supabase'

// Extended strategy type with multi-exchange backtest
type StrategyWithBacktest = Strategy & { 
  backtest: MultiExchangeBacktest
}

// In-memory fallback if Supabase not configured
const strategiesStore: Map<string, StrategyWithBacktest> = new Map()

// GET /api/strategies - List all strategies
export async function GET() {
  try {
    // Try Supabase first
    if (supabaseAdmin) {
      const db = supabaseAdmin // Store for use in callbacks
      const { data: strategies, error } = await db
        .from('strategies')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('[Supabase] Error fetching strategies:', error)
      } else if (strategies) {
        // Fetch backtests for each strategy
        const strategiesWithBacktests = await Promise.all(
          strategies.map(async (strategy) => {
            const { data: backtests } = await db
              .from('backtests')
              .select('*')
              .eq('strategy_id', strategy.id)

            const binanceBacktest = backtests?.find(b => b.exchange === 'binance')
            const weexBacktest = backtests?.find(b => b.exchange === 'weex')
            const coingeckoBacktest = backtests?.find(b => b.exchange === 'coingecko')

            return {
              ...strategy,
              backtest: {
                weex: {
                  status: weexBacktest?.status || 'pending',
                  metrics: weexBacktest?.metrics || null
                },
                coingecko: {
                  status: coingeckoBacktest?.status || 'pending',
                  metrics: coingeckoBacktest?.metrics || null
                },
                binance: {
                  status: binanceBacktest?.status || 'pending',
                  metrics: binanceBacktest?.metrics || null
                }
              }
            }
          })
        )
        return NextResponse.json(strategiesWithBacktests)
      }
    }

    // Fallback to in-memory
    const strategies = Array.from(strategiesStore.values())
    return NextResponse.json(strategies)
  } catch (error) {
    console.error('Error fetching strategies:', error)
    return NextResponse.json({ error: 'Failed to fetch strategies' }, { status: 500 })
  }
}

// POST /api/strategies - Create new strategy and trigger backtest
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, config, walletAddress } = body as {
      name: string
      description?: string
      config: StrategyConfig
      walletAddress: string
    }

    if (!name || !config || !walletAddress) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    let strategyId: string
    let newStrategy: StrategyWithBacktest

    // Try Supabase first
    if (supabaseAdmin) {
      // Get or create user
      const userId = await getOrCreateUser(walletAddress)
      if (!userId) {
        return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
      }

      // Insert strategy
      const { data: strategy, error: strategyError } = await supabaseAdmin
        .from('strategies')
        .insert({
          user_id: userId,
          wallet_address: walletAddress.toLowerCase(),
          name,
          description: description || null,
          config
        })
        .select()
        .single()

      if (strategyError || !strategy) {
        console.error('[Supabase] Error creating strategy:', strategyError)
        return NextResponse.json({ error: 'Failed to create strategy' }, { status: 500 })
      }

      strategyId = strategy.id

      // Create pending backtest entries for ALL 3 exchanges
      await supabaseAdmin
        .from('backtests')
        .insert([
          { strategy_id: strategyId, user_id: userId, exchange: 'weex', status: 'pending' },
          { strategy_id: strategyId, user_id: userId, exchange: 'coingecko', status: 'pending' },
          { strategy_id: strategyId, user_id: userId, exchange: 'binance', status: 'pending' }
        ])

      newStrategy = {
        ...strategy,
        backtest: {
          weex: { status: 'pending', metrics: null },
          coingecko: { status: 'pending', metrics: null },
          binance: { status: 'pending', metrics: null }
        }
      }

      console.log(`[Supabase] Created strategy: ${strategyId}`)
    } else {
      // Fallback to in-memory
      strategyId = `strategy_${Date.now()}`
      newStrategy = {
        id: strategyId,
        user_id: walletAddress,
        wallet_address: walletAddress.toLowerCase(),
        name,
        description: description || null,
        config,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        backtest: {
          weex: { status: 'pending', metrics: null },
          coingecko: { status: 'pending', metrics: null },
          binance: { status: 'pending', metrics: null }
        }
      }
      strategiesStore.set(strategyId, newStrategy)
      console.log(`[Memory] Created strategy: ${strategyId}`)
    }

    // Trigger backtest asynchronously on both exchanges
    triggerBacktest(strategyId, config)

    return NextResponse.json(newStrategy, { status: 201 })
  } catch (error) {
    console.error('Error creating strategy:', error)
    return NextResponse.json({ error: 'Failed to create strategy' }, { status: 500 })
  }
}

// Trigger backtest on both exchanges
async function triggerBacktest(strategyId: string, config: StrategyConfig) {
  try {
    // Update status to running
    if (supabaseAdmin) {
      await supabaseAdmin
        .from('backtests')
        .update({ status: 'running' })
        .eq('strategy_id', strategyId)
    } else {
      const strategy = strategiesStore.get(strategyId)
      if (strategy) {
        strategy.backtest = {
          weex: { status: 'running', metrics: null },
          coingecko: { status: 'running', metrics: null },
          binance: { status: 'running', metrics: null }
        }
        strategiesStore.set(strategyId, strategy)
      }
    }

    console.log(`[Backtest] Triggering backtest on BOTH exchanges for ${strategyId}`)

    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : 'http://localhost:3000'
    
    const response = await fetch(`${baseUrl}/api/backtest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ strategyId, config })
    })

    const result = await response.json()

    // Update with results
    if (supabaseAdmin) {
      // Update WEEX backtest
      await supabaseAdmin
        .from('backtests')
        .update({ 
          status: result.weex?.metrics ? 'completed' : 'failed',
          metrics: result.weex?.metrics || null,
          completed_at: new Date().toISOString()
        })
        .eq('strategy_id', strategyId)
        .eq('exchange', 'weex')

      // Update CoinGecko backtest
      await supabaseAdmin
        .from('backtests')
        .update({ 
          status: result.coingecko?.metrics ? 'completed' : 'failed',
          metrics: result.coingecko?.metrics || null,
          completed_at: new Date().toISOString()
        })
        .eq('strategy_id', strategyId)
        .eq('exchange', 'coingecko')

      // Update Binance backtest
      await supabaseAdmin
        .from('backtests')
        .update({ 
          status: result.binance?.metrics ? 'completed' : 'failed',
          metrics: result.binance?.metrics || null,
          completed_at: new Date().toISOString()
        })
        .eq('strategy_id', strategyId)
        .eq('exchange', 'binance')

      // Update strategy updated_at
      await supabaseAdmin
        .from('strategies')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', strategyId)

      console.log(`[Supabase] Backtest completed for ${strategyId}`)
    } else {
      const updatedStrategy = strategiesStore.get(strategyId)
      if (updatedStrategy) {
        updatedStrategy.backtest = {
          weex: {
            status: result.weex?.metrics ? 'completed' : 'failed',
            metrics: result.weex?.metrics || null
          },
          coingecko: {
            status: result.coingecko?.metrics ? 'completed' : 'failed',
            metrics: result.coingecko?.metrics || null
          },
          binance: {
            status: result.binance?.metrics ? 'completed' : 'failed',
            metrics: result.binance?.metrics || null
          }
        }
        updatedStrategy.updated_at = new Date().toISOString()
        strategiesStore.set(strategyId, updatedStrategy)
      }
    }

    console.log(`[Backtest] Completed for ${strategyId}:`, {
      weex: result.weex?.metrics ? 'success' : 'failed',
      coingecko: result.coingecko?.metrics ? 'success' : 'failed',
      binance: result.binance?.metrics ? 'success' : 'failed'
    })
  } catch (error) {
    console.error(`[Backtest] Failed for ${strategyId}:`, error)
    
    if (supabaseAdmin) {
      await supabaseAdmin
        .from('backtests')
        .update({ status: 'failed' })
        .eq('strategy_id', strategyId)
    } else {
      const strategy = strategiesStore.get(strategyId)
      if (strategy) {
        strategy.backtest = {
          weex: { status: 'failed', metrics: null },
          coingecko: { status: 'failed', metrics: null },
          binance: { status: 'failed', metrics: null }
        }
        strategiesStore.set(strategyId, strategy)
      }
    }
  }
}

export { strategiesStore }
