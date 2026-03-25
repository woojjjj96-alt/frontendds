'use client'
import { create } from 'zustand'
import type { LearningHistoryEntry, AnalysisReport, ReportConsensus } from '@/types/dashboard'

interface LearningState {
  history: LearningHistoryEntry[]
  reports: AnalysisReport[]
  consensusMap: Record<string, ReportConsensus>
  addHistoryEntry: (entry: LearningHistoryEntry) => void
  getReport: (historyId: string) => AnalysisReport | undefined
  generateReport: (entry: LearningHistoryEntry) => AnalysisReport
  clearHistory: () => void
  requestConsensus: (reportId: string) => void
  vote: (reportId: string, teamId: string, agreed: boolean, comment: string) => void
}

export const useLearningStore = create<LearningState>((set, get) => ({
  history: [],
  reports: [],
  consensusMap: {},

  addHistoryEntry: (entry) => set((s) => ({
    history: [entry, ...s.history].slice(0, 50) // Keep last 50
  })),

  getReport: (historyId) => get().reports.find(r => r.historyEntryId === historyId),

  generateReport: (entry) => {
    const report: AnalysisReport = {
      id: `report-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      historyEntryId: entry.id,
      sections: {
        overview: {
          timeRange: '24시간 운전 분석',
          triggerType: entry.triggerTitle,
          purpose: `${entry.triggerTitle} 상황에서의 운전 최적화 분석`,
        },
        situation: {
          status: entry.triggerSeverity === 'critical' ? '위험' : entry.triggerSeverity === 'warning' ? '주의' : '정보',
          storage: `최종 보유량 ${entry.actualFinalStorage} Gcal`,
          demand: `위험 시간 ${entry.dangerHoursActual}시간`,
        },
        problem: {
          description: entry.dangerHoursActual > 0
            ? `실제 운전에서 ${entry.dangerHoursActual}시간 동안 위험 수위 진입`
            : '위험 수위 미진입, 운전 안정',
          cause: entry.triggerTitle,
          impact: `최저 보유량 ${entry.actualMinStorage} Gcal 기록`,
        },
        simulation: {
          userSettings: entry.userFinalStorage !== null
            ? `사용자 시뮬레이션 결과: 최종 ${entry.userFinalStorage} Gcal`
            : '시뮬레이션 미실행',
          caseDescription: entry.userConditions.length > 0
            ? `${entry.userConditions.length}시간에 대해 조건 변경`
            : '조건 변경 없음',
        },
        comparison: {
          actualVsOptimal: `실제 ${entry.actualFinalStorage} vs 최적 ${entry.optimalFinalStorage} Gcal (차이: ${entry.optimalFinalStorage - entry.actualFinalStorage})`,
          actualVsUser: entry.userFinalStorage !== null
            ? `실제 ${entry.actualFinalStorage} vs 사용자 ${entry.userFinalStorage} Gcal`
            : '사용자 시뮬 없음',
          keyMetrics: `위험시간: 실제 ${entry.dangerHoursActual}h / 최적 ${entry.dangerHoursOptimal}h${entry.dangerHoursUser !== null ? ` / 사용자 ${entry.dangerHoursUser}h` : ''}`,
        },
        insights: entry.insights,
        conclusion: {
          recommendation: entry.dangerHoursOptimal < entry.dangerHoursActual
            ? '최적 운전 전략 적용 시 위험 구간을 줄일 수 있었습니다.'
            : '실제 운전이 최적에 가까웠습니다.',
          improvementPoints: [
            entry.dangerHoursActual > 0 ? '위험 구간 선제 대응 필요' : '위험 구간 없음 -- 양호',
            entry.optimalFinalStorage > entry.actualFinalStorage + 50 ? '축열량 확보 전략 개선 여지' : '축열량 관리 양호',
          ],
        },
      },
    }

    set((s) => ({ reports: [report, ...s.reports].slice(0, 50) }))
    return report
  },

  requestConsensus: (reportId) => set((s) => {
    if (s.consensusMap[reportId]) return s
    const teams = ['1조', '2조', '3조', '4조']
    const consensus: ReportConsensus = {
      reportId,
      status: 'pending',
      votes: teams.map((teamId) => ({ teamId, agreed: null, comment: '', votedAt: null })),
      requestedAt: new Date().toISOString(),
    }
    return { consensusMap: { ...s.consensusMap, [reportId]: consensus } }
  }),

  vote: (reportId, teamId, agreed, comment) => set((s) => {
    const prev = s.consensusMap[reportId]
    if (!prev) return s
    const votes = prev.votes.map((v) =>
      v.teamId === teamId
        ? { ...v, agreed, comment, votedAt: new Date().toISOString() }
        : v,
    )
    const voted = votes.filter((v) => v.agreed !== null)
    let status: ReportConsensus['status'] = prev.status
    if (voted.length > 0) status = 'discussion'
    if (voted.length === votes.length && voted.every((v) => v.agreed)) status = 'agreed'
    if (voted.some((v) => v.agreed === false)) status = 'rejected'
    return { consensusMap: { ...s.consensusMap, [reportId]: { ...prev, votes, status } } }
  }),

  clearHistory: () => set({ history: [], reports: [], consensusMap: {} }),
}))
