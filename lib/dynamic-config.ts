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
const getDefaultEnvironments = async (): Promise<Record<string, ApiEnvironment>> => {
  // Check if we're on client or server side
  const isClientSide = typeof window !== 'undefined'

  let remoteUrl = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'
  let remoteUsername = 'admin'
  let remotePassword = 'admin'
  let singaporeUrl = 'http://15.235.212.36:8000'
  let singaporeUsername = 'admin'
  let singaporePassword = 'admin'

  if (isClientSide) {
    // Client-side: fetch from API endpoint
    try {
      const response = await fetch('/api/config')
      if (response.ok) {
        const config = await response.json()
        remoteUrl = config.remote.url
        remoteUsername = config.remote.username
        remotePassword = config.remote.password
        singaporeUrl = config.singapore.url
        singaporeUsername = config.singapore.username
        singaporePassword = config.singapore.password
      }
    } catch (error) {
      console.warn('Failed to fetch server config, using defaults:', error)
    }
  } else {
    // Server-side: use environment variables directly
    remoteUsername = process.env.HUMMINGBOT_API_USERNAME || 'admin'
    remotePassword = process.env.HUMMINGBOT_API_PASSWORD || 'admin'
    singaporeUrl = process.env.REMOTE_SERVER_2_URL || 'http://15.235.212.36:8000'
    singaporeUsername = process.env.REMOTE_SERVER_2_USERNAME || 'admin'
    singaporePassword = process.env.REMOTE_SERVER_2_PASSWORD || 'admin'
  }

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
    },
    singapore: {
      name: 'Singapore Server',
      url: singaporeUrl,
      username: singaporeUsername,
      password: singaporePassword,
      description: 'Singapore production server'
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
  private initialized = false

  constructor() {
    // Initialize with basic state, will be updated with proper env vars
    this.state = this.getBasicDefaultState()

    // Initialize asynchronously
    this.initialize()
  }

  private async initialize() {
    if (this.initialized) return

    try {
      // Get environments with proper credentials
      DEFAULT_ENVIRONMENTS = await getDefaultEnvironments()

      // Load from storage and sync
      this.state = this.loadFromStorage()
      await this.syncWithCurrentEnv()

      this.initialized = true
      this.notifyListeners()
    } catch (error) {
      console.error('Failed to initialize dynamic config:', error)
      // Continue with defaults
      this.initialized = true
    }
  }

  // Ensure initialization before operations
  private async ensureInitialized() {
    if (!this.initialized) {
      await this.initialize()
    }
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

  // Get basic default state (synchronous, with minimal data)
  private getBasicDefaultState(): DynamicConfigState {
    const basicEnvironments = {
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
        url: process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000',
        username: 'admin',
        password: 'admin',
        description: 'Remote production server'
      },
      singapore: {
        name: 'Singapore Server',
        url: 'http://15.235.212.36:8000',
        username: 'admin',
        password: 'admin',
        description: 'Singapore production server'
      }
    }

    return {
      currentEnvironment: 'local',
      environments: basicEnvironments,
      lastSwitched: Date.now()
    }
  }

  // Get default configuration state
  private getDefaultState(): DynamicConfigState {
    // Ensure DEFAULT_ENVIRONMENTS is initialized
    if (!DEFAULT_ENVIRONMENTS) {
      return this.getBasicDefaultState()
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

  // Get environments with proper initialization
  async getEnvironmentsAsync(): Promise<Record<string, ApiEnvironment>> {
    await this.ensureInitialized()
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
    const envUsername = process.env.HUMMINGBOT_API_USERNAME || 'admin'
    const envPassword = process.env.HUMMINGBOT_API_PASSWORD || 'admin'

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
  private async syncWithCurrentEnv(): Promise<void> {
    // Get fresh environment data
    const freshEnvironments = await getDefaultEnvironments()

    // Update state with fresh data
    this.state.environments = {
      ...this.state.environments,
      ...freshEnvironments
    }

    this.saveToStorage()
  }

  // Refresh environment credentials from current process.env (manual sync)
  async refreshFromEnv(): Promise<void> {
    await this.syncWithCurrentEnv()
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

    // Ensure initialization on mount to get proper credentials
    dynamicConfig.getEnvironmentsAsync().then(() => {
      setConfig(dynamicConfig.getState())
    })

    return unsubscribe
  }, [])

  return {
    config,
    currentEnvironment: dynamicConfig.getCurrentEnvironment(),
    environments: dynamicConfig.getEnvironments(),
    getEnvironmentsAsync: dynamicConfig.getEnvironmentsAsync.bind(dynamicConfig),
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