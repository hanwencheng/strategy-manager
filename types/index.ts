// Strategy Configuration Types
export interface StrategyGroupConfig {
  direction_buy: boolean;
  entry_price: number;
  level_number: number;
  profit_level_pct: number;
  stop_loss_pct: number;
  accumulate_pct: number;
  level_size: number;
  time_limit: number;
  leverage: number;
}

export interface ControllerConfig {
  id: string;
  controller_name: string;
  controller_type: string;
  candles_config: any[];
  connector_name: string;
  trading_pair: string;
  direction_buy: boolean;
  entry_price: number;
  level_number: number;
  level_pct: number;
  profit_level_pct: number;
  stop_loss_pct: number;
  accumulate_pct: number;
  level_size: number;
  time_limit: number;
  leverage: number;
}

// Deployment Types
export interface DeploymentConfig {
  instance_name: string;
  account_name: string;
  controller_configs: string[];
  script_config?: string;
}

// Instance Types
export interface BotInstance {
  bot_name: string;
  status: 'running' | 'stopped' | 'error';
  start_time: string;
  end_time?: string;
  pnl: number;
  position_value: number;
  trading_stats: {
    total_trades: number;
    win_rate: number;
    avg_profit: number;
  };
}

// Portfolio Types
export interface Account {
  account_name: string;
  connector_name: string;
  status: 'active' | 'warning' | 'error';
  balances: Balance[];
  positions: Position[];
}

export interface Balance {
  token: string;
  total: number;
  available: number;
  locked: number;
  usd_value: number;
}

export interface Position {
  trading_pair: string;
  side: 'long' | 'short';
  size: number;
  entry_price: number;
  current_price: number;
  pnl: number;
  pnl_percentage: number;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Strategy Types
export type StrategyType =
  | 'strategy_dynamic_quick_stop'
  | 'strategy_longterm_quick_stop'
  | 'strategy_dynamic_conservative_stop'
  | 'strategy_longterm_conservative_stop'
  | 'bollinger_dynamic_bb_grid_v1';

export interface StrategyInfo {
  name: StrategyType;
  displayName: string;
  description: string;
  characteristics: string[];
  riskProfile: 'Low' | 'Medium' | 'High';
  profitSkew: number,
  stopLossSkew: number
}