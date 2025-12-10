import React, { useMemo, useState, useEffect } from 'react'
import { Chart } from './ChartSetup'
import { BacktestingData, BacktestingParams, CandleData, ExecutorLifecycle } from './types'
import { API_CONFIG } from '@/lib/config'
import { formatTimeToSeconds } from '@/utils/timeFormater'

interface CandlestickChartProps {
  data: BacktestingData
  backtestingParams?: BacktestingParams
  executorLifecycles: ExecutorLifecycle[]
  chartReady: boolean
}

const CandlestickChart: React.FC<CandlestickChartProps> = ({
  data,
  backtestingParams,
  executorLifecycles,
  chartReady
}) => {
  const [isAnimating, setIsAnimating] = useState(false)
  const [animationProgress, setAnimationProgress] = useState(0)
  const [candlesData, setCandlesData] = useState<CandleData[]>([])
  const [candlesLoading, setCandlesLoading] = useState(false)

  // Fetch historical candles data
  useEffect(() => {
    const fetchCandlesData = async () => {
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
            start_time: formatTimeToSeconds(backtestingParams.start_time),
            end_time: formatTimeToSeconds(backtestingParams.end_time),
            max_records: 10000
          })
        })

        if (response.ok) {
          const candlesResponse = await response.json()
          if (Array.isArray(candlesResponse)) {
            setCandlesData(candlesResponse.sort((a, b) => a.timestamp - b.timestamp))
          }
        }
      } catch (error) {
        console.error('Error fetching candles data:', error)
      } finally {
        setCandlesLoading(false)
      }
    }

    fetchCandlesData()
  }, [backtestingParams])

  // Animation control
  const startAnimation = () => {
    setIsAnimating(true)
    setAnimationProgress(0)

    const duration = 20000 // 20 seconds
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

  // Prepare candlestick chart data
  const candlestickChartData = useMemo(() => {
    if (!candlesData || candlesData.length === 0) {
      return { datasets: [] }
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

    // Filter and process executor lifecycles for animation
    let filteredLifecycles = [...executorLifecycles]

    // Apply animation filtering first
    if (isAnimating && candlestickData.length > 0) {
      const currentTime = candlestickData[candlestickData.length - 1].x

      // Filter lifecycles that have started by the current animation time
      const visibleLifecycles = executorLifecycles.filter(lifecycle => lifecycle.startTime <= currentTime)

      // Debug logging
      if (visibleLifecycles.length > 0) {
        console.log('Animation Debug:', {
          currentTime: new Date(currentTime),
          visibleExecutors: visibleLifecycles.length,
          sampleExecutor: visibleLifecycles[0] ? {
            startTime: new Date(visibleLifecycles[0].startTime),
            endTime: new Date(visibleLifecycles[0].endTime),
            entryPrice: visibleLifecycles[0].entryPrice,
            closePrice: visibleLifecycles[0].closePrice
          } : null
        })
      }

      filteredLifecycles = visibleLifecycles
    }

    // Create executor lifecycle lines
    const executorLines = filteredLifecycles.map((lifecycle) => {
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
          label: '',
          data: [
            { x: lifecycle.startTime, y: lifecycle.entryPrice },
            { x: lifecycle.endTime, y: lifecycle.closePrice }
          ],
          borderColor: lifecycle.netPnl > 0 ? 'rgba(49, 248, 31, 0.6)' : lifecycle.netPnl < 0 ?'rgba(239, 48, 10, 0.6)':'rgba(195, 189, 188, 0.6)' ,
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
      }
    })

    const datasets = [
      // Candlestick chart
      {
        type: 'candlestick' as const,
        label: 'Price',
        data: candlestickData,
        borderColor: {
          up: 'rgba(16, 185, 129, 0.15)',
          down: 'rgba(239, 68, 68, 0.15)',
          unchanged: 'rgba(107, 114, 128, 0.15)'
        },
        backgroundColor: {
          up: 'rgba(16, 185, 129, 0.02)',
          down: 'rgba(239, 68, 68, 0.02)',
          unchanged: 'rgba(107, 114, 128, 0.02)'
        }
      },
      // Executor lines
      ...executorLines
    ]

    return { datasets }
  }, [candlesData, executorLifecycles, isAnimating, animationProgress, priceRange])

  if (candlesLoading) {
    return (
      <div className="text-sm text-yellow-600">Loading candles data...</div>
    )
  }

  if (!candlesData || candlesData.length === 0) {
    return (
      <div className="text-sm text-gray-600">
        No candles data available for the selected parameters.
        {isAnimating && candlestickChartData.datasets.length > 0 && (
          <span className="ml-2 text-sm text-yellow-600">
            (Showing {Math.floor(animationProgress * candlesData.length)} / {candlesData.length} candles)
          </span>
        )}
      </div>
    )
  }

  return (
    <div>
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
                        return []
                      }
                    }
                  },
                  zoom: {
                    zoom: {
                      wheel: {
                        enabled: true,
                      },
                      pinch: {
                        enabled: true
                      },
                      mode: 'x',
                      scaleMode: 'x'
                    },
                    pan: {
                      enabled: true,
                      mode: 'x',
                      scaleMode: 'x'
                    }
                  }
                }
              }}
            />
          </div>
          <button
            onClick={toggleAnimation}
            disabled={candlestickChartData.datasets.length === 0 || candlesData.length === 0}
            className={`mt-4 px-4 py-2 rounded-lg font-medium ${
              isAnimating
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'btn-primary'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isAnimating ? 'Stop Animation' : 'Start Animation'}
          </button>
        </>
      ) : (
        <div className="h-96 flex items-center justify-center text-gray-500">
          {!chartReady ? 'Loading chart...' : 'No chart data available'}
        </div>
      )}
    </div>
  )
}

export default CandlestickChart