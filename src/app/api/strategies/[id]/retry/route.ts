import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { strategiesStore } from '../../route'

// POST /api/strategies/[id]/retry - Retry backtest for a strategy
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json().catch(() => ({}))
    const exchange = body.exchange || 'all' // 'weex', 'coingecko', 'binance', or 'all'
    
    console.log(`[Retry] Retrying backtest for ${id} on ${exchange}`)

    let strategy: any = null
    let config: any = null

    // Try Supabase first
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('strategies')
        .select('*')
        .eq('id', id)
        .single()

      if (error || !data) {
        // Fallback to in-memory
        strategy = strategiesStore.get(id)
      } else {
        strategy = data
        config = data.config
      }

      if (!strategy) {
        return NextResponse.json({ error: 'Strategy not found' }, { status: 404 })
      }

      // Update status to running in Supabase
      if (exchange === 'weex' || exchange === 'all') {
        await supabaseAdmin
          .from('backtests')
          .update({ status: 'running', metrics: null })
          .eq('strategy_id', id)
          .eq('exchange', 'weex')
      }
      if (exchange === 'coingecko' || exchange === 'all') {
        await supabaseAdmin
          .from('backtests')
          .update({ status: 'running', metrics: null })
          .eq('strategy_id', id)
          .eq('exchange', 'coingecko')
      }
      if (exchange === 'binance' || exchange === 'all') {
        await supabaseAdmin
          .from('backtests')
          .update({ status: 'running', metrics: null })
          .eq('strategy_id', id)
          .eq('exchange', 'binance')
      }
    } else {
      strategy = strategiesStore.get(id)
      
      if (!strategy) {
        return NextResponse.json({ error: 'Strategy not found' }, { status: 404 })
      }

      config = strategy.config

      // Update status to running in-memory
      if (exchange === 'weex' || exchange === 'all') {
        strategy.backtest.weex = { status: 'running', metrics: null }
      }
      if (exchange === 'coingecko' || exchange === 'all') {
        strategy.backtest.coingecko = { status: 'running', metrics: null }
      }
      if (exchange === 'binance' || exchange === 'all') {
        strategy.backtest.binance = { status: 'running', metrics: null }
      }
      strategiesStore.set(id, strategy)
    }

    // Trigger backtest
    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : 'http://localhost:3000'
    
    const backtestPayload: Record<string, unknown> = { 
      strategyId: id, 
      config: config || strategy.config
    }
    
    // If single exchange, specify it
    if (exchange !== 'all') {
      backtestPayload.exchange = exchange
    }
    
    const response = await fetch(`${baseUrl}/api/backtest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(backtestPayload)
    })

    const result = await response.json()

    // Update with results
    if (supabaseAdmin) {
      if (exchange === 'all' || exchange === 'weex') {
        await supabaseAdmin
          .from('backtests')
          .update({ 
            status: result.weex?.metrics ? 'completed' : 'failed',
            metrics: result.weex?.metrics || null,
            completed_at: new Date().toISOString()
          })
          .eq('strategy_id', id)
          .eq('exchange', 'weex')
      }

      if (exchange === 'all' || exchange === 'coingecko') {
        await supabaseAdmin
          .from('backtests')
          .update({ 
            status: result.coingecko?.metrics ? 'completed' : 'failed',
            metrics: result.coingecko?.metrics || null,
            completed_at: new Date().toISOString()
          })
          .eq('strategy_id', id)
          .eq('exchange', 'coingecko')
      }

      if (exchange === 'all' || exchange === 'binance') {
        await supabaseAdmin
          .from('backtests')
          .update({ 
            status: result.binance?.metrics ? 'completed' : 'failed',
            metrics: result.binance?.metrics || null,
            completed_at: new Date().toISOString()
          })
          .eq('strategy_id', id)
          .eq('exchange', 'binance')
      }

      await supabaseAdmin
        .from('strategies')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', id)

      // Fetch updated strategy
      const { data: updatedStrategy } = await supabaseAdmin
        .from('strategies')
        .select('*')
        .eq('id', id)
        .single()

      const { data: backtests } = await supabaseAdmin
        .from('backtests')
        .select('*')
        .eq('strategy_id', id)

      const weexBacktest = backtests?.find(b => b.exchange === 'weex')
      const coingeckoBacktest = backtests?.find(b => b.exchange === 'coingecko')
      const binanceBacktest = backtests?.find(b => b.exchange === 'binance')

      const strategyWithBacktest = {
        ...updatedStrategy,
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

      console.log(`[Retry] Completed for ${id}`)
      return NextResponse.json({ 
        success: true, 
        message: `Backtest retry completed for ${exchange}`,
        strategy: strategyWithBacktest
      })
    } else {
      // Update in-memory
      const updatedStrategy = strategiesStore.get(id)
      if (updatedStrategy) {
        if (exchange === 'all') {
          updatedStrategy.backtest = {
            weex: {
              status: result.weex?.status || 'failed',
              metrics: result.weex?.metrics || null
            },
            coingecko: {
              status: result.coingecko?.status || 'failed',
              metrics: result.coingecko?.metrics || null
            },
            binance: {
              status: result.binance?.status || 'failed',
              metrics: result.binance?.metrics || null
            }
          }
        } else if (exchange === 'weex') {
          updatedStrategy.backtest.weex = {
            status: result.status || 'completed',
            metrics: result.metrics || null
          }
        } else if (exchange === 'coingecko') {
          updatedStrategy.backtest.coingecko = {
            status: result.status || 'completed',
            metrics: result.metrics || null
          }
        } else if (exchange === 'binance') {
          updatedStrategy.backtest.binance = {
            status: result.status || 'completed',
            metrics: result.metrics || null
          }
        }
        updatedStrategy.updated_at = new Date().toISOString()
        strategiesStore.set(id, updatedStrategy)
        
        console.log(`[Retry] Completed for ${id}`)
        return NextResponse.json({ 
          success: true, 
          message: `Backtest retry completed for ${exchange}`,
          strategy: updatedStrategy
        })
      }
    }

    return NextResponse.json({ success: true, message: 'Retry completed' })
  } catch (error) {
    console.error('[Retry] Error:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Retry failed' 
    }, { status: 500 })
  }
}
