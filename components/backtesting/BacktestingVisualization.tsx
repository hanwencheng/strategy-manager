'use client'

import React, { useState } from 'react'
import { BacktestingData, BacktestingParams, TabType } from './types'
import { useChartSetup } from './ChartSetup'
import { useTimelineData, usePerformanceMetrics, useEnhancedExecutors } from './useBacktestingData'
import PerformanceMetrics from './PerformanceMetrics'
import CandlestickChart from './CandlestickChart'
import ExecutorTables from './ExecutorTables'
import SignalsTable from './SignalsTable'
import { BacktestingFormData } from '@/types/strategy'

interface BacktestingVisualizationProps {
  data: BacktestingData
  backtestingParams?: BacktestingParams
  bbLongThreshold?: number
  bbShortThreshold?: number
  formConfig: BacktestingFormData
}

const BacktestingVisualization: React.FC<BacktestingVisualizationProps> = ({
  data,
  backtestingParams,
  formConfig,
  bbLongThreshold = 0.1,
  bbShortThreshold = 0.9
}) => {
  const [selectedTab, setSelectedTab] = useState<TabType>('overview')

  // Initialize chart setup
  const chartReady = useChartSetup()

  // Process data using custom hooks
  const timelineData = useTimelineData(data)
  const performanceMetrics = usePerformanceMetrics(data, timelineData)
  const enhancedExecutors = useEnhancedExecutors(data)

  const tabs = [
    { id: 'overview' as const, label: 'Overview' },
    { id: 'candlestick' as const, label: 'Candlestick' },
    { id: 'executors' as const, label: 'Executors' },
    { id: 'timeline' as const, label: 'Timeline' }
  ]

  const handleError = () => {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <h3 className="text-red-800 font-medium">Error in Backtesting Results</h3>
        <p className="text-red-600 mt-2">{data.error}</p>
      </div>
    )
  }

  if (data.error) {
    return handleError()
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                selectedTab === tab.id
                  ? 'border-yellow-500 text-yellow-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {selectedTab === 'overview' && (
          <div className="space-y-8">
            <PerformanceMetrics
              performanceMetrics={performanceMetrics}
              data={data}
              backtestingParams={backtestingParams}
            />
            <ExecutorTables
              data={data}
              enhancedExecutors={enhancedExecutors}
              timelineData={timelineData}
            />
          </div>
        )}

        {selectedTab === 'candlestick' && (
          <CandlestickChart
            timelineData={timelineData}
            formConfig={formConfig}
            backtestingParams={backtestingParams}
            executorLifecycles={enhancedExecutors}
            chartReady={chartReady}
          />
        )}

        {selectedTab === 'executors' && (
          <div className="space-y-6">
            <ExecutorTables
              data={data}
              enhancedExecutors={enhancedExecutors}
              timelineData={timelineData}
            />
          </div>
        )}

        {selectedTab === 'timeline' && (
          <div className="space-y-6">
            <SignalsTable
              timelineData={timelineData}
              longThreshold={bbLongThreshold}
              shortThreshold={bbShortThreshold}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default BacktestingVisualization