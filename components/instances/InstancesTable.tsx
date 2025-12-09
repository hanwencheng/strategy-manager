import { useState } from 'react'
import { Activity, Play, Square, TrendingUp, TrendingDown, Clock, Target, AlertCircle } from 'lucide-react'
import { BotStatus, EnhancedBotData } from '@/types/instances'
import EnhancedInstanceDetails from './EnhancedInstanceDetails'

interface InstancesTableProps {
  instances: BotStatus[]
  selectedInstance: string | null
  onInstanceSelect: (instanceName: string | null) => void
  onStopInstance: (botName: string) => void
  enhancedData: Map<string, EnhancedBotData>
  loadingDetails: Set<string>
}

const InstancesTable: React.FC<InstancesTableProps> = ({
  instances,
  selectedInstance,
  onInstanceSelect,
  onStopInstance,
  enhancedData,
  loadingDetails
}) => {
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
    return uptime
  }

  if (instances.length === 0) {
    return (
      <div className="card text-center py-12">
        <Activity size={48} className="mx-auto text-gray-400 mb-4" />
        <h3 className="text-xl font-semibold text-gray-300 mb-2">No Instances Running</h3>
        <p className="text-gray-400">Deploy some strategies to see them here</p>
      </div>
    )
  }

  return (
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
                  onClick={() => onInstanceSelect(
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
                            onStopInstance(instance.bot_name)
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
  )
}


export default InstancesTable