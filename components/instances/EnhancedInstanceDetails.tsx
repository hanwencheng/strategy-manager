import { Activity, Target, Wallet, TrendingUp as TrendingUpIcon } from 'lucide-react'
import { EnhancedBotData } from '@/types/instances'
import { StrategyType } from '@/types'
import LevelsPreview from '@/components/LevelsPreview'

interface EnhancedInstanceDetailsProps {
  data: EnhancedBotData | undefined
  botName: string
}

const EnhancedInstanceDetails: React.FC<EnhancedInstanceDetailsProps> = ({
  data,
  botName
}) => {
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

export default EnhancedInstanceDetails