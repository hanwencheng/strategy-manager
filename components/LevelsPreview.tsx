import { StrategyType } from '@/types'
import { BollingerControllerName } from '@/types/strategy';

// Strategy configurations with their skew values - matches API side implementation
const strategySkews: Record<StrategyType, { profitSkew: number; stopLossSkew: number }> = {
  'strategy_dynamic_quick_stop': { profitSkew: 1, stopLossSkew: 0 },
  'strategy_longterm_quick_stop': { profitSkew: 0, stopLossSkew: 0 },
  'strategy_dynamic_conservative_stop': { profitSkew: 1, stopLossSkew: 1 },
  'strategy_longterm_conservative_stop': { profitSkew: 0, stopLossSkew: 1 },
  [BollingerControllerName]: { profitSkew: 1, stopLossSkew: 1 }
}

interface LevelsPreviewProps {
  config: {
    entry_price: number
    level_number: number
    profit_pct: number
    stop_loss_pct: number
    accumulate_pct: number
    direction_buy: boolean
    level_size: number
  }
  strategyType?: StrategyType
  title?: string
  showStrategyInfo?: boolean
  className?: string
}

export default function LevelsPreview({
  config,
  strategyType,
  title = "Calculated Levels Preview",
  showStrategyInfo = true,
  className = ""
}: LevelsPreviewProps) {
  // Get strategy-specific skew values
  const getStrategySkews = () => {
    return strategyType && strategySkews[strategyType] ? strategySkews[strategyType] : { profitSkew: 1, stopLossSkew: 0 }
  }

  const calculateFinalAccumulatePrice = () => {
    const direction = config.direction_buy ? 1 : -1
    return config.entry_price * (
      1 - config.level_number * config.accumulate_pct * direction
    )
  }

  const calculateFinalProfitLevel = () => {
    const direction = config.direction_buy ? 1 : -1
    return config.entry_price * (1 + direction * config.level_number * config.profit_pct)
  }

  const calculateFinalStopLossLevel = () => {
    const direction = config.direction_buy ? 1 : -1
    const finalAccumulatePrice = calculateFinalAccumulatePrice()
    return (finalAccumulatePrice -
      config.entry_price * direction * config.level_number * config.stop_loss_pct
    )
  }

  // Calculate maximum loss scenario: all levels get accumulated and then hit stop loss
  const calculateMaximumLoss = () => {
    const direction = config.direction_buy ? 1 : -1
    const skews = getStrategySkews()
    let totalLoss = 0

    // Calculate loss for each accumulated level when it hits stop loss
    for (let i = 0; i < config.level_number; i++) {
      // Entry price for this level (accumulate price)
      const accumulatePrice = config.entry_price - (
        i * config.accumulate_pct * config.entry_price * direction * 1 // accumulate_skew = 1
      )

      // Stop loss price for this level
      const finalStopLossLevel = calculateFinalStopLossLevel()
      const stopLossPrice = finalStopLossLevel + (
        (config.level_number - i - 1) * config.stop_loss_pct * config.entry_price * direction * skews.stopLossSkew
      )

      // Calculate loss for this level: (entry - exit) * level_size * direction
      // For long: loss when stop loss < entry, for short: loss when stop loss > entry
      const levelLoss = (accumulatePrice - stopLossPrice) * config.level_size/accumulatePrice * direction * -1
      totalLoss += levelLoss
    }

    return totalLoss
  }

  // Calculate maximum profit scenario: all levels get accumulated and then hit take profit
  const calculateMaximumProfit = () => {
    const direction = config.direction_buy ? 1 : -1
    const skews = getStrategySkews()
    let totalProfit = 0

    // Calculate profit for each accumulated level when it hits take profit
    for (let i = 0; i < config.level_number; i++) {
      // Entry price for this level (accumulate price)
      const accumulatePrice = config.entry_price - (
        i * config.accumulate_pct * config.entry_price * direction * 1 // accumulate_skew = 1
      )

      // Take profit price for this level
      const finalProfitLevel = calculateFinalProfitLevel()
      const profitPrice = finalProfitLevel - (
        i * config.profit_pct * config.entry_price * direction * skews.profitSkew
      )

      // Calculate profit for this level: (exit - entry) * level_size * direction
      const levelProfit = (profitPrice - accumulatePrice) * config.level_size / accumulatePrice * direction
      totalProfit += levelProfit
    }

    return totalProfit
  }

  const strategyInfos = [
    {
      name: 'strategy_dynamic_quick_stop' as StrategyType,
      displayName: 'Dynamic Quick Stop',
      description: 'Fast execution with dynamic profit taking',
      characteristics: ['Quick Execution', 'Dynamic Levels', 'High Frequency'],
      riskProfile: 'High' as const,
      profitSkew: 1,
      stopLossSkew: 0
    },
    {
      name: 'strategy_longterm_quick_stop' as StrategyType,
      displayName: 'Long-term Quick Stop',
      description: 'Position holding with quick stop loss',
      characteristics: ['Position Holding', 'Quick Stop', 'Medium Frequency'],
      riskProfile: 'Medium' as const,
      profitSkew: 0,
      stopLossSkew: 0
    },
    {
      name: 'strategy_dynamic_conservative_stop' as StrategyType,
      displayName: 'Dynamic Conservative Stop',
      description: 'Balanced approach with conservative risk management',
      characteristics: ['Balanced Trading', 'Conservative Stop', 'Dynamic Levels'],
      riskProfile: 'Medium' as const,
      profitSkew: 1,
      stopLossSkew: 1
    },
    {
      name: 'strategy_longterm_conservative_stop' as StrategyType,
      displayName: 'Long-term Conservative Stop',
      description: 'Long-term positions with conservative risk management',
      characteristics: ['Long-term Holding', 'Conservative Approach', 'Lower Frequency'],
      riskProfile: 'Low' as const,
      profitSkew: 0,
      stopLossSkew: 1
    }
  ]

  return (
    <div className={`p-4 bg-dark-300 rounded-lg ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-primary">{title}</h3>
        {showStrategyInfo && strategyType && (
          <div className="text-xs text-gray-400">
            Showing preview for: {strategyInfos.find(s => s.name === strategyType)?.displayName || 'Default'}
          </div>
        )}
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
          <span className="ml-2 text-yellow-300 font-medium">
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

      {/* Risk/Reward Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 p-4 bg-dark-200 rounded-lg">
        <div className="text-center">
          <div className="text-xs text-gray-400 mb-1">Maximum Loss Scenario</div>
          <div className="text-2xl font-bold text-danger">
            -${Math.abs(calculateMaximumLoss()).toLocaleString()}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Total Risk: ${(config.level_size * config.level_number).toLocaleString()} invested
          </div>
        </div>
        <div className="text-center">
          <div className="text-xs text-gray-400 mb-1">Maximum Profit Scenario</div>
          <div className="text-2xl font-bold text-primary">
            +${calculateMaximumProfit().toLocaleString()}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Risk/Reward Ratio: {(calculateMaximumProfit() / Math.abs(calculateMaximumLoss())).toFixed(3)}:1
          </div>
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
                direction * 1 // accumulate_skew is always 1
              )
              return (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-light">Level {levelIndex}:</span>
                  <span className="text-light">${price.toFixed(4)}</span>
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
                levelIndex * config.profit_pct * config.entry_price *
                direction * skews.profitSkew
              )
              return (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-primary">Level {levelIndex}:</span>
                  <span className="text-light">${price.toFixed(3)}</span>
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
                direction * skews.stopLossSkew
              )
              return (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-red-300">Level {levelIndex}:</span>
                  <span className="text-light">${price.toFixed(3)}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}