import { useMemo } from 'react'
import { BacktestingData, ExecutorLifecycle, PerformanceMetrics, TimelineItem } from './types'

export const useTimelineData = (data: BacktestingData): TimelineItem[] => {
  return useMemo(() => {
    if (!data.processed_data) {
      return []
    }

    try {
      // Extract data from processed_data dictionary format
      const processedData = data.processed_data

      // The data comes as {column_name: {index: value, ...}, ...}
      const timestamps = processedData.timestamp || {}
      const prices = processedData.close || {}
      const rsiData = processedData.rsi || {}
      const bblData = processedData.bbl || {}
      const bbuData = processedData.bbu || {}
      const openData = processedData.open || {}
      const closeData = processedData.close || {}
      const highData = processedData.high || {}
      const lowData = processedData.low || {}

      // Get all available indices
      const indices = Object.keys(timestamps).sort((a, b) => a - b)

      let portfolioValue = 1000 // Starting value

      const timelineItems = indices.map((index, i) => {
        const timestamp = timestamps[index] * 1000 // Convert to milliseconds
        const price = prices[index] || 0
        const bbp = (price - bblData[index]) / (bbuData[index] - bblData[index]) || 0
        const rsi = rsiData[index] || 0
        const open = openData[index] || 0
        const close = closeData[index] || 0
        const high = highData[index] || 0
        const low = lowData[index] || 0
        const bbu = bbuData[index] || 0
        const bbl = bblData[index] || 0


        // Calculate simple portfolio progression based on executors
        const pnl = i > 0 ? ((price - (prices[indices[i-1]] || price)) / (prices[indices[i-1]] || price)) * 100 : 0
        portfolioValue += pnl

        return {
          timestamp,
          portfolio_value: portfolioValue,
          pnl,
          price,
          bbp, bbu, bbl,
          close, open, high, low,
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
}

export const usePerformanceMetrics = (data: BacktestingData, timelineData: TimelineItem[]): PerformanceMetrics => {
  return useMemo(() => {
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

    const winRate = data.results?.close_types?.TAKE_PROFIT / (data.results?.close_types?.TAKE_PROFIT + data.results?.close_types?.STOP_LOSS)

    return {
      total_pnl: results.net_pnl_quote,
      total_return_pct: results.net_pnl,
      max_drawdown_pct: results.max_drawdown_pct,
      sharpe_ratio: results.sharpe_ratio,
      total_volume: results.total_volume,
      total_trades: results.total_executors_with_position,
      win_rate: results.accuracy * 100,
    }
  }, [data.results, data.executors, timelineData])
}

export const useEnhancedExecutors = (data: BacktestingData): ExecutorLifecycle[] => {
  return useMemo(() => {
    if (!data.executors || data.executors.length === 0) {
      return []
    }

    const filledExecutors = data.executors.filter(executor => executor.filled_amount_quote !== 0)
    console.log('filled executors is',filledExecutors)

    return data.executors
      .filter(executor => executor.timestamp)
      .map(executor => {
        const size = executor.filled_amount_quote || 0
        const startTime = executor.timestamp * 1000
        const endTime = executor.close_timestamp ? executor.close_timestamp * 1000 : Date.now()
        const isFilled = parseFloat(executor.filled_amount_quote || 0) > 0

        // Improved price detection with multiple fallback sources
        const entryPrice = parseFloat(
          executor.custom_info.current_position_average_price || 0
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
          size,
          duration: (endTime - startTime) / (1000 * 60 * 60), // hours
          side: executor.side, // 1 = BUY, 2 = SELL
          isFilled,
          isActive: !executor.close_timestamp,
          netPnl: parseFloat(executor.net_pnl_quote || 0),
          closeType: executor.close_type
        }
      })
      .filter(lifecycle => lifecycle.entryPrice > 0 && lifecycle.closePrice > 0)
  }, [data.executors])
}