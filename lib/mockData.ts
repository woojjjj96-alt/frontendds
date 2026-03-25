import type {
  HourlyPlanRow,
  HourlyPrediction,
  TrajectoryPoint,
  RiskForecastPoint,
  DangerZone,
  TriggerEvent,
  RecommendationCase,
  DemandComparisonRow,
  DashboardData,
  ActionStep,
} from '@/types/dashboard'
import { TANK, THRESHOLDS, PEAK_ZONES } from '@/config/constants'

// ---------------------------------------------------------------------------
// Seeded PRNG — deterministic within each hour window
// ---------------------------------------------------------------------------
class SeededRandom {
  private seed: number

  constructor(seed: number) {
    this.seed = seed
  }

  next(): number {
    // Park-Miller LCG
    this.seed = (this.seed * 16807 + 0) % 2147483647
    return (this.seed - 1) / 2147483646
  }

  /** Gaussian approximation via Box-Muller */
  gaussian(mean: number, stddev: number): number {
    const u1 = this.next()
    const u2 = this.next()
    const z = Math.sqrt(-2 * Math.log(u1 + 1e-10)) * Math.cos(2 * Math.PI * u2)
    return mean + z * stddev
  }

  /** Uniform in [min, max] */
  uniform(min: number, max: number): number {
    return min + this.next() * (max - min)
  }

  /** Integer in [min, max] inclusive */
  int(min: number, max: number): number {
    return Math.floor(this.uniform(min, max + 1))
  }

  /** Pick one element from array */
  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)]
  }
}

// ---------------------------------------------------------------------------
// Demand curve helpers
// ---------------------------------------------------------------------------
function baseDemandCurve(hour: number): number {
  // Base demand Gcal/h: trough ~25 Gcal at 3am, peaks at 8am (~110) and 19pm (~120)
  const base = 50
  // Morning peak
  const morning = 60 * Math.exp(-0.5 * ((hour - 8) / 1.8) ** 2)
  // Evening peak
  const evening = 70 * Math.exp(-0.5 * ((hour - 19) / 2.2) ** 2)
  // Night dip
  const nightDip = -25 * Math.exp(-0.5 * ((hour - 3) / 2.5) ** 2)
  return base + morning + evening + nightDip
}

function chpHeatCurve(hour: number, rng: SeededRandom): number {
  // CHP heat output: relatively stable 60-90 Gcal, slight dip overnight
  const base = 75
  const nightDip = -15 * Math.exp(-0.5 * ((hour - 3) / 3) ** 2)
  const noise = rng.gaussian(0, 3)
  return Math.max(40, base + nightDip + noise)
}

// ---------------------------------------------------------------------------
// Generate 24h Operation Plan
// ---------------------------------------------------------------------------
function generatePlan(rng: SeededRandom): HourlyPlanRow[] {
  const plan: HourlyPlanRow[] = []
  let storage = rng.uniform(150, 250) // very low — forces danger zones, triggers, recommendations

  for (let h = 0; h < 24; h++) {
    const demand = baseDemandCurve(h) + rng.gaussian(0, 5)
    const chp = chpHeatCurve(h, rng)
    const wholesale = rng.uniform(15, 35)

    // Swap logic: pre-peak receive, off-peak send
    let swapDir: 'send' | 'receive' | 'none' = 'none'
    let swapAmt = 0

    if ((h >= 4 && h <= 6) || (h >= 14 && h <= 16)) {
      // Pre-peak: receive heat
      swapDir = 'receive'
      swapAmt = rng.int(2, 9) * 5 // 10-45 Gcal in steps of 5
    } else if ((h >= 10 && h <= 13) || (h >= 22 || h <= 2)) {
      // Off-peak: send heat
      swapDir = 'send'
      swapAmt = rng.int(1, 4) * 5 // 5-20 Gcal
    }

    // PLB: only if storage projected below 30%
    const lowerThreshold = TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)
    let plbStatus: 'off' | 'plb1' | 'plb2' | 'both' = 'off'
    if (storage < lowerThreshold * 0.8) {
      plbStatus = 'both'
    } else if (storage < lowerThreshold) {
      plbStatus = rng.next() > 0.5 ? 'plb1' : 'plb2'
    }

    const plbHeat = plbStatus === 'both' ? 40 : plbStatus === 'off' ? 0 : 20
    const hobStatus = storage < lowerThreshold * 0.9 && plbStatus !== 'off'
    const hobHeat = hobStatus ? 20 : 0

    const swapNet = swapDir === 'receive' ? swapAmt : swapDir === 'send' ? -swapAmt : 0
    const netChange = chp + wholesale + swapNet + plbHeat + hobHeat - demand
    const heatLoss = storage * THRESHOLDS.heatLossRatePerHour
    storage = Math.max(0, Math.min(TANK.totalCapacity, storage + netChange - heatLoss))

    plan.push({
      hour: h,
      chp_heat: Math.round(chp * 10) / 10,
      supply_heat_demand: Math.round(demand * 10) / 10,
      wholesale: Math.round(wholesale * 10) / 10,
      swap_direction: swapDir,
      swap_amount: swapAmt,
      plb_status: plbStatus,
      hob_status: hobStatus,
      expected_storage: Math.round(storage * 10) / 10,
    })
  }

  return plan
}

// ---------------------------------------------------------------------------
// Generate 24h Predictions (ML mock)
// ---------------------------------------------------------------------------
function generatePredictions(plan: HourlyPlanRow[], rng: SeededRandom): HourlyPrediction[] {
  return plan.map((row) => {
    const noise = rng.gaussian(0, 0.25) // +/-25% noise — creates visible divergence
    const peakBias = (row.hour >= 6 && row.hour <= 9) ? 0.15 : (row.hour >= 17 && row.hour <= 21) ? 0.12 : 0
    const predicted = row.supply_heat_demand * (1 + noise + peakBias)
    const band = row.supply_heat_demand * 0.12
    return {
      hour: row.hour,
      supply_heat: Math.round(predicted * 10) / 10,
      supply_heat_lower: Math.round((predicted - band) * 10) / 10,
      supply_heat_upper: Math.round((predicted + band) * 10) / 10,
      wholesale: Math.round((row.wholesale + rng.gaussian(0, 3)) * 10) / 10,
    }
  })
}

// ---------------------------------------------------------------------------
// Compute storage trajectory
// ---------------------------------------------------------------------------
export function computeStorageTrajectory(
  plan: HourlyPlanRow[],
  predictions: HourlyPrediction[],
  currentHour: number,
  startingStorage: number,
  rng: SeededRandom,
  cases?: RecommendationCase[]
): TrajectoryPoint[] {
  const trajectory: TrajectoryPoint[] = []
  const planStorages: number[] = plan.map((r) => r.expected_storage)

  // Compute actual storages (past) and predicted storages (all 24h)
  const actualStorages: number[] = []
  const predictedStorages: number[] = []

  // Actual: track from starting storage with plan + small deviation
  let actualSt = startingStorage
  for (let h = 0; h < 24; h++) {
    if (h <= currentHour) {
      const deviation = rng.gaussian(0, 8)
      const target = plan[h].expected_storage
      // Actual follows plan with small random deviation
      actualSt = target + deviation
      actualSt = Math.max(0, Math.min(TANK.totalCapacity, actualSt))
      actualStorages.push(Math.round(actualSt * 10) / 10)
    } else {
      actualStorages.push(0) // placeholder, not used for future
    }
  }

  // Predicted: compute from starting storage using predictions for ALL 24 hours
  let predSt = startingStorage
  for (let h = 0; h < 24; h++) {
    const pred = predictions[h]
    const planRow = plan[h]
    const chp = planRow.chp_heat
    const swapNet =
      planRow.swap_direction === 'receive'
        ? planRow.swap_amount
        : planRow.swap_direction === 'send'
          ? -planRow.swap_amount
          : 0
    const plbHeat =
      planRow.plb_status === 'both' ? 40 : planRow.plb_status === 'off' ? 0 : 20
    const hobHeat = planRow.hob_status ? 20 : 0

    const supply = chp + planRow.wholesale + swapNet + plbHeat + hobHeat
    const demand = pred.supply_heat
    const heatLoss = predSt * THRESHOLDS.heatLossRatePerHour
    predSt = Math.max(0, Math.min(TANK.totalCapacity, predSt + supply - demand - heatLoss))
    predictedStorages.push(Math.round(predSt * 10) / 10)
  }

  // Case trajectories
  const caseTrajectories: (number[] | undefined)[] = [undefined, undefined, undefined]
  if (cases) {
    for (const c of cases) {
      caseTrajectories[c.caseNumber - 1] = c.trajectory
    }
  }

  for (let h = 0; h < 24; h++) {
    const planSt = planStorages[h]

    // CRITICAL: predictedStorage shows for ALL 24 hours (past AND future)
    const predicted = predictedStorages[h]

    // actualStorage is null for future hours
    const actual = h <= currentHour ? actualStorages[h] : null

    const deviation = actual !== null ? actual - planSt : predicted - planSt

    trajectory.push({
      hour: h,
      time: `${String(h).padStart(2, '0')}:00`,
      planStorage: planSt,
      actualStorage: actual,
      predictedStorage: predicted,
      case1Storage: caseTrajectories[0]?.[h] ?? null,
      case2Storage: caseTrajectories[1]?.[h] ?? null,
      case3Storage: caseTrajectories[2]?.[h] ?? null,
      simStorage: null,
      deviation: Math.round(deviation * 10) / 10,
    })
  }

  return trajectory
}

// ---------------------------------------------------------------------------
// Risk forecast
// ---------------------------------------------------------------------------
function generateRiskForecast(
  trajectory: TrajectoryPoint[],
  _currentHour: number
): RiskForecastPoint[] {
  const lowerThreshold = TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)

  return trajectory.map((tp) => {
    const storage = tp.predictedStorage ?? tp.actualStorage ?? tp.planStorage
    let riskLevel: 'safe' | 'caution' | 'danger' = 'safe'
    let riskScore = 0
    let reason: string | undefined

    if (storage <= THRESHOLDS.minSafeStorage) {
      riskLevel = 'danger'
      riskScore = 100
      reason = `보유량 ${Math.round(storage)} Gcal — 최소안전선(${THRESHOLDS.minSafeStorage}) 이하`
    } else if (storage <= lowerThreshold) {
      riskLevel = 'caution'
      riskScore = Math.round(70 + 30 * (1 - (storage - THRESHOLDS.minSafeStorage) / (lowerThreshold - THRESHOLDS.minSafeStorage)))
      reason = `보유량 ${Math.round(storage)} Gcal — 하한선(${Math.round(lowerThreshold)}) 이하`
    } else if (storage <= lowerThreshold * 1.2) {
      riskLevel = 'caution'
      riskScore = Math.round(30 + 40 * (1 - (storage - lowerThreshold) / (lowerThreshold * 0.2)))
      reason = `보유량 ${Math.round(storage)} Gcal — 하한 근접`
    } else {
      riskScore = Math.max(0, Math.round(30 * (1 - (storage - lowerThreshold * 1.2) / (TANK.totalCapacity * 0.5))))
    }

    // Peak zone additional risk
    const inPeak = PEAK_ZONES.some((pz) => tp.hour >= pz.startHour && tp.hour < pz.endHour)
    if (inPeak && storage < lowerThreshold * 1.5) {
      riskScore = Math.min(100, riskScore + 15)
      if (riskLevel === 'safe' && riskScore >= 40) {
        riskLevel = 'caution'
        reason = `피크 시간대(${tp.hour}시) 보유량 ${Math.round(storage)} Gcal — 주의`
      }
    }

    return {
      hour: tp.hour,
      riskLevel,
      riskScore,
      predictedStorage: storage,
      reason,
    }
  })
}

// ---------------------------------------------------------------------------
// Danger zone identification (consecutive risk hours)
// ---------------------------------------------------------------------------
function identifyDangerZones(
  riskForecast: RiskForecastPoint[],
  _currentHour: number
): DangerZone[] {
  const zones: DangerZone[] = []
  let i = 0

  while (i < riskForecast.length) {
    const rf = riskForecast[i]
    if (rf.riskLevel === 'caution' || rf.riskLevel === 'danger') {
      const start = i
      let maxSeverity: 'caution' | 'danger' = rf.riskLevel
      let minStorage = rf.predictedStorage
      let maxRiskScore = rf.riskScore

      while (
        i < riskForecast.length &&
        (riskForecast[i].riskLevel === 'caution' || riskForecast[i].riskLevel === 'danger')
      ) {
        if (riskForecast[i].riskLevel === 'danger') maxSeverity = 'danger'
        if (riskForecast[i].predictedStorage < minStorage) minStorage = riskForecast[i].predictedStorage
        if (riskForecast[i].riskScore > maxRiskScore) maxRiskScore = riskForecast[i].riskScore
        i++
      }

      const endHour = i - 1
      const duration = endHour - start + 1
      const responseHours = Math.max(1, Math.floor(duration * 0.3))

      const reason =
        maxSeverity === 'danger'
          ? `최소 보유량 ${Math.round(minStorage)} Gcal — 위험 구간 (${start}시~${endHour}시)`
          : `보유량 하락 구간 (${start}시~${endHour}시), 최소 ${Math.round(minStorage)} Gcal`

      const preemptiveAction =
        maxSeverity === 'danger'
          ? 'PLB 기동 + INT→WITH 증량 권고'
          : 'INT→WITH 증량 또는 HOB 대기'

      zones.push({
        id: `dz-${start}-${endHour}`,
        startHour: start,
        endHour,
        severity: maxSeverity,
        minStorage: Math.round(minStorage * 10) / 10,
        reason,
        preemptiveAction,
        latestResponseTime: `${String(Math.max(0, start - 1)).padStart(2, '0')}:00`,
        optimalResponseTime: `${String(Math.max(0, start - responseHours)).padStart(2, '0')}:00`,
        riskScore: maxRiskScore,
      })
    } else {
      i++
    }
  }

  return zones
}

// ---------------------------------------------------------------------------
// Triggers
// ---------------------------------------------------------------------------
function generateTriggers(
  trajectory: TrajectoryPoint[],
  riskForecast: RiskForecastPoint[],
  dangerZones: DangerZone[],
  predictions: HourlyPrediction[],
  plan: HourlyPlanRow[],
  currentHour: number,
  rng: SeededRandom
): { activeTrigger: TriggerEvent | null; triggerHistory: TriggerEvent[] } {
  const history: TriggerEvent[] = []
  let activeTrigger: TriggerEvent | null = null

  const now = new Date()
  const formatTs = (hoursAgo: number) => {
    const d = new Date(now.getTime() - hoursAgo * 3600000)
    return d.toISOString()
  }

  // Check plan deviation
  const currentTp = trajectory[currentHour]
  if (currentTp) {
    const deviation = Math.abs(currentTp.deviation)
    if (deviation >= THRESHOLDS.deviationCritical) {
      const trigger: TriggerEvent = {
        id: `trig-dev-${currentHour}`,
        timestamp: formatTs(0),
        type: 'plan_deviation',
        severity: 'critical',
        title: '운영계획 이탈 (심각)',
        description: `현재 축열량이 운영계획 대비 ${Math.round(deviation)} Gcal ${currentTp.deviation < 0 ? '부족' : '초과'}`,
        currentState: `실제 ${Math.round(currentTp.actualStorage ?? 0)} Gcal vs 계획 ${Math.round(currentTp.planStorage)} Gcal`,
        isActive: true,
        hour: currentHour,
      }
      activeTrigger = trigger
      history.push(trigger)
    } else if (deviation >= THRESHOLDS.deviationWarning) {
      const trigger: TriggerEvent = {
        id: `trig-dev-${currentHour}`,
        timestamp: formatTs(0),
        type: 'plan_deviation',
        severity: 'warning',
        title: '운영계획 이탈 (주의)',
        description: `현재 축열량이 운영계획 대비 ${Math.round(deviation)} Gcal ${currentTp.deviation < 0 ? '부족' : '초과'}`,
        currentState: `실제 ${Math.round(currentTp.actualStorage ?? 0)} Gcal vs 계획 ${Math.round(currentTp.planStorage)} Gcal`,
        isActive: true,
        hour: currentHour,
      }
      if (!activeTrigger) activeTrigger = trigger
      history.push(trigger)
    }
  }

  // Check storage danger (upcoming danger zones)
  for (const dz of dangerZones) {
    if (dz.startHour > currentHour) {
      const hoursUntil = dz.startHour - currentHour
      const trigger: TriggerEvent = {
        id: `trig-dz-${dz.id}`,
        timestamp: formatTs(0),
        type: 'storage_danger',
        severity: dz.severity === 'danger' ? 'critical' : 'warning',
        title: `축열량 ${dz.severity === 'danger' ? '위험' : '주의'} 예상 (${hoursUntil}시간 후)`,
        description: `${dz.startHour}시~${dz.endHour}시 구간에서 최소 ${Math.round(dz.minStorage)} Gcal 예상`,
        currentState: `현재 ${Math.round(currentTp?.actualStorage ?? 0)} Gcal → ${Math.round(dz.minStorage)} Gcal 예상`,
        isActive: true,
        hour: dz.startHour,
      }
      if (!activeTrigger || trigger.severity === 'critical') {
        activeTrigger = trigger
      }
      history.push(trigger)
    }
  }

  // Check demand gap (plan vs prediction divergence)
  let totalDemandGap = 0
  for (let h = currentHour; h < Math.min(currentHour + 6, 24); h++) {
    const gap = predictions[h].supply_heat - plan[h].supply_heat_demand
    totalDemandGap += gap
  }

  if (Math.abs(totalDemandGap) > 50) {
    const trigger: TriggerEvent = {
      id: `trig-gap-${currentHour}`,
      timestamp: formatTs(0),
      type: 'demand_gap',
      severity: Math.abs(totalDemandGap) > 100 ? 'critical' : 'warning',
      title: `수요 예측 괴리 (향후 6시간 누적 ${totalDemandGap > 0 ? '+' : ''}${Math.round(totalDemandGap)} Gcal)`,
      description: `예측 수요가 계획 대비 ${totalDemandGap > 0 ? '높아' : '낮아'} 향후 축열량에 영향`,
      currentState: `6시간 누적 차이: ${Math.round(totalDemandGap)} Gcal`,
      isActive: true,
      hour: currentHour,
    }
    if (!activeTrigger) activeTrigger = trigger
    history.push(trigger)
  }

  // Both-side deficit: low storage + high demand = critical
  const currentStorage = currentTp?.actualStorage ?? currentTp?.predictedStorage ?? 0
  const upcomingMaxDemand = Math.max(...predictions.slice(currentHour, Math.min(currentHour + 6, 24)).map(p => p.supply_heat))
  const lowerThreshold = TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)
  if (currentStorage < lowerThreshold && upcomingMaxDemand > 100) {
    const trigger: TriggerEvent = {
      id: `trig-dual-${currentHour}`,
      timestamp: formatTs(0),
      type: 'dual_deficit',
      severity: 'critical',
      title: '양쪽 동시 부족 (최고 위험)',
      description: `축열량 부족(${Math.round(currentStorage)} Gcal) + 향후 수요 급증(최대 ${Math.round(upcomingMaxDemand)} Gcal/h) 동시 발생`,
      currentState: `보유 ${Math.round(currentStorage)} Gcal, 향후 최대수요 ${Math.round(upcomingMaxDemand)} Gcal/h`,
      isActive: true,
      hour: currentHour,
    }
    activeTrigger = trigger  // Always override — highest priority
    history.push(trigger)
  }

  // Inefficiency: PLB running but storage is comfortable (>70%)
  const storagePct = currentStorage / TANK.totalCapacity * 100
  const plbRunning = plan[currentHour]?.plb_status !== 'off'
  if (plbRunning && storagePct > 70) {
    history.push({
      id: `trig-ineff-${currentHour}`,
      timestamp: formatTs(0),
      type: 'inefficiency',
      severity: 'info',
      title: '비효율 운전 감지',
      description: `보유량 ${Math.round(storagePct)}% 충분한 상태에서 PLB 가동 중 — 비용 낭비 가능`,
      currentState: `${Math.round(currentStorage)} Gcal (${Math.round(storagePct)}%)`,
      isActive: true,
      hour: currentHour,
    })
  }

  // Add some historical (inactive) triggers
  const pastTypes: Array<{ type: TriggerEvent['type']; title: string; desc: string }> = [
    { type: 'plan_deviation', title: '운영계획 이탈 해소', desc: '자동 복귀됨' },
    { type: 'weather_shift', title: '외기온도 급변 감지', desc: '기온 하락으로 수요 증가 예상' },
    { type: 'equipment_change', title: 'PLB1 정지', desc: '정비를 위한 PLB1 정지' },
  ]

  for (let i = 0; i < pastTypes.length; i++) {
    const pt = pastTypes[i]
    history.push({
      id: `trig-hist-${i}`,
      timestamp: formatTs(rng.uniform(2, 12)),
      type: pt.type,
      severity: rng.pick(['info', 'warning'] as const),
      title: pt.title,
      description: pt.desc,
      currentState: '해소됨',
      isActive: false,
    })
  }

  return { activeTrigger, triggerHistory: history }
}

// ---------------------------------------------------------------------------
// Recommendations (only when trigger active)
// ---------------------------------------------------------------------------
function generateRecommendations(
  plan: HourlyPlanRow[],
  predictions: HourlyPrediction[],
  currentHour: number,
  currentStorage: number,
  rng: SeededRandom
): RecommendationCase[] {
  // Three strategies: conservative (safe), balanced (optimal), aggressive (risky)
  const strategies = [
    {
      caseNumber: 1 as const,
      strategyName: 'conservative',
      strategyLabel: '안전 우선',
      plbAction: 'PLB 1기 기동',
      hobAction: 'HOB 대기',
      swapReceive: 30,
      plbHeatPerHour: 20,
      hobHeatPerHour: 0,
      whyRecommended: '안전성 우선 — PLB 1기로 축열량 확보 후 상황 판단',
    },
    {
      caseNumber: 2 as const,
      strategyName: 'balanced',
      strategyLabel: '균형 대응',
      plbAction: 'PLB 미기동',
      hobAction: 'HOB 1기 기동',
      swapReceive: 40,
      plbHeatPerHour: 0,
      hobHeatPerHour: 20,
      whyRecommended: '비용 대비 효과 최적 — INT→WITH 증량 + HOB로 비용 절감하면서 대응',
    },
    {
      caseNumber: 3 as const,
      strategyName: 'aggressive',
      strategyLabel: '비용 최적',
      plbAction: 'PLB 미기동',
      hobAction: 'HOB 미기동',
      swapReceive: 45,
      plbHeatPerHour: 0,
      hobHeatPerHour: 0,
      whyRecommended: '비용 최소 — INT→WITH 만으로 대응 (위험 수용)',
    },
  ]

  return strategies.map((strat) => {
    // Build actions for remaining hours
    const actions: ActionStep[] = []
    let st = currentStorage
    const caseTrajectory: number[] = []

    // Fill past hours with plan storage
    for (let h = 0; h < currentHour; h++) {
      caseTrajectory.push(plan[h].expected_storage)
    }

    for (let h = currentHour; h < 24; h++) {
      const pred = predictions[h]
      const planRow = plan[h]
      const chp = planRow.chp_heat

      const swapAmt = Math.min(strat.swapReceive, 45)
      const supply = chp + planRow.wholesale + swapAmt + strat.plbHeatPerHour + strat.hobHeatPerHour
      const demand = pred.supply_heat
      const heatLoss = st * THRESHOLDS.heatLossRatePerHour

      st = Math.max(0, Math.min(TANK.totalCapacity, st + supply - demand - heatLoss))
      caseTrajectory.push(Math.round(st * 10) / 10)

      // Create action step for groups of hours
      if (h === currentHour || h % 3 === 0) {
        const endH = Math.min(h + 2, 23)
        actions.push({
          startHour: h,
          endHour: endH,
          swapDirection: 'receive',
          swapAmount: swapAmt,
          plbAction: strat.plbAction,
          hobAction: strat.hobAction,
          reason: `${h}시~${endH}시 수요 대응`,
        })
      }
    }

    const finalStorage = caseTrajectory[caseTrajectory.length - 1]
    const minStorage = Math.min(...caseTrajectory.slice(currentHour))
    const lowerThreshold = TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)

    let safetyLevel: 'safe' | 'marginal' | 'risky' = 'safe'
    if (minStorage < THRESHOLDS.minSafeStorage) safetyLevel = 'risky'
    else if (minStorage < lowerThreshold) safetyLevel = 'marginal'

    const costBase = strat.plbHeatPerHour > 0 ? 1500 : strat.hobHeatPerHour > 0 ? 800 : 200
    const estimatedCost = costBase + rng.int(-100, 200)

    const advantages: string[] = []
    const risks: string[] = []

    if (strat.strategyName === 'conservative') {
      advantages.push('축열량 안정적 확보', 'PLB로 빠른 열량 보충')
      risks.push('PLB 기동 비용 발생', '연료비 증가')
    } else if (strat.strategyName === 'balanced') {
      advantages.push('비용 대비 효과 최적', 'HOB 활용으로 PLB 미기동')
      risks.push('INT→WITH 물량 확보 실패 시 부족 가능', 'HOB 기동 시간 고려 필요')
    } else {
      advantages.push('비용 최소화', '보조설비 미기동')
      risks.push('축열량 부족 위험', '피크 시 대응 여력 부족')
    }

    return {
      caseNumber: strat.caseNumber,
      strategyName: strat.strategyName,
      strategyLabel: strat.strategyLabel,
      actions,
      expectedStorageAtEnd: finalStorage,
      safetyLevel,
      advantages,
      risks,
      estimatedCost,
      trajectory: caseTrajectory,
      whyRecommended: strat.whyRecommended,
    }
  })
}

// ---------------------------------------------------------------------------
// Demand comparison table
// ---------------------------------------------------------------------------
function generateDemandComparison(
  plan: HourlyPlanRow[],
  predictions: HourlyPrediction[],
  trajectory: TrajectoryPoint[]
): DemandComparisonRow[] {
  let cumulativeDiff = 0

  return plan.map((row, h) => {
    const forecastDemand = predictions[h].supply_heat
    const diff = Math.round((forecastDemand - row.supply_heat_demand) * 10) / 10
    cumulativeDiff = Math.round((cumulativeDiff + diff) * 10) / 10

    const tp = trajectory[h]
    const predictedSt = tp.predictedStorage ?? tp.planStorage
    const storageDeviation = Math.round((predictedSt - row.expected_storage) * 10) / 10

    return {
      hour: h,
      planDemand: row.supply_heat_demand,
      forecastDemand: Math.round(forecastDemand * 10) / 10,
      diff,
      cumulativeDiff,
      planStorage: row.expected_storage,
      predictedStorage: Math.round(predictedSt * 10) / 10,
      storageDeviation,
    }
  })
}

// ---------------------------------------------------------------------------
// Main generator
// ---------------------------------------------------------------------------
export function generateDashboardData(): DashboardData {
  const seed = Math.floor(Date.now() / 3600000) // changes every hour
  const rng = new SeededRandom(seed)

  const now = new Date()
  const currentHour = now.getHours()

  // Generate plan and predictions
  const plan = generatePlan(rng)
  const predictions = generatePredictions(plan, rng)

  // Starting storage for the day
  const startingStorage = plan[0].expected_storage + rng.gaussian(0, 20)
  const actualCurrentStorage =
    plan[currentHour].expected_storage + rng.gaussian(0, 15)
  const currentStorage = Math.max(
    100,
    Math.min(TANK.totalCapacity, Math.round(actualCurrentStorage * 10) / 10)
  )

  // Recommendations (generate before trajectory so we can include case lines)
  const tempTrajectory = computeStorageTrajectory(plan, predictions, currentHour, startingStorage, rng)
  const tempRisk = generateRiskForecast(tempTrajectory, currentHour)
  const tempDanger = identifyDangerZones(tempRisk, currentHour)
  const { activeTrigger, triggerHistory } = generateTriggers(
    tempTrajectory, tempRisk, tempDanger, predictions, plan, currentHour, rng
  )

  // Force trigger for demo if none detected (low storage should always trigger)
  const effectiveTrigger = activeTrigger ?? {
    id: 'trig-forced',
    timestamp: new Date().toISOString(),
    type: 'storage_danger' as const,
    severity: 'warning' as const,
    title: '축열량 하한 접근 예상',
    description: `현재 보유량 ${Math.round(currentStorage)} Gcal — 피크 시간대 주의 필요`,
    currentState: `${Math.round(currentStorage)} Gcal`,
    isActive: true,
    hour: currentHour,
  }

  // Always generate recommendations (3 cases)
  const recommendations = generateRecommendations(plan, predictions, currentHour, currentStorage, rng)

  // Full trajectory with case trajectories
  const trajectory = computeStorageTrajectory(
    plan, predictions, currentHour, startingStorage, rng,
    recommendations.length > 0 ? recommendations : undefined
  )

  // Risk forecast and danger zones from final trajectory
  const riskForecast = generateRiskForecast(trajectory, currentHour)
  const dangerZones = identifyDangerZones(riskForecast, currentHour)

  // Demand comparison
  const demandComparison = generateDemandComparison(plan, predictions, trajectory)

  // Overall status
  const hasDanger = riskForecast.some((r) => r.riskLevel === 'danger')
  const hasCaution = riskForecast.some((r) => r.riskLevel === 'caution')
  const overallStatus: 'normal' | 'caution' | 'danger' = hasDanger
    ? 'danger'
    : hasCaution
      ? 'caution'
      : 'normal'

  // Plan deviation at current hour
  const currentTp = trajectory[currentHour]
  const planDeviation = currentTp
    ? Math.round(currentTp.deviation * 10) / 10
    : 0

  // Risk ETA: hours until first risk from current hour
  let riskETA: number | null = null
  for (let h = currentHour + 1; h < 24; h++) {
    if (riskForecast[h] && riskForecast[h].riskLevel !== 'safe') {
      riskETA = h - currentHour
      break
    }
  }

  // Equipment status from current plan hour
  const currentPlan = plan[currentHour]
  const plb1Running = currentPlan.plb_status === 'plb1' || currentPlan.plb_status === 'both'
  const plb2Running = currentPlan.plb_status === 'plb2' || currentPlan.plb_status === 'both'
  const hobRunning = currentPlan.hob_status
  const hobCount = hobRunning ? rng.int(1, 3) : 0
  const outdoorTemp = rng.gaussian(5, 4) // spring/fall range

  return {
    currentHour,
    currentStorage,
    overallStatus,
    planDeviation,
    riskETA,
    plan,
    predictions,
    trajectory,
    riskForecast,
    dangerZones,
    activeTrigger: effectiveTrigger,
    triggerHistory: activeTrigger ? triggerHistory : [effectiveTrigger, ...triggerHistory],
    recommendations,
    demandComparison,
    lastUpdate: now,
    plb1Running,
    plb2Running,
    hobRunning,
    hobCount,
    outdoorTemp: Math.round(outdoorTemp * 10) / 10,
  }
}
