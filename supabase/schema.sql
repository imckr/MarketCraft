-- =========================================
-- Strategy Market - Supabase Schema
-- Matches exactly with TypeScript interfaces
-- Run this in the Supabase SQL Editor
-- =========================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================
-- 1. USERS TABLE
-- Matches: src/lib/supabase.ts → User interface
-- =========================================
DROP TABLE IF EXISTS backtests CASCADE;
DROP TABLE IF EXISTS strategies CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wallet_address TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
  -- Note: No updated_at in TypeScript User interface
);

CREATE INDEX idx_users_wallet ON users(wallet_address);

-- =========================================
-- 2. STRATEGIES TABLE
-- Matches: src/lib/supabase.ts → Strategy interface
-- =========================================
CREATE TABLE strategies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  config JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add wallet_address for easy filtering (used in API)
ALTER TABLE strategies ADD COLUMN wallet_address TEXT;

CREATE INDEX idx_strategies_user ON strategies(user_id);
CREATE INDEX idx_strategies_wallet ON strategies(wallet_address);
CREATE INDEX idx_strategies_created ON strategies(created_at DESC);

-- =========================================
-- 3. BACKTESTS TABLE
-- Matches: src/lib/supabase.ts → Backtest interface
-- One row per strategy per exchange (WEEX, CoinGecko, Binance)
-- =========================================
CREATE TABLE backtests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  strategy_id UUID REFERENCES strategies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  exchange TEXT NOT NULL CHECK (exchange IN ('weex', 'coingecko', 'binance')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  metrics JSONB,
  -- metrics structure matches BacktestMetrics:
  -- {
  --   "totalTrades": 47,
  --   "winRate": 63.8,
  --   "profitFactor": 1.82,
  --   "maxDrawdown": 12.4,
  --   "sharpeRatio": 1.45,
  --   "avgWin": 2.8,
  --   "avgLoss": 1.9,
  --   "netPnl": 34.2,
  --   "roi": 34.2
  -- }
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  
  UNIQUE(strategy_id, exchange)
);

CREATE INDEX idx_backtests_strategy ON backtests(strategy_id);
CREATE INDEX idx_backtests_user ON backtests(user_id);
CREATE INDEX idx_backtests_status ON backtests(status);

-- =========================================
-- 4. VIEW: strategies_with_backtests
-- Returns data matching MultiExchangeBacktest interface
-- =========================================
CREATE OR REPLACE VIEW strategies_with_backtests AS
SELECT 
  s.id,
  s.user_id,
  s.wallet_address,
  s.name,
  s.description,
  s.config,
  s.created_at,
  s.updated_at,
  -- Matches MultiExchangeBacktest.weex
  jsonb_build_object(
    'status', COALESCE(b_weex.status, 'pending'),
    'metrics', b_weex.metrics
  ) AS weex,
  -- Matches MultiExchangeBacktest.coingecko
  jsonb_build_object(
    'status', COALESCE(b_coingecko.status, 'pending'),
    'metrics', b_coingecko.metrics
  ) AS coingecko,
  -- Matches MultiExchangeBacktest.binance
  jsonb_build_object(
    'status', COALESCE(b_binance.status, 'pending'),
    'metrics', b_binance.metrics
  ) AS binance
FROM strategies s
LEFT JOIN backtests b_weex ON s.id = b_weex.strategy_id AND b_weex.exchange = 'weex'
LEFT JOIN backtests b_coingecko ON s.id = b_coingecko.strategy_id AND b_coingecko.exchange = 'coingecko'
LEFT JOIN backtests b_binance ON s.id = b_binance.strategy_id AND b_binance.exchange = 'binance';

-- =========================================
-- 5. FUNCTIONS
-- =========================================

-- Get or create user by wallet address
CREATE OR REPLACE FUNCTION get_or_create_user(p_wallet_address TEXT)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID;
BEGIN
  SELECT id INTO v_user_id FROM users WHERE LOWER(wallet_address) = LOWER(p_wallet_address);
  
  IF v_user_id IS NULL THEN
    INSERT INTO users (wallet_address) VALUES (LOWER(p_wallet_address))
    RETURNING id INTO v_user_id;
  END IF;
  
  RETURN v_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create strategy (matches API POST body)
CREATE OR REPLACE FUNCTION create_strategy(
  p_wallet_address TEXT,
  p_name TEXT,
  p_description TEXT,
  p_config JSONB
)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID;
  v_strategy_id UUID;
BEGIN
  v_user_id := get_or_create_user(p_wallet_address);
  
  INSERT INTO strategies (user_id, wallet_address, name, description, config)
  VALUES (v_user_id, LOWER(p_wallet_address), p_name, p_description, p_config)
  RETURNING id INTO v_strategy_id;
  
  -- Create pending backtests for ALL 3 exchanges
  INSERT INTO backtests (strategy_id, user_id, exchange, status)
  VALUES 
    (v_strategy_id, v_user_id, 'weex', 'pending'),
    (v_strategy_id, v_user_id, 'coingecko', 'pending'),
    (v_strategy_id, v_user_id, 'binance', 'pending');
  
  RETURN v_strategy_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update backtest results
CREATE OR REPLACE FUNCTION update_backtest(
  p_strategy_id UUID,
  p_exchange TEXT,
  p_status TEXT,
  p_metrics JSONB DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  UPDATE backtests
  SET 
    status = p_status,
    metrics = p_metrics,
    completed_at = CASE WHEN p_status IN ('completed', 'failed') THEN NOW() ELSE NULL END
  WHERE strategy_id = p_strategy_id AND exchange = p_exchange;
  
  UPDATE strategies SET updated_at = NOW() WHERE id = p_strategy_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =========================================
-- 6. ROW LEVEL SECURITY
-- =========================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE backtests ENABLE ROW LEVEL SECURITY;

-- Public read access (anon key)
CREATE POLICY "read_users" ON users FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "read_strategies" ON strategies FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "read_backtests" ON backtests FOR SELECT TO anon, authenticated USING (true);

-- Service role full access (for API routes)
CREATE POLICY "service_users" ON users FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_strategies" ON strategies FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_backtests" ON backtests FOR ALL TO service_role USING (true) WITH CHECK (true);

-- =========================================
-- 7. TRIGGER: Auto-update updated_at
-- =========================================
CREATE OR REPLACE FUNCTION trigger_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER strategies_updated_at
  BEFORE UPDATE ON strategies
  FOR EACH ROW
  EXECUTE FUNCTION trigger_updated_at();

-- =========================================
-- 8. GRANTS
-- =========================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON users, strategies, backtests, strategies_with_backtests TO anon, authenticated;
GRANT ALL ON users, strategies, backtests TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

