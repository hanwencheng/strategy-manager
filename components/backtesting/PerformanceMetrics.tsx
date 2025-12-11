import React, { useState } from 'react'
import { Save, Rocket } from 'lucide-react'
import { BacktestingData, PerformanceMetrics as PerformanceMetricsType } from './types'
import { BacktestingFormData, BollingerControllerName } from '@/types/strategy'
import { postConfig } from '@/utils/configGenerator'

interface PerformanceMetricsProps {
  performanceMetrics: PerformanceMetricsType
  data: BacktestingData
  formConfig: BacktestingFormData
}

const PerformanceMetrics: React.FC<PerformanceMetricsProps> = ({ performanceMetrics, data, formConfig }) => {
  const [isCreatingStrategy, setIsCreatingStrategy] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)

  const handleMakeStrategy = async () => {
    if (!formConfig) {
      alert('Backtesting parameters not available')
      return
    }

    setIsCreatingStrategy(true)
    try {
      // Navigate to strategy page with prefilled config from backtesting results
      const strategyConfig = {
        connector_name: formConfig.connector_name,
        trading_pair: formConfig.trading_pair,
      }

      // Store config in localStorage for the strategy page to pick up
      await postConfig('dynamic_bb_grid', BollingerControllerName, formConfig)

      // Show success popup
      setShowSuccessModal(true)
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
            disabled={isCreatingStrategy || !formConfig}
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

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
                <Rocket className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Strategy Created Successfully!
              </h3>
              <p className="text-gray-600 mb-6">
                Your Bollinger Band strategy configuration has been saved and is ready to deploy.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowSuccessModal(false)}
                  className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setShowSuccessModal(false)
                    // Navigate to strategies page
                    window.location.href = '/strategies'
                  }}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Go to Strategies
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default PerformanceMetrics