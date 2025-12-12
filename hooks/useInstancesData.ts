import { useState, useEffect } from 'react'
import { API_CONFIG } from '@/lib/config'
import { BotStatus, EnhancedBotData } from '@/types/instances'

export function useInstancesData() {
  const [instances, setInstances] = useState<BotStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [enhancedData, setEnhancedData] = useState<Map<string, EnhancedBotData>>(new Map())
  const [loadingDetails, setLoadingDetails] = useState<Set<string>>(new Set())

  const loadInstances = async () => {
    try {
      // Fetch both bot status and deployment info
      const [statusResponse, deploymentsResponse] = await Promise.all([
        fetch(API_CONFIG.getEndpoint('bot-orchestration/status'), {
          headers: {
            'Authorization': API_CONFIG.getAuthHeader()
          }
        }),
        fetch(API_CONFIG.getEndpoint('bot-orchestration/bot-runs'), {
          headers: {
            'Authorization': API_CONFIG.getAuthHeader()
          }
        })
      ])

      if (statusResponse.ok) {
        const statusData = await statusResponse.json()
        const deploymentData = deploymentsResponse.ok ? await deploymentsResponse.json() : { data: [] }

        // Create a map of deployment info by instance name
        const deploymentMap = new Map()
        deploymentData.data?.forEach((deployment: any) => {
          if (deployment.instance_name) {
            deploymentMap.set(deployment.instance_name, deployment)
          }
        })

        const instancesData = Object.entries(statusData.data || {}).map(([name, status]: [string, any]) => {
          const deployment = deploymentMap.get(name)
          const performance = status.performance || {}
          const firstController = Object.values(performance)[0] as any
          const controllerPerf = firstController?.performance || {}

          return {
            bot_name: name,
            status: status.status || 'unknown',
            mqtt_connected: status.recently_active || false, // Use recently_active as a proxy for connection
            last_update: Date.now(),
            active_orders: 0, // Will be fetched separately
            pnl: controllerPerf.global_pnl_quote || 0,
            total_volume: controllerPerf.volume_traded || 0,
            start_time: deployment?.deployed_at || '',
            uptime: status.uptime || '0s',
            account_name: deployment?.account_name || 'strategy1' // Default to strategy1 for now
          }
        })
        setInstances(instancesData)

        // Load enhanced data for running instances
        for (const instance of instancesData) {
          if (instance.status.toLowerCase() === 'running') {
            loadEnhancedData(instance.bot_name, instance.account_name)
          }
        }
      }
    } catch (error) {
      console.error('Failed to load instances:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadEnhancedData = async (botName: string, accountName: string) => {
    if (loadingDetails.has(botName)) return

    setLoadingDetails(prev => new Set(prev).add(botName))

    try {
      // Fetch portfolio data, positions, trades, and orders in parallel
      const [portfolioRes, positionsRes, tradesRes, ordersRes] = await Promise.allSettled([
        fetch(API_CONFIG.getEndpoint('portfolio/state'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': API_CONFIG.getAuthHeader()
          },
          body: JSON.stringify({
            account_names: [accountName],
            connector_names: ['hyperliquid_perpetual']
          })
        }),
        fetch(API_CONFIG.getEndpoint('trading/positions'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': API_CONFIG.getAuthHeader()
          },
          body: JSON.stringify({
            account_names: [accountName],
            connector_names: ['hyperliquid_perpetual'],
            limit: 50
          })
        }),
        fetch(API_CONFIG.getEndpoint('trading/trades'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': API_CONFIG.getAuthHeader()
          },
          body: JSON.stringify({
            account_names: [accountName],
            connector_names: ['hyperliquid_perpetual'],
            limit: 10
          })
        }),
        fetch(API_CONFIG.getEndpoint('trading/orders/active'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': API_CONFIG.getAuthHeader()
          },
          body: JSON.stringify({
            account_names: [accountName],
            connector_names: ['hyperliquid_perpetual'],
            limit: 20
          })
        })
      ])

      // Get bot status and deployment details
      const [botStatusRes, deploymentRes] = await Promise.allSettled([
        fetch(API_CONFIG.getEndpoint(`bot-orchestration/${botName}/status`), {
          headers: { 'Authorization': API_CONFIG.getAuthHeader() }
        }),
        fetch(API_CONFIG.getEndpoint(`bot-orchestration/bot-runs?bot_name=${botName}`), {
          headers: { 'Authorization': API_CONFIG.getAuthHeader() }
        })
      ])

      // Process bot status for controller details
      let controllers = []
      let deploymentInfo = null

      if (botStatusRes.status === 'fulfilled' && botStatusRes.value.ok) {
        const botData = await botStatusRes.value.json()
        const botStatus = botData.data

        if (botStatus?.performance) {
          // Load detailed config for each controller
          const controllerPromises = Object.entries(botStatus.performance).map(async ([controllerId, controllerData]: [string, any]) => {
            try {
              // Fetch detailed controller config
              const configResponse = await fetch(API_CONFIG.getEndpoint(`controllers/configs/${controllerId}`), {
                headers: { 'Authorization': API_CONFIG.getAuthHeader() }
              })

              debugger;

              let config = {
                connector_name: 'hyperliquid_perpetual',
                trading_pair: 'BTC-USD',
                direction_buy: false,
                entry_price: 0,
                level_number: 0,
                level_pct: 0,
                profit_pct: 0.02,
                stop_loss_pct: 0.015,
                accumulate_pct: 0.01,
                level_size: 0,
                leverage: 0,
                time_limit_hours: 0,
                candles_config: []
              }

              let controller_name = 'Unknown'
              let controller_type = 'market_making'

              if (configResponse.ok) {
                const configData = await configResponse.json()
                config = {
                  connector_name: configData.connector_name || 'hyperliquid_perpetual',
                  trading_pair: configData.trading_pair || 'BTC-USD',
                  direction_buy: configData.direction_buy || false,
                  entry_price: configData.entry_price || 0,
                  level_number: configData.level_number || 0,
                  level_pct: configData.level_pct || 0,
                  profit_pct: configData.profit_pct || 0.02,
                  stop_loss_pct: configData.stop_loss_pct || 0.015,
                  accumulate_pct: configData.accumulate_pct || 0.01,
                  level_size: configData.level_size || 0,
                  leverage: configData.leverage || 0,
                  time_limit_hours: configData.time_limit_hours || 0,
                  candles_config: configData.candles_config || []
                }
                controller_name = configData.controller_name || 'Unknown'
                controller_type = configData.controller_type || 'market_making'
              }

              return {
                id: controllerId,
                controller_name,
                controller_type,
                status: controllerData.status || 'unknown',
                config,
                performance: controllerData.performance || {
                  realized_pnl_quote: 0,
                  unrealized_pnl_quote: 0,
                  global_pnl_quote: 0,
                  volume_traded: 0
                }
              }
            } catch (error) {
              console.error(`Failed to fetch config for controller ${controllerId}:`, error)
              return null
            }
          })

          const controllerResults = await Promise.all(controllerPromises)
          controllers = controllerResults.filter(Boolean)
        }
      }

      // Process deployment info
      if (deploymentRes.status === 'fulfilled' && deploymentRes.value.ok) {
        const deploymentData = await deploymentRes.value.json()
        if (deploymentData.data && deploymentData.data.length > 0) {
          const deployment = deploymentData.data[0]
          const deploymentConfig = JSON.parse(deployment.deployment_config || '{}')

          deploymentInfo = {
            strategy_type: deployment.strategy_type,
            strategy_name: deployment.strategy_name,
            controllers_config: deploymentConfig.controllers_config || [],
            account_name: deployment.account_name,
            deployed_at: deployment.deployed_at
          }
        }
      }

      // Process portfolio data
      let portfolioData = null
      if (portfolioRes.status === 'fulfilled' && portfolioRes.value.ok) {
        const portfolio = await portfolioRes.value.json()
        const accountData = portfolio[accountName]?.hyperliquid_perpetual
        if (accountData && Array.isArray(accountData)) {
          portfolioData = {
            total_value: accountData.reduce((sum: number, balance: any) => sum + (balance.value || 0), 0),
            balances: accountData.map((balance: any) => ({
              token: balance.token,
              balance: balance.units || 0,
              value_usd: balance.value || 0
            }))
          }
        }
      }

      // Update enhanced data
      setEnhancedData(prev => new Map(prev).set(botName, {
        bot_status: instances.find(i => i.bot_name === botName)!,
        deployment_info: deploymentInfo,
        controllers,
        portfolio: portfolioData,
        positions: [],
        recent_trades: [],
        active_orders: []
      }))

    } catch (error) {
      console.error(`Failed to load enhanced data for ${botName}:`, error)
    } finally {
      setLoadingDetails(prev => {
        const newSet = new Set(prev)
        newSet.delete(botName)
        return newSet
      })
    }
  }

  const handleStopInstance = async (botName: string) => {
    try {
      const response = await fetch(API_CONFIG.getEndpoint(`bot-orchestration/stop-and-archive-bot/${botName}?skip_order_cancellation=false&archive_locally=true`), {
        method: 'POST',
        headers: {
          'Authorization': API_CONFIG.getAuthHeader()
        }
      })

      if (response.ok) {
        await loadInstances() // Refresh the list
      }
    } catch (error) {
      console.error('Failed to stop instance:', error)
    }
  }

  useEffect(() => {
    loadInstances()
    const interval = setInterval(loadInstances, 10000) // Refresh every 10 seconds
    return () => clearInterval(interval)
  }, [])

  return {
    instances,
    loading,
    enhancedData,
    loadingDetails,
    loadInstances,
    handleStopInstance
  }
}