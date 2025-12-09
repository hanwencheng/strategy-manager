'use client'

import React, { useState, useEffect } from 'react'
import BacktestingForm from '@/components/BacktestingForm'
import { BacktestingVisualization } from '@/components/backtesting'
import { API_CONFIG } from '@/lib/config'

interface BacktestingResult {
  success: boolean
  data?: any
  error?: string
  processing?: boolean
}

export default function BacktestingPage() {
  const [result, setResult] = useState<BacktestingResult>({ success: false })
  const [isRunning, setIsRunning] = useState(false)
  const [backtestingParams, setBacktestingParams] = useState<any>(null)
  const [formConfig, setFormConfig] = useState<any>(null)

  const handleRunBacktest = async (formData: any) => {
    setIsRunning(true)
    setResult({ success: false, processing: true })
    setFormConfig(formData)

    try {
      // Convert dates to Unix timestamps
      const startTimestamp = Math.floor(new Date(formData.start_time + 'T00:00:00Z').getTime() / 1000)
      const endTimestamp = Math.floor(new Date(formData.end_time + 'T23:59:59Z').getTime() / 1000)

      // Prepare controller config based on form data
      const controllerConfig = {
        controller_name: 'bollinger_dynamic_bb_grid_v1',
        controller_type: 'dynamic_bb_grid',

        // Trading Configuration
        connector_name: formData.connector_name,
        trading_pair: formData.trading_pair,

        // Candles Configuration
        candles_connector: formData.candles_connector || formData.connector_name,
        candles_trading_pair: formData.candles_trading_pair || formData.trading_pair,
        interval: formData.interval,

        // Bollinger Bands Parameters
        bb_length: formData.bb_length,
        bb_std: formData.bb_std,
        bb_long_threshold: formData.bb_long_threshold,
        bb_short_threshold: formData.bb_short_threshold,

        // Grid Configuration
        level_number: formData.level_number,
        leverage: formData.leverage,
        level_size: formData.level_size,
        accumulate_pct: formData.accumulate_pct,
        cooldown_time: formData.cooldown_time,
        profit_pct: formData.profit_pct,
        stop_loss_pct: formData.stop_loss_pct,

        // Time Management
        stop_loss_waiting_time_hours: formData.stop_loss_waiting_time_hours,

        // Default values for required fields
        profit_skew: 1.0,
        stop_loss_skew: 1.0,
        time_limit_hours: formData.time_limit_hours,
        position_mode: 'ONEWAY'
      }

      // Prepare API request body
      const requestBody = {
        start_time: startTimestamp,
        end_time: endTimestamp,
        backtesting_resolution: formData.candleInterval,
        trade_cost: formData.fee_pct,
        config: controllerConfig
      }

      console.log('Sending backtesting request:', requestBody)

      const response = await fetch(API_CONFIG.getEndpoint('backtesting/run-backtesting'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': API_CONFIG.getAuthHeader()
        },
        body: JSON.stringify(requestBody)
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      console.log('response data is', data)
      setResult({ success: true, data })

      // Store backtesting parameters for historical candles
      setBacktestingParams({
        connector_name: formData.connector_name,
        trading_pair: formData.trading_pair,
        interval: formData.candleInterval,
        start_time: startTimestamp,
        end_time: endTimestamp
      })

    } catch (error) {
      console.error('Backtesting error:', error)
      setResult({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      })
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white-900 mb-2">
          Strategy Backtesting
        </h1>
        <p className="text-white-600">
          Test the Bollinger Dynamic BB Grid V1 strategy with historical data
        </p>
      </div>

      <div className="space-y-8">
        {/* Configuration Panel */}
        <div className="w-full">
          <div className="bg-gray-700 shadow-lg rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Strategy Configuration
            </h2>
            <BacktestingForm
              onSubmit={handleRunBacktest}
              isRunning={isRunning}
            />
          </div>
        </div>

        {/* Results Panel */}
        <div className="w-full">
          <div className="bg-white shadow-lg rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Backtest Results
            </h2>

            {result.processing && (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-gray-600">Running backtest...</p>
                  <p className="text-sm text-gray-500 mt-2">This may take a few moments</p>
                </div>
              </div>
            )}

            {result.error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">
                      Backtesting Error
                    </h3>
                    <div className="mt-2 text-sm text-red-700">
                      {result.error}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {result.success && result.data && (
              <BacktestingVisualization
                data={result.data}
                backtestingParams={backtestingParams}
                bbLongThreshold={formConfig?.bb_long_threshold}
                bbShortThreshold={formConfig?.bb_short_threshold}
              />
            )}

            {!result.processing && !result.error && !result.data && (
              <div className="text-center py-12">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No results yet</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Configure your strategy parameters and run a backtest to see results.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}