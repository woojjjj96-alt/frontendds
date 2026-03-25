'use client'

import React, { useState, useMemo } from 'react'
import { useDashboardStore } from '@/stores/useDashboardStore'
import { TANK, THRESHOLDS } from '@/config/constants'

/* ------------------------------------------------------------------ */
/*  Helpers                                                             */
/* ------------------------------------------------------------------ */
function getStorageColor(storage: number): string {
  if (storage <= THRESHOLDS.minSafeStorage) return '#FF453A'
  const lowerThreshold = TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)
  if (storage <= lowerThreshold) return '#FF9F0A'
  return '#30D158'
}

function getRiskBadge(level: 'safe' | 'caution' | 'danger') {
  const config = {
    safe: { label: '안전', bg: 'rgba(48,209,88,0.1)', color: '#30D158' },
    caution: { label: '주의', bg: 'rgba(255,159,10,0.1)', color: '#FF9F0A' },
    danger: { label: '위험', bg: 'rgba(255,69,58,0.1)', color: '#FF453A' },
  }
  const c = config[level]
  return (
    <span
      className="text-caption font-semibold px-1 py-0.5 rounded"
      style={{ background: c.bg, color: c.color, fontSize: 10 }}
    >
      {c.label}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/*  Hourly Summary Table                                                */
/* ------------------------------------------------------------------ */
export default function HourlySummary() {
  const data = useDashboardStore((s) => s.data)
  const [isDetailed, setIsDetailed] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  const rows = useMemo(() => {
    if (!data) return []
    return data.plan.map((planRow, h) => {
      const tp = data.trajectory[h]
      const rf = data.riskForecast[h]
      const pred = data.predictions[h]
      const dc = data.demandComparison[h]

      return {
        hour: h,
        timeLabel: `${String(h).padStart(2, '0')}:00`,
        isPast: h <= data.currentHour,
        isCurrent: h === data.currentHour,

        // Simple columns
        planDemand: planRow.supply_heat_demand,
        forecastDemand: pred.supply_heat,
        demandDiff: dc.diff,
        planStorage: tp.planStorage,
        actualStorage: tp.actualStorage,
        predictedStorage: tp.predictedStorage,
        deviation: tp.deviation,
        riskLevel: rf.riskLevel,
        riskScore: rf.riskScore,

        // Detailed columns
        chpHeat: planRow.chp_heat,
        wholesale: planRow.wholesale,
        swapDir: planRow.swap_direction,
        swapAmount: planRow.swap_amount,
        plbStatus: planRow.plb_status,
        hobStatus: planRow.hob_status,
        cumulativeDiff: dc.cumulativeDiff,
      }
    })
  }, [data])

  if (!data) {
    return (
      <div
        className="h-[60px] animate-pulse"
        style={{
          background: 'linear-gradient(180deg, #f0f0f5, #e8e8ed)',
          borderRadius: 14,
        }}
      />
    )
  }

  return (
    <div
      className="overflow-hidden card"
    >
      {/* Header with toggle */}
      <div
        className="flex items-center justify-between px-3 py-1.5 cursor-pointer select-none"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <div className="flex items-center gap-1.5">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="transition-transform"
            style={{ transform: isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)' }}
          >
            <path d="M4 6l4 4 4-4" stroke="#8e8e93" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-body font-semibold text-text-primary">24시간 운영 요약</span>
          <span className="text-caption text-text-muted">({data.currentHour}시 기준)</span>
        </div>

        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setIsDetailed(!isDetailed)
              }}
              className={`text-caption font-medium px-1.5 py-0.5 rounded-sm transition-colors ${
                isDetailed
                  ? 'bg-accent text-white'
                  : 'bg-surface-tertiary text-text-secondary hover:bg-separator'
              }`}
            >
              {isDetailed ? '상세' : '간략'}
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      {!isCollapsed && (
        <div className="overflow-x-auto scrollbar-thin pb-2 px-2">
          <table className="w-full min-w-[700px]" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr>
                <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-left sticky left-0 bg-white z-10" style={{ minWidth: 60 }}>시간</th>
                <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-right">수요 계획</th>
                <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-right">수요 예측</th>
                <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-right">차이</th>
                <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-right">계획 축열</th>
                <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-right">실적/예측</th>
                <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-right">편차</th>
                <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-center">위험</th>

                {isDetailed && (
                  <>
                    <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-right">CHP</th>
                    <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-right">도매</th>
                    <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-center">열교환</th>
                    <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-center">PLB</th>
                    <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-center">HOB</th>
                    <th className="text-caption text-text-muted font-medium px-1.5 py-1 text-right">누적 차</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const storageVal = row.actualStorage ?? row.predictedStorage ?? row.planStorage
                const storageColor = getStorageColor(storageVal)

                return (
                  <tr
                    key={row.hour}
                    className="border-t border-separator transition-colors"
                    style={{
                      background: row.isCurrent
                        ? 'rgba(10, 132, 255, 0.05)'
                        : row.isPast
                          ? 'transparent'
                          : 'rgba(0,0,0,0.01)',
                      opacity: row.isPast && !row.isCurrent ? 0.7 : 1,
                    }}
                  >
                    <td className="text-caption font-medium px-1.5 py-1 text-left sticky left-0 z-10" style={{ background: row.isCurrent ? 'rgba(10,132,255,0.05)' : 'white' }}>
                      <div className="flex items-center gap-0.5">
                        {row.isCurrent && (
                          <span className="w-[5px] h-[5px] rounded-full bg-accent flex-shrink-0" />
                        )}
                        <span className={`tabular-nums ${row.isCurrent ? 'text-accent font-bold' : 'text-text-primary'}`}>
                          {row.timeLabel}
                        </span>
                      </div>
                    </td>

                    <td className="text-caption tabular-nums text-text-secondary px-1.5 py-1 text-right">
                      {row.planDemand.toFixed(1)}
                    </td>
                    <td className="text-caption tabular-nums text-text-secondary px-1.5 py-1 text-right">
                      {row.forecastDemand.toFixed(1)}
                    </td>
                    <td className="text-caption tabular-nums px-1.5 py-1 text-right" style={{
                      color: Math.abs(row.demandDiff) > 10 ? '#FF453A' : Math.abs(row.demandDiff) > 5 ? '#FF9F0A' : '#8e8e93',
                    }}>
                      {row.demandDiff > 0 ? '+' : ''}{row.demandDiff.toFixed(1)}
                    </td>

                    <td className="text-caption tabular-nums text-text-secondary px-1.5 py-1 text-right">
                      {row.planStorage.toFixed(0)}
                    </td>
                    <td className="text-caption tabular-nums font-medium px-1.5 py-1 text-right" style={{ color: storageColor }}>
                      {storageVal.toFixed(0)}
                    </td>
                    <td className="text-caption tabular-nums px-1.5 py-1 text-right" style={{
                      color: Math.abs(row.deviation) > THRESHOLDS.deviationCritical ? '#FF453A'
                        : Math.abs(row.deviation) > THRESHOLDS.deviationWarning ? '#FF9F0A'
                          : '#8e8e93',
                    }}>
                      {row.deviation > 0 ? '+' : ''}{row.deviation.toFixed(1)}
                    </td>
                    <td className="text-caption px-1.5 py-1 text-center">
                      {getRiskBadge(row.riskLevel)}
                    </td>

                    {isDetailed && (
                      <>
                        <td className="text-caption tabular-nums text-text-secondary px-1.5 py-1 text-right">
                          {row.chpHeat.toFixed(1)}
                        </td>
                        <td className="text-caption tabular-nums text-text-secondary px-1.5 py-1 text-right">
                          {row.wholesale.toFixed(1)}
                        </td>
                        <td className="text-caption tabular-nums px-1.5 py-1 text-center">
                          {row.swapDir === 'none' ? (
                            <span className="text-text-muted">-</span>
                          ) : (
                            <span style={{ color: row.swapDir === 'receive' ? '#0A84FF' : '#FF9F0A' }}>
                              {row.swapDir === 'receive' ? '+' : '-'}{row.swapAmount}
                            </span>
                          )}
                        </td>
                        <td className="text-caption px-1.5 py-1 text-center">
                          {row.plbStatus === 'off' ? (
                            <span className="text-text-muted">OFF</span>
                          ) : (
                            <span className="font-medium" style={{ color: '#FF453A' }}>{row.plbStatus.toUpperCase()}</span>
                          )}
                        </td>
                        <td className="text-caption px-1.5 py-1 text-center">
                          {row.hobStatus ? (
                            <span className="font-medium" style={{ color: '#FF9F0A' }}>ON</span>
                          ) : (
                            <span className="text-text-muted">OFF</span>
                          )}
                        </td>
                        <td className="text-caption tabular-nums px-1.5 py-1 text-right" style={{
                          color: Math.abs(row.cumulativeDiff) > 30 ? '#FF453A' : Math.abs(row.cumulativeDiff) > 15 ? '#FF9F0A' : '#8e8e93',
                        }}>
                          {row.cumulativeDiff > 0 ? '+' : ''}{row.cumulativeDiff.toFixed(1)}
                        </td>
                      </>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
