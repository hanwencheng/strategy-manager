import yaml from 'js-yaml'
import { StrategyGroupConfig, StrategyType, StrategyInfo } from '@/types'
import { API_CONFIG } from '@/lib/config'

// Strategy configurations with their skew values
const strategySkews: Record<StrategyType, { profitSkew: number; stopLossSkew: number }> = {
  'strategy_dynamic_quick_stop': { profitSkew: 1, stopLossSkew: 0 },
  'strategy_longterm_quick_stop': { profitSkew: 0, stopLossSkew: 0 },
  'strategy_dynamic_conservative_stop': { profitSkew: 1, stopLossSkew: 1 },
  'strategy_longterm_conservative_stop': { profitSkew: 0, stopLossSkew: 1 },
  'bollinger_dynamic_bb_grid_v1': { profitSkew: 1, stopLossSkew: 1 }
}

const connectorMapping = {
  'strategy_dynamic_quick_stop': 'hyperliquid_perpetual',
  'strategy_longterm_quick_stop': 'hyperliquid_perpetual',
  'strategy_dynamic_conservative_stop': 'hyperliquid_perpetual',
  'strategy_longterm_conservative_stop': 'hyperliquid_perpetual',
  'bollinger_dynamic_bb_grid_v1': 'binance_perpetual'
}

export async function generateControllerConfigs(
  baseConfig: StrategyGroupConfig,
  strategies: StrategyType[],
  trading_pair: string = 'BTC-USD',
  bollingerConfig?: {
    bb_length: number;
    bb_std: number;
    bb_long_threshold: number;
    bb_short_threshold: number;
    interval:string;
    stop_loss_waiting_time_hours: number;
    time_limit_hours: number;
    cooldown_time: number;
    candles_connector: string;
    candles_trading_pair: string;
  }
) {
  const configs = strategies.map(strategy => {
    const configId = `${strategy}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    let controllerConfig: any = {
      id: configId,
      controller_name: strategy,
      controller_type: strategy === 'bollinger_dynamic_bb_grid_v1' ? 'dynamic_bb_grid' : 'market_making',
      candles_config: [],

      // Trading pair configuration
      connector_name: connectorMapping[strategy],
      trading_pair: trading_pair,

      // Strategy parameters
      direction_buy: baseConfig.direction_buy,
      entry_price: baseConfig.entry_price,
      level_number: baseConfig.level_number,
      profit_level_pct: baseConfig.profit_level_pct,
      stop_loss_pct: baseConfig.stop_loss_pct,
      accumulate_pct: baseConfig.accumulate_pct,
      level_size: baseConfig.level_size,
      time_limit: baseConfig.time_limit,
      leverage: baseConfig.leverage
    }

    // Add Bollinger-specific configuration if it's a Bollinger strategy
    if (strategy === 'bollinger_dynamic_bb_grid_v1' && bollingerConfig) {
      controllerConfig = {
        ...controllerConfig,
        // Bollinger Bands parameters
        bb_length: bollingerConfig.bb_length || 20,
        bb_std: bollingerConfig.bb_std || 2.0,
        bb_long_threshold: bollingerConfig.bb_long_threshold || 0.1,
        bb_short_threshold: bollingerConfig.bb_short_threshold || 0.9,
        // Candles configuration
        candles_connector: connectorMapping[strategy],
        candles_trading_pair: trading_pair,
        interval: bollingerConfig.interval
      }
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

export function calculateStrategyLevels(config: StrategyGroupConfig, strategyType?: StrategyType) {
  const direction = config.direction_buy ? 1 : -1

  // Get strategy-specific skew values
  const skews = strategyType ? strategySkews[strategyType] : { profitSkew: 1, stopLossSkew: 0 }
  const accumulate_skew = 1 // Always 1 for all strategies
  const profit_skew = skews.profitSkew
  const stop_loss_skew = skews.stopLossSkew

  // Calculate final levels using API definition
  const finalProfitLevel = config.entry_price * (1 + direction * config.level_number * config.profit_level_pct)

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
      i * config.profit_level_pct * config.entry_price * direction * profit_skew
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