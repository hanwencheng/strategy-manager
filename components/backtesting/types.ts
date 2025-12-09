export interface BacktestingData {
  executors?: Array<any>
  processed_data?: {
    columns?: string[]
    [key: string]: any
  }
  results?: {
    total_volume: number
    total_pnl?: number
    total_return_pct?: number
    max_drawdown_pct?: number
    sharpe_ratio?: number
    total_trades?: number
    win_rate?: number
    net_pnl?: number
    total_executors?: number
    close_types?: Record<string, number>
    cum_fees?: number
    end_price?: number
    start_price?: number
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
  total_pnl: number | null
  total_return_pct: number | null
  max_drawdown_pct: number | null
  sharpe_ratio: number | null
  total_volume: number
  total_trades: number | null
  win_rate: number
  cum_fees: number | null
  start_price: number | null
  end_price: number | null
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
  signal: number
  bbp: number
  rsi: number
  position: number,
}

export type TabType = 'overview' | 'executors' | 'timeline' | 'candlestick'