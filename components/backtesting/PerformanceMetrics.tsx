import React, { useState } from 'react'
import { Save, Rocket } from 'lucide-react'
import { BacktestingData, PerformanceMetrics as PerformanceMetricsType, BacktestingParams } from './types'

interface PerformanceMetricsProps {
  performanceMetrics: PerformanceMetricsType
  data: BacktestingData
  backtestingParams?: BacktestingParams
}

const PerformanceMetrics: React.FC<PerformanceMetricsProps> = ({ performanceMetrics, data, backtestingParams }) => {
  const [isCreatingStrategy, setIsCreatingStrategy] = useState(false)

  const handleMakeStrategy = async () => {
    if (!backtestingParams) {
      alert('Backtesting parameters not available')
      return
    }

    setIsCreatingStrategy(true)
    try {
      // Navigate to strategy page with prefilled config from backtesting results
      const strategyConfig = {
        connector_name: backtestingParams.connector_name,
        trading_pair: backtestingParams.trading_pair,
        leverage: backtestingParams.leverage || 10,
        level_number: backtestingParams.level_number || 5,
        level_size: backtestingParams.level_size || 100,
        accumulate_pct: backtestingParams.accumulate_pct || 0.01,
        profit_pct: backtestingParams.profit_pct || 0.02,
        stop_loss_pct: backtestingParams.stop_loss_pct || 0.015,
        time_limit_hours: backtestingParams.time_limit_hours || 24,
        bb_length: backtestingParams.bb_length || 20,
        bb_std: backtestingParams.bb_std || 2.0,
        bb_long_threshold: backtestingParams.bb_long_threshold || 0.1,
        bb_short_threshold: backtestingParams.bb_short_threshold || 0.9
      }

      // Store config in localStorage for the strategy page to pick up
      localStorage.setItem('backtesting_strategy_config', JSON.stringify(strategyConfig))

      // Navigate to strategy page
      window.location.href = '/strategy?from=backtesting'
    } catch (error) {
      console.error('Failed to create strategy:', error)
      alert('Failed to create strategy. Please try again.')
    } finally {
      setIsCreatingStrategy(false)
    }
  }
  return (
    <>
      {/* Header with Make it a Strategy button */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Performance Metrics</h2>
        {performanceMetrics.total_pnl !== null && performanceMetrics.total_pnl > 0 && (
          <button
            onClick={handleMakeStrategy}
            disabled={isCreatingStrategy || !backtestingParams}
            className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCreatingStrategy ? (
              <div className="spinner"></div>
            ) : (
              <Rocket size={18} />
            )}
            <span>{isCreatingStrategy ? 'Creating...' : 'Make it a Strategy'}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-500">Net P&L</h3>
          <p className={`text-2xl font-bold ${performanceMetrics.total_pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            ${performanceMetrics.total_pnl?.toFixed(2) ?? 'N/A'}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-500">Total Volume</h3>
          <p className={`text-2xl font-bold ${performanceMetrics.total_volume >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {performanceMetrics.total_volume?.toFixed(2) ?? 'N/A'}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-500">Max Drawdown</h3>
          <p className="text-2xl font-bold text-red-600">
            {performanceMetrics.max_drawdown_pct?.toFixed(2) ?? 'N/A'}%
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-500">Sharpe Ratio</h3>
          <p className="text-2xl font-bold text-yellow-600">
            {performanceMetrics.sharpe_ratio?.toFixed(2) ?? 'N/A'}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-500">Total Executors</h3>
          <p className="text-2xl font-bold text-gray-900">
            {performanceMetrics.total_trades}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-500">Win Rate</h3>
          <p className="text-2xl font-bold text-purple-600">
            {performanceMetrics.win_rate?.toFixed(2) ?? 'N/A'}%
          </p>
        </div>
      </div>

      {/* Close types breakdown if available */}
      {data.results?.close_types && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Trade Close Types</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(data.results.close_types).map(([type, count]) => (
              <div key={type} className="text-center">
                <div className="text-sm text-gray-500">{type}</div>
                <div className="text-xl font-bold text-gray-900">{count}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

export default PerformanceMetrics