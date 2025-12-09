'use client'

import { useState } from 'react'
import { Activity } from 'lucide-react'
import { useInstancesData } from '@/hooks/useInstancesData'
import InstancesSummary from '@/components/instances/InstancesSummary'
import InstancesTable from '@/components/instances/InstancesTable'

export default function InstancesPage() {
  const [selectedInstance, setSelectedInstance] = useState<string | null>(null)
  const {
    instances,
    loading,
    enhancedData,
    loadingDetails,
    loadInstances,
    handleStopInstance
  } = useInstancesData()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-light">Running Instances</h1>
          <p className="text-gray-400 mt-2">Monitor your active trading strategies and performance</p>
        </div>
        <button
          onClick={loadInstances}
          className="btn-secondary flex items-center space-x-2"
        >
          <Activity size={18} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Cards */}
      <InstancesSummary instances={instances} />

      {/* Instances Table */}
      <InstancesTable
        instances={instances}
        selectedInstance={selectedInstance}
        onInstanceSelect={setSelectedInstance}
        onStopInstance={handleStopInstance}
        enhancedData={enhancedData}
        loadingDetails={loadingDetails}
      />
    </div>
  )
}