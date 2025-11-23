// API Configuration
// Change this to switch between local and remote Hummingbot API

export const API_CONFIG = {
  // Base URL for Hummingbot API
  // For local development: 'http://localhost:8000'
  // For remote server: 'http://18.136.61.123:8000'
  baseUrl: process.env.NEXT_PUBLIC_HUMMINGBOT_API_URL || 'http://localhost:8000',

  // Authentication credentials
  username: process.env.HUMMINGBOT_API_USERNAME || 'admin',
  password: process.env.HUMMINGBOT_API_PASSWORD || 'admin',

  // Helper function to get authorization header
  getAuthHeader: () => 'Basic ' + btoa(`${API_CONFIG.username}:${API_CONFIG.password}`),

  // Helper function to get full endpoint URL
  getEndpoint: (path: string) => {
    // Remove leading slash if present
    const cleanPath = path.startsWith('/') ? path.slice(1) : path
    return `${API_CONFIG.baseUrl}/${cleanPath}`
  }
}

// Environment-specific configurations
export const ENV_CONFIGS = {
  local: {
    baseUrl: 'http://localhost:8000',
    description: 'Local development server'
  },
  remote: {
    baseUrl: 'http://18.136.61.123:8000',
    description: 'Remote production server'
  }
}

// Helper function to quickly switch environments
export const switchEnvironment = (env: keyof typeof ENV_CONFIGS) => {
  const config = ENV_CONFIGS[env]
  console.log(`Switching to ${env} environment: ${config.description}`)
  console.log(`API Base URL: ${config.baseUrl}`)
  // Note: In production, you would update environment variables instead
}