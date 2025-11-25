'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Globe, Home, Wifi, WifiOff, Settings } from 'lucide-react'
import { useDynamicConfig } from '@/lib/dynamic-config'

export default function EnvironmentStatus() {
  const { currentEnvironment, testConnection } = useDynamicConfig()
  const [connectionStatus, setConnectionStatus] = useState<{
    status: 'checking' | 'connected' | 'error'
    lastChecked?: Date
    responseTime?: number
  }>({ status: 'checking' })

  const checkConnection = async () => {
    try {
      const result = await testConnection()
      setConnectionStatus({
        status: result.success ? 'connected' : 'error',
        lastChecked: new Date(),
        responseTime: result.responseTime
      })
    } catch (error) {
      setConnectionStatus({
        status: 'error',
        lastChecked: new Date()
      })
    }
  }

  useEffect(() => {
    checkConnection()
    // Check connection every 60 seconds
    const interval = setInterval(checkConnection, 60000)
    return () => clearInterval(interval)
  }, [currentEnvironment])

  const getIcon = () => {
    if (currentEnvironment.url.includes('localhost')) {
      return <Home size={16} className="text-secondary" />
    }
    return <Globe size={16} className="text-primary" />
  }

  const getStatusIcon = () => {
    switch (connectionStatus.status) {
      case 'connected':
        return <Wifi size={14} className="text-primary" />
      case 'checking':
        return <Wifi size={14} className="text-secondary animate-pulse" />
      case 'error':
        return <WifiOff size={14} className="text-danger" />
    }
  }

  const getStatusColor = () => {
    switch (connectionStatus.status) {
      case 'connected':
        return 'text-primary'
      case 'checking':
        return 'text-secondary'
      case 'error':
        return 'text-danger'
    }
  }

  return (
    <Link
      href="/settings"
      className="block p-3 bg-dark-300 rounded-lg border border-dark-400 hover:bg-dark-400 transition-colors"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          {getIcon()}
          <span className="text-sm font-medium text-light truncate">
            {currentEnvironment.name}
          </span>
        </div>
        <Settings size={14} className="text-gray-400" />
      </div>

      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center space-x-1">
          {getStatusIcon()}
          <span className={getStatusColor()}>
            {connectionStatus.status === 'connected' && connectionStatus.responseTime
              ? `${connectionStatus.responseTime}ms`
              : connectionStatus.status === 'checking'
              ? 'Checking...'
              : 'Error'
            }
          </span>
        </div>
        <span className="text-gray-500 truncate max-w-20">
          {currentEnvironment.url.replace('http://', '').replace('https://', '')}
        </span>
      </div>
    </Link>
  )
}