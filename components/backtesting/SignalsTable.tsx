import React, { useState, useMemo } from 'react'
import { TimelineItem } from './types'

interface SignalsTableProps {
  timelineData: TimelineItem[]
  longThreshold?: number
  shortThreshold?: number
}

const SignalsTable: React.FC<SignalsTableProps> = ({
  timelineData,
  longThreshold = 0.1,
  shortThreshold = 0.9
}) => {
  const [showSignalsOnly, setShowSignalsOnly] = useState(true)

  // Calculate signals based on BBP thresholds and filter data
  const processedData = useMemo(() => {
    return timelineData.map(item => {
      let signal = 0
      if (item.bbp < longThreshold) {
        signal = 1  // Buy signal
      } else if (item.bbp > shortThreshold) {
        signal = -1  // Sell signal
      }

      return {
        ...item,
        calculatedSignal: signal
      }
    })
  }, [timelineData, longThreshold, shortThreshold])

  // Filter data based on toggle state
  const filteredData = useMemo(() => {
    return showSignalsOnly
      ? processedData.filter(item => item.calculatedSignal !== 0)
      : processedData
  }, [processedData, showSignalsOnly])
  if (!timelineData || timelineData.length === 0) {
    return (
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Trading Signals</h3>
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <p className="text-gray-500">No signal data available.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-8">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Trading Signals Timeline</h3>
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-600">
            Showing: {showSignalsOnly ? 'Signals Only' : 'All Data'} ({filteredData.length} entries)
          </span>
          <button
            onClick={() => setShowSignalsOnly(!showSignalsOnly)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              showSignalsOnly
                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                : 'bg-gray-100 text-gray-800 border border-gray-300'
            }`}
          >
            {showSignalsOnly ? 'Show All' : 'Signals Only'}
          </button>
        </div>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Signal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">BBP</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">RSI</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredData.map((item, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(item.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono">
                    {item.calculatedSignal === 1 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        +1 BUY
                      </span>
                    )}
                    {item.calculatedSignal === -1 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        -1 SELL
                      </span>
                    )}
                    {item.calculatedSignal === 0 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                        0 HOLD
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                    ${item.price.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono">
                    <span className={`${
                      item.bbp < longThreshold
                        ? 'text-green-600 font-semibold'
                        : item.bbp > shortThreshold
                        ? 'text-red-600 font-semibold'
                        : 'text-gray-900'
                    }`}>
                      {item.bbp.toFixed(3)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                    {item.rsi.toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default SignalsTable