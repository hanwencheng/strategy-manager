'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Rocket,
  Activity,
  Wallet,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Cog,
  TrendingUp
} from 'lucide-react'
import EnvironmentStatus from './EnvironmentStatus'

const navItems = [
  { href: '/strategy', label: 'Strategy', icon: BarChart3 },
  { href: '/backtesting', label: 'Backtesting', icon: TrendingUp },
  { href: '/deployment', label: 'Deployment', icon: Rocket },
  { href: '/instances', label: 'Instances', icon: Activity },
  { href: '/portfolio', label: 'Portfolio', icon: Wallet },
  { href: '/settings', label: 'Settings', icon: Cog },
]

export default function Navigation() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <nav className={`fixed left-0 top-0 h-full bg-dark-200 border-r border-dark-400 transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}`}>
      <div className="p-6">
        {/* Logo */}
        <div className="flex items-center justify-between mb-8">
          {!collapsed && (
            <div className="flex flex-col">
              <h1 className="text-xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                CryptoMind
              </h1>
              <p className="text-sm text-gray-400">Strategy Manager</p>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-lg bg-dark-300 hover:bg-dark-400 transition-colors"
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Navigation Items */}
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center p-3 rounded-lg transition-all duration-200 group ${
                    isActive
                      ? 'nav-active'
                      : 'hover:bg-dark-300 text-gray-300 hover:text-white'
                  }`}
                >
                  <Icon size={20} className={`${collapsed ? '' : 'mr-3'}`} />
                  {!collapsed && (
                    <span className="font-medium">{item.label}</span>
                  )}
                  {collapsed && (
                    <div className="absolute left-16 bg-dark-300 px-2 py-1 rounded text-sm opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {item.label}
                    </div>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>

        {/* Environment Status */}
        {!collapsed && (
          <div className="mt-8 space-y-3">
            <div className="text-sm text-gray-400 font-medium">API Environment</div>
            <EnvironmentStatus />
          </div>
        )}

        {/* Collapsed Environment Status */}
        {collapsed && (
          <div className="mt-8">
            <EnvironmentStatus />
          </div>
        )}
      </div>
    </nav>
  )
}