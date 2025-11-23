'use client'

import { useState, useEffect } from 'react'
import { Activity, Play, Square, MoreHorizontal, TrendingUp, TrendingDown, Clock, DollarSign, Target, AlertCircle } from 'lucide-react'
import { BotInstance } from '@/types'
import { API_CONFIG } from '@/lib/config'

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
}

export default function InstancesPage() {
  const [instances, setInstances] = useState<BotStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedInstance, setSelectedInstance] = useState<string | null>(null)

  useEffect(() => {
    loadInstances()
    const interval = setInterval(loadInstances, 10000) // Refresh every 10 seconds
    return () => clearInterval(interval)
  }, [])

  const loadInstances = async () => {
    try {
      const response = await fetch(API_CONFIG.getEndpoint('bot-orchestration/status'), {
        headers: {
          'Authorization': API_CONFIG.getAuthHeader()
        }
      })

      if (response.ok) {
        const data = await response.json()
        setInstances(Object.entries(data.data || {}).map(([name, status]: [string, any]) => ({
          bot_name: name,
          status: status.status || 'unknown',
          mqtt_connected: status.mqtt_connected || false,
          last_update: status.last_update || 0,
          active_orders: status.active_orders || 0,
          pnl: status.pnl || 0,
          total_volume: status.total_volume || 0,
          start_time: status.start_time || '',
          uptime: status.uptime || '0s'
        })))
      }
    } catch (error) {
      console.error('Failed to load instances:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStopInstance = async (botName: string) => {
    try {
      const response = await fetch(API_CONFIG.getEndpoint('bot-orchestration/stop-bot'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': API_CONFIG.getAuthHeader()
        },
        body: JSON.stringify({
          bot_name: botName,
          skip_order_cancellation: false,
          async_backend: true
        })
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
                  <tr key={instance.bot_name}>
                    <td>
                      <div className="font-medium text-light">{instance.bot_name}</div>
                      <div className="text-sm text-gray-400">
                        {instance.start_time ? new Date(instance.start_time).toLocaleString() : 'N/A'}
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
                            onClick={() => handleStopInstance(instance.bot_name)}
                            className="p-2 text-danger hover:bg-danger/10 rounded transition-colors"
                            title="Stop Instance"
                          >
                            <Square size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedInstance(
                            selectedInstance === instance.bot_name ? null : instance.bot_name
                          )}
                          className="p-2 text-gray-400 hover:text-light hover:bg-dark-400 rounded transition-colors"
                          title="More Options"
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Performance Chart Placeholder */}
      {instances.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <TrendingUp className="mr-2 text-primary" size={20} />
            Performance Overview
          </h2>
          <div className="h-64 bg-dark-300 rounded-lg flex items-center justify-center">
            <p className="text-gray-400">Performance charts coming soon...</p>
          </div>
        </div>
      )}
    </div>
  )
}