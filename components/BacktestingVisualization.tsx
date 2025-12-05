'use client'

import React, { useState, useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { API_CONFIG } from '@/lib/config'

// Dynamically import Chart.js components to avoid SSR issues
const Line = dynamic(
  () => import('react-chartjs-2').then((mod) => mod.Line),
  { ssr: false }
)

const Chart = dynamic(
  () => import('react-chartjs-2').then((mod) => mod.Chart),
  { ssr: false }
)

// Import Chart.js components
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
  ScatterController,
} from 'chart.js'
import { CandlestickController, CandlestickElement, OhlcController, OhlcElement } from 'chartjs-chart-financial'
import 'chartjs-adapter-luxon'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
  ScatterController,
  CandlestickController,
  CandlestickElement,
  OhlcController,
  OhlcElement
)

interface BacktestingData {
  executors?: Array<any>
  processed_data?: {
    columns?: string[]
    [key: string]: any
  }
  results?: {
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

interface BacktestingVisualizationProps {
  data: BacktestingData
  backtestingParams?: {
    connector_name: string
    trading_pair: string
    interval: string
    start_time: number
    end_time: number
  }
}

const BacktestingVisualization: React.FC<BacktestingVisualizationProps> = ({ data, backtestingParams }) => {
  const [selectedTab, setSelectedTab] = useState<'overview' | 'signals' | 'timeline' | 'candlestick'>('overview')
  const [isAnimating, setIsAnimating] = useState(false)
  const [animationProgress, setAnimationProgress] = useState(0)
  const [candlesData, setCandlesData] = useState<any[]>([])
  const [candlesLoading, setCandlesLoading] = useState(false)

  // Process timeline data from API response
  const timelineData = useMemo(() => {
    if (!data.processed_data) {
      return []
    }

    try {
      // Extract data from processed_data dictionary format
      const processedData = data.processed_data

      // The data comes as {column_name: {index: value, ...}, ...}
      const timestamps = processedData.timestamp || {}
      const prices = processedData.close || {}
      const signals = processedData.signal || {}
      const bbpData = processedData.bbp || {}

      // Get all available indices
      const indices = Object.keys(timestamps).map(key => parseFloat(key)).sort((a, b) => a - b)

      let portfolioValue = 1000 // Starting value

      const timelineItems = indices.map((index, i) => {
        const timestamp = timestamps[index] * 1000 // Convert to milliseconds
        const price = prices[index] || 0
        const signal = signals[index] || 0
        const bbp = bbpData[index] || 0

        // Calculate simple portfolio progression based on executors
        const pnl = i > 0 ? ((price - (prices[indices[i-1]] || price)) / (prices[indices[i-1]] || price)) * 100 : 0
        portfolioValue += pnl

        return {
          timestamp,
          portfolio_value: portfolioValue,
          pnl,
          price,
          signal,
          bbp,
          position: 0 // Placeholder
        }
      })

      return timelineItems
    } catch (error) {
      console.error('Error processing timeline data:', error)
      return []
    }
  }, [data.processed_data])

  // Fetch historical candles data
  const fetchHistoricalCandles = async () => {
    if (!backtestingParams) return

    setCandlesLoading(true)
    try {
      const response = await fetch(API_CONFIG.getEndpoint('market-data/historical-candles'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': API_CONFIG.getAuthHeader()
        },
        body: JSON.stringify({
          connector_name: backtestingParams.connector_name,
          trading_pair: backtestingParams.trading_pair,
          interval: backtestingParams.interval,
          start_time: backtestingParams.start_time,
          end_time: backtestingParams.end_time
        })
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const candlesResult = await response.json()

      if (candlesResult.error) {
        console.error('Error fetching candles:', candlesResult.error)
      } else if (Array.isArray(candlesResult)) {
        setCandlesData(candlesResult)
      }
    } catch (error) {
      console.error('Error fetching historical candles:', error)
    } finally {
      setCandlesLoading(false)
    }
  }

  // Fetch candles when backtesting params are available
  useEffect(() => {
    if (backtestingParams) {
      fetchHistoricalCandles()
    }
  }, [backtestingParams])




  // Animation control
  const startAnimation = () => {
    setIsAnimating(true)
    setAnimationProgress(0)

    const duration = 20000 // 5 seconds
    const startTime = Date.now()

    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)

      setAnimationProgress(progress)

      if (progress < 1) {
        requestAnimationFrame(animate)
      } else {
        setIsAnimating(false)
      }
    }

    requestAnimationFrame(animate)
  }

  const stopAnimation = () => {
    setIsAnimating(false)
    setAnimationProgress(1)
  }

  const toggleAnimation = () => {
    if (isAnimating) {
      stopAnimation()
    } else {
      startAnimation()
    }
  }

  // Performance metrics from API response only
  const performanceMetrics = useMemo(() => {
    const results = data.results || {}

    // Calculate portfolio-based metrics if no API results available
    let calculatedMetrics = {}
    if (timelineData.length > 0) {
      const finalValue = timelineData[timelineData.length - 1]?.portfolio_value
      const initialValue = timelineData[0]?.portfolio_value || 1000
      calculatedMetrics = {
        total_pnl: finalValue - initialValue,
        total_return_pct: ((finalValue - initialValue) / initialValue) * 100
      }
    }

    return {
      total_pnl: results.net_pnl ?? results.total_pnl ?? calculatedMetrics.total_pnl ?? null,
      total_return_pct: results.total_return_pct ?? calculatedMetrics.total_return_pct ?? null,
      max_drawdown_pct: results.max_drawdown_pct ?? null,
      sharpe_ratio: results.sharpe_ratio ?? null,
      total_trades: results.total_executors ?? results.total_trades ?? data.executors?.length ?? null,
      win_rate: results.win_rate ?? null,
      cum_fees: results.cum_fees ?? null,
      start_price: results.start_price ?? null,
      end_price: results.end_price ?? null
    }
  }, [data.results, data.executors, timelineData])

  // Prepare candlestick chart data with executors
  const candlestickChartData = useMemo(() => {
    if (!candlesData || candlesData.length === 0) {
      return {
        datasets: []
      }
    }

    // Convert candles data to OHLC format
    let candlestickData = candlesData.map(candle => ({
      x: candle.timestamp * 1000,
      o: candle.open,
      h: candle.high,
      l: candle.low,
      c: candle.close
    }))

    // Apply animation filter if animating
    if (isAnimating) {
      const endIndex = Math.floor(animationProgress * candlestickData.length)
      candlestickData = candlestickData.slice(0, endIndex + 1)
    }

    // Prepare executor points for overlay
    let buyExecutors = (data.executors || [])
      .filter(executor => executor.side === 1 && executor.timestamp)
      .map(executor => ({
        x: executor.timestamp * 1000,
        y: executor.config?.entry_price || executor.custom_info?.current_position_average_price
      }))
      .filter(point => point.y)

    let sellExecutors = (data.executors || [])
      .filter(executor => executor.side === 0 && executor.close_timestamp)
      .map(executor => ({
        x: executor.close_timestamp * 1000,
        y: executor.custom_info?.close_price
      }))
      .filter(point => point.y)

    // Filter executors for animation
    if (isAnimating && candlestickData.length > 0) {
      const endTime = candlestickData[candlestickData.length - 1].x
      buyExecutors = buyExecutors.filter(point => point.x <= endTime)
      sellExecutors = sellExecutors.filter(point => point.x <= endTime)
    }

    const datasets = [
      {
        type: 'candlestick' as const,
        label: 'Price',
        data: candlestickData,
        borderColor: {
          up: '#10b981',
          down: '#ef4444',
          unchanged: '#6b7280'
        },
        backgroundColor: {
          up: 'rgba(16, 185, 129, 0.1)',
          down: 'rgba(239, 68, 68, 0.1)',
          unchanged: 'rgba(107, 114, 128, 0.1)'
        }
      },
      {
        type: 'scatter' as const,
        label: 'Buy Orders',
        data: buyExecutors,
        backgroundColor: 'rgba(34, 197, 94, 0.8)',
        borderColor: 'rgb(34, 197, 94)',
        pointRadius: 6,
        pointHoverRadius: 8,
        showLine: false
      },
      {
        type: 'scatter' as const,
        label: 'Sell Orders',
        data: sellExecutors,
        backgroundColor: 'rgba(239, 68, 68, 0.8)',
        borderColor: 'rgb(239, 68, 68)',
        pointRadius: 6,
        pointHoverRadius: 8,
        showLine: false
      }
    ]

    return { datasets }
  }, [candlesData, data.executors, isAnimating, animationProgress])

  const tabs = [
    { id: 'overview' as const, label: 'Overview' },
    { id: 'candlestick' as const, label: 'Candlestick' },
    { id: 'signals' as const, label: 'Signals' },
    { id: 'timeline' as const, label: 'Timeline' }
  ]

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
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {selectedTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500">Net P&L</h3>
              <p className={`text-2xl font-bold ${performanceMetrics.total_pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ${performanceMetrics.total_pnl?.toFixed(2) ?? 'N/A'}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500">Total Return</h3>
              <p className={`text-2xl font-bold ${performanceMetrics.total_return_pct >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {performanceMetrics.total_return_pct?.toFixed(2) ?? 'N/A'}%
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
              <p className="text-2xl font-bold text-blue-600">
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
                {performanceMetrics.win_rate?.toFixed(1) ?? 'N/A'}%
              </p>
            </div>
          </div>

          {/* Additional metrics row */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500">Total Fees</h3>
              <p className="text-2xl font-bold text-orange-600">
                ${performanceMetrics.cum_fees?.toFixed(2) ?? 'N/A'}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500">Start Price</h3>
              <p className="text-2xl font-bold text-gray-700">
                ${performanceMetrics.start_price?.toFixed(2) ?? 'N/A'}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500">End Price</h3>
              <p className="text-2xl font-bold text-gray-700">
                ${performanceMetrics.end_price?.toFixed(2) ?? 'N/A'}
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
                    <p className="text-2xl font-bold text-indigo-600">{count}</p>
                    <p className="text-sm text-gray-500 capitalize">{type.replace('_', ' ')}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {selectedTab === 'signals' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Trading Signals</h3>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Signal</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">BBP</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Position</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {timelineData
                  .filter(item => item.signal !== 0)
                  .slice(-20) // Show last 20 signals
                  .map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                        {new Date(item.timestamp).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`px-2 py-1 rounded font-medium ${
                          item.signal > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {item.signal > 0 ? 'BUY' : 'SELL'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                        ${item.price.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                        {item.bbp.toFixed(3)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                        {item.position.toFixed(4)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedTab === 'candlestick' && (
        <div className="space-y-6">
          {/* Animation Controls */}
          <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
            <button
              onClick={toggleAnimation}
              disabled={timelineData.length === 0 || candlesData.length === 0}
              className={`px-4 py-2 rounded-lg font-medium ${
                isAnimating
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isAnimating ? 'Stop Animation' : 'Start Animation'}
            </button>

            <span className="text-sm text-gray-600">
              Progress: {Math.round(animationProgress * 100)}%
            </span>

            {candlesLoading && (
              <div className="text-sm text-blue-600">Loading candles data...</div>
            )}
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Price Chart with Trading Activity
                {isAnimating && candlestickChartData.datasets.length > 0 && (
                  <span className="ml-2 text-sm text-blue-600">
                    (Showing {Math.floor(animationProgress * candlesData.length)} / {candlesData.length} candles)
                  </span>
                )}
              </h3>
            </div>

            {candlestickChartData.datasets.length > 0 ? (
              <div className="h-96">
                <Chart
                  type="candlestick"
                  data={candlestickChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                      intersect: false,
                      mode: 'index'
                    },
                    scales: {
                      x: {
                        type: 'time',
                        time: {
                          displayFormats: {
                            minute: 'MMM dd HH:mm',
                            hour: 'MMM dd HH:mm',
                            day: 'MMM dd'
                          }
                        }
                      },
                      y: {
                        title: {
                          display: true,
                          text: 'Price (USDT)'
                        }
                      }
                    },
                    plugins: {
                      legend: {
                        display: true,
                        position: 'top' as const
                      },
                      tooltip: {
                        callbacks: {
                          title: (context) => {
                            return new Date(context[0].parsed.x).toLocaleString()
                          },
                          label: (context) => {
                            if (context.dataset.type === 'candlestick') {
                              const data = context.parsed as any
                              return [
                                `Open: $${data.o?.toFixed(2)}`,
                                `High: $${data.h?.toFixed(2)}`,
                                `Low: $${data.l?.toFixed(2)}`,
                                `Close: $${data.c?.toFixed(2)}`
                              ]
                            }
                            return `${context.dataset.label}: $${context.parsed.y?.toFixed(2)}`
                          }
                        }
                      }
                    }
                  }}
                />
              </div>
            ) : (
              <div className="h-96 flex items-center justify-center text-gray-500">
                {backtestingParams ? 'No candlestick data available' : 'Configure backtesting parameters to view price data'}
              </div>
            )}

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
                    {data.executors.filter(e => e.side === 0).length}
                  </p>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-800">Total Executors</h4>
                  <p className="text-2xl font-bold text-blue-600">
                    {data.executors.length}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedTab === 'timeline' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Performance Timeline
          </h3>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Portfolio Value</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">P&L</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">BBP</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {timelineData.slice(-50).map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      {new Date(item.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      ${item.portfolio_value.toFixed(2)}
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-mono ${
                      item.pnl >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {item.pnl >= 0 ? '+' : ''}${item.pnl.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      ${item.price.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      {item.bbp.toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default BacktestingVisualization