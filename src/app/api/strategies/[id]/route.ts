import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { strategiesStore } from '../route'

// GET /api/strategies/[id] - Get single strategy with backtest results
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // Try Supabase first
    if (supabaseAdmin) {
      const { data: strategy, error } = await supabaseAdmin
        .from('strategies')
        .select('*')
        .eq('id', id)
        .single()

      if (error || !strategy) {
        // Fallback to in-memory for legacy IDs
        const memoryStrategy = strategiesStore.get(id)
        if (memoryStrategy) {
          return NextResponse.json(memoryStrategy)
        }
        return NextResponse.json({ error: 'Strategy not found' }, { status: 404 })
      }

      // Fetch backtests
      const { data: backtests } = await supabaseAdmin
        .from('backtests')
        .select('*')
        .eq('strategy_id', id)

      const weexBacktest = backtests?.find(b => b.exchange === 'weex')
      const coingeckoBacktest = backtests?.find(b => b.exchange === 'coingecko')
      const binanceBacktest = backtests?.find(b => b.exchange === 'binance')

      const strategyWithBacktest = {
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

      return NextResponse.json(strategyWithBacktest)
    }
    
    // Fallback to in-memory
    const strategy = strategiesStore.get(id)
    
    if (!strategy) {
      return NextResponse.json({ error: 'Strategy not found' }, { status: 404 })
    }

    return NextResponse.json(strategy)
  } catch (error) {
    console.error('Error fetching strategy:', error)
    return NextResponse.json({ error: 'Failed to fetch strategy' }, { status: 500 })
  }
}
