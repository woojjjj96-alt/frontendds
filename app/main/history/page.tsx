'use client'

import React, { useState, useCallback } from 'react'
import { useLearningStore } from '@/stores/useLearningStore'
import type { LearningHistoryEntry, AnalysisReport } from '@/types/dashboard'

// ── Severity Badge ──
function SeverityBadge({ severity }: { severity: 'info' | 'warning' | 'critical' }) {
  const classes = {
    critical: 'badge-danger',
    warning: 'badge-caution',
    info: 'bg-accent-subtle text-accent',
  }
  const labels = { critical: '위험', warning: '주의', info: '정보' }

  return (
    <span className={`inline-flex px-[6px] py-[1px] rounded text-[10px] font-semibold ${classes[severity]}`}>
      {labels[severity]}
    </span>
  )
}

// ── Report View Component ──
function ReportView({ report }: { report: AnalysisReport }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-body-sm font-semibold text-text-primary">운전 분석 보고서</span>
        <span className="text-[10px] text-text-muted tabular-nums">
          {new Date(report.generatedAt).toLocaleString('ko-KR')}
        </span>
      </div>

      {/* Overview */}
      <div className="border-b border-border pb-2">
        <p className="text-caption font-semibold text-accent mb-1">분석 개요</p>
        <div className="text-body-sm text-text-secondary space-y-0.5">
          <p>{report.sections.overview.timeRange}</p>
          <p>트리거: {report.sections.overview.triggerType}</p>
          <p>목적: {report.sections.overview.purpose}</p>
        </div>
      </div>

      {/* Situation */}
      <div className="border-b border-border pb-2">
        <p className="text-caption font-semibold text-accent mb-1">상황 요약</p>
        <div className="text-body-sm text-text-secondary space-y-0.5">
          <p>상태: {report.sections.situation.status}</p>
          <p>{report.sections.situation.storage}</p>
          <p>{report.sections.situation.demand}</p>
        </div>
      </div>

      {/* Problem */}
      <div className="border-b border-border pb-2">
        <p className="text-caption font-semibold text-accent mb-1">문제 정의</p>
        <div className="text-body-sm text-text-secondary space-y-0.5">
          <p>{report.sections.problem.description}</p>
          <p>원인: {report.sections.problem.cause}</p>
          <p>영향: {report.sections.problem.impact}</p>
        </div>
      </div>

      {/* Simulation */}
      <div className="border-b border-border pb-2">
        <p className="text-caption font-semibold text-accent mb-1">시뮬레이션</p>
        <div className="text-body-sm text-text-secondary space-y-0.5">
          <p>{report.sections.simulation.userSettings}</p>
          <p>{report.sections.simulation.caseDescription}</p>
        </div>
      </div>

      {/* Comparison */}
      <div className="border-b border-border pb-2">
        <p className="text-caption font-semibold text-accent mb-1">결과 비교</p>
        <div className="text-body-sm text-text-secondary space-y-0.5">
          <p>{report.sections.comparison.actualVsOptimal}</p>
          <p>{report.sections.comparison.actualVsUser}</p>
          <p>{report.sections.comparison.keyMetrics}</p>
        </div>
      </div>

      {/* Insights */}
      {report.sections.insights.length > 0 && (
        <div className="border-b border-border pb-2">
          <p className="text-caption font-semibold text-accent mb-1">인사이트</p>
          <ul className="text-body-sm text-text-secondary space-y-0.5">
            {report.sections.insights.map((insight, i) => (
              <li key={i} className="flex gap-1.5">
                <span className="text-accent flex-shrink-0">-</span>
                <span>{insight}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Conclusion */}
      <div>
        <p className="text-caption font-semibold text-accent mb-1">결론</p>
        <div className="text-body-sm text-text-secondary space-y-0.5">
          <p className="font-medium">{report.sections.conclusion.recommendation}</p>
          <ul className="mt-1 space-y-0.5">
            {report.sections.conclusion.improvementPoints.map((pt, i) => (
              <li key={i} className="flex gap-1.5">
                <span className="text-accent flex-shrink-0">-</span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default function HistoryPage() {
  const { history, reports, getReport, generateReport, clearHistory } = useLearningStore()
  const [selectedEntry, setSelectedEntry] = useState<LearningHistoryEntry | null>(null)
  const [selectedReport, setSelectedReport] = useState<AnalysisReport | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const handleViewReport = useCallback(
    (entry: LearningHistoryEntry) => {
      setSelectedEntry(entry)
      let report = getReport(entry.id)
      if (!report) {
        report = generateReport(entry)
      }
      setSelectedReport(report)
    },
    [getReport, generateReport]
  )

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const handleSelectAll = useCallback(() => {
    if (selectedIds.size === history.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(history.map((e) => e.id)))
    }
  }, [selectedIds.size, history])

  return (
    <div className="p-6 min-h-screen flex flex-col gap-5">
      {/* Page Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-title-1 text-text-primary">이력 분석</h1>
          <p className="text-body-sm text-text-muted mt-0.5">
            학습 시뮬레이션 이력을 조회하고 운전 분석 보고서를 확인합니다.
          </p>
        </div>
        {history.length > 0 && (
          <button
            onClick={clearHistory}
            className="btn-secondary text-body-sm px-3 py-1.5"
          >
            이력 초기화
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="flex gap-5 flex-1 min-h-0">
        {/* Left: History List */}
        <div className="flex flex-col gap-3" style={{ width: 520, minWidth: 520 }}>
          {history.length === 0 ? (
            <div className="card flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-[48px] h-[48px] rounded-xl bg-surface-tertiary flex items-center justify-center mx-auto mb-3">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="#8E8E93" strokeWidth="1.5" />
                    <path
                      d="M12 7v5.5l3.5 2.5"
                      stroke="#8E8E93"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <p className="text-body text-text-secondary font-medium">이력이 없습니다</p>
                <p className="text-body-sm text-text-muted mt-0.5">
                  학습 페이지에서 시뮬레이션을 실행하면
                  <br />
                  이력이 자동으로 저장됩니다.
                </p>
              </div>
            </div>
          ) : (
            <div className="card flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* Table Header */}
              <div className="px-3 py-2 border-b border-border flex-shrink-0 flex items-center justify-between">
                <span className="text-body-sm font-semibold text-text-primary">
                  시뮬레이션 이력 <span className="text-text-muted font-normal">{history.length}건</span>
                </span>
                {selectedIds.size > 0 && (
                  <span className="text-caption text-accent">{selectedIds.size}건 선택</span>
                )}
              </div>

              {/* Table */}
              <div className="flex-1 overflow-y-auto scrollbar-thin">
                <table className="w-full text-body-sm">
                  <thead className="sticky top-0 z-10 bg-surface-secondary">
                    <tr>
                      <th className="px-2 py-1.5 w-8 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.size === history.length && history.length > 0}
                          onChange={handleSelectAll}
                          className="w-3.5 h-3.5 rounded border-border accent-accent"
                        />
                      </th>
                      <th className="px-2 py-1.5 text-left text-caption font-medium text-text-muted">일시</th>
                      <th className="px-2 py-1.5 text-left text-caption font-medium text-text-muted">트리거</th>
                      <th className="px-2 py-1.5 text-center text-caption font-medium text-text-muted">등급</th>
                      <th className="px-2 py-1.5 text-right text-caption font-medium text-text-muted">실적 최종</th>
                      <th className="px-2 py-1.5 text-right text-caption font-medium text-text-muted">시뮬 최종</th>
                      <th className="px-2 py-1.5 text-right text-caption font-medium text-text-muted">위험시간</th>
                      <th className="px-2 py-1.5 text-center text-caption font-medium text-text-muted">보고서</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((entry) => {
                      const isSelected = selectedEntry?.id === entry.id
                      return (
                        <tr
                          key={entry.id}
                          className={`border-b border-border cursor-pointer transition-colors ${
                            isSelected ? 'bg-accent-subtle' : 'hover:bg-surface-tertiary'
                          }`}
                          onClick={() => {
                            setSelectedEntry(entry)
                            const report = getReport(entry.id)
                            setSelectedReport(report ?? null)
                          }}
                        >
                          <td className="px-2 py-1.5 text-center" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedIds.has(entry.id)}
                              onChange={() => handleToggleSelect(entry.id)}
                              className="w-3.5 h-3.5 rounded border-border accent-accent"
                            />
                          </td>
                          <td className="px-2 py-1.5 text-text-secondary tabular-nums whitespace-nowrap">
                            {new Date(entry.timestamp).toLocaleString('ko-KR', {
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="px-2 py-1.5 text-text-primary font-medium truncate" style={{ maxWidth: 160 }}>
                            {entry.triggerTitle}
                          </td>
                          <td className="px-2 py-1.5 text-center">
                            <SeverityBadge severity={entry.triggerSeverity} />
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums text-text-primary">
                            {entry.actualFinalStorage}
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums text-accent">
                            {entry.userFinalStorage !== null ? entry.userFinalStorage : '-'}
                          </td>
                          <td className={`px-2 py-1.5 text-right tabular-nums ${entry.dangerHoursActual > 0 ? 'text-status-danger font-medium' : 'text-text-muted'}`}>
                            {entry.dangerHoursActual}h
                          </td>
                          <td className="px-2 py-1.5 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => handleViewReport(entry)}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-accent-subtle text-accent hover:bg-accent/10 transition-colors font-medium"
                            >
                              보고서 보기
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right: Detail / Report */}
        <div className="flex-1 flex flex-col gap-4 min-w-0">
          {!selectedEntry ? (
            <div className="card flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-[48px] h-[48px] rounded-xl bg-surface-tertiary flex items-center justify-center mx-auto mb-3">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" stroke="#8E8E93" strokeWidth="1.5" strokeLinecap="round" />
                    <rect x="9" y="3" width="6" height="4" rx="1" stroke="#8E8E93" strokeWidth="1.5" />
                    <path d="M9 12h6M9 16h4" stroke="#8E8E93" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
                <p className="text-body text-text-secondary font-medium">이력을 선택하세요</p>
                <p className="text-body-sm text-text-muted mt-0.5">
                  좌측 목록에서 항목을 클릭하면 상세 내용과 보고서를 확인할 수 있습니다.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Entry Summary Card */}
              <div className="card px-3 py-2.5 animate-fade-in">
                <div className="flex items-center gap-2 mb-2">
                  <SeverityBadge severity={selectedEntry.triggerSeverity} />
                  <span className="text-body-sm font-semibold text-text-primary">{selectedEntry.triggerTitle}</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="text-[10px] text-text-muted">실적 최종 보유량</p>
                    <p className="text-body-sm font-semibold tabular-nums text-text-primary">
                      {selectedEntry.actualFinalStorage} <span className="text-caption text-text-muted font-normal">Gcal</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-muted">최적 최종 보유량</p>
                    <p className="text-body-sm font-semibold tabular-nums text-status-safe">
                      {selectedEntry.optimalFinalStorage} <span className="text-caption text-text-muted font-normal">Gcal</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-muted">시뮬 최종 보유량</p>
                    <p className="text-body-sm font-semibold tabular-nums text-accent">
                      {selectedEntry.userFinalStorage !== null ? selectedEntry.userFinalStorage : '-'}{' '}
                      <span className="text-caption text-text-muted font-normal">Gcal</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-muted">실적 최저 보유량</p>
                    <p className={`text-body-sm font-semibold tabular-nums ${selectedEntry.actualMinStorage < 200 ? 'text-status-danger' : 'text-text-primary'}`}>
                      {selectedEntry.actualMinStorage} <span className="text-caption text-text-muted font-normal">Gcal</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-muted">위험 시간 (실적)</p>
                    <p className={`text-body-sm font-semibold tabular-nums ${selectedEntry.dangerHoursActual > 0 ? 'text-status-danger' : 'text-text-primary'}`}>
                      {selectedEntry.dangerHoursActual} <span className="text-caption text-text-muted font-normal">시간</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-muted">조건 변경</p>
                    <p className="text-body-sm font-semibold tabular-nums text-text-primary">
                      {selectedEntry.userConditions.length} <span className="text-caption text-text-muted font-normal">시간</span>
                    </p>
                  </div>
                </div>

                {/* Insights preview */}
                {selectedEntry.insights.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-border">
                    <p className="text-caption font-semibold text-text-muted mb-1">인사이트</p>
                    <ul className="space-y-0.5">
                      {selectedEntry.insights.slice(0, 3).map((msg, i) => (
                        <li key={i} className="text-body-sm text-text-secondary flex gap-1.5">
                          <span className="text-accent flex-shrink-0">-</span>
                          <span className="line-clamp-1">{msg}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {!selectedReport && (
                  <button
                    onClick={() => handleViewReport(selectedEntry)}
                    className="mt-2 w-full py-1.5 rounded-lg bg-accent text-white text-body-sm font-medium hover:bg-accent/90 transition-colors"
                  >
                    보고서 생성 / 보기
                  </button>
                )}
              </div>

              {/* Report Card */}
              {selectedReport && (
                <div className="card px-3 py-3 flex-1 overflow-y-auto scrollbar-thin animate-fade-in">
                  <ReportView report={selectedReport} />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
