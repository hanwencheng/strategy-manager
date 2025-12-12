export interface BotStatus {
  bot_name: string;
  status: string;
  mqtt_connected: boolean;
  last_update: number;
  active_orders: number;
  pnl: number;
  total_volume: number;
  start_time: string;
  uptime: string;
  account_name?: string;
}

export interface PortfolioData {
  total_value: number;
  balances: Array<{
    token: string;
    balance: number;
    value_usd: number;
  }>;
}

export interface Position {
  trading_pair: string;
  side: 'LONG' | 'SHORT';
  size: number;
  entry_price: number;
  mark_price: number;
  unrealized_pnl: number;
  leverage: number;
}

export interface Trade {
  trade_id: string;
  timestamp: string;
  trading_pair: string;
  trade_type: 'BUY' | 'SELL';
  amount: number;
  price: number;
  fee: number;
}

export interface ActiveOrder {
  order_id: string;
  trading_pair: string;
  trade_type: 'BUY' | 'SELL';
  order_type: 'LIMIT' | 'MARKET';
  amount: number;
  price?: number;
  filled_amount: number;
  created_at: string;
}

// Base interface for all controller configs in instances
export interface BaseInstanceControllerConfig {
  connector_name: string;
  trading_pair: string;
  level_number: number;
  level_size: number;
  accumulate_pct: number;
  stop_loss_pct: number;
  time_limit_hours: number;
  leverage: number;
  profit_pct: number;
}

// Market Making specific config for instances
export interface MarketMakingInstanceConfig extends BaseInstanceControllerConfig {
  direction_buy: boolean;
  entry_price: number;
  level_pct?: number;
  candles_config: any[];
}

// Dynamic BB Grid specific config for instances
export interface DynamicBBGridInstanceConfig extends BaseInstanceControllerConfig {
  position_mode: string;
  candles_connector: string;
  candles_trading_pair: string;
  interval: string;
  bb_length: number;
  bb_std: number;
  bb_weak_threshold: number;
  bb_strong_threshold: number;
  stop_loss_waiting_time_hours: number;
  cooldown_time: number;
  profit_skew: number;
  stop_loss_skew: number;
  reverse_skew: number;
}

// Union type for instance configs
export type InstanceStrategyConfig = MarketMakingInstanceConfig | DynamicBBGridInstanceConfig;

export interface ControllerConfig {
  id: string;
  controller_name: string;
  controller_type: 'market_making' | 'dynamic_bb_grid';
  status: string;
  config: InstanceStrategyConfig;
  performance: {
    realized_pnl_quote: number;
    unrealized_pnl_quote: number;
    global_pnl_quote: number;
    volume_traded: number;
  };
}

export interface DeploymentInfo {
  strategy_type: string;
  strategy_name: string;
  controllers_config: string[];
  account_name: string;
  deployed_at: string;
}

export interface EnhancedBotData {
  bot_status: BotStatus;
  deployment_info: DeploymentInfo | null;
  controllers: ControllerConfig[];
  portfolio: PortfolioData | null;
  positions: Position[];
  recent_trades: Trade[];
  active_orders: ActiveOrder[];
}