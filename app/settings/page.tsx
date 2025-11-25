'use client'

import { useState } from 'react'
import { useDynamicConfig } from '@/lib/dynamic-config'
import {
  Server,
  Settings,
  Download,
  Plus,
  Trash2,
  Globe,
  Home,
  Check,
  X,
  AlertTriangle,
  Clock,
  Wifi,
  WifiOff,
  RefreshCw,
  Eye,
  EyeOff
} from 'lucide-react'

interface ConnectionTest {
  success: boolean
  error?: string
  responseTime?: number
  environment: string
  timestamp?: number
  details?: {
    status?: number
    statusText?: string
    url?: string
    headers?: Record<string, string>
    networkError?: boolean
    timeout?: boolean
  }
}

export default function SettingsPage() {
  const {
    config,
    currentEnvironment,
    environments,
    switchEnvironment,
    setEnvironment,
    removeEnvironment,
    testConnection,
    generateEnvFile,
    refreshFromEnv,
    reset
  } = useDynamicConfig()

  const [showAddForm, setShowAddForm] = useState(false)
  const [testing, setTesting] = useState<string | null>(null)
  const [testResults, setTestResults] = useState<Record<string, ConnectionTest>>({})
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({})

  // Form state for adding new environment
  const [newEnv, setNewEnv] = useState({
    name: '',
    url: '',
    username: 'admin',
    password: 'admin',
    description: ''
  })

  const handleSwitchEnvironment = async (envKey: string) => {
    const success = switchEnvironment(envKey)
    if (success) {
      // Clear test results when switching
      setTestResults({})
    }
  }

  const handleTestConnection = async (envKey: string) => {
    setTesting(envKey)
    try {
      // Temporarily switch to test the environment
      const originalEnv = config.currentEnvironment
      switchEnvironment(envKey)

      const startTime = Date.now()
      const result = await testConnection()

      // Enhanced error details
      const enhancedResult: ConnectionTest = {
        ...result,
        timestamp: Date.now(),
        details: {
          url: environments[envKey]?.url,
          networkError: result.error?.includes('fetch') || result.error?.includes('network'),
          timeout: result.error?.includes('timeout') || result.error?.includes('AbortError'),
        }
      }

      // Try to parse HTTP errors for more details
      if (!result.success && result.error) {
        const httpMatch = result.error.match(/HTTP (\d+):\s*(.+)/)
        if (httpMatch) {
          enhancedResult.details!.status = parseInt(httpMatch[1])
          enhancedResult.details!.statusText = httpMatch[2]
        }
      }

      setTestResults(prev => ({ ...prev, [envKey]: enhancedResult }))

      // Switch back to original environment if it was different
      if (originalEnv !== envKey) {
        switchEnvironment(originalEnv)
      }
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        [envKey]: {
          success: false,
          error: 'Test failed: ' + (error instanceof Error ? error.message : 'Unknown error'),
          environment: environments[envKey]?.name || 'Unknown',
          timestamp: Date.now(),
          details: {
            url: environments[envKey]?.url,
            networkError: true
          }
        }
      }))
    } finally {
      setTesting(null)
    }
  }

  const handleAddEnvironment = () => {
    if (newEnv.name && newEnv.url) {
      const key = newEnv.name.toLowerCase().replace(/\s+/g, '_')
      setEnvironment(key, newEnv)

      // Reset form with default credentials
      setNewEnv({
        name: '',
        url: '',
        username: 'admin',
        password: 'admin',
        description: ''
      })
      setShowAddForm(false)
    }
  }

  const handleDownloadEnv = () => {
    const content = generateEnvFile()
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '.env.local'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const togglePasswordVisibility = (envKey: string) => {
    setShowPasswords(prev => ({ ...prev, [envKey]: !prev[envKey] }))
  }

  const getEnvironmentIcon = (envKey: string) => {
    if (environments[envKey]?.url.includes('localhost')) {
      return <Home size={20} className="text-secondary" />
    }
    return <Globe size={20} className="text-primary" />
  }

  const getTestResultIcon = (envKey: string) => {
    const result = testResults[envKey]
    if (!result) return null

    return result.success ? (
      <Check size={16} className="text-primary" />
    ) : (
      <X size={16} className="text-danger" />
    )
  }

  const formatError = (result: ConnectionTest) => {
    if (!result.error) return 'Unknown error'

    const details = []

    if (result.details?.status) {
      details.push(`HTTP ${result.details.status}: ${result.details.statusText}`)
    }

    if (result.details?.networkError) {
      details.push('Network connection failed')
    }

    if (result.details?.timeout) {
      details.push('Request timed out')
    }

    if (result.details?.url) {
      details.push(`URL: ${result.details.url}`)
    }

    return details.length > 0 ? details.join(' • ') : result.error
  }

  return (
    <div className="min-h-screen bg-dark-100 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-light mb-2">API Environment Settings</h1>
          <p className="text-gray-400">
            Manage your Hummingbot API server connections and switch between different environments
          </p>
        </div>

        {/* Current Environment Status */}
        <div className="bg-dark-200 rounded-lg border border-dark-400 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-light">Current Environment</h2>
            <div className="flex items-center space-x-2">
              {getEnvironmentIcon(config.currentEnvironment)}
              <span className="text-lg font-medium text-primary">{currentEnvironment.name}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="p-3 bg-dark-300 rounded">
              <span className="text-gray-400 block mb-1">URL</span>
              <span className="text-light font-mono">{currentEnvironment.url}</span>
            </div>
            <div className="p-3 bg-dark-300 rounded">
              <span className="text-gray-400 block mb-1">Username</span>
              <span className="text-light">{currentEnvironment.username}</span>
            </div>
            <div className="p-3 bg-dark-300 rounded">
              <span className="text-gray-400 block mb-1">Description</span>
              <span className="text-light">{currentEnvironment.description}</span>
            </div>
            <div className="p-3 bg-dark-300 rounded">
              <span className="text-gray-400 block mb-1">Actions</span>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleTestConnection(config.currentEnvironment)}
                  disabled={testing === config.currentEnvironment}
                  className="px-3 py-1 bg-secondary text-white rounded hover:bg-secondary/80 disabled:opacity-50 text-xs"
                >
                  {testing === config.currentEnvironment ? <RefreshCw className="animate-spin" size={12} /> : 'Test'}
                </button>
                <button
                  onClick={handleDownloadEnv}
                  className="px-3 py-1 bg-accent text-white rounded hover:bg-accent/80 text-xs"
                  title="Download .env.local"
                >
                  <Download size={12} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Environments List */}
        <div className="bg-dark-200 rounded-lg border border-dark-400 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-light">Available Environments</h2>
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-primary text-white rounded hover:bg-primary/80"
            >
              <Plus size={16} />
              <span>Add Environment</span>
            </button>
          </div>

          <div className="space-y-4">
            {Object.entries(environments).map(([key, env]) => (
              <div
                key={key}
                className={`p-4 rounded-lg border transition-colors ${
                  config.currentEnvironment === key
                    ? 'border-primary bg-primary/10'
                    : 'border-dark-400 bg-dark-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      {getEnvironmentIcon(key)}
                      <h3 className="text-lg font-medium text-light">{env.name}</h3>
                      {config.currentEnvironment === key && (
                        <span className="px-2 py-1 bg-primary/20 text-primary text-xs rounded font-medium">
                          ACTIVE
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-gray-400 mb-4">{env.description}</p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400 block mb-1">URL</span>
                        <span className="text-light font-mono text-xs break-all">{env.url}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-1">Username</span>
                        <span className="text-light">{env.username}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-1">Password</span>
                        <div className="flex items-center space-x-2">
                          <span className="text-light font-mono text-xs">
                            {showPasswords[key] ? env.password : '•'.repeat(env.password.length)}
                          </span>
                          <button
                            onClick={() => togglePasswordVisibility(key)}
                            className="text-gray-400 hover:text-light"
                          >
                            {showPasswords[key] ? <EyeOff size={12} /> : <Eye size={12} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Test Result */}
                    {testResults[key] && (
                      <div className={`mt-4 p-3 rounded text-sm ${
                        testResults[key].success
                          ? 'bg-primary/20 text-primary border border-primary/30'
                          : 'bg-danger/20 text-danger border border-danger/30'
                      }`}>
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-2">
                            {getTestResultIcon(key)}
                            <span className="font-medium">
                              {testResults[key].success ? 'Connection Successful' : 'Connection Failed'}
                            </span>
                            {testResults[key].responseTime && (
                              <span className="text-xs opacity-75">
                                ({testResults[key].responseTime}ms)
                              </span>
                            )}
                          </div>
                          {testResults[key].timestamp && (
                            <div className="flex items-center space-x-1 text-xs opacity-75">
                              <Clock size={10} />
                              <span>{new Date(testResults[key].timestamp!).toLocaleTimeString()}</span>
                            </div>
                          )}
                        </div>

                        {!testResults[key].success && (
                          <div className="mt-2 space-y-1">
                            <div className="text-xs font-medium">Error Details:</div>
                            <div className="text-xs opacity-90">{formatError(testResults[key])}</div>

                            {/* Debug Information */}
                            <details className="mt-2">
                              <summary className="text-xs cursor-pointer opacity-75 hover:opacity-100">
                                Show Debug Info
                              </summary>
                              <div className="mt-2 p-2 bg-black/20 rounded text-xs font-mono">
                                <div>URL: {testResults[key].details?.url}</div>
                                <div>Network Error: {testResults[key].details?.networkError ? 'Yes' : 'No'}</div>
                                <div>Timeout: {testResults[key].details?.timeout ? 'Yes' : 'No'}</div>
                                {testResults[key].details?.status && (
                                  <div>HTTP Status: {testResults[key].details?.status}</div>
                                )}
                                <div>Raw Error: {testResults[key].error}</div>
                                <div>Timestamp: {new Date(testResults[key].timestamp!).toISOString()}</div>
                              </div>
                            </details>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col space-y-2 ml-4">
                    {config.currentEnvironment !== key && (
                      <button
                        onClick={() => handleSwitchEnvironment(key)}
                        className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/80 transition-colors"
                      >
                        Switch
                      </button>
                    )}

                    <button
                      onClick={() => handleTestConnection(key)}
                      disabled={testing === key}
                      className="px-4 py-2 bg-secondary text-white rounded hover:bg-secondary/80 transition-colors disabled:opacity-50 flex items-center justify-center"
                    >
                      {testing === key ? (
                        <RefreshCw size={16} className="animate-spin" />
                      ) : (
                        'Test'
                      )}
                    </button>

                    {!env.isDefault && (
                      <button
                        onClick={() => removeEnvironment(key)}
                        className="px-4 py-2 bg-danger/20 text-danger rounded hover:bg-danger/30 transition-colors flex items-center justify-center"
                        title="Remove custom environment"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add New Environment Form */}
        {showAddForm && (
          <div className="bg-dark-200 rounded-lg border border-dark-400 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-light">Add New Environment</h2>
              <button
                onClick={() => setShowAddForm(false)}
                className="text-gray-400 hover:text-light"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-light mb-2">Environment Name</label>
                <input
                  type="text"
                  placeholder="e.g., Staging Server"
                  value={newEnv.name}
                  onChange={(e) => setNewEnv(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 bg-dark-300 border border-dark-400 rounded text-light"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-light mb-2">API URL</label>
                <input
                  type="url"
                  placeholder="e.g., http://192.168.1.100:8000"
                  value={newEnv.url}
                  onChange={(e) => setNewEnv(prev => ({ ...prev, url: e.target.value }))}
                  className="w-full px-3 py-2 bg-dark-300 border border-dark-400 rounded text-light"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-light mb-2">Username</label>
                <input
                  type="text"
                  value={newEnv.username}
                  onChange={(e) => setNewEnv(prev => ({ ...prev, username: e.target.value }))}
                  className="w-full px-3 py-2 bg-dark-300 border border-dark-400 rounded text-light"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-light mb-2">Password</label>
                <input
                  type="password"
                  value={newEnv.password}
                  onChange={(e) => setNewEnv(prev => ({ ...prev, password: e.target.value }))}
                  className="w-full px-3 py-2 bg-dark-300 border border-dark-400 rounded text-light"
                />
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-light mb-2">Description (Optional)</label>
              <input
                type="text"
                placeholder="e.g., Staging environment for testing"
                value={newEnv.description}
                onChange={(e) => setNewEnv(prev => ({ ...prev, description: e.target.value }))}
                className="w-full px-3 py-2 bg-dark-300 border border-dark-400 rounded text-light"
              />
            </div>

            <div className="flex space-x-3">
              <button
                onClick={handleAddEnvironment}
                disabled={!newEnv.name || !newEnv.url}
                className="px-6 py-2 bg-primary text-white rounded hover:bg-primary/80 transition-colors disabled:opacity-50"
              >
                Add Environment
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="px-6 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Additional Actions */}
        <div className="bg-dark-200 rounded-lg border border-dark-400 p-6">
          <h2 className="text-xl font-semibold text-light mb-4">Additional Actions</h2>
          <div className="flex space-x-3">
            <button
              onClick={refreshFromEnv}
              className="px-4 py-2 bg-secondary text-white rounded hover:bg-secondary/80 transition-colors"
              title="Refresh credentials from .env.local file"
            >
              Sync from .env.local
            </button>
            <button
              onClick={reset}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
            >
              Reset to Defaults
            </button>
          </div>
          <p className="text-sm text-gray-400 mt-2">
            Credentials auto-sync from .env.local on app startup. Use "Sync from .env.local" to manually refresh without restarting.
          </p>
        </div>
      </div>
    </div>
  )
}