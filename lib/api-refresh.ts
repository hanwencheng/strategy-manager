// API Refresh Utilities for Dynamic Configuration
'use client'

type RefreshCallback = () => void | Promise<void>

class ApiRefreshManager {
  private callbacks: Set<RefreshCallback> = new Set()

  // Register a callback to be called when environment changes
  onEnvironmentChange(callback: RefreshCallback): () => void {
    this.callbacks.add(callback)
    return () => this.callbacks.delete(callback)
  }

  // Trigger refresh of all registered components
  async refreshAll(): Promise<void> {
    const promises: Promise<void>[] = []

    for (const callback of this.callbacks) {
      try {
        const result = callback()
        if (result instanceof Promise) {
          promises.push(result)
        }
      } catch (error) {
        console.error('Error in refresh callback:', error)
      }
    }

    if (promises.length > 0) {
      await Promise.allSettled(promises)
    }
  }

  // Clear all callbacks (for cleanup)
  clear(): void {
    this.callbacks.clear()
  }

  // Get count of registered callbacks
  getCallbackCount(): number {
    return this.callbacks.size
  }
}

// Create singleton instance
export const apiRefreshManager = new ApiRefreshManager()

// React hook for auto-refresh on environment change
export function useApiRefresh(refreshFunction: RefreshCallback, deps: any[] = []) {
  React.useEffect(() => {
    // Register the refresh function
    const unregister = apiRefreshManager.onEnvironmentChange(refreshFunction)

    // Call refresh function immediately when deps change
    if (deps.length > 0) {
      refreshFunction()
    }

    return unregister
  }, deps)
}

// Hook to trigger refresh manually
export function useRefreshTrigger() {
  return {
    refreshAll: () => apiRefreshManager.refreshAll(),
    callbackCount: apiRefreshManager.getCallbackCount()
  }
}

// Enhanced hook that combines dynamic config with auto-refresh
export function useApiWithRefresh() {
  const [refreshKey, setRefreshKey] = React.useState(0)

  // Import dynamic config
  const { currentEnvironment } = require('./dynamic-config').useDynamicConfig()

  // Trigger refresh when environment changes
  React.useEffect(() => {
    const triggerRefresh = () => {
      setRefreshKey(prev => prev + 1)
      apiRefreshManager.refreshAll()
    }

    const { dynamicConfig } = require('./dynamic-config')
    const unsubscribe = dynamicConfig.subscribe(triggerRefresh)

    return unsubscribe
  }, [])

  return {
    currentEnvironment,
    refreshKey, // Use this as a dependency to trigger re-fetching
    triggerRefresh: () => setRefreshKey(prev => prev + 1)
  }
}

// Add React import
import React from 'react'