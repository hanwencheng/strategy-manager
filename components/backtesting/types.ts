type timestampedObject = {[timestamp:string]: number}

export interface BacktestingData {
  executors?: Array<any>
  processed_data?: {
    columns?: string[]
    rsi: timestampedObject,
    bbl: timestampedObject,
    bbp: timestampedObject,
    bbu: timestampedObject,
    open: timestampedObject,
    close: timestampedObject,
    high: timestampedObject,
    low: timestampedObject,
    gain: timestampedObject,
    loss: timestampedObject,
    prev_price: timestampedObject,
    price_change: timestampedObject,
    quote_asset_volume: timestampedObject,
    taker_buy_base_volume: timestampedObject,
    taker_buy_quote_volume: timestampedObject,
    volume: timestampedObject,
    timestamp: timestampedObject
  }
  results: {
    accuracy: number,
    max_drawdown_pct: number,
    max_drawdown_usd: number,
    sharpe_ratio: number,
    net_pnl: number,
    net_pnl_quote: number,
    profit_factor: number,
    total_executors: number,
    total_executors_with_position: number,
    total_long: number,
    total_positions: number,
    total_short: number,
    total_volume: number,
    win_signal: number,
    close_types: Record<string, number>,
  }
  error?: string
}

export interface BacktestingParams {
  connector_name: string
  trading_pair: string
  interval: string
  start_time: number
  end_time: number
}

export interface ExecutorLifecycle {
  id: string
  size: number,
  startTime: number
  endTime: number
  entryPrice: number
  closePrice: number
  duration: number
  side: number
  isFilled: boolean
  isActive: boolean
  netPnl: number
  closeType: string
}

export interface PerformanceMetrics {
  total_pnl: number
  total_return_pct: number
  max_drawdown_pct: number
  sharpe_ratio: number
  total_volume: number
  total_trades: number
  win_rate: number
}

export interface CandleData {
  timestamp: number
  open: number
  high: number
  low: number
  close: number
  volume?: number
}

export interface TimelineItem {
  timestamp: number
  portfolio_value: number
  pnl: number
  price: number
  bbp: number
  rsi: number
  position: number,
  open: number,
  close: number,
  high: number,
  low: number,
  bbu: number,
  bbl: number
}

export type TabType = 'overview' | 'executors' | 'timeline' | 'candlestick'