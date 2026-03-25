'use client'

import React from 'react'
import { useDashboardStore } from '@/stores/useDashboardStore'
import { TANK, THRESHOLDS } from '@/config/constants'

/* ------------------------------------------------------------------ */
/*  Single KPI Card                                                     */
/* ------------------------------------------------------------------ */
interface KpiCardProps {
  label: string
  value: string
  sub?: string
  barColor: string
  icon?: React.ReactNode
}

function KpiCard({ label, value, sub, barColor, icon }: KpiCardProps) {
  return (
    <div
      className="relative overflow-hidden flex flex-col min-w-0 card"
    >
      <div className="px-2 pt-1.5 pb-2 flex flex-col gap-0.5">
        {/* Label */}
        <div className="flex items-center gap-1">
          {icon}
          <span
            className="text-text-muted font-medium truncate"
            style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em' }}
          >
            {label}
          </span>
        </div>

        {/* Value */}
        <span
          className="text-text-primary font-bold tabular-nums truncate"
          style={{ fontSize: 20, lineHeight: 1.1, letterSpacing: '-0.02em' }}
        >
          {value}
        </span>

        {/* Sub text */}
        {sub && (
          <span className="text-text-muted truncate" style={{ fontSize: 11 }}>
            {sub}
          </span>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  KPI Strip                                                           */
/* ------------------------------------------------------------------ */
export default function KpiStrip() {
  const data = useDashboardStore((s) => s.data)

  if (!data) {
    return (
      <div className="grid grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-[100px] animate-pulse"
            style={{
              background: 'linear-gradient(180deg, #f0f0f5, #e8e8ed)',
              borderRadius: 14,
            }}
          />
        ))}
      </div>
    )
  }

  const storagePct = ((data.currentStorage / TANK.totalCapacity) * 100).toFixed(1)
  const deviationAbs = Math.abs(data.planDeviation)
  const deviationSign = data.planDeviation >= 0 ? '+' : '-'

  // Equipment status
  const plbCount = (data.plb1Running ? 1 : 0) + (data.plb2Running ? 1 : 0)
  const hobCount = data.hobCount

  // Risk summary: count danger zones and earliest response time
  const dangerZoneCount = data.dangerZones.length
  const earliestResponse = data.dangerZones.length > 0
    ? data.dangerZones[0].optimalResponseTime
    : null

  // Risk ETA
  const riskETA = data.riskETA

  // Determine bar colors
  const storageBarColor = data.currentStorage < THRESHOLDS.minSafeStorage
    ? '#FF453A'
    : data.currentStorage < TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)
      ? '#FF9F0A'
      : '#0A84FF'

  const deviationBarColor = deviationAbs >= THRESHOLDS.deviationCritical
    ? '#FF453A'
    : deviationAbs >= THRESHOLDS.deviationWarning
      ? '#FF9F0A'
      : '#30D158'

  // Risk heatmap data
  const riskForecast = data.riskForecast
  const dangerZones = data.dangerZones
  const currentHour = data.currentHour

  const riskColorMap: Record<string, string> = {
    safe: '#D1D5DB',
    caution: '#FF9F0A',
    danger: '#FF453A',
  }

  const riskLabelMap: Record<string, string> = {
    safe: '안전',
    caution: '주의',
    danger: '위험',
  }

  // Find earliest response times from danger zones
  const earliestOptimal = dangerZones.length > 0 ? dangerZones[0].optimalResponseTime : null
  const earliestLatest = dangerZones.length > 0 ? dangerZones[0].latestResponseTime : null

  return (
    <div>
      {/* KPI Cards */}
      <div className="grid grid-cols-6 gap-3">
        {/* 1. Storage */}
        <KpiCard
          label="축열조 보유량"
          value={`${Math.round(data.currentStorage)}`}
          sub={`${storagePct}% / ${TANK.totalCapacity} Gcal`}
          barColor={storageBarColor}
          icon={
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <rect x="3" y="2" width="10" height="12" rx="2" stroke="#8e8e93" strokeWidth="1.2" />
              <rect x="5" y={16 - 2 - Math.min(8, (data.currentStorage / TANK.totalCapacity) * 8)} width="6" height={Math.min(8, (data.currentStorage / TANK.totalCapacity) * 8)} rx="1" fill={storageBarColor} fillOpacity="0.5" />
            </svg>
          }
        />

        {/* 2. Plan deviation */}
        <KpiCard
          label="계획 대비 차이"
          value={`${deviationSign}${deviationAbs.toFixed(1)}`}
          sub={`Gcal (${data.planDeviation >= 0 ? '초과' : '부족'})`}
          barColor={deviationBarColor}
        />

        {/* 3. Equipment */}
        <KpiCard
          label="설비 현황"
          value={`PLB ${plbCount} / HOB ${hobCount}`}
          sub={plbCount > 0 ? 'PLB 기동 중 (비용 발생)' : '보조설비 미기동'}
          barColor={plbCount > 0 ? '#FF9F0A' : '#30D158'}
        />

        {/* 4. Outdoor temp */}
        <KpiCard
          label="외기 온도"
          value={`${data.outdoorTemp.toFixed(1)}\u00B0`}
          sub={data.outdoorTemp < 0 ? '영하 — 수요 증가' : data.outdoorTemp < 5 ? '저온 — 수요 증가 예상' : '보통'}
          barColor={data.outdoorTemp < 0 ? '#FF453A' : data.outdoorTemp < 5 ? '#FF9F0A' : '#0A84FF'}
        />

        {/* 5. Risk prediction */}
        <KpiCard
          label="위험 예측"
          value={riskETA !== null ? `${riskETA}시간 후` : '위험 없음'}
          sub={riskETA !== null ? '축열량 하락 예상' : '24시간 내 안전'}
          barColor={riskETA !== null ? (riskETA <= 3 ? '#FF453A' : '#FF9F0A') : '#30D158'}
        />

        {/* 6. 24h risk summary */}
        <KpiCard
          label="24시간 위험 요약"
          value={dangerZoneCount > 0 ? `${dangerZoneCount}개 구간` : '안전'}
          sub={earliestResponse ? `대응 시한: ${earliestResponse}` : '위험 구간 없음'}
          barColor={dangerZoneCount > 0 ? '#FF453A' : '#30D158'}
        />
      </div>

      {/* 히트맵은 StorageChart 안으로 이동됨 */}
    </div>
  )
}
