'use client'

import { useState, useEffect } from 'react'
import { Rocket, Plus, Trash2, CheckCircle, AlertCircle, Settings, X, Edit } from 'lucide-react'
import { DeploymentConfig, ControllerConfig, MarketMakingControllerConfig, DynamicBBGridControllerConfig } from '@/types'
import { API_CONFIG } from '@/lib/config'
import { BollingerControllerName } from '@/types/strategy'

// Strategy-specific display components
const MarketMakingConfigDisplay = ({ config }: { config: MarketMakingControllerConfig }) => (
  <>
    <div className="text-sm text-gray-400 mt-1">
      {config.trading_pair} • {config.direction_buy ? 'Long' : 'Short'}
    </div>
    <div className="flex items-center space-x-4 text-xs text-gray-500 mt-2">
      <span>Entry: ${config.entry_price?.toLocaleString()}</span>
      <span>Levels: {config.level_number}</span>
      <span>Size: ${config.level_size}</span>
      <span>Total: ${(config.level_size * config.level_number)?.toLocaleString()}</span>
    </div>
  </>
)

const DynamicBBGridConfigDisplay = ({ config }: { config: DynamicBBGridControllerConfig }) => (
  <>
    <div className="text-sm text-gray-400 mt-1">
      {config.trading_pair} • BB Grid Strategy
    </div>
    <div className="flex items-center space-x-4 text-xs text-gray-500 mt-2">
      <span>BB Length: {config.bb_length}</span>
      <span>Levels: {config.level_number}</span>
      <span>Size: ${config.level_size}</span>
      <span>Weak: {(config.bb_weak_threshold * 100).toFixed(1)}%</span>
      <span>Strong: {(config.bb_strong_threshold * 100).toFixed(1)}%</span>
    </div>
  </>
)

// Main render function for strategy configs
const renderStrategyConfig = (config: ControllerConfig) => {
  switch (config.controller_type) {
    case 'market_making':
      return <MarketMakingConfigDisplay config={config as MarketMakingControllerConfig} />
    case 'dynamic_bb_grid':
      return <DynamicBBGridConfigDisplay config={config as DynamicBBGridControllerConfig} />
    default:
      return (
        <div className="text-sm text-gray-400 mt-1">
          {config.trading_pair} • {config.controller_type}
        </div>
      )
  }
}

// Strategy-specific edit forms
const MarketMakingEditForm = ({
  config,
  onChange
}: {
  config: MarketMakingControllerConfig;
  onChange: (field: string, value: any) => void;
}) => (
  <>
    {/* Direction */}
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Direction
      </label>
      <select
        value={config.direction_buy.toString()}
        onChange={(e) => onChange('direction_buy', e.target.value === 'true')}
        className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
      >
        <option value="true">Buy (Long)</option>
        <option value="false">Sell (Short)</option>
      </select>
    </div>

    {/* Entry Price */}
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Entry Price
      </label>
      <input
        type="number"
        value={config.entry_price || 0}
        onChange={(e) => onChange('entry_price', parseFloat(e.target.value) || 0)}
        step="0.01"
        className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
      />
    </div>

    {/* Profit Percentage */}
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Profit Percentage
      </label>
      <input
        type="number"
        value={config.profit_pct || 0}
        onChange={(e) => onChange('profit_pct', parseFloat(e.target.value) || 0)}
        step="0.001"
        className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
      />
    </div>
  </>
)

const DynamicBBGridEditForm = ({
  config,
  onChange
}: {
  config: DynamicBBGridControllerConfig;
  onChange: (field: string, value: any) => void;
}) => (
  <>
    {/* Bollinger Band Length */}
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Bollinger Band Length
      </label>
      <input
        type="number"
        value={config.bb_length || 20}
        onChange={(e) => onChange('bb_length', parseInt(e.target.value) || 20)}
        className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
      />
    </div>

    {/* Bollinger Band Std */}
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Bollinger Band Standard Deviation
      </label>
      <input
        type="number"
        value={config.bb_std || 2}
        onChange={(e) => onChange('bb_std', parseFloat(e.target.value) || 2)}
        step="0.1"
        className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
      />
    </div>

    {/* Weak Threshold */}
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Weak Threshold
      </label>
      <input
        type="number"
        value={config.bb_weak_threshold || 0.05}
        onChange={(e) => onChange('bb_weak_threshold', parseFloat(e.target.value) || 0.05)}
        step="0.01"
        className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
      />
    </div>

    {/* Strong Threshold */}
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Strong Threshold
      </label>
      <input
        type="number"
        value={config.bb_strong_threshold || 0.1}
        onChange={(e) => onChange('bb_strong_threshold', parseFloat(e.target.value) || 0.1)}
        step="0.01"
        className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
      />
    </div>

    {/* Cooldown Time */}
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Cooldown Time (seconds)
      </label>
      <input
        type="number"
        value={config.cooldown_time || 300}
        onChange={(e) => onChange('cooldown_time', parseInt(e.target.value) || 300)}
        className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
      />
    </div>
  </>
)

// Main render function for strategy edit forms
const renderStrategyEditForm = (
  config: ControllerConfig,
  onChange: (field: string, value: any) => void
) => {
  switch (config.controller_type) {
    case 'market_making':
      return <MarketMakingEditForm config={config as MarketMakingControllerConfig} onChange={onChange} />
    case 'dynamic_bb_grid':
      return <DynamicBBGridEditForm config={config as DynamicBBGridControllerConfig} onChange={onChange} />
    default:
      return <div className="text-sm text-gray-400">Unsupported strategy type: {config.controller_type}</div>
  }
}

interface Account {
  name: string;
  connector: string;
  status: 'active' | 'warning' | 'error';
  apiKey?: string;
}

export default function DeploymentPage() {
  const [deploymentConfig, setDeploymentConfig] = useState<DeploymentConfig>({
    instance_name: '',
    account_name: '',
    controller_configs: []
  })
  const [instanceCounter, setInstanceCounter] = useState(1)

  const [selectedAccounts, setSelectedAccounts] = useState<Set<string>>(new Set())

  const [accounts, setAccounts] = useState<Account[]>([])
  const [availableConfigs, setAvailableConfigs] = useState<ControllerConfig[]>([])
  const [selectedConfigs, setSelectedConfigs] = useState<ControllerConfig[]>([])
  const [isDeploying, setIsDeploying] = useState(false)
  const [deploymentStatus, setDeploymentStatus] = useState<{
    type: 'success' | 'error' | null;
    message: string;
  }>({ type: null, message: '' })
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    configId: string;
    configName: string;
  }>({ isOpen: false, configId: '', configName: '' })
  const [editConfig, setEditConfig] = useState<{
    isOpen: boolean;
    config: ControllerConfig | null;
    editedConfig: ControllerConfig | null;
  }>({ isOpen: false, config: null, editedConfig: null })
  const [viewCredentials, setViewCredentials] = useState<{
    isOpen: boolean;
    accountName: string;
    connectorName: string;
    credentials: any;
  }>({ isOpen: false, accountName: '', connectorName: '', credentials: null })

  useEffect(() => {
    loadAccounts()
    loadControllerConfigs()
    generateDefaultInstanceName()
  }, [])

  const generateDefaultInstanceName = () => {
    const defaultName = `instance-${instanceCounter}`
    setDeploymentConfig(prev => ({
      ...prev,
      instance_name: defaultName
    }))
  }

  const loadAccounts = async () => {
    try {
      const response = await fetch(API_CONFIG.getEndpoint('accounts/'), {
        headers: {
          'Authorization': API_CONFIG.getAuthHeader()
        }
      })
      if (response.ok) {
        const accountNames = await response.json() as string[]

        // For each account, get its credentials to build account objects
        const accountPromises = accountNames.map(async (accountName) => {
          try {
            const credentialsResponse = await fetch(
              API_CONFIG.getEndpoint(`accounts/${accountName}/credentials`),
              {
                headers: {
                  'Authorization': API_CONFIG.getAuthHeader()
                }
              }
            )

            if (credentialsResponse.ok) {
              const credentials = await credentialsResponse.json() as string[]
              // Create account objects for each connector and fetch API key
              const connectorPromises = credentials.map(async (connector) => {
                try {
                  // Fetch credentials details to get API key
                  const credDetailsResponse = await fetch(
                    API_CONFIG.getEndpoint(`accounts/${accountName}/credentials/${connector}`),
                    {
                      headers: {
                        'Authorization': API_CONFIG.getAuthHeader()
                      }
                    }
                  )

                  let apiKey = ''
                  if (credDetailsResponse.ok) {
                    const credDetails = await credDetailsResponse.json()
                    // Find API key field (not secret)
                    const keyField = Object.keys(credDetails).find(key =>
                      key.toLowerCase().includes('key') && !key.toLowerCase().includes('secret')
                    )
                    if (keyField && credDetails[keyField]) {
                      apiKey = credDetails[keyField]
                      // Show only last 8 characters for security
                      if (apiKey.length > 8) {
                        apiKey = '...' + apiKey.slice(-8)
                      }
                    }
                  }

                  return {
                    name: accountName,
                    connector: connector,
                    status: 'active' as const,
                    apiKey
                  }
                } catch (error) {
                  console.error(`Failed to load API key for ${accountName}/${connector}:`, error)
                  return {
                    name: accountName,
                    connector: connector,
                    status: 'active' as const
                  }
                }
              })

              return Promise.all(connectorPromises)
            } else {
              // Account exists but has no credentials
              return [{
                name: accountName,
                connector: 'none',
                status: 'error' as const
              }]
            }
          } catch (error) {
            console.error(`Failed to load credentials for ${accountName}:`, error)
            return [{
              name: accountName,
              connector: 'none',
              status: 'error' as const
            }]
          }
        })

        const accountArrays = await Promise.all(accountPromises)
        const allAccounts = accountArrays.flat()
        setAccounts(allAccounts)
      }
    } catch (error) {
      console.error('Failed to load accounts:', error)
    }
  }

  const loadControllerConfigs = async () => {
    try {
      const response = await fetch(API_CONFIG.getEndpoint('controllers/configs/'), {
        headers: {
          'Authorization': API_CONFIG.getAuthHeader()
        }
      })
      if (response.ok) {
        const data = await response.json()
        setAvailableConfigs(data || [])
        console.log('data are:', data)
      }
    } catch (error) {
      console.error('Failed to load controller configs:', error)
    }
  }

  const handleConfigSelect = (config: ControllerConfig) => {
    const isSelected = selectedConfigs.find(c => c.id === config.id)

    if (isSelected) {
      // Deselect the config
      setSelectedConfigs(selectedConfigs.filter(c => c.id !== config.id))
      setDeploymentConfig(prev => ({
        ...prev,
        controller_configs: prev.controller_configs.filter(c => c !== `${config.id}.yml`)
      }))
    } else {
      // Select the config
      setSelectedConfigs([...selectedConfigs, config])
      setDeploymentConfig(prev => ({
        ...prev,
        controller_configs: [...prev.controller_configs, `${config.id}.yml`]
      }))
    }
  }

  const handleConfigRemove = (configId: string) => {
    setSelectedConfigs(selectedConfigs.filter(c => c.id !== configId))
    setDeploymentConfig(prev => ({
      ...prev,
      controller_configs: prev.controller_configs.filter(c => c !== `${configId}.yml`)
    }))
  }

  const handleAccountToggle = (accountName: string) => {
    // Single selection behavior - clear previous selection and select new one
    if (selectedAccounts.has(accountName)) {
      // If clicking the already selected account, deselect it
      setSelectedAccounts(new Set())
      setDeploymentConfig(prevConfig => ({
        ...prevConfig,
        account_name: ''
      }))
    } else {
      // Select this account and clear all others
      setSelectedAccounts(new Set([accountName]))
      setDeploymentConfig(prevConfig => ({
        ...prevConfig,
        account_name: accountName
      }))
    }
  }

  const handleDeleteConfig = async (configId: string) => {
    try {
      const response = await fetch(API_CONFIG.getEndpoint(`controllers/configs/${configId}`), {
        method: 'DELETE',
        headers: {
          'Authorization': API_CONFIG.getAuthHeader()
        }
      })

      if (response.ok) {
        // Remove from available configs
        setAvailableConfigs(prevConfigs => prevConfigs.filter(c => c.id !== configId))

        // Remove from selected configs if it was selected
        setSelectedConfigs(prevSelected => prevSelected.filter(c => c.id !== configId))
        setDeploymentConfig(prev => ({
          ...prev,
          controller_configs: prev.controller_configs.filter(c => c !== `${configId}.yml`)
        }))

        setDeploymentStatus({
          type: 'success',
          message: `Controller config "${configId}" deleted successfully`
        })
      } else {
        throw new Error('Failed to delete config')
      }
    } catch (error) {
      console.error('Failed to delete config:', error)
      setDeploymentStatus({
        type: 'error',
        message: `Failed to delete config "${configId}"`
      })
    } finally {
      setDeleteConfirmation({ isOpen: false, configId: '', configName: '' })
    }
  }

  const openDeleteConfirmation = (config: ControllerConfig) => {
    setDeleteConfirmation({
      isOpen: true,
      configId: config.id,
      configName: getStrategyDisplayName(config.controller_name)
    })
  }

  const openEditConfig = (config: ControllerConfig) => {
    setEditConfig({
      isOpen: true,
      config: config,
      editedConfig: { ...config } // Create a copy for editing
    })
  }

  const handleConfigFieldChange = (field: string, value: any) => {
    if (!editConfig.editedConfig) return

    setEditConfig(prev => ({
      ...prev,
      editedConfig: {
        ...prev.editedConfig!,
        [field]: value
      }
    }))
  }

  const saveConfigChanges = async () => {
    if (!editConfig.editedConfig) return

    try {
      const response = await fetch(API_CONFIG.getEndpoint(`controllers/configs/${editConfig.editedConfig.id}`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': API_CONFIG.getAuthHeader()
        },
        body: JSON.stringify(editConfig.editedConfig)
      })

      if (response.ok) {
        // Update the config in the available configs list
        setAvailableConfigs(prevConfigs =>
          prevConfigs.map(config =>
            config.id === editConfig.editedConfig!.id ? editConfig.editedConfig! : config
          )
        )

        // Update selected configs if this config is selected
        setSelectedConfigs(prevSelected =>
          prevSelected.map(config =>
            config.id === editConfig.editedConfig!.id ? editConfig.editedConfig! : config
          )
        )

        setDeploymentStatus({
          type: 'success',
          message: `Configuration "${editConfig.editedConfig.id}" updated successfully`
        })

        setEditConfig({ isOpen: false, config: null, editedConfig: null })
      } else {
        throw new Error('Failed to update config')
      }
    } catch (error) {
      console.error('Failed to update config:', error)
      setDeploymentStatus({
        type: 'error',
        message: `Failed to update configuration "${editConfig.editedConfig.id}"`
      })
    }
  }

  const viewAccountCredentials = async (accountName: string, connectorName: string) => {
    try {
      const response = await fetch(API_CONFIG.getEndpoint(`accounts/${accountName}/credentials/${connectorName}`), {
        headers: {
          'Authorization': API_CONFIG.getAuthHeader()
        }
      })

      if (response.ok) {
        const credentials = await response.json()
        setViewCredentials({
          isOpen: true,
          accountName,
          connectorName,
          credentials
        })
      } else {
        setDeploymentStatus({
          type: 'error',
          message: `Failed to load credentials for ${connectorName} in ${accountName}`
        })
      }
    } catch (error) {
      console.error('Failed to load credentials:', error)
      setDeploymentStatus({
        type: 'error',
        message: `Error loading credentials for ${connectorName} in ${accountName}`
      })
    }
  }

  const calculateTotalCapital = () => {
    return selectedConfigs.reduce((total, config) => {
      return total + (config.level_size * config.level_number)
    }, 0)
  }

  const handleDeploy = async () => {
    // Use default instance name if field is empty
    const instanceName = deploymentConfig.instance_name.trim() || `instance-${instanceCounter}`

    if (!deploymentConfig.account_name || selectedConfigs.length === 0) {
      setDeploymentStatus({
        type: 'error',
        message: 'Please select an account and at least one controller config'
      })
      return
    }

    // Update the instance name if it was empty
    if (!deploymentConfig.instance_name.trim()) {
      setDeploymentConfig(prev => ({ ...prev, instance_name: instanceName }))
    }

    setIsDeploying(true)
    setDeploymentStatus({ type: null, message: '' })

    try {
      // Deploy the bot using V2 controllers endpoint
      const deploymentData = {
        instance_name: instanceName,
        credentials_profile: deploymentConfig.account_name,
        controllers_config: deploymentConfig.controller_configs.map(config =>
          config.endsWith('.yml') ? config.slice(0, -4) : config
        ),
        image: "hummingbot/hummingbot:latest"
      }

      const deployResponse = await fetch(API_CONFIG.getEndpoint('bot-orchestration/deploy-v2-controllers'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': API_CONFIG.getAuthHeader()
        },
        body: JSON.stringify(deploymentData)
      })

      if (!deployResponse.ok) {
        const errorText = await deployResponse.text()
        console.error('Deploy response error:', errorText)
        throw new Error(`Failed to deploy bot instance: ${deployResponse.status} ${errorText}`)
      }

      const result = await deployResponse.json()
      console.log('deploy result is:', result)

      setDeploymentStatus({
        type: 'success',
        message: `Bot instance "${instanceName}" deployed successfully!`
      })

      // Reset form and increment counter for next instance
      setInstanceCounter(prev => prev + 1)
      const nextInstanceName = `instance-${instanceCounter + 1}`
      setDeploymentConfig({
        instance_name: nextInstanceName,
        account_name: '',
        controller_configs: []
      })
      setSelectedConfigs([])

    } catch (error) {
      console.error('Deployment error:', error)

      let errorMessage = 'Deployment failed'
      if (error instanceof Error) {
        errorMessage = error.message
      }

      setDeploymentStatus({
        type: 'error',
        message: errorMessage
      })
    } finally {
      setIsDeploying(false)
    }
  }

  const getStrategyDisplayName = (controllerName: string) => {
    const nameMap: Record<string, string> = {
      'strategy_dynamic_quick_stop': 'Dynamic Quick Stop',
      'strategy_longterm_quick_stop': 'Long-term Quick Stop',
      'strategy_dynamic_conservative_stop': 'Dynamic Conservative Stop',
      'strategy_longterm_conservative_stop': 'Long-term Conservative Stop',
      [BollingerControllerName]: 'Bollinger Dynamic Grid'
    }
    return nameMap[controllerName] || controllerName
  }

  const getAccountStatus = (account: Account) => {
    switch (account.status) {
      case 'active':
        return <CheckCircle className="text-primary" size={16} />
      case 'warning':
        return <AlertCircle className="text-warning" size={16} />
      case 'error':
        return <AlertCircle className="text-danger" size={16} />
    }
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-light">Strategy Deployment</h1>
          <p className="text-gray-400 mt-2">Configure and deploy trading strategies to your accounts</p>
        </div>
        <button
          onClick={handleDeploy}
          disabled={!deploymentConfig.account_name || selectedConfigs.length === 0 || isDeploying}
          className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isDeploying ? (
            <div className="spinner"></div>
          ) : (
            <Rocket size={18} />
          )}
          <span>{isDeploying ? 'Deploying...' : 'Deploy Instance'}</span>
        </button>
      </div>

      {/* Status Messages */}
      {deploymentStatus.type && (
        <div className={`p-4 rounded-lg border ${
          deploymentStatus.type === 'success'
            ? 'bg-primary/10 border-primary text-primary'
            : 'bg-danger/10 border-danger text-danger'
        }`}>
          <div className="flex items-center">
            {deploymentStatus.type === 'success' ? (
              <CheckCircle size={20} className="mr-2" />
            ) : (
              <AlertCircle size={20} className="mr-2" />
            )}
            {deploymentStatus.message}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Deployment Configuration */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="text-xl font-semibold mb-6 flex items-center">
              <Settings className="mr-2 text-primary" size={20} />
              Deployment Configuration
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Instance Name *
                </label>
                <input
                  type="text"
                  value={deploymentConfig.instance_name}
                  onChange={(e) => setDeploymentConfig(prev => ({ ...prev, instance_name: e.target.value }))}
                  placeholder={`instance-${instanceCounter} (auto-generated)`}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Account *
                </label>
                <select
                  value={deploymentConfig.account_name}
                  onChange={(e) => setDeploymentConfig(prev => ({ ...prev, account_name: e.target.value }))}
                  className="w-full"
                >
                  <option value="">Select an account...</option>
                  {accounts.map((account) => (
                    <option key={account.name} value={account.name}>
                      {account.name} ({account.connector})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Account Selection */}
            {accounts.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-medium text-gray-300 mb-3">
                  Available Accounts
                  <span className="text-xs text-gray-500 ml-2">
                    (Click to select/deselect)
                  </span>
                </h3>
                <div className="space-y-2">
                  {/* Group accounts by name */}
                  {Array.from(new Set(accounts.map(acc => acc.name))).map((accountName) => {
                    const accountConnectors = accounts.filter(acc => acc.name === accountName)
                    const isSelected = selectedAccounts.has(accountName)
                    const isActiveAccount = deploymentConfig.account_name === accountName

                    return (
                      <div
                        key={accountName}
                        onClick={() => handleAccountToggle(accountName)}
                        className={`cursor-pointer border rounded-lg p-3 transition-all ${
                          isActiveAccount
                            ? 'border-primary bg-primary/10'
                            : isSelected
                            ? 'border-secondary bg-secondary/10'
                            : 'border-dark-400 hover:border-gray-500'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-medium">{accountName}</span>
                              {isActiveAccount && (
                                <span className="text-xs bg-primary text-white px-2 py-1 rounded">
                                  Active for deployment
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-gray-400 mt-1 space-y-1">
                              {accountConnectors.map(acc => (
                                <div key={acc.connector} className="flex items-center justify-between">
                                  <span>Connector: Aster</span>
                                  {acc.apiKey && (
                                    <span className="font-mono text-xs text-gray-500">Key: {acc.apiKey}</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {/* Show status for each connector with view button */}
                            {accountConnectors.map((account, index) => (
                              <div key={index} className="flex items-center space-x-1">
                                {getAccountStatus(account)}
                                <span className="text-xs text-gray-500">Aster</span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    viewAccountCredentials(account.name, account.connector)
                                  }}
                                  className="text-xs text-secondary hover:text-primary px-1"
                                  title="View credentials"
                                >
                                  👁️
                                </button>
                              </div>
                            ))}
                            {/* Selection checkbox */}
                            <div className={`w-5 h-5 border-2 rounded flex items-center justify-center ${
                              isSelected || isActiveAccount
                                ? 'border-primary bg-primary'
                                : 'border-gray-400'
                            }`}>
                              {(isSelected || isActiveAccount) && (
                                <div className="w-2 h-2 bg-dark-100 rounded"></div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Selected Configs Summary */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Selected Strategies</h2>

            {selectedConfigs.length === 0 ? (
              <p className="text-gray-400">No strategies selected</p>
            ) : (
              <div className="space-y-3">
                {selectedConfigs.map((config) => (
                  <div
                    key={config.id}
                    className="flex items-center justify-between p-3 bg-dark-300 rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="font-medium">{getStrategyDisplayName(config.controller_name)}</div>
                      <div className="text-sm text-gray-400">
                        {config.trading_pair} • ${config.level_size * config.level_number} capital
                      </div>
                    </div>
                    <button
                      onClick={() => handleConfigRemove(config.id)}
                      className="p-2 text-danger hover:bg-danger/10 rounded transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}

                <div className="pt-3 border-t border-dark-400">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Total Capital Required:</span>
                    <span className="font-semibold text-light">${calculateTotalCapital().toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Available Controller Configs */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-6 flex items-center">
            <Plus className="mr-2 text-secondary" size={20} />
            Available Controller Configs
          </h2>

          {availableConfigs.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400">No controller configs available</p>
              <p className="text-sm text-gray-500 mt-2">
                Create some strategies first in the Strategy page
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {availableConfigs.map((config) => {
                const isSelected = selectedConfigs.some(c => c.id === config.id)

                return (
                  <div
                    key={config.id}
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-dark-400 hover:border-secondary'
                    }`}
                    onClick={() => handleConfigSelect(config)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-light">
                          {getStrategyDisplayName(config.controller_name)}
                        </h3>
                        {renderStrategyConfig(config)}
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            openEditConfig(config)
                          }}
                          className="p-1 text-secondary hover:bg-secondary/10 rounded transition-colors"
                          title="Edit Config"
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            openDeleteConfirmation(config)
                          }}
                          className="p-1 text-danger hover:bg-danger/10 rounded transition-colors"
                          title="Delete Config"
                        >
                          <Trash2 size={16} />
                        </button>

                        {isSelected ? (
                          <CheckCircle className="text-primary" size={20} />
                        ) : (
                          <div className="w-5 h-5 border-2 border-gray-400 rounded"></div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmation.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-dark-200 rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-light">Confirm Deletion</h3>
              <button
                onClick={() => setDeleteConfirmation({ isOpen: false, configId: '', configName: '' })}
                className="text-gray-400 hover:text-light"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-6">
              <p className="text-gray-300">
                Are you sure you want to delete this controller configuration?
              </p>
              <div className="mt-3 p-3 bg-dark-300 rounded-lg">
                <p className="font-medium text-light">{deleteConfirmation.configName}</p>
                <p className="text-sm text-gray-400">ID: {deleteConfirmation.configId}</p>
              </div>
              <p className="text-sm text-warning mt-3">
                ⚠️ This action cannot be undone. The configuration file will be permanently deleted.
              </p>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setDeleteConfirmation({ isOpen: false, configId: '', configName: '' })}
                className="px-4 py-2 text-gray-300 border border-gray-600 rounded hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteConfig(deleteConfirmation.configId)}
                className="px-4 py-2 bg-danger text-white rounded hover:bg-red-600 transition-colors flex items-center space-x-2"
              >
                <Trash2 size={16} />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Config Modal */}
      {editConfig.isOpen && editConfig.editedConfig && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-dark-200 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-light">Edit Controller Configuration</h3>
              <button
                onClick={() => setEditConfig({ isOpen: false, config: null, editedConfig: null })}
                className="text-gray-400 hover:text-light"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Config Info */}
              <div className="mb-4 p-3 bg-dark-300 rounded-lg">
                <p className="font-medium text-light">{getStrategyDisplayName(editConfig.editedConfig.controller_name)}</p>
                <p className="text-sm text-gray-400">ID: {editConfig.editedConfig.id}</p>
              </div>

              {/* Editable Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Trading Pair */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Trading Pair
                  </label>
                  <input
                    type="text"
                    value={editConfig.editedConfig.trading_pair || ''}
                    onChange={(e) => handleConfigFieldChange('trading_pair', e.target.value)}
                    className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
                  />
                </div>

                {/* Level Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Number of Levels
                  </label>
                  <input
                    type="number"
                    value={editConfig.editedConfig.level_number || 0}
                    onChange={(e) => handleConfigFieldChange('level_number', parseInt(e.target.value) || 0)}
                    min="1"
                    max="20"
                    className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
                  />
                </div>

                {/* Level Size */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Level Size (Quote Asset)
                  </label>
                  <input
                    type="number"
                    value={editConfig.editedConfig.level_size || 0}
                    onChange={(e) => handleConfigFieldChange('level_size', parseFloat(e.target.value) || 0)}
                    step="10"
                    className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
                  />
                </div>

                {/* Time Limit */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Time Limit (Hours)
                  </label>
                  <input
                    type="number"
                    value={editConfig.editedConfig.time_limit_hours || 0}
                    onChange={(e) => handleConfigFieldChange('time_limit_hours', parseInt(e.target.value) || 0)}
                    min="1"
                    max="168"
                    className="w-full bg-dark-300 border border-dark-400 rounded-lg px-3 py-2 text-light focus:border-primary focus:outline-none"
                  />
                </div>

                {/* Strategy-specific fields */}
                {renderStrategyEditForm(editConfig.editedConfig, handleConfigFieldChange)}
              </div>

              {/* Preview Calculation */}
              {editConfig.editedConfig.level_size && editConfig.editedConfig.level_number && (
                <div className="mt-6 p-4 bg-dark-300 rounded-lg">
                  <h4 className="font-semibold mb-3 text-primary">Updated Configuration Preview</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400">Total Capital:</span>
                      <span className="ml-2 text-light font-medium">
                        ${(editConfig.editedConfig.level_size * editConfig.editedConfig.level_number).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Direction:</span>
                      <span className="ml-2 text-light font-medium">
                        {editConfig.editedConfig.direction_buy ? 'Long' : 'Short'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Strategy:</span>
                      <span className="ml-2 text-light font-medium">
                        {getStrategyDisplayName(editConfig.editedConfig.controller_name)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setEditConfig({ isOpen: false, config: null, editedConfig: null })}
                className="px-4 py-2 text-gray-300 border border-gray-600 rounded hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveConfigChanges}
                className="px-4 py-2 bg-primary text-white rounded hover:bg-secondary transition-colors flex items-center space-x-2"
              >
                <Settings size={16} />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Credentials Modal */}
      {viewCredentials.isOpen && viewCredentials.credentials && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-dark-200 rounded-lg p-6 max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-light">Account Credentials</h3>
              <button
                onClick={() => setViewCredentials({ isOpen: false, accountName: '', connectorName: '', credentials: null })}
                className="text-gray-400 hover:text-light"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Account Info */}
              <div className="p-3 bg-dark-300 rounded-lg">
                <p className="font-medium text-light">{viewCredentials.accountName}</p>
                <p className="text-sm text-gray-400">Connector: {viewCredentials.connectorName}</p>
              </div>

              {/* Credentials */}
              <div>
                <h4 className="font-medium text-gray-300 mb-3">Credential Details</h4>
                <div className="space-y-3">
                  {Object.entries(viewCredentials.credentials).map(([key, value]) => (
                    <div key={key} className="space-y-1">
                      <label className="block text-sm font-medium text-gray-400">
                        {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={value as string}
                          readOnly
                          className="w-full bg-dark-300 border border-dark-400 rounded px-3 py-2 text-sm font-mono"
                        />
                        <button
                          onClick={() => navigator.clipboard.writeText(value as string)}
                          className="absolute right-2 top-2 text-gray-400 hover:text-light"
                          title="Copy to clipboard"
                        >
                          📋
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Warning */}
              <div className="p-3 bg-warning/10 border border-warning rounded-lg">
                <p className="text-warning text-sm">
                  ⚠️ Keep these credentials secure. Never share them publicly.
                </p>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setViewCredentials({ isOpen: false, accountName: '', connectorName: '', credentials: null })}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}