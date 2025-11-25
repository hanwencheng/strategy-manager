// Dynamic API Configuration Manager
'use client'

export interface ApiEnvironment {
  name: string
  url: string
  username: string
  password: string
  description: string
  isDefault?: boolean
}

export interface DynamicConfigState {
  currentEnvironment: string
  environments: Record<string, ApiEnvironment>
  lastSwitched: number
}


// Get default environments with centralized credentials
const getDefaultEnvironments = (): Record<string, ApiEnvironment> => {
  // Use NEXT_PUBLIC_ prefixed environment variables that are available on client-side
  const remoteUrl = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'
  const remoteUsername = process.env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME || 'admin'
  const remotePassword = process.env.NEXT_PUBLIC_HUMMINGBOT_API_PASSWORD || 'admin'

  return {
    local: {
      name: 'Local Development',
      url: 'http://localhost:8000',
      username: 'admin',
      password: 'admin',
      description: 'Local Hummingbot API server',
      isDefault: true
    },
    remote: {
      name: 'Remote Server',
      url: remoteUrl,
      username: remoteUsername,
      password: remotePassword,
      description: 'Remote production server'
    }
  }
}

// Default environments - will be populated when needed
let DEFAULT_ENVIRONMENTS: Record<string, ApiEnvironment>

// Local storage key
const STORAGE_KEY = 'hummingbot_dynamic_config'

class DynamicConfigManager {
  private state: DynamicConfigState
  private listeners: Set<(config: DynamicConfigState) => void> = new Set()

  constructor() {
    // Initialize default environments
    DEFAULT_ENVIRONMENTS = getDefaultEnvironments()
    this.state = this.loadFromStorage()

    // Always sync with current environment variables on startup
    this.syncWithCurrentEnv()
  }

  // Load configuration from localStorage
  private loadFromStorage(): DynamicConfigState {
    if (typeof window === 'undefined') {
      return this.getDefaultState()
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        // Merge with defaults to ensure all environments exist
        return {
          ...parsed,
          environments: { ...DEFAULT_ENVIRONMENTS, ...parsed.environments }
        }
      }
    } catch (error) {
      console.warn('Failed to load dynamic config from localStorage:', error)
    }

    return this.getDefaultState()
  }

  // Get default configuration state
  private getDefaultState(): DynamicConfigState {
    // Ensure DEFAULT_ENVIRONMENTS is initialized
    if (!DEFAULT_ENVIRONMENTS) {
      DEFAULT_ENVIRONMENTS = getDefaultEnvironments()
    }

    return {
      currentEnvironment: 'local',
      environments: DEFAULT_ENVIRONMENTS,
      lastSwitched: Date.now()
    }
  }

  // Save configuration to localStorage
  private saveToStorage() {
    if (typeof window === 'undefined') return

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state))
    } catch (error) {
      console.error('Failed to save dynamic config to localStorage:', error)
    }
  }

  // Notify listeners of config changes
  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.state))
  }

  // Get current state
  getState(): DynamicConfigState {
    return { ...this.state }
  }

  // Get current environment
  getCurrentEnvironment(): ApiEnvironment {
    return this.state.environments[this.state.currentEnvironment] || this.state.environments.local
  }

  // Get all environments
  getEnvironments(): Record<string, ApiEnvironment> {
    return { ...this.state.environments }
  }

  // Switch to a different environment
  switchEnvironment(environmentKey: string): boolean {
    if (this.state.environments[environmentKey]) {
      this.state.currentEnvironment = environmentKey
      this.state.lastSwitched = Date.now()
      this.saveToStorage()
      this.notifyListeners()
      return true
    }
    return false
  }

  // Add or update an environment
  setEnvironment(key: string, environment: Omit<ApiEnvironment, 'isDefault'>): void {
    this.state.environments[key] = {
      ...environment,
      isDefault: false
    }
    this.saveToStorage()
    this.notifyListeners()
  }

  // Remove an environment (except defaults)
  removeEnvironment(key: string): boolean {
    if (DEFAULT_ENVIRONMENTS[key]) {
      return false // Cannot remove default environments
    }

    delete this.state.environments[key]

    // Switch to local if we're removing the current environment
    if (this.state.currentEnvironment === key) {
      this.state.currentEnvironment = 'local'
    }

    this.saveToStorage()
    this.notifyListeners()
    return true
  }

  // Subscribe to configuration changes
  subscribe(listener: (config: DynamicConfigState) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  // Get current API configuration for use in API calls
  getApiConfig() {
    const env = this.getCurrentEnvironment()
    return {
      baseUrl: env.url,
      username: env.username,
      password: env.password,
      getAuthHeader: () => {
        const authStr = `${env.username}:${env.password}`
        // Use TextEncoder for UTF-8 encoding to match Python implementation
        const utf8Bytes = new TextEncoder().encode(authStr)
        const base64Encoded = btoa(String.fromCharCode(...utf8Bytes))
        return `Basic ${base64Encoded}`
      },
      getEndpoint: (path: string) => {
        const cleanPath = path.startsWith('/') ? path.slice(1) : path
        return `${env.url}/${cleanPath}`
      }
    }
  }

  // Test connection to current environment with enhanced debugging
  async testConnection(): Promise<{
    success: boolean
    error?: string
    responseTime?: number
    environment: string
    details?: {
      url?: string
      status?: number
      statusText?: string
      headers?: Record<string, string>
      networkError?: boolean
      timeout?: boolean
      authError?: boolean
      corsError?: boolean
    }
  }> {
    const startTime = Date.now()
    const config = this.getApiConfig()
    const env = this.getCurrentEnvironment()
    const testUrl = config.getEndpoint('accounts/')

    try {
      const response = await fetch(testUrl, {
        method: 'GET',
        headers: {
          'Authorization': config.getAuthHeader(),
          'Accept': 'application/json'
        },
        signal: AbortSignal.timeout(10000)
      })

      const responseTime = Date.now() - startTime

      const details = {
        url: testUrl,
        status: response.status,
        statusText: response.statusText,
        authError: response.status === 401 || response.status === 403,
        corsError: false
      }

      let error: string | undefined
      if (!response.ok) {
        if (response.status === 401) {
          error = 'Authentication failed - Invalid username or password'
        } else if (response.status === 403) {
          error = 'Access forbidden - Check permissions'
        } else if (response.status === 404) {
          error = 'API endpoint not found - Check URL path'
        } else if (response.status === 500) {
          error = 'Server error - Hummingbot API may be down'
        } else if (response.status >= 500) {
          error = `Server error: HTTP ${response.status}`
        } else {
          error = `HTTP ${response.status}: ${response.statusText}`
        }
      }

      return {
        success: response.ok,
        error,
        responseTime,
        environment: env.name,
        details
      }
    } catch (error) {
      const responseTime = Date.now() - startTime
      let errorMessage = 'Unknown error'
      let details = {
        url: testUrl,
        networkError: false,
        timeout: false,
        corsError: false,
        authError: false
      }

      if (error instanceof Error) {
        errorMessage = error.message

        // Enhanced error detection
        if (error.name === 'AbortError') {
          errorMessage = 'Request timed out - Server may be unreachable'
          details.timeout = true
        } else if (error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
          errorMessage = 'Network error - Check if server is running and accessible'
          details.networkError = true
        } else if (error.message.includes('CORS')) {
          errorMessage = 'CORS error - Check server configuration'
          details.corsError = true
        } else if (error.message.includes('ECONNREFUSED')) {
          errorMessage = 'Connection refused - Server is not running or port is blocked'
          details.networkError = true
        } else if (error.message.includes('ENOTFOUND')) {
          errorMessage = 'Host not found - Check URL hostname'
          details.networkError = true
        } else if (error.message.includes('ETIMEDOUT')) {
          errorMessage = 'Connection timed out - Check network connectivity'
          details.timeout = true
        }
      }

      return {
        success: false,
        error: errorMessage,
        responseTime,
        environment: env.name,
        details
      }
    }
  }

  // Generate .env.local content for current configuration
  generateEnvFile(): string {
    const env = this.getCurrentEnvironment()
    const timestamp = new Date().toISOString()

    return `# Generated by Strategy Manager Dynamic Config
# Generated at: ${timestamp}
# Current Environment: ${env.name}

# API Configuration
NEXT_PUBLIC_HUMMINGBOT_API_URL=${env.url}
HUMMINGBOT_API_USERNAME=${env.username}
HUMMINGBOT_API_PASSWORD=${env.password}

# Environment Description: ${env.description}
# Last switched: ${new Date(this.state.lastSwitched).toISOString()}
`
  }

  // Import configuration from environment variables (for initial setup)
  importFromEnv(): void {
    if (typeof window === 'undefined') return

    const envUrl = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL
    const envUsername = process.env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME || 'admin'
    const envPassword = process.env.NEXT_PUBLIC_HUMMINGBOT_API_PASSWORD || 'admin'

    if (envUrl && !envUrl.includes('localhost')) {
      const envKey = 'imported'

      this.setEnvironment(envKey, {
        name: 'Imported from Environment',
        url: envUrl,
        username: envUsername,
        password: envPassword,
        description: 'Imported from environment variables'
      })
      this.switchEnvironment(envKey)
    }
  }

  // Sync with current environment variables (called on startup)
  private syncWithCurrentEnv(): void {
    const currentRemoteUrl = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'
    const currentRemoteUsername = process.env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME || 'admin'
    const currentRemotePassword = process.env.NEXT_PUBLIC_HUMMINGBOT_API_PASSWORD || 'admin'

    // Always update remote environment with current env vars
    if (this.state.environments.remote) {
      this.state.environments.remote = {
        ...this.state.environments.remote,
        url: currentRemoteUrl,
        username: currentRemoteUsername,
        password: currentRemotePassword
      }
    }

    // Also ensure local environment has correct defaults
    if (this.state.environments.local) {
      this.state.environments.local = {
        ...this.state.environments.local,
        url: 'http://localhost:8000',
        username: 'admin',
        password: 'admin'
      }
    }

    this.saveToStorage()
  }

  // Refresh environment credentials from current process.env (manual sync)
  refreshFromEnv(): void {
    this.syncWithCurrentEnv()
    this.notifyListeners()
  }

  // Reset to default configuration
  reset(): void {
    this.state = this.getDefaultState()
    this.saveToStorage()
    this.notifyListeners()
  }
}

// Create singleton instance
export const dynamicConfig = new DynamicConfigManager()

// React hook for using dynamic configuration
export function useDynamicConfig() {
  const [config, setConfig] = React.useState<DynamicConfigState>(() => dynamicConfig.getState())

  React.useEffect(() => {
    const unsubscribe = dynamicConfig.subscribe(setConfig)
    return unsubscribe
  }, [])

  return {
    config,
    currentEnvironment: dynamicConfig.getCurrentEnvironment(),
    environments: dynamicConfig.getEnvironments(),
    switchEnvironment: dynamicConfig.switchEnvironment.bind(dynamicConfig),
    setEnvironment: dynamicConfig.setEnvironment.bind(dynamicConfig),
    removeEnvironment: dynamicConfig.removeEnvironment.bind(dynamicConfig),
    testConnection: dynamicConfig.testConnection.bind(dynamicConfig),
    generateEnvFile: dynamicConfig.generateEnvFile.bind(dynamicConfig),
    getApiConfig: dynamicConfig.getApiConfig.bind(dynamicConfig),
    refreshFromEnv: dynamicConfig.refreshFromEnv.bind(dynamicConfig),
    reset: dynamicConfig.reset.bind(dynamicConfig)
  }
}

// Add React import for the hook
import React from 'react'