'use client'

import { useState, useEffect } from 'react'
import { Save, TrendingUp, Shield, Target, Rocket } from 'lucide-react'
import { StrategyGroupConfig, StrategyType, StrategyInfo } from '@/types'
import { generateControllerConfigs } from '@/utils/configGenerator'
import LevelsPreview from '@/components/LevelsPreview'
import BacktestingForm from '@/components/BacktestingForm'
import BaseStrategyConfig, { BaseStrategyConfigData } from '@/components/BaseStrategyConfig'

const strategyInfos: StrategyInfo[] = [
  {
    name: 'strategy_dynamic_quick_stop',
    displayName: 'Dynamic Quick Stop',
    description: 'Responsive trading with dynamic profit taking and quick stop loss protection',
    characteristics: ['Dynamic Profit Taking', 'Quick Stop Loss'],
    riskProfile: 'Medium',
    profitSkew: 1,
    stopLossSkew: 0
  },
  {
    name: 'strategy_longterm_quick_stop',
    displayName: 'Long-term Quick Stop',
    description: 'Patient profit taking with strict risk management',
    characteristics: ['Patient profit taking', 'Quick Stop Loss'],
    riskProfile: 'Medium',
    profitSkew: 0,
    stopLossSkew: 0
  },
  {
    name: 'strategy_dynamic_conservative_stop',
    displayName: 'Dynamic Conservative Stop',
    description: 'Flexible profit and risk management with volatility tolerance',
    characteristics: ['Dynamic profit taking', 'Progressive stop loss'],
    riskProfile: 'Low',
    profitSkew: 1,
    stopLossSkew: 1
  },
  {
    name: 'strategy_longterm_conservative_stop',
    displayName: 'Long-term Conservative Stop',
    description: 'Maximum profit patience with progressive risk management',
    characteristics: ['Patient profit taking', 'Progressive stop loss'],
    riskProfile: 'Low',
    profitSkew: 0,
    stopLossSkew: 1
  },
  {
    name: 'bollinger_dynamic_bb_grid_v1',
    displayName: 'Bollinger Dynamic Grid',
    description: 'Advanced Bollinger Bands strategy with dynamic grid management and signal-based entry adjustments',
    characteristics: ['Bollinger Bands Signal', 'Dynamic Grid Management', 'Adaptive Stop Loss'],
    riskProfile: 'Medium',
    profitSkew: 1,
    stopLossSkew: 1
  }
]

// Unified strategy configuration interface
interface UnifiedStrategyConfig {
  // Market configuration
  connector_name: string
  trading_pair: string

  // Core strategy parameters
  leverage: number
  level_number: number
  level_size: number
  accumulate_pct: number
  profit_pct: number
  stop_loss_pct: number
  time_limit_hours: number

  // Base strategy specific fields
  direction_buy: boolean
  entry_price: number
  profit_level_pct: number  // Different naming for legacy compatibility
  time_limit: number        // Different naming for legacy compatibility
}

interface BacktestingFormData {
  connector_name: string
  trading_pair: string
  start_time: string
  end_time: string
  candles_connector: string
  candles_trading_pair: string
  interval: string
  candleInterval: string
  time_limit_hours: number
  bb_length: number
  bb_std: number
  bb_long_threshold: number
  bb_short_threshold: number
  total_amount_quote: number
  level_number: number
  leverage: number
  level_size: number
  cooldown_time: number
  accumulate_pct: number
  profit_pct: number
  stop_loss_pct: number
  stop_loss_waiting_time_hours: number
  initial_balance: number
  fee_pct: number
}

// Default configurations for different strategy types
const defaultBaseStrategyConfig: UnifiedStrategyConfig = {
  connector_name: 'hyperliquid_perpetual',
  trading_pair: 'BTC-USD',
  leverage: 20,
  level_number: 8,
  level_size: 50,
  accumulate_pct: 0.01,
  profit_pct: 0.01,
  stop_loss_pct: 0.02,
  time_limit_hours: 168,
  // Base strategy specific fields
  direction_buy: true,
  entry_price: 50000,
  profit_level_pct: 0.01,  // Same as profit_pct for consistency
  time_limit: 168           // Same as time_limit_hours
}

const getDefaultBollingerFormData = (): BacktestingFormData => ({
  connector_name: 'hyperliquid_perpetual',
  trading_pair: 'ETH-USD',
  candles_connector: 'binance_perpetual',
  candles_trading_pair: 'ETH-USDT',
  start_time: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  end_time: new Date().toISOString().split('T')[0],
  interval: '1h',
  candleInterval: '5m',
  time_limit_hours: 6,
  bb_length: 20,
  bb_std: 2.0,
  bb_long_threshold: 0.1,
  bb_short_threshold: 0.9,
  total_amount_quote: 1000,
  level_number: 5,
  leverage: 10,
  level_size: 100,
  cooldown_time: 600,
  accumulate_pct: 0.0015,
  profit_pct: 0.0015,
  stop_loss_pct: 0.0015,
  stop_loss_waiting_time_hours: 6,
  initial_balance: 1000,
  fee_pct: 0.0006
})


export default function StrategyPage() {
  const [config, setConfig] = useState<UnifiedStrategyConfig>(defaultBaseStrategyConfig)
  const [formData, setFormData] = useState<BacktestingFormData>(getDefaultBollingerFormData())

  const [selectedStrategy, setSelectedStrategy] = useState<StrategyType>(
    'strategy_dynamic_quick_stop'
  )

  const [isGenerating, setIsGenerating] = useState(false)
  const [lastGenerated, setLastGenerated] = useState<string | null>(null)
  const [showBacktestingNotification, setShowBacktestingNotification] = useState(false)

  const handleConfigChange = (field: keyof UnifiedStrategyConfig, value: any) => {
    setConfig(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleFormSubmit = (data: BacktestingFormData) => {
    // Update formData state
    setFormData(data)

    // Update unified config for consistency
    setConfig(prev => ({
      ...prev,
      leverage: data.leverage,
      level_number: data.level_number,
      level_size: data.level_size,
      accumulate_pct: data.accumulate_pct,
      profit_pct: data.profit_pct,
      stop_loss_pct: data.stop_loss_pct,
      time_limit_hours: data.time_limit_hours,
      profit_level_pct: data.profit_pct,
      time_limit: data.time_limit_hours
    }))
  }

  const handleBaseConfigChange = (field: keyof BaseStrategyConfigData, value: any) => {
    handleConfigChange(field as keyof UnifiedStrategyConfig, value)

    // Also update the corresponding legacy field names for compatibility
    if (field === 'profit_pct') handleConfigChange('profit_level_pct', value)
    if (field === 'time_limit_hours') handleConfigChange('time_limit', value)
  }

  const selectStrategy = (strategyName: StrategyType) => {
    setSelectedStrategy(strategyName)

    // Reset to appropriate defaults based on strategy type
    if (strategyName === 'bollinger_dynamic_bb_grid_v1') {
      // Reset to Bollinger strategy defaults
      const bollingerDefaults = getDefaultBollingerFormData()
      setFormData({ ...bollingerDefaults })
    } else {
      // Reset to base strategy defaults
      setConfig({ ...defaultBaseStrategyConfig })
    }
  }

  const handleSave = async () => {
    setIsGenerating(true)
    try {
      const isBollingerStrategy = selectedStrategy === 'bollinger_dynamic_bb_grid_v1'
      const tradingPair = isBollingerStrategy ? formData.trading_pair : config.trading_pair

      await generateControllerConfigs(
        {
          direction_buy: config.direction_buy,
          entry_price: config.entry_price,
          level_number: config.level_number,
          profit_level_pct: config.profit_level_pct,
          stop_loss_pct: config.stop_loss_pct,
          accumulate_pct: config.accumulate_pct,
          level_size: config.level_size,
          time_limit: config.time_limit,
          leverage: config.leverage
        },
        [selectedStrategy],
        tradingPair,
        isBollingerStrategy ? {
          bb_length: formData.bb_length,
          bb_std: formData.bb_std,
          bb_long_threshold: formData.bb_long_threshold,
          bb_short_threshold: formData.bb_short_threshold,
          interval: formData.interval,
          stop_loss_waiting_time_hours: formData.stop_loss_waiting_time_hours,
          time_limit_hours: formData.time_limit_hours,
          cooldown_time: formData.cooldown_time,
          candles_connector: formData.candles_connector,
          candles_trading_pair: formData.candles_trading_pair
        } : undefined
      )
      setLastGenerated(new Date().toLocaleString())
    } catch (error) {
      console.error('Failed to generate configs:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'Low': return 'text-primary'
      case 'Medium': return 'text-warning'
      case 'High': return 'text-danger'
      default: return 'text-gray-400'
    }
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Backtesting success notification */}
      {showBacktestingNotification && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center">
            <Rocket className="text-green-600 mr-2" size={20} />
            <span className="text-green-800 font-medium">
              Strategy configuration loaded from successful backtesting results!
            </span>
          </div>
          <button
            onClick={() => setShowBacktestingNotification(false)}
            className="text-green-600 hover:text-green-800"
          >
            ×
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-light">Strategy Configuration</h1>
          <p className="text-gray-400 mt-2">Configure base parameters for your trading strategies</p>
        </div>
        <div className="flex items-center space-x-4">
          {lastGenerated && (
            <span className="text-sm text-gray-400">
              Last generated: {lastGenerated}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={isGenerating}
            className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <div className="spinner"></div>
            ) : (
              <Save size={18} />
            )}
            <span>{isGenerating ? 'Generating...' : 'Generate Configs'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Strategy Configuration Form */}
        <div className="lg:col-span-2">
          <div className="card">
            <h2 className="text-xl font-semibold mb-6 flex items-center">
              <Target className="mr-2 text-primary" size={20} />
              Strategy Configuration
            </h2>

            {/* Strategy Configuration Form - Different forms based on strategy type */}
            {selectedStrategy === 'bollinger_dynamic_bb_grid_v1' ? (
              /* Bollinger strategy uses full BacktestingForm */
              <BacktestingForm
                onSubmit={handleFormSubmit}
                isRunning={false}
                showSubmitButton={false}
                initialData={formData}
              />
            ) : (
              /* Other strategies use simplified BaseStrategyConfig */
              <BaseStrategyConfig
                data={{
                  connector_name: config.connector_name,
                  trading_pair: config.trading_pair,
                  leverage: config.leverage,
                  level_number: config.level_number,
                  level_size: config.level_size,
                  accumulate_pct: config.accumulate_pct,
                  profit_pct: config.profit_pct,
                  stop_loss_pct: config.stop_loss_pct,
                  time_limit_hours: config.time_limit_hours
                }}
                onChange={handleBaseConfigChange}
                showBollingerConfig={false}
                showMarketConfig={true}
              />
            )}

            {/* Additional Strategy-specific Configuration - Only for non-Bollinger strategies */}
            {selectedStrategy !== 'bollinger_dynamic_bb_grid_v1' && (
              <div className="space-y-4 mt-6">
                <h3 className="text-lg font-medium text-light border-b border-dark-400 pb-2">
                  Strategy-specific Parameters
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Direction
                    </label>
                    <select
                      value={config.direction_buy.toString()}
                      onChange={(e) => handleConfigChange('direction_buy', e.target.value === 'true')}
                      className="w-full"
                    >
                      <option value="true">Buy (Long)</option>
                      <option value="false">Sell (Short)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Entry Price
                    </label>
                    <input
                      type="number"
                      value={config.entry_price}
                      onChange={(e) => handleConfigChange('entry_price', parseFloat(e.target.value) || 0)}
                      placeholder="50000"
                      step="0.01"
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Calculated Levels Preview - Hide for Bollinger strategy */}
            {selectedStrategy !== 'bollinger_dynamic_bb_grid_v1' && (
              <div className="mt-8">
                <LevelsPreview
                  config={{
                    direction_buy: config.direction_buy,
                    entry_price: config.entry_price,
                    level_number: config.level_number,
                    profit_level_pct: config.profit_level_pct,
                    stop_loss_pct: config.stop_loss_pct,
                    accumulate_pct: config.accumulate_pct,
                    level_size: config.level_size,
                  }}
                  strategyType={selectedStrategy}
                  title="Calculated Levels Preview"
                  showStrategyInfo={true}
                />
              </div>
            )}
          </div>
        </div>

        {/* Strategy Selection */}
        <div>
          <div className="card">
            <h2 className="text-xl font-semibold mb-6 flex items-center">
              <Shield className="mr-2 text-secondary" size={20} />
              Strategy Selection
            </h2>

            <div className="space-y-4">
              {strategyInfos.map((strategy) => (
                <div
                  key={strategy.name}
                  className={`border rounded-lg p-4 cursor-pointer transition-all ${
                    selectedStrategy === strategy.name
                      ? 'border-primary bg-primary/10'
                      : 'border-dark-400 hover:border-secondary'
                  }`}
                  onClick={() => selectStrategy(strategy.name)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium text-light">{strategy.displayName}</h3>
                      <p className="text-sm text-gray-400 mt-1">{strategy.description}</p>

                      <div className="mt-3">
                        <div className={`inline-flex items-center text-xs px-2 py-1 rounded ${getRiskColor(strategy.riskProfile)} bg-opacity-20`}>
                          <TrendingUp size={12} className="mr-1" />
                          {strategy.riskProfile} Risk
                        </div>
                      </div>

                      <div className="mt-2">
                        <div className="flex flex-wrap gap-1">
                          {strategy.characteristics.map((char, index) => (
                            <span
                              key={index}
                              className="text-xs bg-dark-400 px-2 py-1 rounded text-gray-300"
                            >
                              {char}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      selectedStrategy === strategy.name
                        ? 'border-primary bg-primary'
                        : 'border-gray-400'
                    }`}>
                      {selectedStrategy === strategy.name && (
                        <div className="w-2 h-2 bg-dark-100 rounded-full"></div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}