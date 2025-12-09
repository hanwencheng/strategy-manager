import React from 'react'
import { BacktestingData, PerformanceMetrics as PerformanceMetricsType } from './types'

interface PerformanceMetricsProps {
  performanceMetrics: PerformanceMetricsType
  data: BacktestingData
}

const PerformanceMetrics: React.FC<PerformanceMetricsProps> = ({ performanceMetrics, data }) => {
  return (
    <>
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