// Centralized Credential Management
'use client'

export interface Credentials {
  username: string
  password: string
}

export interface CredentialConfig {
  local: Credentials
  remote: Credentials
  default: Credentials
}

class CredentialManager {
  private static instance: CredentialManager
  private credentials: CredentialConfig

  constructor() {
    this.credentials = this.initializeCredentials()
  }

  // Force refresh from current environment variables
  refresh(): void {
    this.credentials = this.initializeCredentials()
  }

  static getInstance(): CredentialManager {
    if (!CredentialManager.instance) {
      CredentialManager.instance = new CredentialManager()
    }
    return CredentialManager.instance
  }

  private initializeCredentials(): CredentialConfig {
    // Default credentials
    const defaultCreds = {
      username: 'admin',
      password: 'admin'
    }

    // Check environment variables (use NEXT_PUBLIC_ prefixed ones for client-side access)
    const envUsername = process.env.NEXT_PUBLIC_HUMMINGBOT_API_USERNAME || process.env.HUMMINGBOT_API_USERNAME
    const envPassword = process.env.NEXT_PUBLIC_HUMMINGBOT_API_PASSWORD || process.env.HUMMINGBOT_API_PASSWORD

    // Environment-specific credentials from .env.local
    const envCreds = (envUsername && envPassword) ? {
      username: envUsername,
      password: envPassword
    } : defaultCreds

    return {
      default: defaultCreds,
      local: defaultCreds, // Local always uses default admin/admin
      remote: envCreds     // Remote uses env vars or defaults
    }
  }

  // Get credentials for a specific environment type
  getCredentials(envType: 'local' | 'remote' | 'default' = 'default'): Credentials {
    return { ...this.credentials[envType] }
  }

  // Update credentials for an environment type
  updateCredentials(envType: 'local' | 'remote', credentials: Credentials): void {
    this.credentials[envType] = { ...credentials }
  }

  // Get all credential configurations
  getAllCredentials(): CredentialConfig {
    return {
      default: { ...this.credentials.default },
      local: { ...this.credentials.local },
      remote: { ...this.credentials.remote }
    }
  }

  // Generate auth header for given credentials (matching Python implementation)
  generateAuthHeader(credentials?: Credentials): string {
    const creds = credentials || this.credentials.default
    const authStr = `${creds.username}:${creds.password}`

    // Use TextEncoder to ensure UTF-8 encoding like Python's .encode('utf8')
    const utf8Bytes = new TextEncoder().encode(authStr)
    const base64Encoded = btoa(String.fromCharCode(...utf8Bytes))

    return `Basic ${base64Encoded}`
  }

  // Check if credentials are default values
  isDefault(credentials: Credentials): boolean {
    const defaults = this.credentials.default
    return credentials.username === defaults.username &&
           credentials.password === defaults.password
  }

  // Reset credentials to defaults
  reset(): void {
    this.credentials = this.initializeCredentials()
  }
}

// Export singleton instance
export const credentialManager = CredentialManager.getInstance()

// Convenience functions
export const getCredentials = (envType: 'local' | 'remote' | 'default' = 'default') =>
  credentialManager.getCredentials(envType)

export const generateAuthHeader = (credentials?: Credentials) =>
  credentialManager.generateAuthHeader(credentials)

export const updateCredentials = (envType: 'local' | 'remote', credentials: Credentials) =>
  credentialManager.updateCredentials(envType, credentials)