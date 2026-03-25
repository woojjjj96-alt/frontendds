export interface PeakTimeZone {
  id: string; label: string; startHour: number; endHour: number; risk: 'low'|'medium'|'high'; color: string; description: string;
}
export interface HourlyPlanRow {
  hour: number; chp_heat: number; supply_heat_demand: number; wholesale: number;
  swap_direction: 'send'|'receive'|'none'; swap_amount: number;
  plb_status: 'off'|'plb1'|'plb2'|'both'; hob_status: boolean; expected_storage: number;
}
export interface HourlyPrediction {
  hour: number; supply_heat: number; supply_heat_lower: number; supply_heat_upper: number; wholesale: number;
}
export interface TrajectoryPoint {
  hour: number; time: string; planStorage: number; actualStorage: number|null; predictedStorage: number|null;
  case1Storage: number|null; case2Storage: number|null; case3Storage: number|null; simStorage: number|null; deviation: number;
}
export interface RiskForecastPoint {
  hour: number; riskLevel: 'safe'|'caution'|'danger'; riskScore: number; predictedStorage: number; reason?: string;
}
export interface DangerZone {
  id: string; startHour: number; endHour: number; severity: 'caution'|'danger';
  minStorage: number; reason: string; preemptiveAction: string;
  latestResponseTime: string; optimalResponseTime: string; riskScore: number;
}
export type TriggerType = 'plan_deviation'|'storage_danger'|'storage_spike'|'dual_deficit'|'inefficiency'|'demand_gap'|'equipment_change'|'weather_shift'|'manual';
export interface TriggerEvent {
  id: string; timestamp: string; type: TriggerType; severity: 'info'|'warning'|'critical';
  title: string; description: string; currentState: string; isActive: boolean; hour?: number;
}
export interface ActionStep {
  startHour: number; endHour: number; swapDirection: 'send'|'receive'|'none';
  swapAmount: number; plbAction: string; hobAction: string; reason: string;
}
export interface RecommendationCase {
  caseNumber: 1|2|3; strategyName: string; strategyLabel: string; actions: ActionStep[];
  expectedStorageAtEnd: number; safetyLevel: 'safe'|'marginal'|'risky';
  advantages: string[]; risks: string[]; estimatedCost: number; trajectory: number[]; whyRecommended: string;
}
export interface SimulationParams { plb: 0|1|2; hob: 0|1|2|3; swapAmount: number; withdAmount: number; }
export interface SimulationResult {
  trajectory: number[]; finalStorage: number; minStorage: number; minStorageHour: number;
  dangerHours: number[]; deviationFromPlan: number;
}
export interface DemandComparisonRow {
  hour: number; planDemand: number; forecastDemand: number; diff: number; cumulativeDiff: number;
  planStorage: number; predictedStorage: number; storageDeviation: number;
}
export interface DashboardData {
  currentHour: number; currentStorage: number; overallStatus: 'normal'|'caution'|'danger';
  planDeviation: number; riskETA: number|null;
  plan: HourlyPlanRow[]; predictions: HourlyPrediction[]; trajectory: TrajectoryPoint[];
  riskForecast: RiskForecastPoint[]; dangerZones: DangerZone[];
  activeTrigger: TriggerEvent|null; triggerHistory: TriggerEvent[]; recommendations: RecommendationCase[];
  demandComparison: DemandComparisonRow[];
  lastUpdate: Date; plb1Running: boolean; plb2Running: boolean; hobRunning: boolean; hobCount: number; outdoorTemp: number;
}

// ── Learning History ──
export interface LearningHistoryEntry {
  id: string
  timestamp: string
  triggerId: string
  triggerTitle: string
  triggerSeverity: 'info' | 'warning' | 'critical'
  userConditions: { plb: string; hob: string; swap: number; withd: number }[]
  actualFinalStorage: number
  optimalFinalStorage: number
  userFinalStorage: number | null
  actualMinStorage: number
  optimalMinStorage: number
  userMinStorage: number | null
  dangerHoursActual: number
  dangerHoursOptimal: number
  dangerHoursUser: number | null
  insights: string[]
}

// ── Auto Report ──
export interface AnalysisReport {
  id: string
  generatedAt: string
  historyEntryId: string
  sections: {
    overview: { timeRange: string; triggerType: string; purpose: string }
    situation: { status: string; storage: string; demand: string }
    problem: { description: string; cause: string; impact: string }
    simulation: { userSettings: string; caseDescription: string }
    comparison: { actualVsOptimal: string; actualVsUser: string; keyMetrics: string }
    insights: string[]
    conclusion: { recommendation: string; improvementPoints: string[] }
  }
}

// ── Report Consensus (합의) ──
export interface ConsensusVote {
  teamId: string      // "1조", "2조", "3조", "4조"
  agreed: boolean | null  // null = 미응답, true = 동의, false = 반대
  comment: string
  votedAt: string | null
}

export interface ReportConsensus {
  reportId: string
  status: 'pending' | 'discussion' | 'agreed' | 'rejected'
  votes: ConsensusVote[]
  requestedAt: string
}
