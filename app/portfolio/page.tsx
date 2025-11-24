'use client'

import { useState, useEffect } from 'react'
import { Wallet, AlertTriangle, RefreshCw, TrendingUp, TrendingDown, DollarSign, Activity, Eye, EyeOff } from 'lucide-react'
import { API_CONFIG } from '@/lib/config'

interface Account {
  name: string;
  connector: string;
  status: 'active' | 'warning' | 'error';
  has_credentials: boolean;
}

interface Balance {
  token: string;
  total: number;
  available: number;
  locked: number;
  usd_value: number;
}

interface Position {
  trading_pair: string;
  side: 'long' | 'short';
  size: number;
  entry_price: number;
  current_price: number;
  pnl: number;
  pnl_percentage: number;
  unrealized_pnl: number;
}

interface Order {
  order_id: string;
  trading_pair: string;
  side: 'buy' | 'sell';
  order_type: 'limit' | 'market';
  amount: number;
  price?: number;
  filled_amount: number;
  remaining_amount: number;
  status: string;
  created_at: string;
}

interface AccountPortfolio {
  account_name: string;
  connector_name: string;
  status: 'active' | 'warning' | 'error';
  balances: Balance[];
  positions: Position[];
  orders: Order[];
  total_usd_value: number;
  has_credentials: boolean;
}

export default function PortfolioPage() {
  const [portfolios, setPortfolios] = useState<AccountPortfolio[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null)
  const [showValues, setShowValues] = useState(true)

  useEffect(() => {
    loadPortfolioData()
    const interval = setInterval(loadPortfolioData, 30000) // Refresh every 30 seconds
    return () => clearInterval(interval)
  }, [])

  const loadPortfolioData = async () => {
    try {
      // Load accounts first
      const accountsResponse = await fetch(API_CONFIG.getEndpoint('accounts/'), {
        headers: {
          'Authorization': API_CONFIG.getAuthHeader()
        }
      })

      if (accountsResponse.ok) {
        const accountNames = await accountsResponse.json()

        // Get credentials for each account to build account list
        const accountsList: Account[] = []
        for (const accountName of accountNames) {
          try {
            const credentialsResponse = await fetch(
              API_CONFIG.getEndpoint(`accounts/${accountName}/credentials`),
              {
                headers: {
                  'Authorization': API_CONFIG.getAuthHeader()
                }
              }
            )

            if (credentialsResponse.ok) {
              const credentials = await credentialsResponse.json()
              // Create account objects for each connector
              credentials.forEach((connector: string) => {
                accountsList.push({
                  name: accountName,
                  connector: connector,
                  status: 'active',
                  has_credentials: true
                })
              })
            } else {
              // Account exists but has no credentials
              accountsList.push({
                name: accountName,
                connector: 'none',
                status: 'error',
                has_credentials: false
              })
            }
          } catch (error) {
            console.error(`Failed to load credentials for ${accountName}:`, error)
            accountsList.push({
              name: accountName,
              connector: 'none',
              status: 'error',
              has_credentials: false
            })
          }
        }

        setAccounts(accountsList)

        // Load portfolio state for all accounts
        const portfolioResponse = await fetch(API_CONFIG.getEndpoint('portfolio/state'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': API_CONFIG.getAuthHeader()
          },
          body: JSON.stringify({})
        })

        if (portfolioResponse.ok) {
          const portfolioData = await portfolioResponse.json()

          // Load positions from hummingbot API
          const positionsResponse = await fetch(API_CONFIG.getEndpoint('trading/positions'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': API_CONFIG.getAuthHeader()
            },
            body: JSON.stringify({})
          })

          let positionsData = []
          if (positionsResponse.ok) {
            const positions = await positionsResponse.json()
            positionsData = positions.data || []
          }

          // Load orders directly from Hyperliquid API for accounts with credentials
          let allOrdersData = []
          for (const account of accountsList) {
            if (account.connector === 'hyperliquid_perpetual') {
              try {
                const credentialsResponse = await fetch(
                  API_CONFIG.getEndpoint(`accounts/${account.name}/credentials/hyperliquid_perpetual`),
                  {
                    headers: {
                      'Authorization': API_CONFIG.getAuthHeader()
                    }
                  }
                )

                if (credentialsResponse.ok) {
                  const credentials = await credentialsResponse.json()
                  const address = credentials.hyperliquid_perpetual_api_key

                  if (address) {
                    // Fetch orders from Hyperliquid API
                    const hyperliquidResponse = await fetch('https://api.hyperliquid.xyz/info', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({
                        type: 'openOrders',
                        user: address
                      })
                    })

                    if (hyperliquidResponse.ok) {
                      const hyperliquidOrders = await hyperliquidResponse.json()
                      // Convert Hyperliquid format to our format
                      const convertedOrders = hyperliquidOrders.map((order: any) => ({
                        account_name: account.name,
                        connector_name: account.connector,
                        order_id: order.oid.toString(),
                        trading_pair: `${order.coin}-USD`,
                        trade_type: order.side === 'A' ? 'SELL' : 'BUY', // A = Ask (Sell), B = Bid (Buy)
                        order_type: 'LIMIT',
                        amount: parseFloat(order.sz),
                        price: parseFloat(order.limitPx),
                        filled_amount: parseFloat(order.origSz) - parseFloat(order.sz),
                        status: 'OPEN',
                        timestamp: new Date(order.timestamp).toISOString()
                      }))
                      allOrdersData.push(...convertedOrders)
                    }

                    // Small delay to respect rate limits
                    await new Promise(resolve => setTimeout(resolve, 200))
                  }
                }
              } catch (error) {
                console.error(`Failed to fetch orders for ${account.name}:`, error)
              }
            }
          }

          // Combine data and create portfolio objects
          const portfoliosList: AccountPortfolio[] = []

          // Parse portfolio data which comes in format: {account_name: {connector_name: [balances...]}}
          const balancesByAccount: Record<string, Balance[]> = {}
          const totalsByAccount: Record<string, number> = {}

          Object.entries(portfolioData).forEach(([accountName, accountData]: [string, any]) => {
            Object.entries(accountData).forEach(([connectorName, balances]: [string, any]) => {
              const key = `${accountName}-${connectorName}`
              balancesByAccount[key] = []
              totalsByAccount[key] = 0

              if (Array.isArray(balances)) {
                balances.forEach((balance: any) => {
                  balancesByAccount[key].push({
                    token: balance.token,
                    total: balance.units || 0,
                    available: balance.available_units || 0,
                    locked: (balance.units || 0) - (balance.available_units || 0),
                    usd_value: balance.value || 0
                  })
                  totalsByAccount[key] += balance.value || 0
                })
              }
            })
          })

          // Group positions by account
          const positionsByAccount: Record<string, Position[]> = {}
          positionsData.forEach((position: any) => {
            const key = `${position.account_name}-${position.connector_name}`
            if (!positionsByAccount[key]) {
              positionsByAccount[key] = []
            }
            positionsByAccount[key].push({
              trading_pair: position.trading_pair,
              side: position.side,
              size: position.size,
              entry_price: position.entry_price,
              current_price: position.current_price,
              pnl: position.pnl,
              pnl_percentage: position.pnl_percentage,
              unrealized_pnl: position.unrealized_pnl || 0
            })
          })

          // Group orders by account
          const ordersByAccount: Record<string, Order[]> = {}
          allOrdersData.forEach((order: any) => {
            const key = `${order.account_name}-${order.connector_name}`
            if (!ordersByAccount[key]) {
              ordersByAccount[key] = []
            }
            ordersByAccount[key].push({
              order_id: order.order_id,
              trading_pair: order.trading_pair,
              side: order.trade_type?.toLowerCase() || 'unknown',
              order_type: order.order_type?.toLowerCase() || 'limit',
              amount: order.amount || 0,
              price: order.price,
              filled_amount: order.filled_amount || 0,
              remaining_amount: (order.amount || 0) - (order.filled_amount || 0),
              status: order.status?.toLowerCase() || 'unknown',
              created_at: order.timestamp
            })
          })

          // Create portfolio entries for all accounts
          accountsList.forEach((account: Account) => {
            const key = `${account.name}-${account.connector}`
            portfoliosList.push({
              account_name: account.name,
              connector_name: account.connector,
              status: account.status,
              balances: balancesByAccount[key] || [],
              positions: positionsByAccount[key] || [],
              orders: ordersByAccount[key] || [],
              total_usd_value: totalsByAccount[key] || 0,
              has_credentials: account.has_credentials
            })
          })

          setPortfolios(portfoliosList)
        }
      }
    } catch (error) {
      console.error('Failed to load portfolio data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-primary'
      case 'warning':
        return 'text-warning'
      case 'error':
        return 'text-danger'
      default:
        return 'text-gray-400'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <Activity className="text-primary" size={16} />
      case 'warning':
        return <AlertTriangle className="text-warning" size={16} />
      case 'error':
        return <AlertTriangle className="text-danger" size={16} />
      default:
        return <AlertTriangle className="text-gray-400" size={16} />
    }
  }

  const formatValue = (value: number | undefined | null, showValue: boolean = true) => {
    if (!showValue) return '****'
    if (value == null || isNaN(value)) return '0.00'
    return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  const formatToken = (amount: number | undefined | null, showValue: boolean = true) => {
    if (!showValue) return '****'
    if (amount == null || isNaN(amount)) return '0.000000'
    return amount.toLocaleString(undefined, { minimumFractionDigits: 6, maximumFractionDigits: 6 })
  }

  const getPnlColor = (pnl: number) => {
    if (pnl > 0) return 'text-primary'
    if (pnl < 0) return 'text-danger'
    return 'text-gray-400'
  }

  const getTotalPortfolioValue = () => {
    return portfolios.reduce((total, portfolio) => total + portfolio.total_usd_value, 0)
  }

  const getTotalPnl = () => {
    return portfolios.reduce((total, portfolio) => {
      const portfolioPnl = portfolio.positions.reduce((pnl, position) => pnl + position.unrealized_pnl, 0)
      return total + portfolioPnl
    }, 0)
  }

  const getActiveAccountsCount = () => {
    return portfolios.filter(p => p.has_credentials && p.status === 'active').length
  }

  const getTotalActiveOrders = () => {
    return portfolios.reduce((total, portfolio) => total + portfolio.orders.length, 0)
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
          <h1 className="text-3xl font-bold text-light">Portfolio Overview</h1>
          <p className="text-gray-400 mt-2">Monitor your account balances and trading positions</p>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setShowValues(!showValues)}
            className="btn-secondary flex items-center space-x-2"
            title={showValues ? "Hide Values" : "Show Values"}
          >
            {showValues ? <EyeOff size={18} /> : <Eye size={18} />}
            <span>{showValues ? 'Hide' : 'Show'}</span>
          </button>
          <button
            onClick={loadPortfolioData}
            className="btn-secondary flex items-center space-x-2"
          >
            <RefreshCw size={18} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Portfolio Value</p>
              <p className="text-2xl font-bold text-light">
                ${formatValue(getTotalPortfolioValue(), showValues)}
              </p>
            </div>
            <DollarSign className="text-secondary" size={24} />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Unrealized P&L</p>
              <p className={`text-2xl font-bold ${getPnlColor(getTotalPnl())}`}>
                {getTotalPnl() >= 0 ? '+' : ''}${formatValue(getTotalPnl(), showValues)}
              </p>
            </div>
            {getTotalPnl() >= 0 ? (
              <TrendingUp className="text-primary" size={24} />
            ) : (
              <TrendingDown className="text-danger" size={24} />
            )}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Active Accounts</p>
              <p className="text-2xl font-bold text-primary">{getActiveAccountsCount()}</p>
            </div>
            <Activity className="text-primary" size={24} />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Active Orders</p>
              <p className="text-2xl font-bold text-light">{getTotalActiveOrders()}</p>
            </div>
            <Activity className="text-warning" size={24} />
          </div>
        </div>
      </div>

      {/* Accounts List */}
      {portfolios.length === 0 ? (
        <div className="card text-center py-12">
          <Wallet size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-300 mb-2">No Accounts Found</h3>
          <p className="text-gray-400">Add some exchange credentials to see your portfolio</p>
        </div>
      ) : (
        <div className="space-y-6">
          {portfolios.map((portfolio) => (
            <div key={`${portfolio.account_name}-${portfolio.connector_name}`} className="card">
              {/* Account Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  <div>
                    <h3 className="text-xl font-semibold text-light">
                      {portfolio.account_name}
                    </h3>
                    <p className="text-gray-400">{portfolio.connector_name}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(portfolio.status)}
                    <span className={`capitalize ${getStatusColor(portfolio.status)}`}>
                      {portfolio.status}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-400">Total Value</p>
                  <p className="text-xl font-semibold text-light">
                    ${formatValue(portfolio.total_usd_value, showValues)}
                  </p>
                </div>
              </div>

              {/* Credentials Warning */}
              {!portfolio.has_credentials && (
                <div className="mb-6 p-4 bg-warning/20 border border-warning rounded-lg">
                  <div className="flex items-center">
                    <AlertTriangle size={20} className="text-warning mr-3" />
                    <div>
                      <h4 className="font-medium text-warning">Setup Required</h4>
                      <p className="text-warning text-sm">
                        Please add credentials for this account to view portfolio data.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Balances */}
              {portfolio.balances.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-lg font-semibold mb-4 flex items-center">
                    <DollarSign className="mr-2 text-secondary" size={18} />
                    Balances
                  </h4>
                  <div className="overflow-x-auto">
                    <table>
                      <thead>
                        <tr>
                          <th>Token</th>
                          <th>Total</th>
                          <th>Available</th>
                          <th>Locked</th>
                          <th>USD Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolio.balances
                          .filter(balance => balance.total > 0)
                          .map((balance) => (
                          <tr key={balance.token}>
                            <td>
                              <span className="font-medium text-light">{balance.token}</span>
                            </td>
                            <td>
                              <span className="text-light">
                                {formatToken(balance.total, showValues)}
                              </span>
                            </td>
                            <td>
                              <span className="text-primary">
                                {formatToken(balance.available, showValues)}
                              </span>
                            </td>
                            <td>
                              <span className="text-warning">
                                {formatToken(balance.locked, showValues)}
                              </span>
                            </td>
                            <td>
                              <span className="text-light font-medium">
                                ${formatValue(balance.usd_value, showValues)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Positions */}
              {portfolio.positions.length > 0 && (
                <div>
                  <h4 className="text-lg font-semibold mb-4 flex items-center">
                    <TrendingUp className="mr-2 text-primary" size={18} />
                    Open Positions
                  </h4>
                  <div className="overflow-x-auto">
                    <table>
                      <thead>
                        <tr>
                          <th>Trading Pair</th>
                          <th>Side</th>
                          <th>Size</th>
                          <th>Entry Price</th>
                          <th>Current Price</th>
                          <th>Unrealized P&L</th>
                          <th>P&L %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolio.positions.map((position, index) => (
                          <tr key={index}>
                            <td>
                              <span className="font-medium text-light">{position.trading_pair}</span>
                            </td>
                            <td>
                              <span className={`uppercase font-medium ${
                                position.side === 'long' ? 'text-primary' : 'text-danger'
                              }`}>
                                {position.side}
                              </span>
                            </td>
                            <td>
                              <span className="text-light">
                                {formatToken(position.size, showValues)}
                              </span>
                            </td>
                            <td>
                              <span className="text-gray-300">
                                ${formatValue(position.entry_price, showValues)}
                              </span>
                            </td>
                            <td>
                              <span className="text-light">
                                ${formatValue(position.current_price, showValues)}
                              </span>
                            </td>
                            <td>
                              <div className="flex items-center space-x-1">
                                {position.unrealized_pnl >= 0 ? (
                                  <TrendingUp size={14} className="text-primary" />
                                ) : (
                                  <TrendingDown size={14} className="text-danger" />
                                )}
                                <span className={getPnlColor(position.unrealized_pnl)}>
                                  {position.unrealized_pnl >= 0 ? '+' : ''}${formatValue(position.unrealized_pnl, showValues)}
                                </span>
                              </div>
                            </td>
                            <td>
                              <span className={getPnlColor(position.pnl_percentage)}>
                                {position.pnl_percentage >= 0 ? '+' : ''}{formatValue(position.pnl_percentage, showValues)}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Active Orders */}
              {portfolio.orders.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-lg font-semibold mb-4 flex items-center">
                    <Activity className="mr-2 text-warning" size={18} />
                    Active Orders ({portfolio.orders.length})
                  </h4>
                  <div className="overflow-x-auto">
                    <table>
                      <thead>
                        <tr>
                          <th>Trading Pair</th>
                          <th>Side</th>
                          <th>Type</th>
                          <th>Amount</th>
                          <th>Price</th>
                          <th>Filled</th>
                          <th>Remaining</th>
                          <th>Status</th>
                          <th>Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolio.orders.map((order, index) => (
                          <tr key={order.order_id || index}>
                            <td>
                              <span className="font-medium text-light">{order.trading_pair}</span>
                            </td>
                            <td>
                              <span className={`uppercase font-medium ${
                                order.side === 'buy' ? 'text-primary' : 'text-danger'
                              }`}>
                                {order.side}
                              </span>
                            </td>
                            <td>
                              <span className="text-gray-300 uppercase text-xs">
                                {order.order_type}
                              </span>
                            </td>
                            <td>
                              <span className="text-light">
                                {formatToken(order.amount, showValues)}
                              </span>
                            </td>
                            <td>
                              <span className="text-light">
                                {order.price ? `$${formatValue(order.price, showValues)}` : 'Market'}
                              </span>
                            </td>
                            <td>
                              <span className="text-primary">
                                {formatToken(order.filled_amount, showValues)}
                              </span>
                            </td>
                            <td>
                              <span className="text-warning">
                                {formatToken(order.remaining_amount, showValues)}
                              </span>
                            </td>
                            <td>
                              <span className={`text-xs px-2 py-1 rounded uppercase ${
                                order.status === 'active' || order.status === 'open'
                                  ? 'bg-primary/20 text-primary'
                                  : order.status === 'cancelled'
                                  ? 'bg-danger/20 text-danger'
                                  : 'bg-gray-600 text-gray-300'
                              }`}>
                                {order.status}
                              </span>
                            </td>
                            <td>
                              <span className="text-gray-400 text-xs">
                                {order.created_at ? new Date(order.created_at).toLocaleString() : 'N/A'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Empty State */}
              {portfolio.has_credentials && portfolio.balances.length === 0 && portfolio.positions.length === 0 && portfolio.orders.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <p>No balances, positions, or orders found for this account</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}