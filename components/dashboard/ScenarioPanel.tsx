'use client'

import React, { useMemo } from 'react'
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { useDashboardStore } from '@/stores/useDashboardStore'
import { TANK, THRESHOLDS } from '@/config/constants'

/* ------------------------------------------------------------------ */
/*  Custom tooltip for scenario chart                                   */
/* ------------------------------------------------------------------ */
function ScenarioTooltip({ active, payload, label }: any) {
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
            <span className="w-[8px] h-[2px] rounded-full flex-shrink-0" style={{ background: p.color }} />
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
/*  Action timeline                                                     */
/* ------------------------------------------------------------------ */
function ActionTimeline({ caseNum, color }: { caseNum: number; color: string }) {
  const data = useDashboardStore((s) => s.data)
  const rec = data?.recommendations.find((r) => r.caseNumber === caseNum)
  if (!rec) return null

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1 mb-0.5">
        <span className="w-[8px] h-[8px] rounded-full flex-shrink-0" style={{ background: color }} />
        <span className="text-body-sm font-semibold text-text-primary">
          Case {caseNum}: {rec.strategyLabel}
        </span>
        <span className="text-caption text-text-muted ml-auto">
          {rec.whyRecommended}
        </span>
      </div>

      {/* Actions as compact timeline */}
      <div className="flex gap-0.5 flex-wrap">
        {rec.actions.map((act, i) => (
          <div
            key={i}
            className="px-1.5 py-0.5 rounded text-caption"
            style={{ background: `${color}10`, border: `1px solid ${color}20` }}
          >
            <span className="font-medium" style={{ color }}>{act.startHour}-{act.endHour}시</span>
            <span className="text-text-muted ml-1">
              {act.swapDirection === 'receive' ? `+${act.swapAmount}` : act.swapDirection === 'send' ? `-${act.swapAmount}` : '0'} Gcal
              {act.plbAction !== 'PLB 미기동' ? ` / ${act.plbAction}` : ''}
              {act.hobAction !== 'HOB 미기동' ? ` / ${act.hobAction}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Scenario Panel                                                      */
/* ------------------------------------------------------------------ */
export default function ScenarioPanel() {
  const data = useDashboardStore((s) => s.data)
  const simResult = useDashboardStore((s) => s.simResult)
  const simActive = useDashboardStore((s) => s.simActive)

  const chartData = useMemo(() => {
    if (!data) return []
    return data.trajectory.map((tp, i) => ({
      hour: `${String(tp.hour).padStart(2, '0')}`,
      planStorage: tp.planStorage,
      predictedStorage: tp.predictedStorage,
      case1: tp.case1Storage,
      case2: tp.case2Storage,
      case3: tp.case3Storage,
      sim: simActive && simResult ? simResult.trajectory[i] : null,
    }))
  }, [data, simResult, simActive])

  // Data-driven Y domain
  const yDomain = useMemo(() => {
    if (!chartData.length) return [0, 1000]
    const allVals = chartData.flatMap((d) =>
      [d.planStorage, d.predictedStorage, d.case1, d.case2, d.case3, d.sim].filter(
        (v): v is number => v != null
      )
    )
    allVals.push(THRESHOLDS.minSafeStorage)
    const lowerThreshold = TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)
    allVals.push(lowerThreshold)

    const min = Math.min(...allVals)
    const max = Math.max(...allVals)
    const padding = (max - min) * 0.12
    return [Math.max(0, Math.floor((min - padding) / 50) * 50), Math.ceil((max + padding) / 50) * 50]
  }, [chartData])

  const lowerThreshold = TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)
  const currentHour = data?.currentHour ?? 0
  const caseColors = ['#5E5CE6', '#30D158', '#FF9F0A']

  if (!data) return null

  return (
    <div
      className="overflow-hidden animate-slide-up card"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-2 pb-1">
        <div className="flex items-center gap-1.5">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M4 12V6l4-3 4 5v4" stroke="#5E5CE6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-body font-semibold text-text-primary">시나리오 분석</span>
        </div>
        <span className="text-caption text-text-muted">
          {data.recommendations.length}개 추천안 비교
        </span>
      </div>

      {/* Scenario comparison chart */}
      <div className="px-1.5" style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" vertical={false} />

            <XAxis
              dataKey="hour"
              tick={{ fontSize: 10, fill: '#8e8e93' }}
              axisLine={{ stroke: 'rgba(0,0,0,0.06)' }}
              tickLine={false}
              interval={2}
            />
            <YAxis
              domain={yDomain}
              tick={{ fontSize: 10, fill: '#8e8e93' }}
              axisLine={false}
              tickLine={false}
              width={45}
            />

            <Tooltip content={<ScenarioTooltip />} />

            {/* Threshold references */}
            <ReferenceLine
              y={THRESHOLDS.minSafeStorage}
              stroke="#FF453A"
              strokeWidth={1}
              strokeDasharray="6 4"
            />
            <ReferenceLine
              y={lowerThreshold}
              stroke="#FF9F0A"
              strokeWidth={1}
              strokeDasharray="6 4"
            />
            <ReferenceLine
              x={String(currentHour).padStart(2, '0')}
              stroke="#0A84FF"
              strokeWidth={1}
              strokeDasharray="4 3"
            />

            {/* Plan (baseline) */}
            <Line
              type="monotone"
              dataKey="planStorage"
              name="계획"
              stroke="#8e8e93"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              dot={false}
              isAnimationActive={false}
            />

            {/* Predicted */}
            <Line
              type="monotone"
              dataKey="predictedStorage"
              name="예측 (현 상태)"
              stroke="#0A84FF"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              connectNulls
            />

            {/* Case 1 */}
            <Line
              type="monotone"
              dataKey="case1"
              name="Case 1: 안전 우선"
              stroke="#5E5CE6"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              connectNulls
            />

            {/* Case 2 */}
            <Line
              type="monotone"
              dataKey="case2"
              name="Case 2: 균형 대응"
              stroke="#30D158"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              connectNulls
            />

            {/* Case 3 */}
            <Line
              type="monotone"
              dataKey="case3"
              name="Case 3: 비용 최적"
              stroke="#FF9F0A"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              connectNulls
            />

            {/* Simulation */}
            {simActive && (
              <Line
                type="monotone"
                dataKey="sim"
                name="사용자 시뮬레이션"
                stroke="#FF453A"
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
                connectNulls
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Action timelines for each case */}
      <div className="px-3 pb-2 space-y-1.5">
        {data.recommendations.map((rec, i) => (
          <ActionTimeline key={rec.caseNumber} caseNum={rec.caseNumber} color={caseColors[i]} />
        ))}
      </div>

      {/* Summary comparison table */}
      <div className="px-3 pb-3">
        <div
          className="rounded-sm overflow-hidden"
          style={{ border: '1px solid rgba(0,0,0,0.06)' }}
        >
          <table className="w-full">
            <thead>
              <tr style={{ background: 'rgba(0,0,0,0.02)' }}>
                <th className="text-caption text-text-muted font-medium px-2 py-1 text-left">항목</th>
                {data.recommendations.map((rec, i) => (
                  <th key={rec.caseNumber} className="text-caption font-medium px-2 py-1 text-center" style={{ color: caseColors[i] }}>
                    Case {rec.caseNumber}
                  </th>
                ))}
                {simActive && (
                  <th className="text-caption font-medium px-2 py-1 text-center text-status-danger">시뮬</th>
                )}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-separator">
                <td className="text-caption text-text-muted px-2 py-1">최종 축열량</td>
                {data.recommendations.map((rec) => (
                  <td key={rec.caseNumber} className="text-caption tabular-nums font-medium text-text-primary px-2 py-1 text-center">
                    {rec.expectedStorageAtEnd.toFixed(0)}
                  </td>
                ))}
                {simActive && simResult && (
                  <td className="text-caption tabular-nums font-medium text-text-primary px-2 py-1 text-center">
                    {simResult.finalStorage.toFixed(0)}
                  </td>
                )}
              </tr>
              <tr className="border-t border-separator">
                <td className="text-caption text-text-muted px-2 py-1">안전 등급</td>
                {data.recommendations.map((rec, i) => {
                  const levelColor = rec.safetyLevel === 'safe' ? '#30D158' : rec.safetyLevel === 'marginal' ? '#FF9F0A' : '#FF453A'
                  return (
                    <td key={rec.caseNumber} className="text-caption font-semibold px-2 py-1 text-center" style={{ color: levelColor }}>
                      {rec.safetyLevel === 'safe' ? '안전' : rec.safetyLevel === 'marginal' ? '주의' : '위험'}
                    </td>
                  )
                })}
                {simActive && simResult && (
                  <td
                    className="text-caption font-semibold px-2 py-1 text-center"
                    style={{
                      color: simResult.minStorage >= THRESHOLDS.minSafeStorage
                        ? simResult.minStorage >= TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)
                          ? '#30D158'
                          : '#FF9F0A'
                        : '#FF453A',
                    }}
                  >
                    {simResult.minStorage >= THRESHOLDS.minSafeStorage
                      ? simResult.minStorage >= TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)
                        ? '안전'
                        : '주의'
                      : '위험'}
                  </td>
                )}
              </tr>
              <tr className="border-t border-separator">
                <td className="text-caption text-text-muted px-2 py-1">예상 비용</td>
                {data.recommendations.map((rec) => (
                  <td key={rec.caseNumber} className="text-caption tabular-nums font-medium text-text-primary px-2 py-1 text-center">
                    {rec.estimatedCost.toLocaleString()}만
                  </td>
                ))}
                {simActive && <td className="text-caption text-text-muted px-2 py-1 text-center">-</td>}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
