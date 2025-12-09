'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

// Dynamically import Chart.js components to avoid SSR issues
export const Line = dynamic(
  () => import('react-chartjs-2').then((mod) => mod.Line),
  { ssr: false }
)

export const Chart = dynamic(
  () => import('react-chartjs-2').then((mod) => mod.Chart),
  {
    ssr: false,
    loading: () => <div className="h-96 flex items-center justify-center text-gray-500">Loading chart...</div>
  }
)

export const useChartSetup = () => {
  const [chartReady, setChartReady] = useState(false)

  useEffect(() => {
    const registerChartJs = async () => {
      if (typeof window !== 'undefined') {
        const chartjs = await import('chart.js')
        const ChartJS = chartjs.Chart
        const { CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, TimeScale, ScatterController } = chartjs
        const { CandlestickController, CandlestickElement, OhlcController, OhlcElement } = await import('chartjs-chart-financial')
        const zoomPlugin = (await import('chartjs-plugin-zoom')).default
        await import('chartjs-adapter-luxon')

        ChartJS.register(
          CategoryScale,
          LinearScale,
          PointElement,
          LineElement,
          Title,
          Tooltip,
          Legend,
          TimeScale,
          ScatterController,
          CandlestickController,
          CandlestickElement,
          OhlcController,
          OhlcElement,
          zoomPlugin
        )

        setChartReady(true)
      }
    }

    registerChartJs()
  }, [])

  return chartReady
}