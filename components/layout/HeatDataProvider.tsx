'use client'

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react'
import type { DashboardData } from '@/types/dashboard'
import { generateDashboardData } from '@/lib/mockData'
import { useDashboardStore } from '@/stores/useDashboardStore'

// --- Refresh interval: 5 minutes ---
const REFRESH_INTERVAL_MS = 5 * 60 * 1000

// --- Context type ---
interface HeatDataContextValue {
  data: DashboardData | null
  lastUpdate: Date | null
  isConnected: boolean
  refresh: () => void
}

const HeatDataContext = createContext<HeatDataContextValue>({
  data: null,
  lastUpdate: null,
  isConnected: false,
  refresh: () => {},
})

export function useHeatData(): HeatDataContextValue {
  return useContext(HeatDataContext)
}

// --- Provider component ---
export function HeatDataProvider({ children }: { children: React.ReactNode }) {
  const setData = useDashboardStore((s) => s.setData)
  const [localData, setLocalData] = useState<DashboardData | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const refresh = useCallback(() => {
    try {
      const data = generateDashboardData()
      setLocalData(data)
      setData(data)
      setLastUpdate(data.lastUpdate)
      setIsConnected(true)
    } catch (err) {
      console.error('[HeatDataProvider] Failed to generate data:', err)
      setIsConnected(false)
    }
  }, [setData])

  // Initial load
  useEffect(() => {
    refresh()
  }, [refresh])

  // Auto-refresh every 5 minutes
  useEffect(() => {
    intervalRef.current = setInterval(refresh, REFRESH_INTERVAL_MS)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [refresh])

  return (
    <HeatDataContext.Provider value={{ data: localData, lastUpdate, isConnected, refresh }}>
      {children}
    </HeatDataContext.Provider>
  )
}
