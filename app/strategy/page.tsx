'use client'

import { useState } from 'react'
import { Save, Info, TrendingUp, Shield, Target, Clock } from 'lucide-react'
import { StrategyGroupConfig, StrategyType, StrategyInfo } from '@/types'
import { generateControllerConfigs } from '@/utils/configGenerator'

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
  }
]

export default function StrategyPage() {
  const [config, setConfig] = useState<StrategyGroupConfig>({
    direction_buy: true,
    entry_price: 50000,
    level_number: 5,
    profit_level_pct: 0.02,
    stop_loss_pct: 0.015,
    accumulate_pct: 0.01,
    level_size: 100,
    time_limit: 168,
    leverage: 10
  })

  const [tradingPair, setTradingPair] = useState('BTC-USD')

  const [selectedStrategy, setSelectedStrategy] = useState<StrategyType>(
    'strategy_dynamic_quick_stop'
  )

  const [isGenerating, setIsGenerating] = useState(false)
  const [lastGenerated, setLastGenerated] = useState<string | null>(null)

  const handleConfigChange = (field: keyof StrategyGroupConfig, value: any) => {
    setConfig(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const selectStrategy = (strategyName: StrategyType) => {
    setSelectedStrategy(strategyName)
  }

  const handleSave = async () => {
    setIsGenerating(true)
    try {
      await generateControllerConfigs(config, [selectedStrategy], tradingPair)
      setLastGenerated(new Date().toLocaleString())
    } catch (error) {
      console.error('Failed to generate configs:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  const getStrategySkews = (strategyName?: StrategyType) => {
    const targetStrategy = strategyName || selectedStrategy
    const strategy = strategyInfos.find(s => s.name === targetStrategy)
    return {
      accumulate_skew: 1, // Always 1 for all strategies
      profit_skew: strategy?.profitSkew ?? 1,
      stop_loss_skew: strategy?.stopLossSkew ?? 0
    }
  }

  const calculateFinalAccumulatePrice = () => {
    const direction = config.direction_buy ? 1 : -1
    return config.entry_price * (
      1 - config.level_number * config.accumulate_pct * direction
    )
  }

  const calculateFinalProfitLevel = () => {
    const direction = config.direction_buy ? 1 : -1
    return config.entry_price * (1 + direction * config.level_number * config.profit_level_pct)
  }

  const calculateFinalStopLossLevel = () => {
    const direction = config.direction_buy ? 1 : -1
    const finalAccumulatePrice = calculateFinalAccumulatePrice()
    return (finalAccumulatePrice - 
      config.entry_price * direction * config.level_number * config.stop_loss_pct
    )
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
              Base Strategy Configuration
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Trading Pair
                </label>
                <input
                  type="text"
                  value={tradingPair}
                  onChange={(e) => setTradingPair(e.target.value)}
                  placeholder="BTC-USD"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Leverage
                </label>
                <input
                  type="number"
                  value={config.leverage}
                  onChange={(e) => handleConfigChange('leverage', parseInt(e.target.value) || 1)}
                  placeholder="10"
                  min="1"
                  max="100"
                  className="w-full"
                />
              </div>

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

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Number of Levels
                </label>
                <input
                  type="number"
                  value={config.level_number}
                  onChange={(e) => handleConfigChange('level_number', parseInt(e.target.value) || 0)}
                  placeholder="5"
                  min="1"
                  max="20"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Accumulate Percentage (%)
                </label>
                <input
                  type="number"
                  value={config.accumulate_pct * 100}
                  onChange={(e) => handleConfigChange('accumulate_pct', (parseFloat(e.target.value) || 0) / 100)}
                  placeholder="1.0"
                  step="0.1"
                  min="0.1"
                  max="10"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Profit Level Percentage (%)
                </label>
                <input
                  type="number"
                  value={config.profit_level_pct * 100}
                  onChange={(e) => handleConfigChange('profit_level_pct', (parseFloat(e.target.value) || 0) / 100)}
                  placeholder="2.0"
                  step="0.1"
                  min="0.1"
                  max="10"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Stop Loss Percentage (%)
                </label>
                <input
                  type="number"
                  value={config.stop_loss_pct * 100}
                  onChange={(e) => handleConfigChange('stop_loss_pct', (parseFloat(e.target.value) || 0) / 100)}
                  placeholder="1.5"
                  step="0.1"
                  min="0.1"
                  max="10"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Level Size (Quote Asset)
                </label>
                <input
                  type="number"
                  value={config.level_size}
                  onChange={(e) => handleConfigChange('level_size', parseFloat(e.target.value) || 0)}
                  placeholder="100"
                  step="10"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center">
                  <Clock size={16} className="mr-1" />
                  Time Limit (Hours)
                </label>
                <input
                  type="number"
                  value={config.time_limit}
                  onChange={(e) => handleConfigChange('time_limit', parseInt(e.target.value) || 0)}
                  placeholder="24"
                  min="1"
                  max="168"
                  className="w-full"
                />
              </div>
            </div>

            {/* Calculated Levels Preview */}
            <div className="mt-8 p-4 bg-dark-300 rounded-lg">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-primary">Calculated Levels Preview</h3>
                <div className="text-xs text-gray-400">
                  Showing preview for: {strategyInfos.find(s => s.name === selectedStrategy)?.displayName || 'Default'}
                </div>
              </div>

              {/* Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm mb-6">
                <div>
                  <span className="text-gray-400">Entry Price:</span>
                  <span className="ml-2 text-light font-medium">
                    ${config.entry_price.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Final Accumulate:</span>
                  <span className="ml-2 text-blue-300 font-medium">
                    ${calculateFinalAccumulatePrice().toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Final Profit Level:</span>
                  <span className="ml-2 text-primary font-medium">
                    ${calculateFinalProfitLevel().toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Final Stop Loss:</span>
                  <span className="ml-2 text-red-300 font-medium">
                    ${calculateFinalStopLossLevel().toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Detailed Levels */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Accumulation Levels (Always 1st column) */}
                <div>
                  <h4 className="text-light font-medium mb-3">Accumulation Levels ({config.level_number})</h4>
                  <div className="space-y-2">
                    {Array.from({ length: config.level_number }, (_, i) => {
                      const levelIndex = i
                      const direction = config.direction_buy ? 1 : -1
                      const skews = getStrategySkews()
                      // Calculate accumulate price (entry point for this level) - exact API formula
                      const price = config.entry_price - (
                        levelIndex * config.accumulate_pct * config.entry_price *
                        direction * skews.accumulate_skew
                      )
                      return (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="text-light">Level {levelIndex}:</span>
                          <span className="text-light">${price.toFixed(2)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Take Profit Levels (Always 2nd column) */}
                <div>
                  <h4 className="text-primary font-medium mb-3">Take Profit Levels ({config.level_number})</h4>
                  <div className="space-y-2">
                    {Array.from({ length: config.level_number }, (_, i) => {
                      const levelIndex = i
                      const direction = config.direction_buy ? 1 : -1
                      const finalProfitLevel = calculateFinalProfitLevel()
                      const skews = getStrategySkews()
                      // Calculate profit level price for this specific level - exact API formula
                      const price = finalProfitLevel - (
                        levelIndex * config.profit_level_pct * config.entry_price *
                        direction * skews.profit_skew
                      )
                      return (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="text-primary">Level {levelIndex}:</span>
                          <span className="text-light">${price.toFixed(2)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Stop Loss Levels (Always 3rd column) */}
                <div>
                  <h4 className="text-red-300 font-medium mb-3">Stop Loss Levels ({config.level_number})</h4>
                  <div className="space-y-2">
                    {Array.from({ length: config.level_number }, (_, i) => {
                      const levelIndex = i
                      const direction = config.direction_buy ? 1 : -1
                      const finalStopLossLevel = calculateFinalStopLossLevel()
                      const skews = getStrategySkews()
                      // Calculate stop loss level price for this specific level - exact API formula
                      const price = finalStopLossLevel + (
                       levelIndex * config.stop_loss_pct * config.entry_price *
                        direction * skews.stop_loss_skew
                      )
                      return (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="text-red-300">Level {levelIndex}:</span>
                          <span className="text-light">${price.toFixed(2)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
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