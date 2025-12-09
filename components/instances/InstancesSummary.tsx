import { Play, TrendingUp, TrendingDown, DollarSign, Target } from 'lucide-react'
import { BotStatus } from '@/types/instances'

interface InstancesSummaryProps {
  instances: BotStatus[]
}

const InstancesSummary: React.FC<InstancesSummaryProps> = ({ instances }) => {
  const getPnlColor = (pnl: number) => {
    if (pnl > 0) return 'text-primary'
    if (pnl < 0) return 'text-danger'
    return 'text-gray-400'
  }

  const formatPnl = (pnl: number) => {
    const sign = pnl >= 0 ? '+' : ''
    return `${sign}$${pnl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const calculateTotalPnl = () => {
    return instances.reduce((total, instance) => total + instance.pnl, 0)
  }

  const calculateTotalVolume = () => {
    return instances.reduce((total, instance) => total + instance.total_volume, 0)
  }

  const getRunningCount = () => {
    return instances.filter(instance => instance.status.toLowerCase() === 'running').length
  }

  const totalPnl = calculateTotalPnl()

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-400">Active Instances</p>
            <p className="text-2xl font-bold text-primary">{getRunningCount()}</p>
          </div>
          <Play className="text-primary" size={24} />
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-400">Total P&L</p>
            <p className={`text-2xl font-bold ${getPnlColor(totalPnl)}`}>
              {formatPnl(totalPnl)}
            </p>
          </div>
          {totalPnl >= 0 ? (
            <TrendingUp className="text-primary" size={24} />
          ) : (
            <TrendingDown className="text-danger" size={24} />
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-400">Total Volume</p>
            <p className="text-2xl font-bold text-light">
              ${calculateTotalVolume().toLocaleString()}
            </p>
          </div>
          <DollarSign className="text-secondary" size={24} />
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-400">Total Instances</p>
            <p className="text-2xl font-bold text-light">{instances.length}</p>
          </div>
          <Target className="text-accent" size={24} />
        </div>
      </div>
    </div>
  )
}

export default InstancesSummary