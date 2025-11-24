'use client'

import { useState, useEffect } from 'react'
import { Users, TrendingUp, TrendingDown, DollarSign, Target, Activity, Wallet, RefreshCw, AlertCircle } from 'lucide-react'
import { API_CONFIG } from '@/lib/config'

interface HyperliquidPosition {
  coin: string
  entryPx: string
  leverage: {
    type: string
    value: number
  }
  liquidationPx?: string
  marginUsed: string
  positionValue: string
  returnOnEquity: string
  side: string
  szi: string
  unrealizedPnl: string
}

interface HyperliquidOrder {
  coin: string
  side: string
  limitPx: string
  sz: string
  oid: number
  timestamp: number
  origSz: string
  cloid?: string
}

interface AccountInfo {
  name: string
  address: string
  positions: HyperliquidPosition[]
  orders: HyperliquidOrder[]
  balances: Array<{
    coin: string
    hold: string
    total: string
  }>
  loading: boolean
  lastUpdated?: Date
  error?: string
}

// Rate limiter to handle Hyperliquid API limits
class RateLimiter {
  private requests: number[] = []
  private readonly maxRequests = 10 // Conservative limit
  private readonly timeWindow = 1000 // 1 second

  canMakeRequest(): boolean {
    const now = Date.now()
    this.requests = this.requests.filter(time => now - time < this.timeWindow)
    return this.requests.length < this.maxRequests
  }

  recordRequest(): void {
    this.requests.push(Date.now())
  }

  async waitIfNeeded(): Promise<void> {
    if (!this.canMakeRequest()) {
      const oldestRequest = Math.min(...this.requests)
      const waitTime = this.timeWindow - (Date.now() - oldestRequest) + 100 // Add buffer
      await new Promise(resolve => setTimeout(resolve, waitTime))
    }
    this.recordRequest()
  }
}

const rateLimiter = new RateLimiter()

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<AccountInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)

  useEffect(() => {
    loadAccountsAndData()

    if (autoRefresh) {
      const interval = setInterval(() => {
        loadAccountsAndData()
      }, 30000) // Refresh every 30 seconds to respect rate limits
      return () => clearInterval(interval)
    }
  }, [autoRefresh])

  const loadAccountsAndData = async () => {
    try {
      // Get all accounts from the strategy-manager API
      const accountsResponse = await fetch(API_CONFIG.getEndpoint('accounts/'), {
        headers: {
          'Authorization': API_CONFIG.getAuthHeader()
        }
      })

      if (!accountsResponse.ok) return

      const accountNames = await accountsResponse.json() as string[]

      // Get credentials for each account to extract addresses
      const accountsWithAddresses: { name: string; address: string }[] = []

      for (const accountName of accountNames) {
        try {
          await rateLimiter.waitIfNeeded()

          const credentialsResponse = await fetch(
            API_CONFIG.getEndpoint(`accounts/${accountName}/credentials/hyperliquid_perpetual`),
            {
              headers: {
                'Authorization': API_CONFIG.getAuthHeader()
              }
            }
          )

          if (credentialsResponse.ok) {
            const credentials = await credentialsResponse.json()
            // The API key in Hyperliquid is the wallet address
            const address = credentials.hyperliquid_api_key || credentials.api_key || credentials.wallet_address
            if (address) {
              accountsWithAddresses.push({ name: accountName, address })
            }
          }
        } catch (error) {
          console.error(`Failed to get credentials for ${accountName}:`, error)
        }
      }

      // Initialize accounts state
      const initialAccounts: AccountInfo[] = accountsWithAddresses.map(({ name, address }) => ({
        name,
        address,
        positions: [],
        orders: [],
        balances: [],
        loading: true
      }))

      setAccounts(initialAccounts)
      setLoading(false)

      // Load Hyperliquid data for each account sequentially to respect rate limits
      for (const account of initialAccounts) {
        await loadHyperliquidData(account.address, account.name)
      }

    } catch (error) {
      console.error('Failed to load accounts:', error)
      setLoading(false)
    }
  }

  const loadHyperliquidData = async (address: string, accountName: string) => {
    try {
      // Update loading state
      setAccounts(prev => prev.map(acc =>
        acc.name === accountName
          ? { ...acc, loading: true, error: undefined }
          : acc
      ))

      // Make rate-limited requests to Hyperliquid API
      await rateLimiter.waitIfNeeded()
      const [positionsRes, ordersRes, balancesRes] = await Promise.allSettled([
        fetch('https://api.hyperliquid.xyz/info', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'clearinghouseState',
            user: address
          })
        }),
        fetch('https://api.hyperliquid.xyz/info', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'openOrders',
            user: address
          })
        }),
        fetch('https://api.hyperliquid.xyz/info', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'spotClearinghouseState',
            user: address
          })
        })
      ])

      let positions: HyperliquidPosition[] = []
      let orders: HyperliquidOrder[] = []
      let balances: Array<{ coin: string; hold: string; total: string }> = []

      // Process positions
      if (positionsRes.status === 'fulfilled' && positionsRes.value.ok) {
        const positionsData = await positionsRes.value.json()
        if (positionsData.assetPositions) {
          positions = positionsData.assetPositions.filter((pos: any) =>
            parseFloat(pos.position.szi) !== 0
          ).map((pos: any) => ({
            coin: pos.position.coin,
            entryPx: pos.position.entryPx,
            leverage: pos.position.leverage,
            liquidationPx: pos.position.liquidationPx,
            marginUsed: pos.position.marginUsed,
            positionValue: pos.position.positionValue,
            returnOnEquity: pos.position.returnOnEquity,
            side: parseFloat(pos.position.szi) > 0 ? 'LONG' : 'SHORT',
            szi: pos.position.szi,
            unrealizedPnl: pos.position.unrealizedPnl
          }))
        }
      }

      // Process orders
      if (ordersRes.status === 'fulfilled' && ordersRes.value.ok) {
        const ordersData = await ordersRes.value.json()
        if (Array.isArray(ordersData)) {
          orders = ordersData.map((order: any) => ({
            coin: order.coin,
            side: order.side,
            limitPx: order.limitPx,
            sz: order.sz,
            oid: order.oid,
            timestamp: order.timestamp,
            origSz: order.origSz,
            cloid: order.cloid
          }))
        }
      }

      // Process balances (spot balances)
      if (balancesRes.status === 'fulfilled' && balancesRes.value.ok) {
        const balancesData = await balancesRes.value.json()
        if (balancesData.balances) {
          balances = balancesData.balances.map((balance: any) => ({
            coin: balance.coin,
            hold: balance.hold,
            total: balance.total
          }))
        }
      }

      // Update account data
      setAccounts(prev => prev.map(acc =>
        acc.name === accountName
          ? {
              ...acc,
              positions,
              orders,
              balances,
              loading: false,
              lastUpdated: new Date(),
              error: undefined
            }
          : acc
      ))

    } catch (error) {
      console.error(`Failed to load Hyperliquid data for ${accountName}:`, error)
      setAccounts(prev => prev.map(acc =>
        acc.name === accountName
          ? {
              ...acc,
              loading: false,
              error: error instanceof Error ? error.message : 'Failed to load data'
            }
          : acc
      ))
    }
  }

  const formatNumber = (value: string | number, decimals = 4) => {
    const num = typeof value === 'string' ? parseFloat(value) : value
    if (isNaN(num)) return '0'
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals
    }).format(num)
  }

  const formatCurrency = (value: string | number) => {
    const num = typeof value === 'string' ? parseFloat(value) : value
    if (isNaN(num)) return '$0.00'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(num)
  }

  const getTotalPnL = () => {
    return accounts.reduce((total, account) => {
      return total + account.positions.reduce((pnl, position) => {
        return pnl + parseFloat(position.unrealizedPnl || '0')
      }, 0)
    }, 0)
  }

  const getTotalPositions = () => {
    return accounts.reduce((total, account) => total + account.positions.length, 0)
  }

  const getTotalOrders = () => {
    return accounts.reduce((total, account) => total + account.orders.length, 0)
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
          <h1 className="text-3xl font-bold text-light">Account Information</h1>
          <p className="text-gray-400 mt-2">Real-time positions and orders from Hyperliquid</p>
        </div>
        <div className="flex space-x-4">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`btn-secondary flex items-center space-x-2 ${autoRefresh ? 'bg-primary/20' : ''}`}
          >
            <RefreshCw size={18} className={autoRefresh ? 'animate-spin' : ''} />
            <span>Auto Refresh: {autoRefresh ? 'ON' : 'OFF'}</span>
          </button>
          <button
            onClick={loadAccountsAndData}
            className="btn-primary flex items-center space-x-2"
          >
            <Activity size={18} />
            <span>Refresh Now</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Accounts</p>
              <p className="text-2xl font-bold text-light">{accounts.length}</p>
            </div>
            <Users className="text-secondary" size={24} />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Unrealized PnL</p>
              <p className={`text-2xl font-bold ${getTotalPnL() >= 0 ? 'text-primary' : 'text-danger'}`}>
                {formatCurrency(getTotalPnL())}
              </p>
            </div>
            {getTotalPnL() >= 0 ? (
              <TrendingUp className="text-primary" size={24} />
            ) : (
              <TrendingDown className="text-danger" size={24} />
            )}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Open Positions</p>
              <p className="text-2xl font-bold text-light">{getTotalPositions()}</p>
            </div>
            <Target className="text-accent" size={24} />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Active Orders</p>
              <p className="text-2xl font-bold text-light">{getTotalOrders()}</p>
            </div>
            <Activity className="text-warning" size={24} />
          </div>
        </div>
      </div>

      {/* Accounts List */}
      {accounts.length === 0 ? (
        <div className="card text-center py-12">
          <Wallet size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-300 mb-2">No Accounts Found</h3>
          <p className="text-gray-400">No accounts with Hyperliquid credentials found</p>
        </div>
      ) : (
        <div className="space-y-6">
          {accounts.map((account) => (
            <div key={account.name} className="card">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-light">{account.name}</h2>
                  <p className="text-sm text-gray-400 font-mono">{account.address}</p>
                  {account.lastUpdated && (
                    <p className="text-xs text-gray-500 mt-1">
                      Last updated: {account.lastUpdated.toLocaleTimeString()}
                    </p>
                  )}
                </div>
                {account.loading && <div className="spinner w-6 h-6"></div>}
                {account.error && (
                  <div className="flex items-center text-danger text-sm">
                    <AlertCircle size={16} className="mr-1" />
                    {account.error}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Positions */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center text-light">
                    <Target className="mr-2 text-secondary" size={18} />
                    Positions ({account.positions.length})
                  </h3>

                  {account.positions.length === 0 ? (
                    <p className="text-gray-400 text-sm">No open positions</p>
                  ) : (
                    <div className="space-y-3">
                      {account.positions.map((position, index) => (
                        <div key={index} className="bg-dark-300 rounded-lg p-4">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-medium text-light">{position.coin}</span>
                            <span className={`text-xs px-2 py-1 rounded ${
                              position.side === 'LONG' ? 'bg-primary/20 text-primary' : 'bg-danger/20 text-danger'
                            }`}>
                              {position.side}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <p className="text-gray-400">Size</p>
                              <p className="text-light">{formatNumber(position.szi)}</p>
                            </div>
                            <div>
                              <p className="text-gray-400">Entry Price</p>
                              <p className="text-light">{formatCurrency(position.entryPx)}</p>
                            </div>
                            <div>
                              <p className="text-gray-400">Value</p>
                              <p className="text-light">{formatCurrency(position.positionValue)}</p>
                            </div>
                            <div>
                              <p className="text-gray-400">Unrealized PnL</p>
                              <p className={parseFloat(position.unrealizedPnl) >= 0 ? 'text-primary' : 'text-danger'}>
                                {formatCurrency(position.unrealizedPnl)}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 flex justify-between text-xs text-gray-400">
                            <span>Leverage: {position.leverage.value}x</span>
                            <span>ROE: {formatNumber(position.returnOnEquity, 2)}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Orders */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center text-light">
                    <Activity className="mr-2 text-warning" size={18} />
                    Active Orders ({account.orders.length})
                  </h3>

                  {account.orders.length === 0 ? (
                    <p className="text-gray-400 text-sm">No active orders</p>
                  ) : (
                    <div className="space-y-3">
                      {account.orders.map((order, index) => (
                        <div key={index} className="bg-dark-300 rounded-lg p-4">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-medium text-light">{order.coin}</span>
                            <span className={`text-xs px-2 py-1 rounded ${
                              order.side === 'B' ? 'bg-primary/20 text-primary' : 'bg-danger/20 text-danger'
                            }`}>
                              {order.side === 'B' ? 'BUY' : 'SELL'}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <p className="text-gray-400">Size</p>
                              <p className="text-light">{formatNumber(order.sz)}</p>
                            </div>
                            <div>
                              <p className="text-gray-400">Price</p>
                              <p className="text-light">{formatCurrency(order.limitPx)}</p>
                            </div>
                            <div>
                              <p className="text-gray-400">Total Value</p>
                              <p className="text-light">
                                {formatCurrency(parseFloat(order.sz) * parseFloat(order.limitPx))}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-400">Order ID</p>
                              <p className="text-light font-mono text-xs">{order.oid}</p>
                            </div>
                          </div>

                          <div className="mt-3 text-xs text-gray-400">
                            Created: {new Date(order.timestamp).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}