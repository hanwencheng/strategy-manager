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

export interface ControllerConfig {
  id: string;
  controller_name: string;
  controller_type: string;
  status: string;
  config: {
    connector_name: string;
    trading_pair: string;
    direction_buy: boolean;
    entry_price: number;
    level_number: number;
    level_pct?: number;
    profit_level_pct: number;
    stop_loss_pct: number;
    accumulate_pct: number;
    level_size: number;
    leverage: number;
    time_limit: number;
    candles_config?: any[];
  };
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