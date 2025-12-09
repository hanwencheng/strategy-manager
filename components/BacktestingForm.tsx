'use client'

import React, { useState } from 'react'

interface BacktestingFormData {
  // Market Configuration
  connector_name: string
  trading_pair: string

  // Time Configuration
  start_time: string
  end_time: string

  // Candles Configuration
  candles_connector: string
  candles_trading_pair: string
  interval: string
  candleInterval: string
  time_limit_hours: number

  // Bollinger Bands Parameters
  bb_length: number
  bb_std: number
  bb_long_threshold: number
  bb_short_threshold: number

  // Grid Configuration
  total_amount_quote: number
  level_number: number
  leverage: number
  level_size: number
  cooldown_time: number
  accumulate_pct: number
  profit_pct: number

  // Stop Loss Configuration
  stop_loss_pct: number
  stop_loss_waiting_time_hours: number

  // Advanced Configuration
  initial_balance: number
  fee_pct: number
}

interface BacktestingFormProps {
  onSubmit: (data: BacktestingFormData) => void
  isRunning: boolean
  submitButtonText?: string
  showSubmitButton?: boolean
  initialData?: Partial<BacktestingFormData>
}

const BacktestingForm: React.FC<BacktestingFormProps> = ({
  onSubmit,
  isRunning,
  submitButtonText = 'Run Backtest',
  showSubmitButton = true,
  initialData
}) => {
  const [formData, setFormData] = useState<BacktestingFormData>({
    // Market Configuration
    connector_name: 'binance',
    trading_pair: 'ETH-USDT',
    candles_connector: 'binance_perpetual',
    candles_trading_pair: 'ETH-USDT',

    // Time Configuration (default to last 30 days)
    start_time: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_time: new Date().toISOString().split('T')[0],

    // Candles Configuration
    interval: '1h',
    candleInterval: '5m',
    leverage: 10,

    // Bollinger Bands Parameters
    bb_length: 20,
    bb_std: 2,
    bb_long_threshold: 0.1,
    bb_short_threshold: 0.9,

    // Grid Configuration
    total_amount_quote: 100,
    level_number: 5,
    accumulate_pct: 0.0015,
    profit_pct: 0.0015,
    level_size: 1000,
    cooldown_time: 600,
    time_limit_hours: 6,

    // Stop Loss Configuration
    stop_loss_pct: 0.0015,
    stop_loss_waiting_time_hours: 6,

    // Advanced Configuration
    initial_balance: 1000,
    fee_pct: 0.0006,
    // Merge with initialData if provided
    ...initialData
  })

  const handleInputChange = (field: keyof BacktestingFormData, value: any) => {
    const newData = {
      ...formData,
      [field]: value
    }
    setFormData(newData)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  const intervals = ['1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '6h', '8h', '12h', '1d']
  const exchanges = ['binance', 'binance_perpetual', 'hyperliquid_perpetual']

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Market Configuration */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
          Market Configuration
        </h3>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Exchange
          </label>
          <select
            value={formData.connector_name}
            onChange={(e) => handleInputChange('connector_name', e.target.value)}
            className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {exchanges.map(exchange => (
              <option key={exchange} value={exchange}>
                {exchange.charAt(0).toUpperCase() + exchange.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Trading Pair
          </label>
          <input
            type="text"
            value={formData.trading_pair}
            onChange={(e) => {
                if(formData.connector_name == 'hyperliquid_perpetual'){
                  handleInputChange('trading_pair', e.target.value.split('-')[0].toUpperCase() + '-USD')
                } else {
                  handleInputChange('trading_pair', e.target.value.split('-')[0].toUpperCase() + '-USDT')
                }
                handleInputChange('candles_trading_pair', e.target.value.split('-')[0].toUpperCase() + '-USDT')
              }
            }
            className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="BTC-USDT"
          />
        </div>
      </div>

      {/* Time Configuration */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
          Time Period
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={formData.start_time}
              onChange={(e) => handleInputChange('start_time', e.target.value)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={formData.end_time}
              onChange={(e) => handleInputChange('end_time', e.target.value)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Backtesting Interval
          </label>
          <select
            value={formData.candleInterval}
            onChange={(e) => handleInputChange('candleInterval', e.target.value)}
            className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {intervals.map(candleInterval => (
              <option key={candleInterval} value={candleInterval}>
                {candleInterval}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Candle Interval
          </label>
          <select
            value={formData.interval}
            onChange={(e) => handleInputChange('interval', e.target.value)}
            className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {intervals.map(interval => (
              <option key={interval} value={interval}>
                {interval}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bollinger Bands Parameters */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
          Bollinger Bands
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              BB Length
            </label>
            <input
              type="number"
              value={formData.bb_length}
              onChange={(e) => handleInputChange('bb_length', parseInt(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="5"
              max="50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              BB Standard Deviation
            </label>
            <input
              type="number"
              value={formData.bb_std}
              onChange={(e) => handleInputChange('bb_std', parseFloat(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="0"
              max="10"
              step="0.1"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Long Threshold (Oversold)
              <span className="text-xs text-gray-500 block">BBP &lt; threshold triggers BUY</span>
            </label>
            <input
              type="number"
              value={formData.bb_long_threshold}
              onChange={(e) => handleInputChange('bb_long_threshold', parseFloat(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="0"
              max="1"
              step="0.01"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Short Threshold (Overbought)
              <span className="text-xs text-gray-500 block">BBP &gt; threshold triggers SELL</span>
            </label>
            <input
              type="number"
              value={formData.bb_short_threshold}
              onChange={(e) => handleInputChange('bb_short_threshold', parseFloat(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="0"
              max="1"
              step="0.01"
            />
          </div>
        </div>
      </div>

      {/* Grid Configuration */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
          Dynamic Grid Configuration
        </h3>

        <div className="grid grid-cols-2 gap-4">

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Max Executors Per Side
            </label>
            <input
              type="number"
              value={formData.level_number}
              onChange={(e) => handleInputChange('level_number', parseInt(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="1"
              max="20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Size per each executor
            </label>
            <input
              type="number"
              value={formData.level_size}
              onChange={(e) => handleInputChange('level_size', parseInt(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Cooldown time after receive Signal
            </label>
            <input
              type="number"
              value={formData.cooldown_time}
              onChange={(e) => handleInputChange('cooldown_time', parseInt(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="60"
              max="2000"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Order Time Limit(Hours)
            </label>
            <input
              type="number"
              value={formData.time_limit_hours}
              onChange={(e) => handleInputChange('time_limit_hours', parseInt(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="1"
              max="168"
              step="1"
            />
          </div>
        </div>
        

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Accumulate % (Grid Spacing)
            </label>
            <input
              type="number"
              value={formData.accumulate_pct * 100}
              onChange={(e) => handleInputChange('accumulate_pct', parseFloat(e.target.value) / 100)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="0"
              max="100"
              step="0.001"
            />
            <span className="text-xs text-gray-500">Current: {(formData.accumulate_pct * 100).toFixed(4)}%</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Profit % (Take Profit)
            </label>
            <input
              type="number"
              value={formData.profit_pct * 100}
              onChange={(e) => handleInputChange('profit_pct', parseFloat(e.target.value) / 100)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              step="0.0001"
            />
            <span className="text-xs text-gray-500">Current: {(formData.profit_pct * 100).toFixed(4)}%</span>
          </div>
        </div>
      </div>

      {/* Stop Loss Configuration */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
          Risk Management
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Stop Loss %
            </label>
            <input
              type="number"
              value={formData.stop_loss_pct * 100}
              onChange={(e) => handleInputChange('stop_loss_pct', parseFloat(e.target.value) / 100)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              step="0.0001"
            />
            <span className="text-xs text-gray-500">Current: {(formData.stop_loss_pct * 100).toFixed(4)}%</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Stop Loss Wait (Hours)
            </label>
            <input
              type="number"
              value={formData.stop_loss_waiting_time_hours}
              onChange={(e) => handleInputChange('stop_loss_waiting_time_hours', parseFloat(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="0"
              max="168"
              step="0.5"
            />
          </div>
        </div>
      </div>

      {/* Advanced Configuration */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
          Advanced Settings
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Initial Balance
            </label>
            <input
              type="number"
              value={formData.initial_balance}
              onChange={(e) => handleInputChange('initial_balance', parseFloat(e.target.value))}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Trading Fee %
            </label>
            <input
              type="number"
              value={formData.fee_pct * 100}
              onChange={(e) => handleInputChange('fee_pct', parseFloat(e.target.value) / 100)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="0"
              max="1"
              step="0.0001"
            />
            <span className="text-xs text-gray-500">Current: {(formData.fee_pct * 100).toFixed(4)}%</span>
          </div>
        </div>
      </div>

      {/* Submit Button */}
      {showSubmitButton && (
        <button
          type="submit"
          disabled={isRunning}
          className={`w-full py-3 px-4 rounded-md font-medium transition-colors ${
            isRunning
              ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
              : 'btn-primary'
          }`}
        >
          {isRunning ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Running {submitButtonText}...
            </div>
          ) : (
            submitButtonText
          )}
        </button>
      )}
    </form>
  )
}

export default BacktestingForm