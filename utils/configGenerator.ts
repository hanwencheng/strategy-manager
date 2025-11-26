import yaml from 'js-yaml'
import { StrategyGroupConfig, StrategyType } from '@/types'
import { API_CONFIG } from '@/lib/config'

const connectorMapping = {
  'strategy_dynamic_quick_stop': 'hyperliquid_perpetual',
  'strategy_longterm_quick_stop': 'hyperliquid_perpetual',
  'strategy_dynamic_conservative_stop': 'hyperliquid_perpetual',
  'strategy_longterm_conservative_stop': 'hyperliquid_perpetual'
}

export async function generateControllerConfigs(
  baseConfig: StrategyGroupConfig,
  strategies: StrategyType[],
  trading_pair: string = 'BTC-USD'
) {
  const configs = strategies.map(strategy => {
    const configId = `${strategy}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    const controllerConfig = {
      id: configId,
      controller_name: strategy,
      controller_type: 'market_making',
      candles_config: [],

      // Trading pair configuration
      connector_name: connectorMapping[strategy],
      trading_pair: trading_pair,

      // Strategy parameters
      direction_buy: baseConfig.direction_buy,
      entry_price: baseConfig.entry_price,
      level_number: baseConfig.level_number,
      level_pct: baseConfig.level_pct,
      profit_level_pct: baseConfig.profit_level_pct,
      stop_loss_pct: baseConfig.stop_loss_pct,
      accumulate_pct: baseConfig.accumulate_pct,
      level_size: baseConfig.level_size,
      time_limit: baseConfig.time_limit,
      leverage: baseConfig.leverage
    }

    return {
      filename: `${configId}.yml`,
      content: yaml.dump(controllerConfig, {
        lineWidth: -1,
        noRefs: true,
        quotingType: '"'
      })
    }
  })

  // Send configs to API to save
  for (const config of configs) {
    try {
      const response = await fetch(API_CONFIG.getEndpoint('controllers/configs/' + config.filename.replace('.yml', '')), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': API_CONFIG.getAuthHeader()
        },
        body: JSON.stringify(yaml.load(config.content))
      })

      if (!response.ok) {
        throw new Error(`Failed to save config ${config.filename}`)
      }
    } catch (error) {
      console.error(`Error saving config ${config.filename}:`, error)
      throw error
    }
  }

  return configs
}

export function calculateStrategyLevels(config: StrategyGroupConfig) {
  const direction = config.direction_buy ? 1 : -1

  const finalProfitLevel = config.entry_price * (1 + direction * config.level_number * config.profit_level_pct)
  const finalStopLossLevel = config.entry_price * (1 - direction * 2 * config.level_number * config.stop_loss_pct)

  const levels = []

  for (let i = 0; i < config.level_number; i++) {
    const accumulatePrice = config.entry_price - (i * config.accumulate_pct * direction)

    levels.push({
      level: i,
      accumulatePrice,
      profitPrice: finalProfitLevel,
      stopLossPrice: finalStopLossLevel,
      size: config.level_size
    })
  }

  return {
    levels,
    finalProfitLevel,
    finalStopLossLevel,
    totalCapital: config.level_size * config.level_number
  }
}