'use client'

import React, { useEffect, useState } from 'react'
import { useDashboardStore } from '@/stores/useDashboardStore'
import { useGuideStore } from '@/stores/useGuideStore'

export default function DashboardHeader() {
  const data = useDashboardStore((s) => s.data)
  const [clock, setClock] = useState('')

  useEffect(() => {
    function tick() {
      const now = new Date()
      setClock(
        now.toLocaleTimeString('ko-KR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      )
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const guideActive = useGuideStore((s) => s.active)
  const guideHydrated = useGuideStore((s) => s.hydrated)
  const hydrateGuide = useGuideStore((s) => s.hydrate)
  const toggleGuide = useGuideStore((s) => s.toggle)

  useEffect(() => {
    if (!guideHydrated) hydrateGuide()
  }, [guideHydrated, hydrateGuide])

  const overallStatus = data?.overallStatus ?? 'normal'
  const riskETA = data?.riskETA ?? null
  const activeTrigger = data?.activeTrigger ?? null

  const statusConfig = {
    normal: { label: '정상', bg: 'bg-status-safe-bg', text: 'text-status-safe', dot: 'bg-status-safe' },
    caution: { label: '주의', bg: 'bg-status-caution-bg', text: 'text-status-caution', dot: 'bg-status-caution' },
    danger: { label: '위험', bg: 'bg-status-danger-bg', text: 'text-status-danger', dot: 'bg-status-danger' },
  }

  const sc = statusConfig[overallStatus]

  return (
    <header className="flex items-center justify-between px-4" style={{ height: 48 }}>
      {/* Left: Title + subtitle */}
      <div className="flex items-center gap-2">
        <span className="font-bold text-text-primary" style={{ fontSize: 18 }}>
          대시보드
        </span>
        <span className="text-body-sm text-text-muted">열 운영 현황</span>
      </div>

      {/* Right: Risk ETA + status badge + clock */}
      <div className="flex items-center gap-3">
        {/* Risk ETA pill */}
        {activeTrigger && riskETA !== null && (
          <div
            className="flex items-center gap-1.5 px-2 py-1 rounded-full"
            style={{
              background: overallStatus === 'danger'
                ? 'rgba(255, 69, 58, 0.12)'
                : 'rgba(255, 159, 10, 0.12)',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6.5" stroke={overallStatus === 'danger' ? '#FF453A' : '#FF9F0A'} strokeWidth="1.5" />
              <path d="M8 4.5V8.5L10.5 10" stroke={overallStatus === 'danger' ? '#FF453A' : '#FF9F0A'} strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span
              className="text-body-sm font-semibold tabular-nums"
              style={{ color: overallStatus === 'danger' ? '#FF453A' : '#FF9F0A' }}
            >
              위험 {riskETA}시간 후
            </span>
          </div>
        )}

        {/* Guide toggle */}
        <button
          onClick={toggleGuide}
          className={`text-[11px] font-medium px-2 py-0.5 rounded-full transition-colors ${
            guideActive
              ? 'bg-accent/10 text-accent border border-accent/20'
              : 'text-text-muted hover:text-text-secondary hover:bg-surface-tertiary'
          }`}
        >
          {guideActive ? '가이드 ON' : '가이드'}
        </button>

        {/* Status badge */}
        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full ${sc.bg}`}>
          <span className={`w-[6px] h-[6px] rounded-full ${sc.dot}`} />
          <span className={`text-body-sm font-medium ${sc.text}`}>{sc.label}</span>
        </div>

        {/* Clock */}
        <span
          className="text-body-sm tabular-nums text-text-secondary"
          style={{ fontFamily: '"SF Mono", "Cascadia Code", "Fira Code", monospace' }}
        >
          {clock}
        </span>
      </div>
    </header>
  )
}
