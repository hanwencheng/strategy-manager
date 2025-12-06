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
  {
    ssr: false,
    loading: () => <div className="h-96 flex items-center justify-center text-gray-500">Loading chart...</div>
  }
)

// Chart.js will be registered client-side only

interface BacktestingData {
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
  const [chartReady, setChartReady] = useState(false)

  // Register Chart.js components client-side only
  useEffect(() => {
    const registerChartJs = async () => {
      if (typeof window !== 'undefined') {
        const chartjs = await import('chart.js')
        const ChartJS = chartjs.Chart
        const { CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, TimeScale, ScatterController } = chartjs
        const { CandlestickController, CandlestickElement, OhlcController, OhlcElement } = await import('chartjs-chart-financial')
        const zoomPlugin = (await import('chartjs-plugin-zoom')).default
        await import('chartjs-adapter-luxon')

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
          OhlcElement,
          zoomPlugin
        )

        setChartReady(true)
      }
    }

    registerChartJs()
  }, [])

  // Process timeline data from API response
  const timelineData = useMemo(() => {
    if (!data.processed_data) {
      return []
    }

    console.log('processed data is', data.processed_data)

    try {
      // Extract data from processed_data dictionary format
      const processedData = data.processed_data

      // The data comes as {column_name: {index: value, ...}, ...}
      const timestamps = processedData.timestamp || {}
      const prices = processedData.close || {}
      const signals = processedData.signal || {}
      const bbpData = processedData.bbp || {}
      const rsiData = processedData.rsi || {}

      // Get all available indices
      const indices = Object.keys(timestamps).sort((a, b) => a - b)

      let portfolioValue = 1000 // Starting value

      const timelineItems = indices.map((index, i) => {
        const timestamp = timestamps[index] * 1000 // Convert to milliseconds
        const price = prices[index] || 0
        const signal = signals[index] || 0
        const bbp = bbpData[index] || 0
        const rsi = rsiData[index] || 0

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
          rsi,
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

    const winRate = data.results?.close_types.TAKE_PROFIT / (data.results?.close_types.TAKE_PROFIT + data.results?.close_types.STOP_LOSS)

    console.log('close types is, ', data.results?.close_types)

    return {
      total_pnl: results.net_pnl_quote ?? null,
      total_return_pct: results.total_return_pct ?? calculatedMetrics.total_return_pct ?? null,
      max_drawdown_pct: results.max_drawdown_pct ?? null,
      sharpe_ratio: results.sharpe_ratio ?? null,
      total_volume: results.total_volume ?? 0,
      total_trades: results.total_executors ?? results.total_trades ?? data.executors?.length ?? null,
      win_rate: winRate * 100,
      cum_fees: results.cum_fees ?? null,
      start_price: results.start_price ?? null,
      end_price: results.end_price ?? null
    }
  }, [data.results, data.executors, timelineData])

  // Enhanced executors data processing
  const enhancedExecutors = useMemo(() => {
    return (data.executors || []).map(executor => {
      const customInfo = executor.custom_info || {}
      const config = executor.config || {}

      // Determine if filled or unfilled
      const filledAmountQuote = parseFloat(executor.filled_amount_quote || 0)
      const isFilled = filledAmountQuote > 0

      // Get side information: 1 = BUY, 2 = SELL
      const sideValue = executor.side
      const sideText = sideValue === 1 ? "BUY" : "SELL"

      // Get close type name for better readability
      const closeTypeMap = {
        0: "CANCELLED",
        1: "FILLED",
        2: "STOP_LOSS",
        3: "TAKE_PROFIT",
        4: "STOP_LOSS",
        5: "TIME_LIMIT",
        6: "TRAILING_STOP",
        7: "EARLY_STOP"
      }
      const closeTypeName = closeTypeMap[executor.close_type] || `UNKNOWN_${executor.close_type}`

      // Extract price information
      const entryPrice = parseFloat(config.entry_price || 0)
      const currentPositionAvgPrice = parseFloat(customInfo.current_position_average_price || 0)
      const closePrice = parseFloat(customInfo.close_price || 0)

      return {
        ...executor,
        // Enhanced classification
        is_filled: isFilled,
        executor_type: isFilled ? "FILLED_TRADE" : "UNFILLED_ORDER",
        side_text: sideText,
        close_type_name: closeTypeName,

        // Price information
        entry_price: entryPrice,
        limit_order_price: currentPositionAvgPrice, // For unfilled: limit price; for filled: actual fill price
        close_price: closePrice,
        display_price: currentPositionAvgPrice,

        // Metrics
        filled_amount_quote: filledAmountQuote,
        net_pnl_quote: parseFloat(executor.net_pnl_quote || 0),
        net_pnl_pct: parseFloat(executor.net_pnl_pct || 0),

        // Visualization properties
        color: isFilled
          ? (parseFloat(executor.net_pnl_quote || 0) > 0 ? "green" : "red")
          : (sideValue === 1 ? "blue" : "orange"),
        marker_type: isFilled ? "trade_segment" : "order_marker"
      }
    })
  }, [data.executors])

  // Calculate global price range for fixed y-axis
  const priceRange = useMemo(() => {
    if (!candlesData || candlesData.length === 0) {
      return { min: 0, max: 100 }
    }

    let minPrice = Infinity
    let maxPrice = -Infinity

    candlesData.forEach(candle => {
      minPrice = Math.min(minPrice, candle.low)
      maxPrice = Math.max(maxPrice, candle.high)
    })

    // Add 2% padding to the range
    const padding = (maxPrice - minPrice) * 0.02
    return {
      min: minPrice - padding,
      max: maxPrice + padding
    }
  }, [candlesData])

  // Prepare candlestick chart data with enhanced executors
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

    // Create executor lifecycle visualization using filled_amount_quote distinction
    let executorLifecycles = (data.executors || [])
      .filter(executor => executor.timestamp)
      .map(executor => {
        const startTime = executor.timestamp * 1000
        const endTime = executor.close_timestamp ? executor.close_timestamp * 1000 : Date.now()
        const isFilled = parseFloat(executor.filled_amount_quote || 0) > 0

        // For filled executors: entry_price is actual fill price, close_price is exit price
        // For unfilled executors: entry_price is limit order price, close_price is price when order closed
        const entryPrice = parseFloat(
          executor.entry_price ||
          executor.limit_order_price ||
          executor.config?.entry_price ||
          executor.custom_info?.current_position_average_price ||
          0
        )
        const closePrice = parseFloat(
          isFilled
            ? (executor.close_price || executor.custom_info?.close_price || entryPrice)
            : entryPrice
        )

        return {
          id: executor.id,
          startTime,
          endTime,
          entryPrice,
          closePrice,
          duration: (endTime - startTime) / (1000 * 60 * 60), // hours
          side: executor.side, // 1 = BUY, 2 = SELL
          isFilled,
          isActive: !executor.close_timestamp,
          netPnl: parseFloat(executor.net_pnl_quote || 0),
          closeType: executor.close_type
        }
      })
      .filter(lifecycle => lifecycle.entryPrice > 0 && lifecycle.closePrice > 0)

    // Apply animation filtering first
    if (isAnimating && candlestickData.length > 0) {
      const currentTime = candlestickData[candlestickData.length - 1].x

      // Filter lifecycles that have started by the current animation time
      const filteredLifecycles = executorLifecycles.filter(lifecycle => lifecycle.startTime <= currentTime)

      // Debug logging
      if (filteredLifecycles.length > 0) {
        console.log('Animation Debug:', {
          currentTime: new Date(currentTime),
          visibleExecutors: filteredLifecycles.length,
          sampleExecutor: filteredLifecycles[0] ? {
            startTime: new Date(filteredLifecycles[0].startTime),
            endTime: new Date(filteredLifecycles[0].endTime),
            entryPrice: filteredLifecycles[0].entryPrice,
            closePrice: filteredLifecycles[0].closePrice
          } : null
        })
      }

      executorLifecycles = filteredLifecycles
    }

    // Create simplified lifecycle line datasets - show executors as they appear during animation
    let executorLines = executorLifecycles.map((lifecycle, index) => {
      // During animation, show partial progress for ongoing executions
      if (isAnimating && candlestickData.length > 0) {
        const currentTime = candlestickData[candlestickData.length - 1].x
        const effectiveEndTime = Math.min(lifecycle.endTime, currentTime)
        const isOngoing = lifecycle.endTime > currentTime

        // For ongoing executions, show current progress; for completed ones, show full lifecycle
        const endPrice = isOngoing ? lifecycle.entryPrice : lifecycle.closePrice

        return {
          type: 'line' as const,
          label: '',
          data: [
            { x: lifecycle.startTime, y: lifecycle.entryPrice },
            { x: effectiveEndTime, y: endPrice }
          ],
          borderColor: lifecycle.netPnl > 0 ? 'rgba(49, 248, 31, 0.6)' : lifecycle.netPnl < 0 ?'rgba(239, 48, 10, 0.6)':'rgba(195, 189, 188, 0.6)',
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 0,
          showLine: true,
          tension: 0,
          interaction: {
            intersect: false
          }
        }
      } else {
        // When not animating, show complete lifecycles
        return {
          type: 'line' as const,
          label: '', // No individual labels to reduce legend clutter
          data: [
            { x: lifecycle.startTime, y: lifecycle.entryPrice },
            { x: lifecycle.endTime, y: lifecycle.closePrice }
          ],
          borderColor: lifecycle.netPnl > 0 ? 'rgba(49, 248, 31, 0.6)' : lifecycle.netPnl < 0 ?'rgba(239, 48, 10, 0.6)':'rgba(195, 189, 188, 0.6)' ,
          backgroundColor: 'transparent',
          borderWidth: 2, // Thin lines for all
          pointRadius: 0,
          pointHoverRadius: 0,
          showLine: true,
          tension: 0,
          interaction: {
            intersect: false
          }
        }
      }
    })

    const datasets = [
      // Candlestick chart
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

      // Simplified executor lifecycle lines
      ...executorLines
    ]

    return { datasets }
  }, [candlesData, data.executors, isAnimating, animationProgress, priceRange])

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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">RSI</th>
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
                        {item.rsi.toFixed(3)}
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
                  : 'btn-primary'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isAnimating ? 'Stop Animation' : 'Start Animation'}
            </button>

            <span className="text-sm text-gray-600">
              Progress: {Math.round(animationProgress * 100)}%
            </span>

            {candlesLoading && (
              <div className="text-sm text-yellow-600">Loading candles data...</div>
            )}
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Price Chart with Trading Activity
                {isAnimating && candlestickChartData.datasets.length > 0 && (
                  <span className="ml-2 text-sm text-yellow-600">
                    (Showing {Math.floor(animationProgress * candlesData.length)} / {candlesData.length} candles)
                  </span>
                )}
              </h3>
            </div>

            {candlestickChartData.datasets.length > 0 && chartReady ? (
              <>
                <div className="mb-3 text-xs text-gray-500 bg-gray-50 p-2 rounded">
                  💡 <strong>Chart Navigation:</strong> Scroll to zoom, drag to pan horizontally. Gray lines show executor lifecycles.
                </div>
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
                        },
                        min: priceRange.min,
                        max: priceRange.max
                      }
                    },
                    plugins: {
                      legend: {
                        display: false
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
                      },
                      zoom: {
                        limits: {
                          x: {min: 'original', max: 'original'},
                          y: {min: 'original', max: 'original'}
                        },
                        pan: {
                          enabled: true,
                          mode: 'x' as const,
                          modifierKey: null
                        },
                        zoom: {
                          wheel: {
                            enabled: true,
                            speed: 0.1,
                            modifierKey: null
                          },
                          pinch: {
                            enabled: true
                          },
                          mode: 'x' as const
                        }
                      }
                    }
                  }}
                  />
                </div>
              </>
            ) : (
              <div className="h-96 flex items-center justify-center text-gray-500">
                {!chartReady ? 'Loading chart...' :
                  backtestingParams ? 'No candlestick data available' : 'Configure backtesting parameters to view price data'}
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
          </div>
        </div>
      )}

      {selectedTab === 'timeline' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Executors Timeline
          </h3>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <h4 className="text-sm font-medium text-green-800">Filled Trades</h4>
              <p className="text-xl font-bold text-green-600">
                {enhancedExecutors.filter(e => e.is_filled).length}
              </p>
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <h4 className="text-sm font-medium text-yellow-800">Unfilled Orders</h4>
              <p className="text-xl font-bold text-yellow-600">
                {enhancedExecutors.filter(e => !e.is_filled).length}
              </p>
            </div>
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
              <h4 className="text-sm font-medium text-purple-800">Buy Orders</h4>
              <p className="text-xl font-bold text-purple-600">
                {enhancedExecutors.filter(e => e.side === 1).length}
              </p>
            </div>
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
              <h4 className="text-sm font-medium text-orange-800">Sell Orders</h4>
              <p className="text-xl font-bold text-orange-600">
                {enhancedExecutors.filter(e => e.side === 2).length}
              </p>
            </div>
          </div>

          {/* Executors Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Side</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Entry Price</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Close Price</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Duration</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Net P&L</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Close Type</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {enhancedExecutors
                  .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
                  .map((executor, index) => {
                    const createdTime = new Date((executor.timestamp || 0) * 1000)
                    const closedTime = executor.close_timestamp ? new Date(executor.close_timestamp * 1000) : null
                    const duration = executor.close_timestamp
                      ? ((executor.close_timestamp - executor.timestamp) / 3600).toFixed(1) + 'h'
                      : 'Ongoing'

                    return (
                      <tr
                        key={executor.id || index}
                        className={`hover:bg-gray-50 ${
                          executor.is_filled
                            ? executor.net_pnl_quote > 0
                              ? 'bg-green-25'
                              : 'bg-red-25'
                            : 'bg-gray-25'
                        }`}
                      >
                        <td className="px-4 py-4 whitespace-nowrap text-sm">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            executor.is_filled
                              ? 'bg-green-100 text-green-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {executor.is_filled ? (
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
                          </span>
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap text-sm">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                            executor.side === 1
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {executor.side_text}
                          </span>
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                          <div>{createdTime.toLocaleDateString()}</div>
                          <div className="text-xs text-gray-500">{createdTime.toLocaleTimeString()}</div>
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                          ${(executor.entry_price || executor.limit_order_price || 0).toFixed(4)}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap text-sm font-mono">
                          {executor.close_price > 0 ? (
                            <span className={executor.net_pnl_quote > 0 ? 'text-green-600' : 'text-red-600'}>
                              ${executor.close_price.toFixed(4)}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                          {duration}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                          {executor.filled_amount_quote > 0
                            ? `$${executor.filled_amount_quote.toFixed(2)}`
                            : `$${(parseFloat(executor.amount || 0)).toFixed(2)}`
                          }
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap text-sm font-mono">
                          {executor.is_filled ? (
                            <span className={`font-medium ${
                              executor.net_pnl_quote > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {executor.net_pnl_quote > 0 ? '+' : ''}${executor.net_pnl_quote.toFixed(2)}
                              <div className="text-xs text-gray-500">
                                ({executor.net_pnl_pct > 0 ? '+' : ''}{executor.net_pnl_pct.toFixed(2)}%)
                              </div>
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap text-sm">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs ${
                            executor.close_type_name === 'FILLED' || executor.close_type_name === 'TAKE_PROFIT'
                              ? 'bg-green-100 text-green-700'
                              : executor.close_type_name === 'STOP_LOSS'
                              ? 'bg-red-100 text-red-700'
                              : executor.close_type_name === 'CANCELLED'
                              ? 'bg-gray-100 text-gray-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {executor.close_type_name}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>

          {/* Additional Info */}
          {enhancedExecutors.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 text-lg mb-2">📊</div>
              <h3 className="text-sm font-medium text-gray-900 mb-1">No executors found</h3>
              <p className="text-sm text-gray-500">
                Run a backtest to see trading activity timeline
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default BacktestingVisualization