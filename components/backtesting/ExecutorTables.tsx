import React, { useState } from 'react'
import { BacktestingData, ExecutorLifecycle, TimelineItem } from './types'

interface ExecutorTablesProps {
  data: BacktestingData
  enhancedExecutors: ExecutorLifecycle[]
  timelineData: TimelineItem[]
}

const ExecutorTables: React.FC<ExecutorTablesProps> = ({ data, enhancedExecutors, timelineData }) => {
  const [showUnfilled, setShowUnfilled] = useState(false)

  // Filter executors based on toggle state
  const filteredExecutors = showUnfilled
    ? enhancedExecutors
    : enhancedExecutors.filter(executor => executor.isFilled)
  return (
    <>
      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <h4 className="text-sm font-medium text-green-800">Filled Trades</h4>
          <p className="text-xl font-bold text-green-600">
            {enhancedExecutors.filter(e => e.isFilled).length}
          </p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <h4 className="text-sm font-medium text-yellow-800">Unfilled Orders</h4>
          <p className="text-xl font-bold text-yellow-600">
            {enhancedExecutors.filter(e => !e.isFilled).length}
          </p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h4 className="text-sm font-medium text-blue-800">Active Positions</h4>
          <p className="text-xl font-bold text-blue-600">
            {enhancedExecutors.filter(e => e.isActive).length}
          </p>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
          <h4 className="text-sm font-medium text-purple-800">Avg Duration</h4>
          <p className="text-xl font-bold text-purple-600">
            {enhancedExecutors.length > 0
              ? (enhancedExecutors.reduce((sum, e) => sum + e.duration, 0) / enhancedExecutors.length).toFixed(1)
              : '0'
            }h
          </p>
        </div>
      </div>

      {/* Executors Summary */}
      {data.executors && data.executors.length > 0 && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-green-800">Buy Orders</h4>
            <p className="text-2xl font-bold text-green-600">
              {data.executors.filter(e => e.side === 1).length}
            </p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-red-800">Sell Orders</h4>
            <p className="text-2xl font-bold text-red-600">
              {data.executors.filter(e => e.side === 2).length}
            </p>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-yellow-800">Total Executors</h4>
            <p className="text-2xl font-bold text-yellow-600">
              {data.executors.length}
            </p>
          </div>
        </div>
      )}

      {/* Executors Table */}
      <div className="mt-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Executor Details</h3>
          <div className="flex items-center space-x-3">
            <span className="text-sm text-gray-600">
              Showing: {showUnfilled ? 'All' : 'Filled Only'} ({filteredExecutors.length} executors)
            </span>
            <button
              onClick={() => setShowUnfilled(!showUnfilled)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                showUnfilled
                  ? 'bg-yellow-100 text-yellow-800 border border-yellow-300'
                  : 'bg-green-100 text-green-800 border border-green-300'
              }`}
            >
              {showUnfilled ? 'Hide Unfilled' : 'Show All'}
            </button>
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Side</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Entry Time</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Close Time</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Size</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Entry Price</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Close Price</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">P&L</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Duration</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Close Type</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredExecutors.slice(0, 50).map((executor) => (
                  <tr key={executor.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      {executor.id.slice(-8)}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        executor.side === 1
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {executor.side === 1 ? 'BUY' : 'SELL'}
                      </span>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm">
                      <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        executor.isFilled
                          ? 'bg-green-100 text-green-800'
                          : executor.isActive
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {executor.isFilled ? (
                          <>
                            <span className="w-2 h-2 mr-1 bg-green-400 rounded-full"></span>
                            Filled
                          </>
                        ) : (
                          <>
                            <span className="w-2 h-2 mr-1 bg-yellow-400 rounded-full"></span>
                            Unfilled
                          </>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(executor.startTime).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                      {executor.isActive ? (
                        <span className="text-gray-400">Active</span>
                      ) : (
                        new Date(executor.endTime).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      )}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm font-mono text-black">
                      ${(executor.size || 0).toFixed(2)}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm font-mono text-black">
                      ${(executor.entryPrice || 0).toFixed(4)}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm font-mono">
                      {executor.closePrice > 0 ? (
                        <span className={executor.netPnl > 0 ? 'text-green-600' : 'text-red-600'}>
                          ${executor.closePrice.toFixed(4)}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm font-mono">
                      <span className={executor.netPnl > 0 ? 'text-green-600' : executor.netPnl < 0 ? 'text-red-600' : 'text-gray-600'}>
                        ${executor.netPnl.toFixed(2)}
                      </span>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                      {executor.duration.toFixed(1)}h
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                      {executor.closeType || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </>
  )
}

export default ExecutorTables