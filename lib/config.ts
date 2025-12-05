// API Configuration
// Multi-endpoint support for Hummingbot API

type EnvironmentType = 'local' | 'remote' | 'singapore'

interface EnvironmentCredentials {
  username: string
  password: string
}

interface EnvironmentConfig {
  baseUrl: string
  credentials: EnvironmentCredentials
  description: string
}

// Dynamic configuration support
let dynamicConfigInstance: any = null

const getDynamicConfig = () => {
  if (typeof window !== 'undefined' && !dynamicConfigInstance) {
    try {
      const { dynamicConfig } = require('./dynamic-config')
      dynamicConfigInstance = dynamicConfig
    } catch (error) {
      // Dynamic config not available, use static config
    }
  }
  return dynamicConfigInstance
}

// Utility function to generate auth header
const generateAuthHeader = (username: string, password: string): string => {
  const authStr = `${username}:${password}`
  const utf8Bytes = new TextEncoder().encode(authStr)
  const base64Encoded = btoa(String.fromCharCode(...utf8Bytes))
  return `Basic ${base64Encoded}`
}

// Get environment-specific configuration
const getEnvironmentConfig = (envType: EnvironmentType): EnvironmentConfig => {
  const configs = {
    local: {
      baseUrl: 'http://localhost:8000',
      credentials: {
        username: 'admin',
        password: 'admin'
      },
      description: 'Local development server'
    },
    remote: {
      baseUrl: process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000',
      credentials: {
        username: process.env.HUMMINGBOT_API_USERNAME || 'admin',
        password: process.env.HUMMINGBOT_API_PASSWORD || 'admin'
      },
      description: 'Remote production server'
    },
    singapore: {
      baseUrl: process.env.REMOTE_SERVER_2_URL || 'http://15.235.212.36:8000',
      credentials: {
        username: process.env.REMOTE_SERVER_2_USERNAME || 'admin',
        password: process.env.REMOTE_SERVER_2_PASSWORD || 'admin'
      },
      description: 'Singapore production server'
    }
  }

  return configs[envType]
}

export const API_CONFIG = {
  // Get authorization header for specific environment or current dynamic config
  getAuthHeader: (envType?: EnvironmentType) => {
    const dynamicConfig = getDynamicConfig()
    if (dynamicConfig && !envType) {
      return dynamicConfig.getApiConfig().getAuthHeader()
    }

    // Use specific environment or fall back to remote
    const targetEnv = envType || 'remote'
    const config = getEnvironmentConfig(targetEnv)
    return generateAuthHeader(config.credentials.username, config.credentials.password)
  },

  // Get full endpoint URL for specific environment or current dynamic config
  getEndpoint: (path: string, envType?: EnvironmentType) => {
    const dynamicConfig = getDynamicConfig()
    if (dynamicConfig && !envType) {
      return dynamicConfig.getApiConfig().getEndpoint(path)
    }

    // Use specific environment or fall back to remote
    const targetEnv = envType || 'remote'
    const config = getEnvironmentConfig(targetEnv)
    const cleanPath = path.startsWith('/') ? path.slice(1) : path
    return `${config.baseUrl}/${cleanPath}`
  },

  // Get configuration for specific environment
  getConfig: (envType: EnvironmentType = 'remote') => {
    return getEnvironmentConfig(envType)
  },

  // Get current active configuration
  getCurrentConfig: () => {
    const dynamicConfig = getDynamicConfig()
    if (dynamicConfig) {
      const current = dynamicConfig.getCurrentEnvironment()
      return {
        source: 'dynamic',
        name: current.name,
        url: current.url,
        username: current.username,
        isDynamic: true
      }
    }

    // Determine current environment based on URL
    const currentUrl = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'
    let envType: EnvironmentType = 'remote'

    if (currentUrl.includes('localhost') || currentUrl.includes('127.0.0.1')) {
      envType = 'local'
    } else if (currentUrl.includes('15.235.212.36')) {
      envType = 'singapore'
    }

    const config = getEnvironmentConfig(envType)
    return {
      source: 'static',
      name: config.description,
      url: config.baseUrl,
      username: config.credentials.username,
      isDynamic: false,
      environment: envType
    }
  },

  // Legacy properties for backward compatibility
  get baseUrl() {
    return this.getCurrentConfig().url
  },

  get username() {
    return this.getCurrentConfig().username
  },

  get password() {
    const config = this.getCurrentConfig()
    if (config.isDynamic) {
      const dynamicConfig = getDynamicConfig()
      return dynamicConfig?.getCurrentEnvironment()?.password || 'admin'
    }
    const envType = (config as any).environment || 'remote'
    return getEnvironmentConfig(envType).credentials.password
  }
}

// Environment-specific configurations (simplified for backward compatibility)
export const ENV_CONFIGS = {
  local: getEnvironmentConfig('local'),
  remote: getEnvironmentConfig('remote'),
  singapore: getEnvironmentConfig('singapore')
}

// Get all available environments
export const getAllEnvironments = (): Record<EnvironmentType, EnvironmentConfig> => {
  return {
    local: getEnvironmentConfig('local'),
    remote: getEnvironmentConfig('remote'),
    singapore: getEnvironmentConfig('singapore')
  }
}

// Get environment by URL matching
export const getEnvironmentByUrl = (url: string): EnvironmentType => {
  if (url.includes('localhost') || url.includes('127.0.0.1')) {
    return 'local'
  } else if (url.includes('15.235.212.36')) {
    return 'singapore'
  }
  return 'remote'
}

// Enhanced environment detection and info
export const getCurrentEnvironment = () => {
  const dynamicConfig = getDynamicConfig()
  if (dynamicConfig) {
    const current = dynamicConfig.getCurrentEnvironment()
    return {
      baseUrl: current.url,
      isLocal: current.url.includes('localhost'),
      isSingapore: current.url.includes('15.235.212.36'),
      isRemote: !current.url.includes('localhost') && !current.url.includes('15.235.212.36'),
      description: current.description,
      username: current.username,
      environment: getEnvironmentByUrl(current.url),
      hasCustomCredentials: current.username !== 'admin' || current.password !== 'admin',
      source: 'dynamic'
    }
  }

  const currentUrl = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'
  const envType = getEnvironmentByUrl(currentUrl)
  const config = getEnvironmentConfig(envType)

  const hasRemoteCredentials = !!(
    process.env.HUMMINGBOT_API_USERNAME && process.env.HUMMINGBOT_API_PASSWORD
  )

  const hasSingaporeCredentials = !!(
    process.env.REMOTE_SERVER_2_USERNAME && process.env.REMOTE_SERVER_2_PASSWORD
  )

  return {
    baseUrl: config.baseUrl,
    isLocal: envType === 'local',
    isSingapore: envType === 'singapore',
    isRemote: envType === 'remote',
    description: config.description,
    username: config.credentials.username,
    environment: envType,
    hasCustomCredentials: (
      (envType === 'remote' && hasRemoteCredentials) ||
      (envType === 'singapore' && hasSingaporeCredentials) ||
      (envType === 'local' && false) // Local always uses defaults
    ),
    source: 'static'
  }
}

// Get environment info for specific environment
export const getEnvironmentInfo = (envType: EnvironmentType) => {
  const config = getEnvironmentConfig(envType)
  return {
    baseUrl: config.baseUrl,
    description: config.description,
    username: config.credentials.username,
    environment: envType,
    hasCredentials: config.credentials.username !== 'admin' || config.credentials.password !== 'admin'
  }
}

// Enhanced logging with multi-environment support
export const logCurrentConfig = () => {
  const env = getCurrentEnvironment()
  console.log('🔧 Hummingbot API Configuration:')
  console.log(`   Base URL: ${env.baseUrl}`)
  console.log(`   Environment: ${env.description} (${env.environment})`)
  console.log(`   Username: ${env.username}`)
  console.log(`   Custom Credentials: ${env.hasCustomCredentials ? 'Yes' : 'No (using defaults)'}`)
  console.log(`   Configuration Source: ${env.source}`)
}

// Log all available environments
export const logAllEnvironments = () => {
  const environments = getAllEnvironments()
  console.log('🌍 All Available Environments:')

  Object.entries(environments).forEach(([key, config]) => {
    console.log(`\n   ${key.toUpperCase()}:`)
    console.log(`     URL: ${config.baseUrl}`)
    console.log(`     Description: ${config.description}`)
    console.log(`     Username: ${config.credentials.username}`)
    console.log(`     Has Custom Credentials: ${config.credentials.username !== 'admin' || config.credentials.password !== 'admin'}`)
  })
}

// Test connection to specific environment
export const testEnvironmentConnection = async (envType: EnvironmentType) => {
  const config = getEnvironmentConfig(envType)
  const authHeader = generateAuthHeader(config.credentials.username, config.credentials.password)
  const testUrl = `${config.baseUrl}/accounts/`

  try {
    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'Authorization': authHeader,
        'Accept': 'application/json'
      },
      signal: AbortSignal.timeout(10000)
    })

    return {
      success: response.ok,
      status: response.status,
      environment: envType,
      url: config.baseUrl,
      description: config.description
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      environment: envType,
      url: config.baseUrl,
      description: config.description
    }
  }
}