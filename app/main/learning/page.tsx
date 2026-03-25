'use client'

import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
  ResponsiveContainer,
} from 'recharts'
import { TANK, THRESHOLDS } from '@/config/constants'
import { GuideTarget } from '@/components/guide/GuideBubble'
import { useLearningStore } from '@/stores/useLearningStore'
import type { LearningHistoryEntry, AnalysisReport, ReportConsensus } from '@/types/dashboard'

// ─── Types ────────────────────────────────────────────────────────────────────
interface TriggerCase {
  id: string
  date: string
  severity: 'info' | 'warning' | 'critical'
  title: string
  description: string
  context: {
    storage: number
    demand: number
    chpHeat: number
    plbHours: number
    estimatedExtraCostMan: number // 만원
  }
}

interface HourlyActual {
  hour: number
  storage: number
  chp: number
  plb: number
  swapIn: number   // INT→WITH (수열)
  swapOut: number   // WITH→INT (송열)
  demand: number
}

interface HourlyUserParam {
  chp: number
  plb: number
  swapIn: number
  swapOut: number
}

// ─── Colors ───────────────────────────────────────────────────────────────────
const COLORS = {
  actual: '#FF453A',
  optimal: '#30D158',
  mySim: '#0A84FF',
  demand: '#AF52DE',
  danger: '#FF453A',
} as const

// ─── Mock Trigger Cases ──────────────────────────────────────────────────────
const TRIGGER_CASES: TriggerCase[] = [
  {
    id: 'case-001',
    date: '2026-03-20',
    severity: 'critical',
    title: '아침피크 축열부족 → PLB 4h',
    description: '06~09시 수요급증 대비 축열량 부족. PLB1 4시간 투입으로 비용 발생.',
    context: { storage: 320, demand: 85, chpHeat: 62, plbHours: 4, estimatedExtraCostMan: 480 },
  },
  {
    id: 'case-002',
    date: '2026-03-19',
    severity: 'warning',
    title: '저녁피크 INT→WITH 지연 → PLB 2h',
    description: '17~21시 피크 진입 전 수열 시작 늦어 PLB 긴급 투입.',
    context: { storage: 480, demand: 78, chpHeat: 58, plbHours: 2, estimatedExtraCostMan: 240 },
  },
  {
    id: 'case-003',
    date: '2026-03-18',
    severity: 'critical',
    title: '한파 -12도 → PLB 양기 6h',
    description: '외기온 -12도, 수요 폭증으로 PLB 양기 6시간 운전.',
    context: { storage: 280, demand: 95, chpHeat: 60, plbHours: 6, estimatedExtraCostMan: 960 },
  },
  {
    id: 'case-004',
    date: '2026-03-17',
    severity: 'warning',
    title: '심야 축열 미달 → PLB 1h',
    description: 'CHP 열 공급 감소로 심야 축열 미달. PLB1 1시간 투입.',
    context: { storage: 550, demand: 45, chpHeat: 48, plbHours: 1, estimatedExtraCostMan: 120 },
  },
  {
    id: 'case-005',
    date: '2026-03-14',
    severity: 'info',
    title: '수요 예측 오류 → PLB 불필요',
    description: '실제 수요가 예측보다 낮았으나 PLB를 미리 투입. 불필요 비용 발생.',
    context: { storage: 780, demand: 55, chpHeat: 63, plbHours: 2, estimatedExtraCostMan: 240 },
  },
]

// ─── Seeded PRNG ──────────────────────────────────────────────────────────────
function seededRandom(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807 + 0) % 2147483647
    return s / 2147483647
  }
}

// ─── Generate 24h actual data (FIXED per trigger, never changes) ─────────────
function generateActualData(tc: TriggerCase): HourlyActual[] {
  const rng = seededRandom(
    tc.date.split('-').reduce((a, b) => a * 100 + Number(b), 0) + tc.context.storage
  )
  const data: HourlyActual[] = []
  const { storage: baseStorage, demand: baseDemand, chpHeat, plbHours } = tc.context

  const plbHourSet = new Set<number>()
  if (plbHours > 0) {
    const peakStart = baseDemand > 80 ? 6 : 17
    for (let i = 0; i < plbHours; i++) plbHourSet.add(peakStart + i)
  }

  for (let h = 0; h < 24; h++) {
    const morningPeak = Math.exp(-0.5 * Math.pow((h - 7.5) / 1.5, 2)) * 35
    const eveningPeak = Math.exp(-0.5 * Math.pow((h - 18.5) / 2, 2)) * 40
    const nightDip = h >= 0 && h <= 5 ? -20 : 0
    const demand = Math.max(20, baseDemand + morningPeak + eveningPeak + nightDip - 30 + (rng() - 0.5) * 8)

    const chp = chpHeat + (rng() - 0.5) * 4
    const plb = plbHourSet.has(h) ? 25 : 0
    const swapIn = demand > 70 ? 8 + rng() * 7 : demand > 50 ? 3 + rng() * 5 : rng() * 2
    const swapOut = demand < 40 ? 5 + rng() * 5 : rng() * 2

    const prevStorage = h === 0 ? baseStorage : data[h - 1].storage
    const net = chp + plb + swapIn - swapOut - demand
    const storage = Math.max(50, Math.min(TANK.totalCapacity, prevStorage + net))

    data.push({
      hour: h,
      storage: Math.round(storage),
      chp: Math.round(chp * 10) / 10,
      plb: Math.round(plb * 10) / 10,
      swapIn: Math.round(swapIn * 10) / 10,
      swapOut: Math.round(swapOut * 10) / 10,
      demand: Math.round(demand * 10) / 10,
    })
  }
  return data
}

// ─── Generate "optimal" trajectory (no PLB, earlier swap) ────────────────────
function generateOptimalData(actualData: HourlyActual[], startStorage: number): number[] {
  const traj: number[] = []
  for (let h = 0; h < 24; h++) {
    const base = actualData[h]
    // Optimal: no PLB, maximize swapIn during build-up hours (before peaks), reduce swapOut
    const isPrebuild = (h >= 2 && h <= 5) || (h >= 14 && h <= 16)
    const chp = base.chp + 2 // slightly better CHP tuning
    const plb = 0
    const swapIn = isPrebuild ? base.swapIn + 10 : base.swapIn + 3
    const swapOut = base.swapOut * 0.5
    const demand = base.demand

    const prev = h === 0 ? startStorage : traj[h - 1]
    const net = chp + plb + swapIn - swapOut - demand
    traj.push(Math.max(50, Math.min(TANK.totalCapacity, Math.round(prev + net))))
  }
  return traj
}

// ─── Compute user simulation trajectory ──────────────────────────────────────
function computeUserTrajectory(
  actualData: HourlyActual[],
  userParams: (HourlyUserParam | null)[],
  startStorage: number,
): number[] {
  const traj: number[] = []
  for (let h = 0; h < 24; h++) {
    const base = actualData[h]
    const mod = userParams[h]
    const chp = mod ? mod.chp : base.chp
    const plb = mod ? mod.plb : base.plb
    const swIn = mod ? mod.swapIn : base.swapIn
    const swOut = mod ? mod.swapOut : base.swapOut
    const demand = base.demand

    const prev = h === 0 ? startStorage : traj[h - 1]
    const net = chp + plb + swIn - swOut - demand
    traj.push(Math.max(0, Math.min(TANK.totalCapacity, Math.round(prev + net))))
  }
  return traj
}

// ─── Cost estimation ─────────────────────────────────────────────────────────
const PLB_COST_PER_GCAL = 12 // 만원/Gcal

function estimateCost(hourlyData: { plb: number }[]): number {
  return Math.round(hourlyData.reduce((sum, d) => sum + d.plb * PLB_COST_PER_GCAL, 0))
}

// ─── Severity Badge ──────────────────────────────────────────────────────────
function SeverityBadge({ severity }: { severity: TriggerCase['severity'] }) {
  const cls = {
    critical: 'badge-danger',
    warning: 'badge-caution',
    info: 'bg-accent-subtle text-accent',
  }
  const lbl = { critical: '위험', warning: '주의', info: '정보' }
  return (
    <span className={`inline-flex px-[5px] py-[1px] rounded text-[9px] font-semibold ${cls[severity]}`}>
      {lbl[severity]}
    </span>
  )
}

// ─── Chart Tooltip ──────────────────────────────────────────────────────────
interface TooltipPayloadEntry {
  name: string
  value: number | null
  color: string
  dataKey: string
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipPayloadEntry[]; label?: string }) {
  if (!active || !payload || payload.length === 0) return null
  const labelMap: Record<string, string> = { actual: '실적', optimal: '최적', mySim: '내 시나리오', demand: '수요' }
  return (
    <div className="bg-surface rounded-md shadow-elevated border border-border px-3 py-2 min-w-[160px]">
      <p className="text-caption text-text-muted mb-1 font-medium">{label}</p>
      {payload.filter(p => p.value != null).map(entry => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-3 text-body-sm">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
            <span className="text-text-secondary">{labelMap[entry.dataKey] ?? entry.name}</span>
          </span>
          <span className="font-medium tabular-nums text-text-primary">
            {typeof entry.value === 'number' ? Math.round(entry.value) : '-'} Gcal
          </span>
        </div>
      ))}
    </div>
  )
}

// ─── Legend Item ──────────────────────────────────────────────────────────────
function LegendItem({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-text-secondary font-medium">
      <span
        className="inline-block w-5 flex-shrink-0"
        style={{
          height: dashed ? 0 : 3,
          backgroundColor: dashed ? undefined : color,
          borderTop: dashed ? `3px dashed ${color}` : undefined,
        }}
      />
      {label}
    </span>
  )
}

// ─── Report Helpers ──────────────────────────────────────────────────────────
function ReportSection({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <span className="w-5 h-5 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center">{number}</span>
        <h4 className="text-body font-semibold text-text-primary">{title}</h4>
      </div>
      <div className="ml-7">{children}</div>
    </div>
  )
}

function InfoCell({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`px-3 py-2 rounded-md ${highlight ? 'bg-status-danger-bg border border-status-danger/20' : 'bg-surface-secondary'}`}>
      <p className="text-[10px] text-text-muted mb-0.5">{label}</p>
      <p className={`text-body-sm font-medium ${highlight ? 'text-status-danger' : 'text-text-primary'}`}>{value}</p>
    </div>
  )
}

// ─── ParamCard (inline for table rows) ───────────────────────────────────────
function InlineParamInput({
  actual,
  value,
  onChange,
  min,
  max,
  step,
}: {
  actual: number
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step: number
}) {
  const changed = Math.abs(value - actual) > 0.01
  return (
    <div className="flex items-center gap-0.5">
      <span className="text-[9px] text-text-muted tabular-nums w-[26px] text-right flex-shrink-0">
        {Math.round(actual * 10) / 10}
      </span>
      <span className="text-[8px] text-text-muted flex-shrink-0">&rarr;</span>
      <input
        type="number"
        value={Math.round(value * 10) / 10}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-[44px] text-[10px] py-[1px] px-0.5 rounded tabular-nums font-medium text-right
                   border focus:outline-none focus:ring-1 focus:ring-accent/30
                   ${changed ? 'bg-accent-subtle/60 border-accent/30 text-accent' : 'bg-surface-tertiary border-border text-text-primary'}`}
        min={min}
        max={max}
        step={step}
      />
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═════════════════════════════════════════════════════════════════════════════
export default function LearningPage() {
  // ── State ──
  const [selectedCase, setSelectedCase] = useState<TriggerCase | null>(null)
  const [userParams, setUserParams] = useState<(HourlyUserParam | null)[]>(Array(24).fill(null))
  const [opinion, setOpinion] = useState('')
  const [currentReport, setCurrentReport] = useState<AnalysisReport | null>(null)
  const [saved, setSaved] = useState(false)
  const [simRan, setSimRan] = useState(false)
  const [dateFilter, setDateFilter] = useState('')

  const { addHistoryEntry, generateReport, consensusMap, requestConsensus, vote } = useLearningStore()

  // ── Actual data (FIXED per case) ──
  const actualData = useMemo(() => {
    if (!selectedCase) return []
    return generateActualData(selectedCase)
  }, [selectedCase])

  // ── Optimal trajectory ──
  const optimalTrajectory = useMemo(() => {
    if (!selectedCase || actualData.length === 0) return []
    return generateOptimalData(actualData, selectedCase.context.storage)
  }, [selectedCase, actualData])

  // ── Check if user has any modifications ──
  const hasUserMods = useMemo(() => userParams.some(p => p !== null), [userParams])

  // ── User simulation trajectory ──
  const userTrajectory = useMemo(() => {
    if (!selectedCase || actualData.length === 0 || !hasUserMods || !simRan) return []
    return computeUserTrajectory(actualData, userParams, selectedCase.context.storage)
  }, [selectedCase, actualData, userParams, hasUserMods, simRan])

  // ── Modified hours ──
  const modifiedHours = useMemo(() => {
    const hours: number[] = []
    userParams.forEach((p, i) => { if (p !== null) hours.push(i) })
    return hours
  }, [userParams])

  // ── Chart data ──
  const chartData = useMemo(() => {
    if (actualData.length === 0) return []
    return actualData.map((d, i) => ({
      hour: d.hour,
      time: `${String(d.hour).padStart(2, '0')}:00`,
      actual: d.storage,
      optimal: optimalTrajectory.length > 0 ? optimalTrajectory[i] : null,
      mySim: userTrajectory.length > 0 ? userTrajectory[i] : null,
      demand: d.demand,
    }))
  }, [actualData, optimalTrajectory, userTrajectory])

  // ── Y-axis domain ──
  const storageYDomain = useMemo((): [number, number] => {
    const vals = chartData.flatMap(d => [d.actual, d.optimal, d.mySim].filter((v): v is number => v != null))
    if (vals.length === 0) return [0, 1700]
    const lo = Math.min(...vals, THRESHOLDS.minSafeStorage)
    const hi = Math.max(...vals)
    const pad = (hi - lo) * 0.1
    return [Math.max(0, Math.floor((lo - pad) / 50) * 50), Math.ceil((hi + pad) / 50) * 50]
  }, [chartData])

  // ── Demand Y-axis domain ──
  const demandYDomain = useMemo((): [number, number] => {
    const vals = chartData.map(d => d.demand).filter((v): v is number => v != null)
    if (vals.length === 0) return [0, 120]
    const lo = Math.min(...vals)
    const hi = Math.max(...vals)
    const pad = (hi - lo) * 0.15
    return [Math.max(0, Math.floor((lo - pad) / 10) * 10), Math.ceil((hi + pad) / 10) * 10]
  }, [chartData])

  // ── Cost calculations ──
  const actualCost = useMemo(() => {
    if (actualData.length === 0) return 0
    return estimateCost(actualData)
  }, [actualData])

  const userCost = useMemo(() => {
    if (!simRan || !hasUserMods) return null
    const data = actualData.map((d, i) => {
      const mod = userParams[i]
      return { plb: mod ? mod.plb : d.plb }
    })
    return estimateCost(data)
  }, [actualData, userParams, simRan, hasUserMods])

  const optimalCost = useMemo(() => {
    // Optimal has no PLB
    return 0
  }, [])

  // ── Safety analysis ──
  const safetyAnalysis = useMemo(() => {
    if (userTrajectory.length === 0) return null
    const minVal = Math.min(...userTrajectory)
    const minHour = userTrajectory.indexOf(minVal)
    const safe = minVal > THRESHOLDS.minSafeStorage
    return { minVal, minHour, safe }
  }, [userTrajectory])

  // ── Comparison table data ──
  const comparisonData = useMemo(() => {
    if (actualData.length === 0) return null
    const actualArr = actualData.map(d => d.storage)
    const optArr = optimalTrajectory
    const userArr = userTrajectory

    return {
      actualFinal: actualArr[23],
      optimalFinal: optArr.length > 0 ? optArr[23] : null,
      userFinal: userArr.length > 0 ? userArr[23] : null,
      actualMin: Math.min(...actualArr),
      optimalMin: optArr.length > 0 ? Math.min(...optArr) : null,
      userMin: userArr.length > 0 ? Math.min(...userArr) : null,
      actualDanger: actualArr.filter(v => v <= THRESHOLDS.minSafeStorage).length,
      optimalDanger: optArr.length > 0 ? optArr.filter(v => v <= THRESHOLDS.minSafeStorage).length : null,
      userDanger: userArr.length > 0 ? userArr.filter(v => v <= THRESHOLDS.minSafeStorage).length : null,
    }
  }, [actualData, optimalTrajectory, userTrajectory])

  // ── X-axis config ──
  const xTicks = useMemo(() => [0, 3, 6, 9, 12, 15, 18, 21], [])
  const formatXTick = useCallback((value: number) => `${value}시`, [])

  // ── Date filter for trigger list ──
  const availableDates = useMemo(() => {
    return Array.from(new Set(TRIGGER_CASES.map(tc => tc.date))).sort().reverse()
  }, [])

  const filteredCases = useMemo(() => {
    if (!dateFilter) return TRIGGER_CASES
    return TRIGGER_CASES.filter(tc => tc.date === dateFilter)
  }, [dateFilter])

  // ── Handlers ──
  const handleSelectCase = useCallback((tc: TriggerCase) => {
    setSelectedCase(tc)
    setUserParams(Array(24).fill(null))
    setOpinion('')
    setCurrentReport(null)
    setSaved(false)
    setSimRan(false)
  }, [])

  const handleParamChange = useCallback((hour: number, field: keyof HourlyUserParam, value: number) => {
    setUserParams(prev => {
      const next = [...prev]
      const base = actualData[hour]
      if (!base) return next
      const existing = next[hour] ?? {
        chp: base.chp,
        plb: base.plb,
        swapIn: base.swapIn,
        swapOut: base.swapOut,
      }
      next[hour] = { ...existing, [field]: value }
      return next
    })
    setSaved(false)
    setCurrentReport(null)
    setSimRan(false)
  }, [actualData])

  const handleQuickFill = useCallback((field: keyof HourlyUserParam, value: number, hours?: number[]) => {
    setUserParams(prev => {
      const next = [...prev]
      const targetHours = hours ?? Array.from({ length: 24 }, (_, i) => i)
      for (const h of targetHours) {
        const base = actualData[h]
        if (!base) continue
        const existing = next[h] ?? {
          chp: base.chp,
          plb: base.plb,
          swapIn: base.swapIn,
          swapOut: base.swapOut,
        }
        next[h] = { ...existing, [field]: value }
      }
      return next
    })
    setSaved(false)
    setCurrentReport(null)
    setSimRan(false)
  }, [actualData])

  const handleReset = useCallback(() => {
    setUserParams(Array(24).fill(null))
    setSaved(false)
    setCurrentReport(null)
    setSimRan(false)
  }, [])

  const handleRunSim = useCallback(() => {
    setSimRan(true)
    // Auto-generate report on simulation run
    setSaved(false)
    setCurrentReport(null)
  }, [])

  const lastSavedRef = useRef<string | null>(null)

  const handleSave = useCallback(() => {
    if (!selectedCase || actualData.length === 0) return
    const saveKey = `${selectedCase.id}-${JSON.stringify(userParams)}-${opinion}`
    if (lastSavedRef.current === saveKey) return
    lastSavedRef.current = saveKey

    const actualArr = actualData.map(d => d.storage)
    const userArr = userTrajectory.length > 0 ? userTrajectory : null

    const entry: LearningHistoryEntry = {
      id: `hist-${Date.now()}`,
      timestamp: new Date().toISOString(),
      triggerId: selectedCase.id,
      triggerTitle: selectedCase.title,
      triggerSeverity: selectedCase.severity,
      userConditions: userParams.filter((m): m is HourlyUserParam => m !== null).map(m => ({
        plb: m.plb > 0 ? `${Math.round(m.plb)}Gcal/h` : 'OFF',
        hob: 'OFF',
        swap: Math.round(m.swapIn),
        withd: Math.round(m.swapOut),
      })),
      actualFinalStorage: actualArr[23],
      optimalFinalStorage: optimalTrajectory.length > 0 ? optimalTrajectory[23] : actualArr[23] + 50,
      userFinalStorage: userArr ? userArr[23] : null,
      actualMinStorage: Math.min(...actualArr),
      optimalMinStorage: optimalTrajectory.length > 0 ? Math.min(...optimalTrajectory) : Math.min(...actualArr) + 30,
      userMinStorage: userArr ? Math.min(...userArr) : null,
      dangerHoursActual: actualArr.filter(v => v <= THRESHOLDS.minSafeStorage).length,
      dangerHoursOptimal: 0,
      dangerHoursUser: userArr ? userArr.filter(v => v <= THRESHOLDS.minSafeStorage).length : null,
      insights: opinion ? [opinion] : ['사용자 의견 없음'],
    }

    addHistoryEntry(entry)
    const report = generateReport(entry)
    setCurrentReport(report)
    setSaved(true)
  }, [selectedCase, actualData, userTrajectory, optimalTrajectory, userParams, opinion, addHistoryEntry, generateReport])

  // ── Auto-generate report when simulation runs ──
  useEffect(() => {
    if (simRan && hasUserMods && selectedCase && userTrajectory.length > 0 && !currentReport && !saved) {
      handleSave()
    }
  }, [simRan, hasUserMods, selectedCase, userTrajectory, currentReport, saved, handleSave])

  // ── Consensus ──
  const consensus: ReportConsensus | null = currentReport ? (consensusMap[currentReport.id] ?? null) : null

  const handleVote = useCallback((teamId: string, agreed: boolean) => {
    if (!currentReport) return
    const input = document.getElementById(`comment-${teamId}`) as HTMLInputElement | null
    const comment = input?.value ?? ''
    vote(currentReport.id, teamId, agreed, comment)
  }, [currentReport, vote])

  // RENDER
  return (
    <div className="p-3 flex flex-col gap-2 h-screen overflow-hidden">
      {/* Page Header — compact */}
      <div className="flex-shrink-0">
        <h1 className="text-[15px] font-bold text-text-primary leading-tight">운전 복기 학습</h1>
        <p className="text-[11px] text-text-muted">
          과거 트리거 상황을 복기하고, &quot;이렇게 했더라면?&quot; 시나리오를 시뮬레이션합니다.
        </p>
      </div>

      {/* 3-column flex layout */}
      <div className="flex gap-2 flex-1 min-h-0">

        {/* ════════ LEFT PANEL (160px) — Trigger list ════════ */}
        <GuideTarget id="trigger-history" className="flex flex-col flex-shrink-0" style={{ width: 160 }}>
          <div className="card overflow-hidden flex-1 flex flex-col">
            <div className="px-3 py-2 border-b border-border bg-surface-secondary">
              <span className="text-body-sm font-semibold text-text-primary">트리거 이력</span>
            </div>
            {/* Date filter */}
            <div className="px-2 py-1.5 border-b border-border bg-surface-secondary/50">
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full text-[10px] py-1 px-1.5 rounded border border-border bg-surface text-text-primary focus:outline-none focus:ring-1 focus:ring-accent/30"
              >
                <option value="">전체 날짜</option>
                {availableDates.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="overflow-y-auto flex-1 scrollbar-thin">
              <div className="flex flex-col">
                {filteredCases.map(tc => {
                  const isSel = selectedCase?.id === tc.id
                  return (
                    <button
                      key={tc.id}
                      onClick={() => handleSelectCase(tc)}
                      className={`text-left w-full px-3 py-2 border-b border-border/50 transition-all duration-200 ease-apple
                        ${isSel ? 'bg-accent-subtle border-l-2 border-l-accent' : 'hover:bg-surface-tertiary border-l-2 border-l-transparent'}`}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <SeverityBadge severity={tc.severity} />
                        <span className="text-[10px] text-text-muted tabular-nums">{tc.date}</span>
                      </div>
                      <p className="text-[11px] font-medium text-text-primary leading-tight line-clamp-2">{tc.title}</p>
                    </button>
                  )
                })}
                {filteredCases.length === 0 && (
                  <div className="p-3 text-center text-[10px] text-text-muted">해당 날짜에 트리거가 없습니다</div>
                )}
              </div>
            </div>
          </div>
        </GuideTarget>

        {/* ════════ CENTER PANEL (320px) — 당시상황 + table ════════ */}
        <div className="flex flex-col gap-2 flex-shrink-0" style={{ width: 320 }}>
          {selectedCase && actualData.length > 0 ? (
            <>
              {/* 당시 상황 card */}
              <GuideTarget id="situation-card"><div className="card px-2 py-2 animate-fade-in">
                <p className="text-[9px] font-semibold text-text-muted uppercase tracking-wider mb-1">당시 상황</p>
                <div className="grid grid-cols-5 gap-1 text-[10px]">
                  <div className="text-center">
                    <p className="text-text-muted text-[9px]">축열량</p>
                    <p className="font-semibold text-text-primary tabular-nums">{selectedCase.context.storage} <span className="text-[8px] text-text-muted">Gcal</span></p>
                  </div>
                  <div className="text-center">
                    <p className="text-text-muted text-[9px]">수요</p>
                    <p className="font-semibold text-text-primary tabular-nums">{selectedCase.context.demand} <span className="text-[8px] text-text-muted">Gcal/h</span></p>
                  </div>
                  <div className="text-center">
                    <p className="text-text-muted text-[9px]">CHP열</p>
                    <p className="font-semibold text-text-primary tabular-nums">{selectedCase.context.chpHeat} <span className="text-[8px] text-text-muted">Gcal/h</span></p>
                  </div>
                  <div className="text-center">
                    <p className="text-text-muted text-[9px]">PLB</p>
                    <p className="font-semibold text-status-danger tabular-nums">{selectedCase.context.plbHours}h</p>
                  </div>
                  <div className="text-center">
                    <p className="text-text-muted text-[9px]">비용</p>
                    <p className="font-bold text-status-caution tabular-nums">{selectedCase.context.estimatedExtraCostMan.toLocaleString()}<span className="text-[8px] text-text-muted">만</span></p>
                  </div>
                </div>
              </div></GuideTarget>

              {/* Quick-fill buttons */}
              <div className="card px-2 py-1.5">
                <p className="text-[9px] font-semibold text-text-muted uppercase tracking-wider mb-1">빠른 설정</p>
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => handleQuickFill('plb', 0)}
                    className="px-1.5 py-[2px] rounded text-[9px] font-medium bg-status-danger-bg text-status-danger hover:bg-status-danger/20 transition-colors"
                  >
                    PLB 전체 OFF
                  </button>
                  <button
                    onClick={() => handleQuickFill('swapIn', 15, [2, 3, 4, 5, 14, 15, 16])}
                    className="px-1.5 py-[2px] rounded text-[9px] font-medium bg-[rgba(175,82,222,0.1)] text-[#AF52DE] hover:bg-[rgba(175,82,222,0.2)] transition-colors"
                  >
                    피크 전 수열 15
                  </button>
                  <button
                    onClick={() => handleQuickFill('swapOut', 0)}
                    className="px-1.5 py-[2px] rounded text-[9px] font-medium bg-[rgba(94,92,230,0.1)] text-[#5E5CE6] hover:bg-[rgba(94,92,230,0.2)] transition-colors"
                  >
                    송열 전체 0
                  </button>
                </div>
              </div>

              {/* 24h parameter table */}
              <GuideTarget id="hourly-input" className="flex-1 flex flex-col min-h-0"><div className="card overflow-hidden flex-1 flex flex-col min-h-0">
                <div className="px-3 py-2 border-b border-border bg-surface-secondary flex items-center justify-between flex-shrink-0">
                  <span className="text-body-sm font-semibold text-text-primary">시간별 운영 입력</span>
                  {modifiedHours.length > 0 && (
                    <span className="text-[10px] text-accent font-medium">{modifiedHours.length}시간 수정</span>
                  )}
                </div>
                <div className="overflow-y-auto flex-1 scrollbar-thin">
                  {/* Table header */}
                  <div className="sticky top-0 z-10 bg-surface-secondary border-b border-border">
                    <div className="grid items-center text-[8px] font-semibold text-text-muted uppercase tracking-wider px-1.5 py-1"
                      style={{ gridTemplateColumns: '26px 1fr 1fr 1fr 1fr' }}>
                      <span>시</span>
                      <span className="text-center">
                        CHP
                        <span className="block text-[7px] font-normal normal-case tracking-normal text-status-safe">기본 열원</span>
                      </span>
                      <span className="text-center">
                        PLB
                        <span className="block text-[7px] font-normal normal-case tracking-normal text-status-danger">비용!</span>
                      </span>
                      <span className="text-center">
                        INT→WITH
                        <span className="block text-[7px] font-normal normal-case tracking-normal text-[#AF52DE]">수열</span>
                      </span>
                      <span className="text-center">
                        WITH→INT
                        <span className="block text-[7px] font-normal normal-case tracking-normal text-[#5E5CE6]">송열</span>
                      </span>
                    </div>
                  </div>

                  {/* Table rows */}
                  {actualData.map((d) => {
                    const mod = userParams[d.hour]
                    const isModified = mod !== null
                    const isPeak = (d.hour >= 6 && d.hour <= 9) || (d.hour >= 17 && d.hour <= 21)
                    return (
                      <div
                        key={d.hour}
                        className={`grid items-center px-1.5 py-[3px] border-b border-border/30 transition-colors
                          ${isModified ? 'bg-accent-subtle/30' : isPeak ? 'bg-status-caution-bg/30' : ''}`}
                        style={{ gridTemplateColumns: '26px 1fr 1fr 1fr 1fr' }}
                      >
                        <span className={`text-[9px] tabular-nums font-bold ${isPeak ? 'text-status-caution' : 'text-text-muted'}`}>
                          {String(d.hour).padStart(2, '0')}
                        </span>
                        <InlineParamInput
                          actual={d.chp}
                          value={mod?.chp ?? d.chp}
                          onChange={(v) => handleParamChange(d.hour, 'chp', v)}
                          min={0} max={100} step={1}
                        />
                        <InlineParamInput
                          actual={d.plb}
                          value={mod?.plb ?? d.plb}
                          onChange={(v) => handleParamChange(d.hour, 'plb', v)}
                          min={0} max={50} step={5}
                        />
                        <InlineParamInput
                          actual={d.swapIn}
                          value={mod?.swapIn ?? d.swapIn}
                          onChange={(v) => handleParamChange(d.hour, 'swapIn', v)}
                          min={0} max={45} step={1}
                        />
                        <InlineParamInput
                          actual={d.swapOut}
                          value={mod?.swapOut ?? d.swapOut}
                          onChange={(v) => handleParamChange(d.hour, 'swapOut', v)}
                          min={0} max={30} step={1}
                        />
                      </div>
                    )
                  })}
                </div>
                {/* Sim/Reset buttons — inside card footer */}
                <div className="border-t border-border px-2 py-1.5 flex gap-2 bg-surface-secondary flex-shrink-0">
                  <button
                    onClick={handleRunSim}
                    disabled={!hasUserMods}
                    className={`btn-primary text-[10px] py-1.5 flex-1 font-semibold ${!hasUserMods ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    시뮬레이션 실행
                  </button>
                  <button
                    onClick={handleReset}
                    className="btn-secondary text-[10px] py-1 px-3"
                  >
                    초기화
                  </button>
                </div>
              </div></GuideTarget>
            </>
          ) : (
            <div className="card flex-1 flex items-center justify-center">
              <div className="text-center px-4">
                <div className="w-10 h-10 rounded-lg bg-surface-tertiary flex items-center justify-center mx-auto mb-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" stroke="#8E8E93" strokeWidth="1.5" strokeLinecap="round" />
                    <rect x="9" y="3" width="6" height="4" rx="1" stroke="#8E8E93" strokeWidth="1.5" />
                    <path d="M9 12h6M9 16h4" stroke="#8E8E93" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
                <p className="text-body-sm text-text-secondary font-medium">좌측에서 트리거를 선택하세요</p>
                <p className="text-caption text-text-muted mt-0.5">시간별 파라미터를 수정할 수 있습니다.</p>
              </div>
            </div>
          )}
        </div>

        {/* ════════ RIGHT PANEL (flex-1) ════════ */}
        <div className="flex flex-col gap-2 flex-1 min-w-0 overflow-y-auto scrollbar-thin">

          {!selectedCase ? (
            <div className="card flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-12 h-12 rounded-xl bg-surface-tertiary flex items-center justify-center mx-auto mb-3">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path d="M4 20V10l6-6 6 8 4-4v12" stroke="#8E8E93" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p className="text-body text-text-secondary font-medium">트리거 케이스를 선택하세요</p>
                <p className="text-body-sm text-text-muted mt-0.5">
                  좌측에서 복기할 상황을 선택하면 차트가 표시됩니다.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Dual-axis chart */}
              <GuideTarget id="learning-chart" className="flex-shrink-0"><div className="card p-3 animate-fade-in">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h2 className="text-title-3 text-text-primary">보유량 & 수요 추이</h2>
                    <p className="text-caption text-text-muted mt-0.5">
                      {selectedCase.date} 기준 — 보유량(좌) / 수요(우)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 items-center">
                    <LegendItem color={COLORS.actual} label="실적" />
                    <LegendItem color={COLORS.optimal} label="최적" dashed />
                    {simRan && hasUserMods && <LegendItem color={COLORS.mySim} label="내 시나리오" dashed />}
                    <LegendItem color={COLORS.demand} label="수요" />
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={400}>
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 8, right: 60, bottom: 20, left: 50 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.10)" vertical={false} />

                    {/* Danger zone shading */}
                    <ReferenceArea
                      y1={storageYDomain[0]}
                      y2={THRESHOLDS.minSafeStorage}
                      yAxisId="storage"
                      fill="rgba(255,69,58,0.04)"
                      stroke="none"
                      ifOverflow="discard"
                    />

                    <XAxis
                      dataKey="hour"
                      type="number"
                      domain={[0, 23]}
                      ticks={xTicks}
                      tickFormatter={formatXTick}
                      tick={{ fontSize: 12, fill: '#636366' }}
                      axisLine={{ stroke: 'rgba(0,0,0,0.12)' }}
                      tickLine={false}
                      padding={{ left: 4, right: 4 }}
                    />
                    <YAxis
                      yAxisId="storage"
                      domain={storageYDomain}
                      width={50}
                      tickFormatter={(v: number) => `${v}`}
                      tick={{ fontSize: 12, fill: '#636366' }}
                      axisLine={false}
                      tickLine={false}
                      tickCount={7}
                      label={{ value: 'Gcal', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#636366' }, offset: -5 }}
                    />
                    <YAxis
                      yAxisId="demand"
                      orientation="right"
                      domain={demandYDomain}
                      width={50}
                      tickFormatter={(v: number) => `${v}`}
                      tick={{ fontSize: 12, fill: '#AF52DE' }}
                      axisLine={false}
                      tickLine={false}
                      tickCount={5}
                      label={{ value: 'Gcal/h', angle: 90, position: 'insideRight', style: { fontSize: 11, fill: '#AF52DE' }, offset: -2 }}
                    />

                    <Tooltip content={<ChartTooltip />} />

                    {/* Danger reference line */}
                    <ReferenceLine
                      y={THRESHOLDS.minSafeStorage}
                      yAxisId="storage"
                      stroke={COLORS.danger}
                      strokeDasharray="6 3"
                      strokeWidth={1}
                      label={{ value: `${THRESHOLDS.minSafeStorage}`, position: 'left', fontSize: 10, fill: COLORS.danger, fontWeight: 600 }}
                    />

                    {/* Demand (right axis, thin purple) */}
                    <Line
                      dataKey="demand"
                      yAxisId="demand"
                      stroke={COLORS.demand}
                      strokeWidth={1.5}
                      strokeOpacity={0.5}
                      dot={false}
                      name="수요"
                      isAnimationActive={false}
                      connectNulls
                    />

                    {/* Actual (red solid, 4px) */}
                    <Line
                      dataKey="actual"
                      yAxisId="storage"
                      stroke={COLORS.actual}
                      strokeWidth={4}
                      dot={false}
                      name="실적"
                      isAnimationActive={false}
                      connectNulls
                    />

                    {/* Optimal (green dashed, 2.5px) */}
                    <Line
                      dataKey="optimal"
                      yAxisId="storage"
                      stroke={COLORS.optimal}
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                      dot={false}
                      name="최적"
                      isAnimationActive={false}
                      connectNulls
                    />

                    {/* User sim (blue dashed, 3px) */}
                    <Line
                      dataKey="mySim"
                      yAxisId="storage"
                      stroke={COLORS.mySim}
                      strokeWidth={3}
                      strokeDasharray="6 4"
                      dot={false}
                      name="내 시나리오"
                      isAnimationActive={false}
                      connectNulls
                      hide={!simRan || !hasUserMods}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div></GuideTarget>

              {/* Cost comparison cards (shown after sim) */}
              {simRan && hasUserMods && (
                <div className="grid grid-cols-3 gap-2 animate-fade-in flex-shrink-0">
                  <div className="card rounded-md px-3 py-2.5 text-center">
                    <p className="text-[10px] text-status-caution font-medium mb-0.5">실제 비용</p>
                    <p className="text-title-3 tabular-nums text-status-caution font-bold">{actualCost.toLocaleString()}</p>
                    <p className="text-[10px] text-text-muted">만원</p>
                  </div>
                  <div className="card rounded-md px-3 py-2.5 text-center">
                    <p className="text-[10px] text-accent font-medium mb-0.5">대안 비용</p>
                    <p className="text-title-3 tabular-nums text-accent font-bold">{userCost !== null ? userCost.toLocaleString() : '-'}</p>
                    <p className="text-[10px] text-text-muted">만원</p>
                  </div>
                  <div className="card rounded-md px-3 py-2.5 text-center">
                    <p className="text-[10px] text-status-safe font-medium mb-0.5">절감액</p>
                    <p className="text-title-3 tabular-nums text-status-safe font-bold">
                      {userCost !== null ? (actualCost - userCost > 0 ? '+' : '') + (actualCost - userCost).toLocaleString() : '-'}
                    </p>
                    <p className="text-[10px] text-text-muted">만원</p>
                    {userCost !== null && actualCost > 0 && actualCost - userCost > 0 && (
                      <span className="inline-block mt-0.5 px-1.5 py-[1px] rounded text-[9px] font-semibold bg-status-safe text-white">
                        {Math.round(((actualCost - userCost) / actualCost) * 100)}% 절감
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Comparison table */}
              {comparisonData && (
                <GuideTarget id="comparison-table" className="flex-shrink-0"><div className="card overflow-hidden animate-fade-in">
                  <div className="px-3 py-2 border-b border-border bg-surface-secondary">
                    <span className="text-body-sm font-semibold text-text-primary">실적 vs 최적 vs 사용자</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px]">
                      <thead>
                        <tr className="bg-surface-secondary/50 border-b border-border">
                          <th className="px-3 py-1.5 text-left text-text-muted font-medium">지표</th>
                          <th className="px-3 py-1.5 text-right text-status-danger font-medium">실적</th>
                          <th className="px-3 py-1.5 text-right text-status-safe font-medium">최적</th>
                          <th className="px-3 py-1.5 text-right text-accent font-medium">
                            {simRan && hasUserMods ? '사용자' : '-'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-border/50">
                          <td className="px-3 py-1.5 text-text-secondary">최종 보유량 (Gcal)</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-text-primary">{comparisonData.actualFinal}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-text-primary">{comparisonData.optimalFinal ?? '-'}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-text-primary">{comparisonData.userFinal ?? '-'}</td>
                        </tr>
                        <tr className="border-b border-border/50">
                          <td className="px-3 py-1.5 text-text-secondary">최저 보유량 (Gcal)</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-text-primary">{comparisonData.actualMin}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-text-primary">{comparisonData.optimalMin ?? '-'}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-text-primary">{comparisonData.userMin ?? '-'}</td>
                        </tr>
                        <tr className="border-b border-border/50">
                          <td className="px-3 py-1.5 text-text-secondary">위험 시간 (h)</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-text-primary">{comparisonData.actualDanger}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-text-primary">{comparisonData.optimalDanger ?? '-'}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-text-primary">{comparisonData.userDanger ?? '-'}</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-1.5 text-text-secondary">PLB 비용 (만원)</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-status-caution">{actualCost.toLocaleString()}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-status-safe">{optimalCost.toLocaleString()}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium text-accent">{userCost !== null ? userCost.toLocaleString() : '-'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div></GuideTarget>
              )}

              {/* Insights: safety + modification history */}
              {simRan && hasUserMods && (
                <div className="card px-3 py-2.5 animate-fade-in space-y-2 flex-shrink-0">
                  {/* Safety analysis */}
                  {safetyAnalysis && (
                    <div className={`rounded-md px-3 py-2 ${safetyAnalysis.safe
                      ? 'bg-status-safe-bg border border-status-safe/20'
                      : 'bg-status-danger-bg border border-status-danger/20'
                    }`}>
                      <div className="flex items-center gap-2">
                        {safetyAnalysis.safe ? (
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                            <circle cx="8" cy="8" r="7" stroke="#30D158" strokeWidth="1.5" />
                            <path d="M5 8l2 2 4-4" stroke="#30D158" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : (
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                            <circle cx="8" cy="8" r="7" stroke="#FF453A" strokeWidth="1.5" />
                            <path d="M8 5v3.5M8 10.5v.01" stroke="#FF453A" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                        )}
                        <span className={`text-[11px] font-semibold ${safetyAnalysis.safe ? 'text-status-safe' : 'text-status-danger'}`}>
                          {safetyAnalysis.safe ? '안전 — 최저 수위 충분' : '위험 구간 진입!'}
                        </span>
                      </div>
                      <p className="text-[10px] text-text-secondary mt-1 ml-[22px]">
                        최저: <span className="font-semibold tabular-nums">{safetyAnalysis.minVal} Gcal</span> ({String(safetyAnalysis.minHour).padStart(2, '0')}시)
                        {!safetyAnalysis.safe && (
                          <span className="text-status-danger"> — 기준 {THRESHOLDS.minSafeStorage} Gcal 미만</span>
                        )}
                      </p>
                    </div>
                  )}

                  {/* Modification history */}
                  {modifiedHours.length > 0 && (
                    <div>
                      <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1">수정 이력 ({modifiedHours.length}시간)</p>
                      <div className="flex flex-wrap gap-1">
                        {modifiedHours.map(h => {
                          const mod = userParams[h]!
                          const base = actualData[h]
                          const plbChanged = Math.abs(mod.plb - base.plb) > 0.01
                          const swapChanged = Math.abs(mod.swapIn - base.swapIn) > 0.01 || Math.abs(mod.swapOut - base.swapOut) > 0.01
                          return (
                            <span
                              key={h}
                              className="inline-flex items-center gap-0.5 px-1.5 py-[2px] rounded bg-accent-subtle text-[10px] tabular-nums"
                            >
                              <span className="font-bold text-accent">{String(h).padStart(2, '0')}시</span>
                              {plbChanged && <span className="text-status-danger font-medium">P</span>}
                              {swapChanged && <span className="text-[#AF52DE] font-medium">S</span>}
                            </span>
                          )
                        })}
                      </div>
                      <p className="text-[9px] text-text-muted mt-0.5">
                        <span className="text-status-danger font-medium">P</span>=PLB변경 <span className="text-[#AF52DE] font-medium">S</span>=수열/송열변경
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* ════════ 의견 & 보고서 — inside right panel ════════ */}
              <GuideTarget id="opinion-report" className="flex-shrink-0"><div className="card overflow-hidden animate-fade-in">
                  <div className="px-3 py-2 border-b border-border bg-surface-secondary flex items-center justify-between">
                    <span className="text-body-sm font-semibold text-text-primary">의견 & 보고서</span>
                    <div className="flex items-center gap-2">
                      {!currentReport && (
                        <button
                          onClick={handleSave}
                          className="btn-primary text-[10px] py-1 px-2"
                        >
                          보고서 생성
                        </button>
                      )}
                      {saved && <span className="text-[10px] text-status-safe font-medium">저장됨</span>}
                    </div>
                  </div>
                  <div className="px-3 py-2 space-y-1.5">
                    <textarea
                      value={opinion}
                      onChange={(e) => { setOpinion(e.target.value); setSaved(false) }}
                      placeholder="운전자 의견 (선택사항)..."
                      className="w-full px-2 py-1 text-[10px] bg-surface-secondary border border-border rounded-md
                                 focus:outline-none focus:ring-1 focus:ring-accent/30 resize-none"
                      rows={1}
                    />
                  </div>

            {/* Report display */}
            {currentReport && (
              <div className="border-t border-border animate-fade-in">
                <div className="px-3 py-2 border-b border-border bg-surface-secondary">
                  <div className="flex items-center justify-between">
                    <h3 className="text-body-sm font-bold text-text-primary">운전 분석 보고서</h3>
                    <span className="text-[9px] text-text-placeholder">
                      {new Date(currentReport.generatedAt).toLocaleString('ko-KR', {
                        month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
                <div className="overflow-y-auto p-3 space-y-3" style={{ maxHeight: 400 }}>
                  <ReportSection number="1" title="분석 개요">
                    <div className="grid grid-cols-3 gap-2">
                      <InfoCell label="분석 구간" value={currentReport.sections.overview.timeRange} />
                      <InfoCell label="트리거 유형" value={currentReport.sections.overview.triggerType} />
                      <InfoCell label="분석 목적" value={currentReport.sections.overview.purpose} />
                    </div>
                  </ReportSection>

                  <ReportSection number="2" title="상황 요약">
                    <div className="grid grid-cols-3 gap-2">
                      <InfoCell label="운전 상태" value={currentReport.sections.situation.status} highlight />
                      <InfoCell label="축열 상태" value={currentReport.sections.situation.storage} />
                      <InfoCell label="위험 시간" value={currentReport.sections.situation.demand} />
                    </div>
                  </ReportSection>

                  <ReportSection number="3" title="문제 분석">
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px]">
                        <tbody>
                          <tr className="border-b border-border">
                            <td className="px-2 py-1 text-text-muted font-medium w-[60px]">문제</td>
                            <td className="px-2 py-1 text-text-primary">{currentReport.sections.problem.description}</td>
                          </tr>
                          <tr className="border-b border-border">
                            <td className="px-2 py-1 text-text-muted font-medium">원인</td>
                            <td className="px-2 py-1 text-text-primary">{currentReport.sections.problem.cause}</td>
                          </tr>
                          <tr>
                            <td className="px-2 py-1 text-text-muted font-medium">영향</td>
                            <td className="px-2 py-1 text-text-primary">{currentReport.sections.problem.impact}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </ReportSection>

                  <ReportSection number="4" title="시뮬레이션 결과">
                    <div className="grid grid-cols-2 gap-2">
                      <InfoCell label="사용자 설정" value={currentReport.sections.simulation.userSettings} />
                      <InfoCell label="조건 변경" value={currentReport.sections.simulation.caseDescription} />
                    </div>
                  </ReportSection>

                  <ReportSection number="5" title="결과 비교">
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px]">
                        <tbody>
                          <tr className="border-b border-border">
                            <td className="px-2 py-1 text-text-muted font-medium">실적 vs 최적</td>
                            <td className="px-2 py-1 text-text-primary">{currentReport.sections.comparison.actualVsOptimal}</td>
                          </tr>
                          <tr className="border-b border-border">
                            <td className="px-2 py-1 text-text-muted font-medium">실적 vs 시뮬</td>
                            <td className="px-2 py-1 text-text-primary">{currentReport.sections.comparison.actualVsUser}</td>
                          </tr>
                          <tr>
                            <td className="px-2 py-1 text-text-muted font-medium">핵심 지표</td>
                            <td className="px-2 py-1 text-text-primary">{currentReport.sections.comparison.keyMetrics}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </ReportSection>

                  {currentReport.sections.insights.length > 0 && (
                    <ReportSection number="6" title="인사이트">
                      <ol className="space-y-1">
                        {currentReport.sections.insights.map((insight, i) => (
                          <li key={i} className="flex gap-1.5 text-[11px] text-text-secondary leading-relaxed">
                            <span className="flex-shrink-0 w-4 h-4 rounded-full bg-surface-secondary text-text-muted text-[9px] font-semibold flex items-center justify-center mt-[1px]">
                              {i + 1}
                            </span>
                            <span>{insight}</span>
                          </li>
                        ))}
                      </ol>
                    </ReportSection>
                  )}

                  <ReportSection number="7" title="결론">
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-text-primary font-medium leading-relaxed">
                        {currentReport.sections.conclusion.recommendation}
                      </p>
                      {currentReport.sections.conclusion.improvementPoints.length > 0 && (
                        <ul className="space-y-0.5">
                          {currentReport.sections.conclusion.improvementPoints.map((pt, i) => (
                            <li key={i} className="flex gap-1.5 text-[11px] text-text-secondary leading-relaxed">
                              <span className="flex-shrink-0 text-accent mt-[1px]">&#x2022;</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </ReportSection>
                </div>
              </div>
            )}

            {/* 합의 요청 & 투표 — inside same card */}
            {currentReport && (
              <div className="border-t border-border px-3 py-3">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-body-sm font-bold text-text-primary">운전 보고서 합의</h3>
                {!consensus && (
                  <button
                    onClick={() => requestConsensus(currentReport.id)}
                    className="btn-primary text-[12px] px-3 py-1.5"
                  >
                    합의 요청
                  </button>
                )}
                {consensus && (
                  <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${
                    consensus.status === 'agreed' ? 'bg-[#f0fdf4] text-[#34C759]' :
                    consensus.status === 'rejected' ? 'bg-[#fef2f2] text-[#FF453A]' :
                    consensus.status === 'discussion' ? 'bg-[#fffbeb] text-[#FF9F0A]' :
                    'bg-[#f2f2f7] text-[#8e8e93]'
                  }`}>
                    {consensus.status === 'agreed' ? '합의 완료' :
                     consensus.status === 'rejected' ? '이견 있음' :
                     consensus.status === 'discussion' ? '논의 중' : '대기'}
                  </span>
                )}
              </div>

              {consensus && (
                <div className="space-y-2">
                  {consensus.votes.map(v => (
                    <div key={v.teamId} className="flex items-start gap-3 p-3 rounded-lg bg-[#f9f9fb] border border-[#e5e5e7]">
                      <div className="flex-shrink-0">
                        <span className="text-[13px] font-bold text-text-primary">{v.teamId}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        {v.agreed === null ? (
                          <div>
                            <div className="flex gap-2 mb-2">
                              <button
                                onClick={() => handleVote(v.teamId, true)}
                                className="px-3 py-1 text-[11px] font-semibold rounded-lg bg-[#f0fdf4] text-[#34C759] border border-[#34C759]/20 hover:bg-[#dcfce7]"
                              >
                                동의
                              </button>
                              <button
                                onClick={() => handleVote(v.teamId, false)}
                                className="px-3 py-1 text-[11px] font-semibold rounded-lg bg-[#fef2f2] text-[#FF453A] border border-[#FF453A]/20 hover:bg-[#fee2e2]"
                              >
                                반대
                              </button>
                            </div>
                            <input
                              type="text"
                              placeholder="의견을 입력하세요..."
                              className="w-full px-2 py-1.5 text-[12px] border border-[#e5e5e7] rounded-lg bg-white"
                              id={`comment-${v.teamId}`}
                            />
                          </div>
                        ) : (
                          <div>
                            <span className={`text-[11px] font-bold ${v.agreed ? 'text-[#34C759]' : 'text-[#FF453A]'}`}>
                              {v.agreed ? '동의' : '반대'}
                            </span>
                            {v.comment && <p className="text-[12px] text-[#555] mt-1">{v.comment}</p>}
                            <span className="text-[10px] text-[#8e8e93]">{v.votedAt}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              </div>
            )}
          </div></GuideTarget>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
