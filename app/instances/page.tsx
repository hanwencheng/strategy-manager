'use client'

import { useState, useEffect } from 'react'
import { Activity, Play, Square, MoreHorizontal, TrendingUp, TrendingDown, Clock, DollarSign, Target, AlertCircle, PieChart, Wallet, TrendingUp as TrendingUpIcon } from 'lucide-react'
import { BotInstance, StrategyType } from '@/types'
import { API_CONFIG } from '@/lib/config'
import LevelsPreview from '@/components/LevelsPreview'

interface BotStatus {
  bot_name: string;
  status: string;
  mqtt_connected: boolean;
  last_update: number;
  active_orders: number;
  pnl: number;
  total_volume: number;
  start_time: string;
  uptime: string;
  account_name?: string;
}

interface PortfolioData {
  total_value: number;
  balances: Array<{
    token: string;
    balance: number;
    value_usd: number;
  }>;
}

interface Position {
  trading_pair: string;
  side: 'LONG' | 'SHORT';
  size: number;
  entry_price: number;
  mark_price: number;
  unrealized_pnl: number;
  leverage: number;
}

interface Trade {
  trade_id: string;
  timestamp: string;
  trading_pair: string;
  trade_type: 'BUY' | 'SELL';
  amount: number;
  price: number;
  fee: number;
}

interface ActiveOrder {
  order_id: string;
  trading_pair: string;
  trade_type: 'BUY' | 'SELL';
  order_type: 'LIMIT' | 'MARKET';
  amount: number;
  price?: number;
  filled_amount: number;
  created_at: string;
}

interface ControllerConfig {
  id: string;
  controller_name: string;
  controller_type: string;
  status: string;
  config: {
    connector_name: string;
    trading_pair: string;
    direction_buy: boolean;
    entry_price: number;
    level_number: number;
    level_pct?: number;
    profit_level_pct: number;
    stop_loss_pct: number;
    accumulate_pct: number;
    level_size: number;
    leverage: number;
    time_limit: number;
    candles_config?: any[];
  };
  performance: {
    realized_pnl_quote: number;
    unrealized_pnl_quote: number;
    global_pnl_quote: number;
    volume_traded: number;
  };
}

interface DeploymentInfo {
  strategy_type: string;
  strategy_name: string;
  controllers_config: string[];
  account_name: string;
  deployed_at: string;
}

interface EnhancedBotData {
  bot_status: BotStatus;
  deployment_info: DeploymentInfo | null;
  controllers: ControllerConfig[];
  portfolio: PortfolioData | null;
  positions: Position[];
  recent_trades: Trade[];
  active_orders: ActiveOrder[];
}

// Helper function to extract config values from logs
function extractConfigFromLogs(logs: any[], controllerId: string) {
  const config: any = {}

  // Find recent config update logs
  const configLogs = logs.filter(log =>
    log.msg && log.msg.includes(controllerId)
  ).slice(-10) // Get last 10 relevant logs

  // Extract values from log messages
  for (const log of configLogs) {
    if (log.msg.includes('entry_price:')) {
      const match = log.msg.match(/New entry_price: ([\d.]+)/)
      if (match) config.entry_price = parseFloat(match[1])
    }
    if (log.msg.includes('level_size:')) {
      const match = log.msg.match(/New level_size: ([\d.]+)/)
      if (match) config.level_size = parseFloat(match[1])
    }
    if (log.msg.includes('leverage:')) {
      const match = log.msg.match(/New leverage: ([\d.]+)/)
      if (match) config.leverage = parseFloat(match[1])
    }
  }

  return config
}

export default function InstancesPage() {
  const [instances, setInstances] = useState<BotStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedInstance, setSelectedInstance] = useState<string | null>(null)
  const [enhancedData, setEnhancedData] = useState<Map<string, EnhancedBotData>>(new Map())
  const [loadingDetails, setLoadingDetails] = useState<Set<string>>(new Set())

  useEffect(() => {
    loadInstances()
    const interval = setInterval(loadInstances, 10000) // Refresh every 10 seconds
    return () => clearInterval(interval)
  }, [])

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
      let controllers: ControllerConfig[] = []
      let deploymentInfo: DeploymentInfo | null = null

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

              let config = {
                connector_name: 'hyperliquid_perpetual',
                trading_pair: 'BTC-USD',
                direction_buy: false,
                entry_price: 0,
                level_number: 0,
                level_pct: 0,
                profit_level_pct: 0.02,
                stop_loss_pct: 0.015,
                accumulate_pct: 0.01,
                level_size: 0,
                leverage: 0,
                time_limit: 0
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
                  profit_level_pct: configData.profit_level_pct || 0.02,
                  stop_loss_pct: configData.stop_loss_pct || 0.015,
                  accumulate_pct: configData.accumulate_pct || 0.01,
                  level_size: configData.level_size || 0,
                  leverage: configData.leverage || 0,
                  time_limit: configData.time_limit || 0,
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
              return {
                id: controllerId,
                controller_name: 'Unknown',
                controller_type: 'unknown',
                status: 'unknown',
                config: {
                  connector_name: 'hyperliquid_perpetual',
                  trading_pair: 'BTC-USD',
                  direction_buy: false,
                  entry_price: 0,
                  level_number: 0,
                  level_pct: 0,
                  profit_level_pct: 0.02,
                  stop_loss_pct: 0.015,
                  accumulate_pct: 0.01,
                  level_size: 0,
                  leverage: 0,
                  time_limit: 0
                },
                performance: {
                  realized_pnl_quote: 0,
                  unrealized_pnl_quote: 0,
                  global_pnl_quote: 0,
                  volume_traded: 0
                }
              }
            }
          })

          controllers = await Promise.all(controllerPromises)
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
      let portfolioData: PortfolioData | null = null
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

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'running':
        return 'text-primary'
      case 'stopped':
        return 'text-gray-400'
      case 'error':
        return 'text-danger'
      default:
        return 'text-warning'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'running':
        return <Play className="text-primary" size={16} />
      case 'stopped':
        return <Square className="text-gray-400" size={16} />
      case 'error':
        return <AlertCircle className="text-danger" size={16} />
      default:
        return <AlertCircle className="text-warning" size={16} />
    }
  }

  const getPnlColor = (pnl: number) => {
    if (pnl > 0) return 'text-primary'
    if (pnl < 0) return 'text-danger'
    return 'text-gray-400'
  }

  const formatPnl = (pnl: number) => {
    const sign = pnl >= 0 ? '+' : ''
    return `${sign}$${pnl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const formatUptime = (uptime: string) => {
    if (uptime.includes('d')) return uptime
    if (uptime.includes('h')) return uptime
    if (uptime.includes('m')) return uptime
    return uptime
  }

  const calculateTotalPnl = () => {
    return instances.reduce((total, instance) => total + instance.pnl, 0)
  }

  const calculateTotalVolume = () => {
    return instances.reduce((total, instance) => total + instance.total_volume, 0)
  }

  const getRunningCount = () => {
    return instances.filter(instance => instance.status.toLowerCase() === 'running').length
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-light">Running Instances</h1>
          <p className="text-gray-400 mt-2">Monitor your active trading strategies and performance</p>
        </div>
        <button
          onClick={loadInstances}
          className="btn-secondary flex items-center space-x-2"
        >
          <Activity size={18} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Active Instances</p>
              <p className="text-2xl font-bold text-primary">{getRunningCount()}</p>
            </div>
            <Play className="text-primary" size={24} />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total P&L</p>
              <p className={`text-2xl font-bold ${getPnlColor(calculateTotalPnl())}`}>
                {formatPnl(calculateTotalPnl())}
              </p>
            </div>
            {calculateTotalPnl() >= 0 ? (
              <TrendingUp className="text-primary" size={24} />
            ) : (
              <TrendingDown className="text-danger" size={24} />
            )}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Volume</p>
              <p className="text-2xl font-bold text-light">
                ${calculateTotalVolume().toLocaleString()}
              </p>
            </div>
            <DollarSign className="text-secondary" size={24} />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Instances</p>
              <p className="text-2xl font-bold text-light">{instances.length}</p>
            </div>
            <Target className="text-accent" size={24} />
          </div>
        </div>
      </div>

      {/* Instances Table */}
      {instances.length === 0 ? (
        <div className="card text-center py-12">
          <Activity size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-300 mb-2">No Instances Running</h3>
          <p className="text-gray-400">Deploy some strategies to see them here</p>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Instance Name</th>
                  <th>Status</th>
                  <th>Connection</th>
                  <th>P&L</th>
                  <th>Volume</th>
                  <th>Active Orders</th>
                  <th>Uptime</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {instances.map((instance) => (
                  <>
                    <tr
                      key={instance.bot_name}
                      onClick={() => setSelectedInstance(
                        selectedInstance === instance.bot_name ? null : instance.bot_name
                      )}
                      className="cursor-pointer hover:bg-dark-400/30 transition-colors"
                    >
                      <td>
                        <div className="font-medium text-light">{instance.bot_name}</div>
                        <div className="text-sm text-gray-400">
                          {instance.start_time ? new Date(instance.start_time).toLocaleString() : 'N/A'}
                        </div>
                        <div className="text-xs text-gray-500">
                          Account: {instance.account_name}
                        </div>
                      </td>

                      <td>
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(instance.status)}
                          <span className={`capitalize ${getStatusColor(instance.status)}`}>
                            {instance.status}
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${
                            instance.mqtt_connected ? 'bg-primary' : 'bg-danger'
                          }`}></div>
                          <span className={instance.mqtt_connected ? 'text-primary' : 'text-danger'}>
                            {instance.mqtt_connected ? 'Connected' : 'Disconnected'}
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="flex items-center space-x-1">
                          {instance.pnl >= 0 ? (
                            <TrendingUp size={14} className="text-primary" />
                          ) : (
                            <TrendingDown size={14} className="text-danger" />
                          )}
                          <span className={getPnlColor(instance.pnl)}>
                            {formatPnl(instance.pnl)}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="text-light">
                          ${instance.total_volume.toLocaleString()}
                        </span>
                      </td>

                      <td>
                        <div className="flex items-center space-x-1">
                          <Target size={14} className="text-secondary" />
                          <span className="text-light">{instance.active_orders}</span>
                        </div>
                      </td>

                      <td>
                        <div className="flex items-center space-x-1">
                          <Clock size={14} className="text-gray-400" />
                          <span className="text-gray-300">
                            {formatUptime(instance.uptime)}
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="flex items-center space-x-2">
                          {instance.status.toLowerCase() === 'running' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleStopInstance(instance.bot_name)
                              }}
                              className="p-2 text-danger hover:bg-danger/10 rounded transition-colors"
                              title="Stop Instance"
                            >
                              <Square size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* Enhanced Details Row */}
                    {selectedInstance === instance.bot_name && (
                      <tr>
                        <td colSpan={8} className="p-0">
                          <div className="bg-dark-300 border-t border-dark-400">
                            {loadingDetails.has(instance.bot_name) ? (
                              <div className="flex items-center justify-center py-8">
                                <div className="spinner w-6 h-6"></div>
                                <span className="ml-2 text-gray-400">Loading details...</span>
                              </div>
                            ) : (
                              <EnhancedInstanceDetails
                                data={enhancedData.get(instance.bot_name)}
                                botName={instance.bot_name}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  )
}

// Enhanced Instance Details Component
function EnhancedInstanceDetails({
  data,
  botName
}: {
  data: EnhancedBotData | undefined;
  botName: string;
}) {
  if (!data) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-400">No detailed data available</p>
      </div>
    )
  }

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6
    }).format(num)
  }

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Controller Configuration Section */}
      {data.controllers.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center text-light">
            <Activity className="mr-2 text-accent" size={18} />
            Controller Configuration ({data.controllers.length})
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.controllers.map((controller, index) => (
              <div key={index} className="bg-dark-200 rounded-lg p-4">
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <h4 className="font-medium text-light">{controller.controller_name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</h4>
                    <p className="text-xs text-gray-400">{controller.controller_type.replace(/_/g, ' ')}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${
                    controller.status === 'running' ? 'bg-primary/20 text-primary' : 'bg-gray-600 text-gray-300'
                  }`}>
                    {controller.status.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                  <div>
                    <p className="text-gray-400">Entry Price</p>
                    <p className="text-light font-medium">{formatCurrency(controller.config.entry_price)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Level Size</p>
                    <p className="text-light font-medium">${formatNumber(controller.config.level_size)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Leverage</p>
                    <p className="text-light font-medium">{controller.config.leverage}x</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Trading Pair</p>
                    <p className="text-light font-medium">{controller.config.trading_pair}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Direction</p>
                    <p className={`font-medium ${controller.config.direction_buy ? 'text-primary' : 'text-danger'}`}>
                      {controller.config.direction_buy ? 'BUY' : 'SELL'}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400">Levels</p>
                    <p className="text-light font-medium">{controller.config.level_number}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Profit Level %</p>
                    <p className="text-light font-medium">{(controller.config.profit_level_pct * 100).toFixed(2)}%</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Stop Loss %</p>
                    <p className="text-light font-medium">{(controller.config.stop_loss_pct * 100).toFixed(2)}%</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Accumulate %</p>
                    <p className="text-light font-medium">{(controller.config.accumulate_pct * 100).toFixed(2)}%</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Time Limit</p>
                    <p className="text-light font-medium">{controller.config.time_limit}h</p>
                  </div>
                </div>

                {/* Level Preview Section */}
                <div className="mt-3">
                  <LevelsPreview
                    config={{
                      entry_price: controller.config.entry_price,
                      level_number: controller.config.level_number,
                      profit_level_pct: controller.config.profit_level_pct,
                      stop_loss_pct: controller.config.stop_loss_pct,
                      accumulate_pct: controller.config.accumulate_pct,
                      direction_buy: controller.config.direction_buy,
                      level_size: controller.config.level_size
                    }}
                    strategyType={controller.controller_name as StrategyType}
                    title="Level Preview"
                    showStrategyInfo={false}
                    className="bg-dark-200"
                  />
                </div>

                <div className="border-t border-dark-400 pt-3 mt-3">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-gray-400">Global PnL</p>
                      <p className={controller.performance.global_pnl_quote >= 0 ? 'text-primary' : 'text-danger'}>
                        {formatCurrency(controller.performance.global_pnl_quote)}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400">Volume Traded</p>
                      <p className="text-light">{formatCurrency(controller.performance.volume_traded)}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-xs text-gray-500 truncate">
                  Controller ID: {controller.id}
                </div>
              </div>
            ))}
          </div>

          {/* Deployment Info */}
          {data.deployment_info && (
            <div className="bg-dark-300 rounded-lg p-4 mt-4">
              <h4 className="font-medium text-light mb-3 flex items-center">
                <Target className="mr-2 text-secondary" size={16} />
                Deployment Information
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Strategy Name</p>
                  <p className="text-light">{data.deployment_info.strategy_name}</p>
                </div>
                <div>
                  <p className="text-gray-400">Strategy Type</p>
                  <p className="text-light">{data.deployment_info.strategy_type}</p>
                </div>
                <div>
                  <p className="text-gray-400">Account</p>
                  <p className="text-light">{data.deployment_info.account_name}</p>
                </div>
                <div>
                  <p className="text-gray-400">Deployed At</p>
                  <p className="text-light">{new Date(data.deployment_info.deployed_at).toLocaleString()}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Portfolio Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center text-light">
            <Wallet className="mr-2 text-primary" size={18} />
            Portfolio
          </h3>

          {data.portfolio ? (
            <div className="space-y-3">
              <div className="bg-dark-200 rounded-lg p-4">
                <p className="text-sm text-gray-400">Total Value</p>
                <p className="text-xl font-bold text-primary">
                  {formatCurrency(data.portfolio.total_value)}
                </p>
              </div>

              <div className="space-y-2">
                {data.portfolio.balances.map((balance) => (
                  <div key={balance.token} className="bg-dark-200 rounded p-3">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-light">{balance.token}</span>
                      <span className="text-sm text-gray-400">
                        {formatCurrency(balance.value_usd)}
                      </span>
                    </div>
                    <div className="text-sm text-gray-400">
                      {formatNumber(balance.balance)} {balance.token}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-gray-400 text-sm">No portfolio data available</p>
          )}
        </div>

        {/* Positions Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center text-light">
            <Target className="mr-2 text-secondary" size={18} />
            Positions ({data.positions.length})
          </h3>

          {data.positions.length > 0 ? (
            <div className="space-y-2">
              {data.positions.map((position, index) => (
                <div key={index} className="bg-dark-200 rounded p-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-light">{position.trading_pair}</span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      position.side === 'LONG' ? 'bg-primary/20 text-primary' : 'bg-danger/20 text-danger'
                    }`}>
                      {position.side}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-gray-400">Size</p>
                      <p className="text-light">{formatNumber(position.size)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Entry Price</p>
                      <p className="text-light">{formatCurrency(position.entry_price)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Mark Price</p>
                      <p className="text-light">{formatCurrency(position.mark_price)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Unrealized PnL</p>
                      <p className={position.unrealized_pnl >= 0 ? 'text-primary' : 'text-danger'}>
                        {formatCurrency(position.unrealized_pnl)}
                      </p>
                    </div>
                  </div>

                  {position.leverage && (
                    <div className="mt-2 text-xs text-gray-400">
                      Leverage: {position.leverage}x
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm">No open positions</p>
          )}
        </div>

        {/* Orders Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center text-light">
            <Activity className="mr-2 text-accent" size={18} />
            Active Orders ({data.active_orders.length})
          </h3>

          {data.active_orders.length > 0 ? (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {data.active_orders.map((order, index) => (
                <div key={index} className="bg-dark-200 rounded p-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-light text-sm">{order.trading_pair}</span>
                    <div className="flex space-x-1">
                      <span className={`text-xs px-2 py-1 rounded ${
                        order.trade_type === 'BUY' ? 'bg-primary/20 text-primary' : 'bg-danger/20 text-danger'
                      }`}>
                        {order.trade_type}
                      </span>
                      <span className="text-xs px-2 py-1 rounded bg-gray-600 text-gray-300">
                        {order.order_type}
                      </span>
                    </div>
                  </div>

                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Amount:</span>
                      <span className="text-light">{formatNumber(order.amount)}</span>
                    </div>
                    {order.price && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Price:</span>
                        <span className="text-light">{formatCurrency(order.price)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-400">Filled:</span>
                      <span className="text-light">{formatNumber(order.filled_amount)}</span>
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(order.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm">No active orders</p>
          )}
        </div>
      </div>

      {/* Recent Trades Section */}
      {data.recent_trades.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center text-light">
            <TrendingUpIcon className="mr-2 text-primary" size={18} />
            Recent Trades ({data.recent_trades.length})
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-dark-400">
                  <th className="text-left py-2 text-gray-400">Time</th>
                  <th className="text-left py-2 text-gray-400">Pair</th>
                  <th className="text-left py-2 text-gray-400">Type</th>
                  <th className="text-right py-2 text-gray-400">Amount</th>
                  <th className="text-right py-2 text-gray-400">Price</th>
                  <th className="text-right py-2 text-gray-400">Value</th>
                  <th className="text-right py-2 text-gray-400">Fee</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_trades.map((trade, index) => (
                  <tr key={index} className="border-b border-dark-500">
                    <td className="py-2 text-gray-300">
                      {new Date(trade.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2 text-light">{trade.trading_pair}</td>
                    <td className="py-2">
                      <span className={`text-xs px-2 py-1 rounded ${
                        trade.trade_type === 'BUY' ? 'bg-primary/20 text-primary' : 'bg-danger/20 text-danger'
                      }`}>
                        {trade.trade_type}
                      </span>
                    </td>
                    <td className="py-2 text-right text-light">{formatNumber(trade.amount)}</td>
                    <td className="py-2 text-right text-light">{formatCurrency(trade.price)}</td>
                    <td className="py-2 text-right text-light">
                      {formatCurrency(trade.amount * trade.price)}
                    </td>
                    <td className="py-2 text-right text-gray-400">{formatCurrency(trade.fee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}