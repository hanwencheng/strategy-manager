import React, { useEffect, useRef } from 'react'
import { createChart, ColorType, CandlestickSeries, LineSeries } from 'lightweight-charts'
import { BacktestingData, BacktestingParams, ExecutorLifecycle, TimelineItem } from './types'
import { BacktestingFormData } from '@/types/strategy'

const UP_COLOR = 'rgba(72, 243, 33, 0.2)'
const DOWN_COLOR = 'rgba(243, 37, 33, 0.2)'

interface CandlestickChartProps {
  timelineData: TimelineItem[]
  backtestingParams?: BacktestingParams
  executorLifecycles: ExecutorLifecycle[]
  chartReady: boolean,
  formConfig: BacktestingFormData
}


const CandlestickChart: React.FC<CandlestickChartProps> = ({
  timelineData,
  backtestingParams,
  executorLifecycles,
  formConfig
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!chartContainerRef.current || !backtestingParams) return

    console.log('Initializing chart...')

    // Create the chart
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'white' },
        textColor: 'black',
      },
      width: chartContainerRef.current.clientWidth,
      height: 400,
    })

    console.log('Chart created')

    // Add candlestick series using v5 addSeries method
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: UP_COLOR,
      downColor: DOWN_COLOR,
      borderUpColor: UP_COLOR,
      borderDownColor: DOWN_COLOR,
      wickUpColor: UP_COLOR,
      wickDownColor:DOWN_COLOR,
    })

    if ( timelineData.length > 0 && formConfig) {
      //@ts-ignore
      const candleData = timelineData.map((kline: TimelineItem) => ({
        time: Math.floor(kline.timestamp/1000), // Convert milliseconds to seconds
        open: kline.open,
        high: kline.high,
        low: kline.low,
        close: kline.close
      }))

      //@ts-ignore
      candlestickSeries.setData(candleData)

      console.log('Form config:', formConfig)

      // Extract Bollinger parameters from form config
      const bollingerLength = formConfig.bb_length || 20
      const bollingerStd = formConfig.bb_std || 2.0

      console.log('Bollinger parameters:', { length: bollingerLength, std: bollingerStd })

      // Add upper band
      const upperBandSeries = chart.addSeries(LineSeries, {
        color: 'rgba(33, 150, 243, 0.9)',
        lineWidth: 1,
        title: 'BB Upper'
      })
      //@ts-ignore
      upperBandSeries.setData(timelineData.map(kline => ({
        time: Math.floor(kline.timestamp/1000),
        value: kline.bbu
      })))

      // Add lower band
      const lowerBandSeries = chart.addSeries(LineSeries, {
        color: 'rgba(33, 150, 243, 0.9)',
        lineWidth: 1,
        title: 'BB Lower'
      })
      //@ts-ignore
      lowerBandSeries.setData(timelineData.map(kline => ({
        time: Math.floor(kline.timestamp/1000),
        value: kline.bbl
      })))

      
      console.log('Bollinger Bands added to chart')
    } else {
      console.warn('No kline data or config data yet')
    }
    
    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth
        })
      }
    }

    window.addEventListener('resize', handleResize)

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize)
      chart.remove()
    }
  }, [backtestingParams])

  if (!backtestingParams) {
    return (
      <div className="text-sm text-gray-600">
        No backtesting parameters available.
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Price Chart - {backtestingParams.trading_pair}
        </h3>
      </div>

      <div className="mb-3 text-xs text-gray-500 bg-gray-50 p-2 rounded">
        💡 <strong>Chart Navigation:</strong> Scroll to zoom, drag to pan.
      </div>

      <div
        ref={chartContainerRef}
        className="w-full h-96 border border-gray-200 rounded-lg"
      />
    </div>
  )
}

export default CandlestickChart