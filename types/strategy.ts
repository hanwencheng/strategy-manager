export interface UnifiedStrategyConfig {
  // Market configuration
  connector_name: string
  trading_pair: string
  candles_config: any[]

  // Core strategy parameters
  leverage: number
  level_number: number
  level_size: number
  accumulate_pct: number
  stop_loss_pct: number
  time_limit_hours: number

  // Base strategy specific fields
  direction_buy: boolean
  entry_price: number
  profit_pct: number  // Different naming for legacy compatibility
}

// ==============================================
// BACKTESTING FORM DATA
// ==============================================
export interface BollingerStrategyConfig {
  // Market configuration
  connector_name: string
  trading_pair: string
  position_mode: string
  // Candles configuration
  candles_connector: string
  candles_trading_pair: string
  interval: string
  // Core strategy parameters
  level_number: number
  leverage: number
  level_size: number
  accumulate_pct: number
  profit_pct: number
  stop_loss_pct: number
  time_limit_hours: number
  // Bollinger Bands parameters
  bb_length: number
  bb_std: number
  bb_long_threshold: number
  bb_short_threshold: number
  // Additional Bollinger parameters
  stop_loss_waiting_time_hours: number
  cooldown_time: number
  profit_skew: number
  stop_loss_skew: number
}

export const BollingerControllerName = 'bollinger_dynamic_bb_grid_v1';

export const defaultBaseStrategyConfig: UnifiedStrategyConfig = {
  connector_name: 'hyperliquid_perpetual',
  trading_pair: 'BTC-USD',
  candles_config: [],
  leverage: 10,
  level_number: 5,
  level_size: 500,
  accumulate_pct: 0.01,
  profit_pct: 0.01,
  stop_loss_pct: 0.01,
  time_limit_hours: 168,
  // Base strategy specific fields
  direction_buy: true,
  entry_price: 90000,
}

export const defaultBollingerFormData : BollingerStrategyConfig = {
  connector_name: 'hyperliquid_perpetual',
  trading_pair: 'ETH-USD',
  candles_connector: 'binance_perpetual',
  candles_trading_pair: 'ETH-USDT',
  interval: '1m',
  position_mode: 'ONEWAY',
  profit_skew: 1,
  stop_loss_skew: 1,
  time_limit_hours: 6,
  bb_length: 1100,
  bb_std: 2.0,
  bb_long_threshold: 0.1,
  bb_short_threshold: 0.9,
  level_number: 5,
  leverage: 10,
  level_size: 100,
  cooldown_time: 600,
  accumulate_pct: 0.0015,
  profit_pct: 0.0015,
  stop_loss_pct: 0.0015,
  stop_loss_waiting_time_hours: 6,
}

export interface BacktestingFormData extends BollingerStrategyConfig{
  start_time: string
  end_time: string
  candleInterval: string
  initial_balance: number
  fee_pct: number
}

export interface BacktestingPostData extends BollingerStrategyConfig{
  controller_name: string
  controller_type: string
}

export const getDefaultFormData = (): BacktestingFormData  => ({
  ...defaultBollingerFormData,
  start_time: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  end_time: new Date().toISOString().split('T')[0],
  candleInterval: '1m',
  initial_balance: 1000,
  fee_pct: 0.0006
})

export const buildBollingerBacktestingConfig = (formData: BacktestingFormData): BacktestingPostData => {
  const { start_time, end_time, candleInterval, initial_balance,
  fee_pct, ...bollingerConfig } = formData
  return {
    ...bollingerConfig,
    controller_name: BollingerControllerName,
    controller_type: 'dynamic_bb_grid',
  }
}