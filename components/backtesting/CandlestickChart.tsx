import React, { useEffect, useRef } from 'react'
import { createChart, ColorType, CandlestickSeries, LineSeries, IChartApi } from 'lightweight-charts'
import { BacktestingData, BacktestingParams, ExecutorLifecycle, TimelineItem } from './types'
import { BacktestingFormData } from '@/types/strategy'

const UP_COLOR = 'rgba(72, 243, 33, 0.2)'
const DOWN_COLOR = 'rgba(243, 37, 33, 0.2)'
const BB_STD = 'rgba(33, 65, 243, 0.9)'
const BB_WEAK = 'rgba(121, 33, 243, 0.5)'
const BB_STRONG = 'rgba(212, 33, 243, 0.5)'

interface CandlestickChartProps {
  timelineData: TimelineItem[]
  backtestingParams?: BacktestingParams
  executorLifecycles: ExecutorLifecycle[]
  chartReady: boolean,
  formConfig: BacktestingFormData
}

interface BbListItem {
  bbu: number 
  bbl: number
  timestamp: number
}


const calculateWeakBand = (timelineItems: TimelineItem[]): BbListItem[] => 
  timelineItems.map(timelineItem => {
    const bb_width_threshold = 0.05
    const delta = timelineItem.bbu * bb_width_threshold / 2
    const average = (timelineItem.bbu + timelineItem.bbl) / 2
    return {
        bbu: average + delta,
        bbl: average - delta,
        timestamp: timelineItem.timestamp
    }
  })

const calculateStrongBand = (timelineItems: TimelineItem[]): BbListItem[] => 
  timelineItems.map(timelineItem => {
    const bb_width_threshold = 0.1
    const delta = timelineItem.bbu * bb_width_threshold / 2
    const average = (timelineItem.bbu + timelineItem.bbl) / 2
    return {
        bbu: average + delta,
        bbl: average - delta,
        timestamp: timelineItem.timestamp
    }
  })

const generateBbLines = (chart: IChartApi, timelineData: BbListItem[], color: string, title: string) => {
  const upperBandSeries = chart.addSeries(LineSeries, {
    color,
    lineWidth: 1,
    title: title + ' Upper',
    crosshairMarkerVisible: false
  })
  //@ts-ignore
  upperBandSeries.setData(timelineData.map(kline => ({
    time: Math.floor(kline.timestamp/1000),
    value: kline.bbu
  })))

  const lowerBandSeries = chart.addSeries(LineSeries, {
    color,
    lineWidth: 1,
    title: title + ' Lower',
    crosshairMarkerVisible: false,
  })
  //@ts-ignore
  lowerBandSeries.setData(timelineData.map(kline => ({
    time: Math.floor(kline.timestamp/1000),
    value: kline.bbl
  })))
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
      autoSize: false,
      timeScale: {
        timeVisible: true,      // show hh:mm (not just date)
      },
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

      const weakBandSeries = calculateWeakBand(timelineData)
      const strongBandSeries = calculateStrongBand(timelineData)
      generateBbLines(chart, timelineData, BB_STD, 'bb_std')
      generateBbLines(chart, weakBandSeries, BB_WEAK, 'bb_weak')
      generateBbLines(chart, strongBandSeries, BB_STRONG, 'bb_strong')
      console.log('Bollinger Bands added to chart')

      // Add executor lifecycle lines
      if (executorLifecycles && executorLifecycles.length > 0) {
        console.log('Adding executor lifecycles:', executorLifecycles.length)

        executorLifecycles.forEach((lifecycle, index) => {
          // Determine line color based on PnL
          const lineColor = lifecycle.netPnl > 0
            ? 'rgba(49, 248, 31, 1)'   // Green for profit
            : lifecycle.netPnl < 0
            ? 'rgba(239, 48, 10, 1)'   // Red for loss
            : 'rgb(127, 120, 119)' // Gray for neutral

          // Create line series for this executor
          const executorLineSeries = chart.addSeries(LineSeries, {
            color: lineColor,
            lineWidth: 1,
            lastPriceAnimation: 0,
            priceLineVisible: false
          })

          // Convert timestamps to seconds and create line data
          const startTime = Math.floor(lifecycle.startTime / 1000)
          let endTime = Math.floor(lifecycle.endTime / 1000)
          if (startTime == endTime)
            endTime ++;

          const lineData = [
            { time: startTime, value: lifecycle.entryPrice },
            { time: endTime, value: lifecycle.closePrice }
          ]

          //@ts-ignore
          executorLineSeries.setData(lineData)

          console.log(`Added executor ${index + 1} line:`, {
            netPnl: lifecycle.netPnl,
            entryPrice: lifecycle.entryPrice,
            closePrice: lifecycle.closePrice,
            color: lineColor
          })
        })

        console.log('All executor lifecycle lines added to chart')
      }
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