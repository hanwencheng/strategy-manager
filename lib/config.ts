// API Configuration
// Change this to switch between local and remote Hummingbot API

// Dynamic configuration support
let dynamicConfigInstance: any = null

// Helper function to get dynamic config if available
const getDynamicConfig = () => {
  if (typeof window !== 'undefined' && !dynamicConfigInstance) {
    try {
      // Import dynamically to avoid SSR issues
      const { dynamicConfig } = require('./dynamic-config')
      dynamicConfigInstance = dynamicConfig
    } catch (error) {
      // Dynamic config not available, use static config
    }
  }
  return dynamicConfigInstance
}

export const API_CONFIG = {
  // Base URL for Hummingbot API
  // For local development: 'http://localhost:8000'
  // For remote server: 'http://your-server:8000'
  baseUrl: process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000',

  // Authentication credentials (use client-side available env vars)
  username: process.env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME || process.env.HUMMINGBOT_API_USERNAME || 'admin',
  password: process.env.NEXT_PUBLIC_HUMMINGBOT_API_PASSWORD || process.env.HUMMINGBOT_API_PASSWORD || 'admin',

  // Helper function to get authorization header
  getAuthHeader: () => {
    const dynamicConfig = getDynamicConfig()
    if (dynamicConfig) {
      return dynamicConfig.getApiConfig().getAuthHeader()
    }

    // Fallback to environment variables
    const username = process.env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME || process.env.HUMMINGBOT_API_USERNAME || 'admin'
    const password = process.env.NEXT_PUBLIC_HUMMINGBOT_API_PASSWORD || process.env.HUMMINGBOT_API_PASSWORD || 'admin'

    // Use UTF-8 encoding to match Python implementation
    const authStr = `${username}:${password}`
    const utf8Bytes = new TextEncoder().encode(authStr)
    const base64Encoded = btoa(String.fromCharCode(...utf8Bytes))
    return `Basic ${base64Encoded}`
  },

  // Helper function to get full endpoint URL
  getEndpoint: (path: string) => {
    const dynamicConfig = getDynamicConfig()
    if (dynamicConfig) {
      return dynamicConfig.getApiConfig().getEndpoint(path)
    }

    const baseUrl = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'
    // Remove leading slash if present
    const cleanPath = path.startsWith('/') ? path.slice(1) : path
    return `${baseUrl}/${cleanPath}`
  },

  // Get current configuration info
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

    return {
      source: 'static',
      name: 'Environment Variables',
      url: process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000',
      username: process.env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME || process.env.HUMMINGBOT_API_USERNAME || 'admin',
      isDynamic: false
    }
  }
}

// Environment-specific configurations
export const ENV_CONFIGS = {
  local: {
    baseUrl: 'http://localhost:8000',
    description: 'Local development server'
  },
  remote: {
    baseUrl: process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000',
    description: 'Remote server (from environment variable)'
  }
}

// Helper function to get current environment info
export const getCurrentEnvironment = () => {
  const currentUrl = process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000'
  const isLocal = currentUrl.includes('localhost') || currentUrl.includes('127.0.0.1')

  return {
    baseUrl: currentUrl,
    isLocal,
    description: isLocal ? 'Local development' : 'Remote server',
    username: process.env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME || process.env.HUMMINGBOT_API_USERNAME || 'admin',
    // Don't expose password in logs
    hasCustomCredentials: !!(
      (process.env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME && process.env.NEXT_PUBLIC_HUMMINGBOT_API_PASSWORD) ||
      (process.env.HUMMINGBOT_API_USERNAME && process.env.HUMMINGBOT_API_PASSWORD)
    )
  }
}

// Helper function to log current configuration (for debugging)
export const logCurrentConfig = () => {
  const env = getCurrentEnvironment()
  console.log('🔧 Hummingbot API Configuration:')
  console.log(`   Base URL: ${env.baseUrl}`)
  console.log(`   Environment: ${env.description}`)
  console.log(`   Username: ${env.username}`)
  console.log(`   Custom Credentials: ${env.hasCustomCredentials ? 'Yes' : 'No (using defaults)'}`)
}