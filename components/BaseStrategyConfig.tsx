'use client'

import React from 'react'

export interface BaseStrategyConfigData {
  // Market Configuration
  connector_name: string
  trading_pair: string
  leverage: number

  // Grid Configuration
  level_number: number
  level_size: number
  accumulate_pct: number
  profit_pct: number
  stop_loss_pct: number
  time_limit_hours: number

  // Bollinger Bands Parameters (optional for strategy configs)
  bb_length?: number
  bb_std?: number
  bb_long_threshold?: number
  bb_short_threshold?: number
}

interface BaseStrategyConfigProps {
  data: BaseStrategyConfigData
  onChange: (field: keyof BaseStrategyConfigData, value: any) => void
  showBollingerConfig?: boolean
  showMarketConfig?: boolean
}

const BaseStrategyConfig: React.FC<BaseStrategyConfigProps> = ({
  data,
  onChange,
  showBollingerConfig = false,
  showMarketConfig = true
}) => {
  const exchanges = ['binance', 'binance_perpetual', 'hyperliquid_perpetual']

  return (
    <div className="space-y-6">
      {/* Market Configuration */}
      {showMarketConfig && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
            Market Configuration
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Exchange
              </label>
              <select
                value={data.connector_name}
                onChange={(e) => onChange('connector_name', e.target.value)}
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
                value={data.trading_pair}
                onChange={(e) => onChange('trading_pair', e.target.value.toUpperCase())}
                className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="BTC-USDT"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Leverage
              </label>
              <input
                type="number"
                value={data.leverage}
                onChange={(e) => onChange('leverage', parseInt(e.target.value) || 1)}
                className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                min="1"
                max="100"
              />
            </div>
          </div>
        </div>
      )}

      {/* Bollinger Bands Parameters */}
      {showBollingerConfig && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
            Bollinger Bands Parameters
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                BB Length
              </label>
              <input
                type="number"
                value={data.bb_length || 20}
                onChange={(e) => onChange('bb_length', parseInt(e.target.value) || 20)}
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
                value={data.bb_std || 2.0}
                onChange={(e) => onChange('bb_std', parseFloat(e.target.value) || 2.0)}
                className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                min="0"
                max="10"
                step="0.1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Long Threshold (BBP &lt; threshold = BUY)
              </label>
              <input
                type="number"
                value={data.bb_long_threshold || 0.1}
                onChange={(e) => onChange('bb_long_threshold', parseFloat(e.target.value) || 0.1)}
                className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                min="0"
                max="1"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Short Threshold (BBP &gt; threshold = SELL)
              </label>
              <input
                type="number"
                value={data.bb_short_threshold || 0.9}
                onChange={(e) => onChange('bb_short_threshold', parseFloat(e.target.value) || 0.9)}
                className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                min="0"
                max="1"
                step="0.01"
              />
            </div>
          </div>
        </div>
      )}

      {/* Grid Configuration */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
          Grid Configuration
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Max Levels/Executors
            </label>
            <input
              type="number"
              value={data.level_number}
              onChange={(e) => onChange('level_number', parseInt(e.target.value) || 1)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="1"
              max="20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Size per Level (Quote Asset)
            </label>
            <input
              type="number"
              value={data.level_size}
              onChange={(e) => onChange('level_size', parseFloat(e.target.value) || 100)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="10"
              step="10"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Accumulate % (Grid Spacing)
            </label>
            <input
              type="number"
              value={data.accumulate_pct * 100}
              onChange={(e) => onChange('accumulate_pct', (parseFloat(e.target.value) || 0) / 100)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="0.1"
              max="10"
              step="0.1"
            />
            <span className="text-xs text-gray-500">Current: {(data.accumulate_pct * 100).toFixed(2)}%</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Profit % (Take Profit)
            </label>
            <input
              type="number"
              value={data.profit_pct * 100}
              onChange={(e) => onChange('profit_pct', (parseFloat(e.target.value) || 0) / 100)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="0.1"
              max="10"
              step="0.1"
            />
            <span className="text-xs text-gray-500">Current: {(data.profit_pct * 100).toFixed(2)}%</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Stop Loss %
            </label>
            <input
              type="number"
              value={data.stop_loss_pct * 100}
              onChange={(e) => onChange('stop_loss_pct', (parseFloat(e.target.value) || 0) / 100)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="0.1"
              max="10"
              step="0.1"
            />
            <span className="text-xs text-gray-500">Current: {(data.stop_loss_pct * 100).toFixed(2)}%</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Time Limit (Hours)
            </label>
            <input
              type="number"
              value={data.time_limit_hours}
              onChange={(e) => onChange('time_limit_hours', parseInt(e.target.value) || 24)}
              className="w-full border border-dark-400 bg-dark-100 text-light rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              min="1"
              max="168"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default BaseStrategyConfig