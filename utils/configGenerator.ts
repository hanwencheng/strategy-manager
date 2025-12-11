import yaml from 'js-yaml'
import { StrategyGroupConfig, StrategyType } from '@/types'
import { API_CONFIG } from '@/lib/config'
import { BollingerControllerName, buildBollingerRuntimeConfig } from '@/types/strategy';

// Strategy configurations with their skew values
const strategySkews: Record<StrategyType, { profitSkew: number; stopLossSkew: number }> = {
  'strategy_dynamic_quick_stop': { profitSkew: 1, stopLossSkew: 0 },
  'strategy_longterm_quick_stop': { profitSkew: 0, stopLossSkew: 0 },
  'strategy_dynamic_conservative_stop': { profitSkew: 1, stopLossSkew: 1 },
  'strategy_longterm_conservative_stop': { profitSkew: 0, stopLossSkew: 1 },
  [BollingerControllerName]: { profitSkew: 1, stopLossSkew: 1 }
}

const connectorMapping = {
  'strategy_dynamic_quick_stop': 'hyperliquid_perpetual',
  'strategy_longterm_quick_stop': 'hyperliquid_perpetual',
  'strategy_dynamic_conservative_stop': 'hyperliquid_perpetual',
  'strategy_longterm_conservative_stop': 'hyperliquid_perpetual',
  [BollingerControllerName]: 'binance_perpetual'
}

export async function postConfig(controller_type: string, controllerName: string, formData: any) {
  const configId = `test-${controller_type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  const runtimeConfig = buildBollingerRuntimeConfig(formData)
  const controllerConfig = {
    ...runtimeConfig,
    controller_type,
    id: configId,
    controller_name: controllerName
  }

  const controllerConfigFile = {
    filename: `${configId}.yml`,
    content: yaml.dump(controllerConfig, {
      lineWidth: -1,
      noRefs: true,
      quotingType: '"'
    })
  }

  try {
    const response = await fetch(API_CONFIG.getEndpoint('controllers/configs/' + controllerConfigFile.filename.replace('.yml', '')), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': API_CONFIG.getAuthHeader()
      },
      body: JSON.stringify(yaml.load(controllerConfigFile.content))
    })

    if (!response.ok) {
      throw new Error(`Failed to save config ${controllerConfigFile.filename}`)
    }
  } catch (error) {
    console.error(`Error saving config ${controllerConfigFile.filename}:`, error)
    throw error
  }

}

export function calculateStrategyLevels(config: StrategyGroupConfig, strategyType?: StrategyType) {
  const direction = config.direction_buy ? 1 : -1

  // Get strategy-specific skew values
  const skews = strategyType ? strategySkews[strategyType] : { profitSkew: 1, stopLossSkew: 0 }
  const accumulate_skew = 1 // Always 1 for all strategies
  const profit_skew = skews.profitSkew
  const stop_loss_skew = skews.stopLossSkew

  // Calculate final levels using API definition
  const finalProfitLevel = config.entry_price * (1 + direction * config.level_number * config.profit_pct)

  const finalAccumulatePrice = config.entry_price * (
    1 - config.level_number * config.accumulate_pct * direction
  )

  const finalStopLossLevel = finalAccumulatePrice * (
    1 - direction * config.level_number * config.stop_loss_pct
  )

  const levels = []

  for (let i = 0; i < config.level_number; i++) {
    // Calculate accumulate price (entry point for this level) - exact API formula
    const accumulatePrice = config.entry_price - (
      i * config.accumulate_pct * config.entry_price * direction * accumulate_skew
    )

    // Calculate profit level price - exact API formula
    const profitPrice = finalProfitLevel - (
      i * config.profit_pct * config.entry_price * direction * profit_skew
    )

    // Calculate stop loss level price - exact API formula
    const stopLossPrice = finalStopLossLevel + (
      (config.level_number - i - 1) * config.stop_loss_pct * config.entry_price * direction * stop_loss_skew
    )

    levels.push({
      level: i,
      accumulatePrice,
      profitPrice,
      stopLossPrice,
      size: config.level_size
    })
  }

  return {
    levels,
    finalProfitLevel,
    finalAccumulatePrice,
    finalStopLossLevel,
    totalCapital: config.level_size * config.level_number
  }
}