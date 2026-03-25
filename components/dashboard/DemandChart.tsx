'use client'

import React, { useMemo } from 'react'
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { useDashboardStore } from '@/stores/useDashboardStore'

/* ------------------------------------------------------------------ */
/*  Custom tooltip                                                      */
/* ------------------------------------------------------------------ */
function DemandTooltip({ active, payload, label }: any) {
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
      {payload.map((p: any, i: number) => (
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
/*  Demand Chart                                                        */
/* ------------------------------------------------------------------ */
export default function DemandChart() {
  const data = useDashboardStore((s) => s.data)

  const chartData = useMemo(() => {
    if (!data) return []
    return data.demandComparison.map((row) => ({
      hour: `${String(row.hour).padStart(2, '0')}`,
      planDemand: row.planDemand,
      forecastDemand: row.forecastDemand,
      diff: row.diff,
      // Gap highlighting: show area when absolute diff > 15%
      gapHighlight:
        Math.abs(row.diff) / (row.planDemand || 1) > 0.15
          ? Math.max(row.planDemand, row.forecastDemand)
          : null,
    }))
  }, [data])

  // Data-driven Y-axis domain
  const yDomain = useMemo(() => {
    if (!chartData.length) return [0, 150]
    const allVals = chartData.flatMap((d) => [d.planDemand, d.forecastDemand])
    const min = Math.min(...allVals)
    const max = Math.max(...allVals)
    const pad = (max - min) * 0.08
    return [Math.max(0, Math.floor((min - pad) / 5) * 5), Math.ceil((max + pad) / 5) * 5]
  }, [chartData])

  const currentHour = data?.currentHour ?? 0

  if (!data) {
    return (
      <div
        className="h-[280px] animate-pulse"
        style={{
          background: 'linear-gradient(180deg, #f0f0f5, #e8e8ed)',
          borderRadius: 14,
        }}
      />
    )
  }

  return (
    <div
      className="relative overflow-hidden card"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-2 pb-1">
        <div className="flex items-center gap-1.5">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M2 12l3-3 2.5 1.5L13 4" stroke="#FF9F0A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-body font-semibold text-text-primary">열수요 현황 (24시간)</span>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3">
          <LegendItem color="#FF9F0A" label="열수요 실적" />
          <LegendItem color="#8e8e93" label="열수요 계획" dashed />
        </div>
      </div>

      {/* Chart */}
      <div className="px-1.5 pb-2" style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 20, right: 16, left: 45, bottom: 8 }}>
            <defs>
              <linearGradient id="gapFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF9F0A" stopOpacity={0.15} />
                <stop offset="100%" stopColor="#FF9F0A" stopOpacity={0.03} />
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

            <Tooltip content={<DemandTooltip />} />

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

            {/* Gap highlight area */}
            <Area
              dataKey="gapHighlight"
              fill="url(#gapFill)"
              stroke="none"
              connectNulls={false}
              isAnimationActive={false}
            />

            {/* Plan demand (dashed gray) */}
            <Line
              type="monotone"
              dataKey="planDemand"
              name="열수요 계획"
              stroke="#8e8e93"
              strokeWidth={2}
              strokeDasharray="8 4"
              dot={false}
              isAnimationActive={false}
            />

            {/* Forecast / actual demand (solid amber) */}
            <Line
              type="monotone"
              dataKey="forecastDemand"
              name="열수요 실적"
              stroke="#FF9F0A"
              strokeWidth={3.5}
              dot={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
