'use client'

import React, { useMemo, useState } from 'react'
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
} from 'recharts'
import { useDashboardStore } from '@/stores/useDashboardStore'
import { TANK, THRESHOLDS, SWAP_LIMITS } from '@/config/constants'

/* ------------------------------------------------------------------ */
/*  Custom tooltip                                                      */
/* ------------------------------------------------------------------ */
function StorageTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null

  return (
    <div
      className="px-2 py-1.5 rounded-sm"
      style={{
        background: 'rgba(255,255,255,0.96)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.06)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <p className="text-caption font-medium text-text-secondary mb-0.5">{label}시</p>
      {payload
        .filter((p: any) => p.value != null)
        .map((p: any, i: number) => (
          <div key={i} className="flex items-center gap-1.5">
            <span
              className="w-[8px] h-[2px] rounded-full flex-shrink-0"
              style={{ background: p.color }}
            />
            <span className="text-caption text-text-muted">{p.name}:</span>
            <span className="text-caption font-semibold tabular-nums text-text-primary">
              {typeof p.value === 'number' ? p.value.toFixed(1) : p.value} Gcal
            </span>
          </div>
        ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Legend item                                                          */
/* ------------------------------------------------------------------ */
function LegendItem({ color, label, dashed, bold }: { color: string; label: string; dashed?: boolean; bold?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <svg width="24" height="12" viewBox="0 0 24 12">
        <line x1="0" y1="6" x2="24" y2="6"
          stroke={color}
          strokeWidth={bold ? 4 : 2.5}
          strokeDasharray={dashed ? '6 3' : 'none'}
        />
      </svg>
      <span className="text-[12px] text-[#48484a] font-medium">{label}</span>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Simulation Controls                                                 */
/* ------------------------------------------------------------------ */
function SimulationControls() {
  const { simParams, simActive, setSimParams, runSimulation, clearSimulation } =
    useDashboardStore()

  // Auto-run simulation on any param change
  const handleParamChange = (params: Partial<typeof simParams>) => {
    setSimParams(params)
    if (!simActive) {
      // Auto-activate on first interaction
      setTimeout(() => useDashboardStore.getState().runSimulation(), 0)
    }
  }

  return (
    <div
      className="mx-3 mb-2 p-2 rounded-sm"
      style={{
        background: 'rgba(10, 132, 255, 0.04)',
        border: '1px solid rgba(10, 132, 255, 0.12)',
      }}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-body-sm font-semibold text-text-primary">시뮬레이션 설정</span>
        <div className="flex gap-1">
          {simActive && (
            <button
              onClick={clearSimulation}
              className="text-caption font-medium text-status-danger px-1.5 py-0.5 rounded-sm hover:bg-status-danger-bg transition-colors"
            >
              초기화
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {/* PLB */}
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1">
            <span className="text-caption text-text-muted">PLB</span>
            <span
              className="text-caption font-medium px-1 rounded"
              style={{ fontSize: 9, background: 'rgba(255,69,58,0.1)', color: '#FF453A' }}
            >
              비용 발생!
            </span>
          </div>
          <div className="flex gap-0.5">
            {[0, 1, 2].map((v) => (
              <button
                key={v}
                onClick={() => handleParamChange({ plb: v as 0 | 1 | 2 })}
                className={`flex-1 text-caption font-medium py-0.5 rounded-sm transition-colors ${
                  simParams.plb === v
                    ? 'bg-accent text-white'
                    : 'bg-surface-tertiary text-text-secondary hover:bg-separator'
                }`}
              >
                {v === 0 ? 'OFF' : `${v}기`}
              </button>
            ))}
          </div>
        </div>

        {/* HOB */}
        <div className="flex flex-col gap-0.5">
          <span className="text-caption text-text-muted">HOB</span>
          <div className="flex gap-0.5">
            {[0, 1, 2, 3].map((v) => (
              <button
                key={v}
                onClick={() => handleParamChange({ hob: v as 0 | 1 | 2 | 3 })}
                className={`flex-1 text-caption font-medium py-0.5 rounded-sm transition-colors ${
                  simParams.hob === v
                    ? 'bg-accent text-white'
                    : 'bg-surface-tertiary text-text-secondary hover:bg-separator'
                }`}
              >
                {v === 0 ? 'OFF' : `${v}`}
              </button>
            ))}
          </div>
        </div>

        {/* INT->WITH swap */}
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1">
            <span className="text-caption text-text-muted">INT&rarr;WITH</span>
            <span
              className="text-caption font-medium px-1 rounded"
              style={{ fontSize: 9, background: 'rgba(10,132,255,0.1)', color: '#0A84FF' }}
            >
              열교환
            </span>
          </div>
          <input
            type="range"
            min={SWAP_LIMITS.min}
            max={SWAP_LIMITS.max}
            step={SWAP_LIMITS.step}
            value={simParams.swapAmount}
            onChange={(e) => handleParamChange({ swapAmount: Number(e.target.value) })}
            className="w-full h-[4px] accent-accent"
          />
          <span className="text-caption tabular-nums text-text-secondary text-center">
            {simParams.swapAmount > 0 ? '+' : ''}{simParams.swapAmount} Gcal
          </span>
        </div>

        {/* WITH->INT withdrawal */}
        <div className="flex flex-col gap-0.5">
          <span className="text-caption text-text-muted">WITH&rarr;INT</span>
          <input
            type="range"
            min={0}
            max={30}
            step={5}
            value={simParams.withdAmount}
            onChange={(e) => handleParamChange({ withdAmount: Number(e.target.value) })}
            className="w-full h-[4px] accent-accent"
          />
          <span className="text-caption tabular-nums text-text-secondary text-center">
            {simParams.withdAmount} Gcal
          </span>
        </div>
      </div>

      {/* Sim result summary — always show when controls are open */}
      <SimResultSummary />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Sim result summary                                                  */
/* ------------------------------------------------------------------ */
function SimResultSummary() {
  const simResult = useDashboardStore((s) => s.simResult)
  if (!simResult) return null

  const isSafe = simResult.minStorage >= THRESHOLDS.minSafeStorage
  const lowerThreshold = TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)
  const isMarginal = simResult.minStorage >= THRESHOLDS.minSafeStorage && simResult.minStorage < lowerThreshold

  return (
    <div
      className="mt-1.5 p-1.5 rounded-sm flex items-center gap-3"
      style={{
        background: isSafe
          ? isMarginal ? 'rgba(255,159,10,0.08)' : 'rgba(48,209,88,0.08)'
          : 'rgba(255,69,58,0.08)',
        border: `1px solid ${isSafe ? (isMarginal ? 'rgba(255,159,10,0.2)' : 'rgba(48,209,88,0.2)') : 'rgba(255,69,58,0.2)'}`,
      }}
    >
      <div className="flex flex-col">
        <span className="text-caption text-text-muted">최종</span>
        <span className="text-body-sm font-bold tabular-nums">{simResult.finalStorage.toFixed(0)} Gcal</span>
      </div>
      <div className="w-px h-[28px] bg-separator" />
      <div className="flex flex-col">
        <span className="text-caption text-text-muted">최저</span>
        <span
          className="text-body-sm font-bold tabular-nums"
          style={{ color: !isSafe ? '#FF453A' : isMarginal ? '#FF9F0A' : '#30D158' }}
        >
          {simResult.minStorage.toFixed(0)} Gcal ({simResult.minStorageHour}시)
        </span>
      </div>
      <div className="w-px h-[28px] bg-separator" />
      <div className="flex flex-col">
        <span className="text-caption text-text-muted">안전 여부</span>
        <span
          className="text-body-sm font-bold"
          style={{ color: !isSafe ? '#FF453A' : isMarginal ? '#FF9F0A' : '#30D158' }}
        >
          {!isSafe ? '위험' : isMarginal ? '주의' : '안전'}
          {simResult.dangerHours.length > 0 && ` (위험 ${simResult.dangerHours.length}시간)`}
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Storage Chart                                                       */
/* ------------------------------------------------------------------ */
export default function StorageChart() {
  const data = useDashboardStore((s) => s.data)
  const simResult = useDashboardStore((s) => s.simResult)
  const simActive = useDashboardStore((s) => s.simActive)
  const visibleCases = useDashboardStore((s) => s.visibleCases)
  const [showSim, setShowSim] = useState(false)

  const activeTrigger = data?.activeTrigger ?? null

  const chartData = useMemo(() => {
    if (!data) return []
    return data.trajectory.map((tp, i) => ({
      hour: `${String(tp.hour).padStart(2, '0')}`,
      planStorage: tp.planStorage,
      actualStorage: tp.actualStorage,
      predictedStorage: tp.predictedStorage,
      case1Storage: visibleCases.has(1) ? tp.case1Storage : null,
      case2Storage: visibleCases.has(2) ? tp.case2Storage : null,
      case3Storage: visibleCases.has(3) ? tp.case3Storage : null,
      simStorage: simActive && simResult ? simResult.trajectory[i] : null,
    }))
  }, [data, simResult, simActive, visibleCases])

  // Data-driven Y-axis domain
  const yDomain = useMemo(() => {
    if (!chartData.length) return [0, 1000]
    const allVals = chartData.flatMap((d) =>
      [d.planStorage, d.actualStorage, d.predictedStorage, d.case1Storage, d.case2Storage, d.case3Storage, d.simStorage].filter(
        (v): v is number => v != null
      )
    )
    allVals.push(THRESHOLDS.minSafeStorage)

    const min = Math.min(...allVals)
    const max = Math.max(...allVals)
    const range = max - min || 100
    // 매우 타이트: 데이터가 차트를 꽉 채움
    const pad = range * 0.05
    return [Math.max(0, Math.round(min - pad)), Math.round(max + pad)]
  }, [chartData])

  const currentHour = data?.currentHour ?? 0
  const lowerThreshold = TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)

  if (!data) {
    return (
      <div
        className="h-[380px] animate-pulse"
        style={{
          background: 'linear-gradient(180deg, #f0f0f5, #e8e8ed)',
          borderRadius: 14,
        }}
      />
    )
  }

  // Find danger zone ranges for background highlighting
  const dangerRanges = data.dangerZones.map((dz) => ({
    x1: String(dz.startHour).padStart(2, '0'),
    x2: String(dz.endHour).padStart(2, '0'),
    severity: dz.severity,
  }))

  return (
    <div
      className="relative overflow-hidden card"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-2 pb-1">
        <div className="flex items-center gap-1.5">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="3" y="2" width="10" height="12" rx="2" stroke="#0A84FF" strokeWidth="1.5" />
            <path d="M3 10h10" stroke="#0A84FF" strokeWidth="1" strokeDasharray="2 2" />
          </svg>
          <span className="text-body font-semibold text-text-primary">축열조 수위 현황 (24시간)</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Legend */}
          <LegendItem color="#0A84FF" label="실적" bold />
          <LegendItem color="#7ab8f5" label="계획" dashed />
          <LegendItem color="#FF9F0A" label="예측" dashed />
          {simActive && <LegendItem color="#30D158" label="시뮬레이션" bold />}

          {/* Sim toggle */}
          <button
            onClick={() => setShowSim(!showSim)}
            className={`text-caption font-medium px-1.5 py-0.5 rounded-sm transition-colors ${
              showSim
                ? 'bg-accent text-white'
                : 'bg-surface-tertiary text-text-secondary hover:bg-separator'
            }`}
          >
            SIM
          </button>
        </div>
      </div>

      {/* Chart */}
      <div className="px-1" style={{ height: 340 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 24, right: 55, left: 50, bottom: 8 }}>
            <defs>
              <linearGradient id="dangerBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF453A" stopOpacity={0.06} />
                <stop offset="100%" stopColor="#FF453A" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="cautionBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF9F0A" stopOpacity={0.06} />
                <stop offset="100%" stopColor="#FF9F0A" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" vertical={false} />

            <XAxis
              dataKey="hour"
              tick={{ fontSize: 12, fill: '#48484a' }}
              axisLine={{ stroke: 'rgba(0,0,0,0.06)' }}
              tickLine={false}
              interval={2}
            />
            <YAxis
              domain={yDomain}
              tick={{ fontSize: 12, fill: '#48484a' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `${v}`}
              width={45}
            />

            <Tooltip content={<StorageTooltip />} />

            {/* Danger zone backgrounds */}
            {dangerRanges.map((rng, i) => (
              <ReferenceArea
                key={i}
                x1={rng.x1}
                x2={rng.x2}
                fill={rng.severity === 'danger' ? 'rgba(255,69,58,0.06)' : 'rgba(255,159,10,0.06)'}
                strokeOpacity={0}
              />
            ))}

            {/* Reference lines */}
            <ReferenceLine
              y={THRESHOLDS.minSafeStorage}
              stroke="#FF453A"
              strokeWidth={1}
              strokeDasharray="6 4"
              label={{
                value: `위험선 ${THRESHOLDS.minSafeStorage}`,
                position: 'right',
                fill: '#FF453A',
                fontSize: 11,
              }}
            />
            <ReferenceLine
              y={lowerThreshold}
              stroke="#FF9F0A"
              strokeWidth={1}
              strokeDasharray="6 4"
              label={{
                value: `하한선 ${Math.round(lowerThreshold)}`,
                position: 'right',
                fill: '#FF9F0A',
                fontSize: 11,
              }}
            />

            {/* Current hour reference */}
            <ReferenceLine
              x={String(currentHour).padStart(2, '0')}
              stroke="#0A84FF"
              strokeWidth={1}
              strokeDasharray="4 3"
              label={{
                value: '현재',
                position: 'top',
                fill: '#0A84FF',
                fontSize: 10,
              }}
            />

            {/* Trigger hour marker (red dashed vertical line) */}
            {activeTrigger?.hour != null && (
              <ReferenceLine
                x={String(activeTrigger.hour).padStart(2, '0')}
                stroke="#FF453A"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                label={{
                  value: '트리거',
                  position: 'top',
                  fill: '#FF453A',
                  fontSize: 10,
                }}
              />
            )}

            {/* Plan storage (dashed light blue) */}
            <Line
              type="monotone"
              dataKey="planStorage"
              name="계획"
              stroke="#7ab8f5"
              strokeWidth={2.5}
              strokeDasharray="8 4"
              dot={false}
              isAnimationActive={false}
            />

            {/* Predicted storage (dashed amber, ALL 24 hours) */}
            <Line
              type="monotone"
              dataKey="predictedStorage"
              name="예측"
              stroke="#FF9F0A"
              strokeWidth={2.5}
              strokeDasharray="6 3"
              dot={false}
              isAnimationActive={false}
              connectNulls
            />

            {/* Actual storage (solid blue BOLD) */}
            <Line
              type="monotone"
              dataKey="actualStorage"
              name="실적"
              stroke="#0A84FF"
              strokeWidth={4}
              dot={false}
              isAnimationActive={false}
              connectNulls
            />

            {/* Case lines — 굵게 */}
            {visibleCases.has(1) && (
              <Line
                type="monotone"
                dataKey="case1Storage"
                name="안전 우선"
                stroke="#5E5CE6"
                strokeWidth={2.5}
                strokeDasharray="6 3"
                dot={false}
                isAnimationActive={false}
                connectNulls
              />
            )}
            {visibleCases.has(2) && (
              <Line
                type="monotone"
                dataKey="case2Storage"
                name="균형 대응"
                stroke="#30D158"
                strokeWidth={2.5}
                strokeDasharray="6 3"
                dot={false}
                isAnimationActive={false}
                connectNulls
              />
            )}
            {visibleCases.has(3) && (
              <Line
                type="monotone"
                dataKey="case3Storage"
                name="비용 최적"
                stroke="#FF453A"
                strokeWidth={2.5}
                strokeDasharray="6 3"
                dot={false}
                isAnimationActive={false}
                connectNulls
              />
            )}

            {/* Simulation line — 가장 굵게 */}
            {simActive && (
              <Line
                type="monotone"
                dataKey="simStorage"
                name="시뮬레이션"
                stroke="#30D158"
                strokeWidth={3.5}
                dot={false}
                isAnimationActive={false}
                connectNulls
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* 24시간 위험 히트맵 — 차트 바로 아래, 시간축과 정렬 */}
      <div className="px-[62px] pr-[57px] pb-1">
        <div className="flex gap-[1px]">
          {(data.riskForecast ?? []).map((rf) => (
            <div
              key={rf.hour}
              className={`flex-1 h-[6px] rounded-[2px] ${rf.hour === currentHour ? 'ring-1 ring-offset-1 ring-[#0A84FF]' : ''}`}
              style={{
                backgroundColor: rf.riskLevel === 'danger' ? '#FF453A' : rf.riskLevel === 'caution' ? '#FF9F0A' : '#D1D5DB',
              }}
              title={`${rf.hour}시 — ${rf.predictedStorage} Gcal (${rf.riskLevel === 'safe' ? '안전' : rf.riskLevel === 'caution' ? '주의' : '위험'})`}
            />
          ))}
        </div>
      </div>

      {/* Simulation controls (collapsible) */}
      {showSim && <SimulationControls />}

      {/* Trigger banner at bottom */}
      {activeTrigger && (
        <div
          className="mx-3 mb-2 px-2 py-1.5 rounded-sm flex items-center gap-2 animate-slide-up"
          style={{
            background:
              activeTrigger.severity === 'critical'
                ? 'rgba(255, 69, 58, 0.08)'
                : activeTrigger.severity === 'warning'
                  ? 'rgba(255, 159, 10, 0.08)'
                  : 'rgba(10, 132, 255, 0.08)',
            border: `1px solid ${
              activeTrigger.severity === 'critical'
                ? 'rgba(255, 69, 58, 0.2)'
                : activeTrigger.severity === 'warning'
                  ? 'rgba(255, 159, 10, 0.2)'
                  : 'rgba(10, 132, 255, 0.2)'
            }`,
          }}
        >
          <span style={{ fontSize: 16 }}>
            {activeTrigger.severity === 'critical' ? '\u26A0\uFE0F' : activeTrigger.severity === 'warning' ? '\u26A0\uFE0F' : '\u2139\uFE0F'}
          </span>
          <div className="flex-1 min-w-0">
            <span className="text-body-sm font-semibold text-text-primary">{activeTrigger.title}</span>
            <span className="text-caption text-text-muted ml-1.5">{activeTrigger.description}</span>
          </div>
        </div>
      )}
    </div>
  )
}
