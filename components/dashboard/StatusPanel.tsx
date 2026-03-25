'use client'

import React, { useState } from 'react'
import { useDashboardStore } from '@/stores/useDashboardStore'
import { TANK, THRESHOLDS } from '@/config/constants'
import type { RecommendationCase, DangerZone } from '@/types/dashboard'

/* ------------------------------------------------------------------ */
/*  Safety badge                                                        */
/* ------------------------------------------------------------------ */
function SafetyBadge({ level }: { level: 'safe' | 'marginal' | 'risky' }) {
  const config = {
    safe: { label: '안전', bg: 'rgba(48,209,88,0.12)', color: '#30D158' },
    marginal: { label: '주의', bg: 'rgba(255,159,10,0.12)', color: '#FF9F0A' },
    risky: { label: '위험', bg: 'rgba(255,69,58,0.12)', color: '#FF453A' },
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
/*  Case card                                                           */
/* ------------------------------------------------------------------ */
function CaseCard({ rec, isRecommended, index, onDetail }: { rec: RecommendationCase; isRecommended: boolean; index: number; onDetail: (rec: RecommendationCase) => void }) {
  const toggleCaseVisibility = useDashboardStore((s) => s.toggleCaseVisibility)
  const visibleCases = useDashboardStore((s) => s.visibleCases)
  const isVisible = visibleCases.has(rec.caseNumber)

  const caseColors = ['#5E5CE6', '#30D158', '#FF9F0A']
  const color = caseColors[index] || '#0A84FF'

  // Collect unique action tags
  const actionTags: string[] = []
  for (const act of rec.actions) {
    if (act.swapDirection === 'receive' && act.swapAmount > 0 && !actionTags.includes('INT→WITH'))
      actionTags.push('INT→WITH')
    if (act.plbAction !== 'PLB 미기동' && !actionTags.includes('PLB'))
      actionTags.push('PLB')
    if (act.hobAction !== 'HOB 미기동' && !actionTags.includes('HOB'))
      actionTags.push('HOB')
  }

  return (
    <div
      className="p-2 rounded-sm cursor-pointer transition-all duration-200"
      style={{
        background: isVisible ? `${color}0A` : 'rgba(0,0,0,0.02)',
        border: isVisible ? `1.5px solid ${color}40` : '1px solid rgba(0,0,0,0.06)',
      }}
      onClick={() => toggleCaseVisibility(rec.caseNumber)}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1">
          <span
            className="w-[8px] h-[8px] rounded-full flex-shrink-0"
            style={{ background: color }}
          />
          <span className="text-body-sm font-semibold text-text-primary">
            Case {rec.caseNumber}: {rec.strategyLabel}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <SafetyBadge level={rec.safetyLevel} />
          {isRecommended && (
            <span
              className="text-caption font-bold px-1 py-0.5 rounded"
              style={{ background: 'rgba(10,132,255,0.12)', color: '#0A84FF', fontSize: 10 }}
            >
              추천
            </span>
          )}
        </div>
      </div>

      {/* Action tags */}
      <div className="flex flex-wrap gap-0.5 mb-1">
        {actionTags.map((tag) => (
          <span
            key={tag}
            className="text-caption font-medium px-1 py-0.5 rounded"
            style={{
              fontSize: 10,
              background: tag === 'PLB' ? 'rgba(255,69,58,0.08)' : tag === 'HOB' ? 'rgba(255,159,10,0.08)' : 'rgba(10,132,255,0.08)',
              color: tag === 'PLB' ? '#FF453A' : tag === 'HOB' ? '#FF9F0A' : '#0A84FF',
            }}
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Storage result + cost */}
      <div className="flex items-center justify-between">
        <span className="text-caption text-text-muted">
          예상 최종: <span className="font-semibold tabular-nums text-text-primary">{rec.expectedStorageAtEnd.toFixed(0)} Gcal</span>
        </span>
        <span className="text-caption text-text-muted">
          비용: <span className="font-semibold tabular-nums text-text-primary">{rec.estimatedCost.toLocaleString()}만원</span>
        </span>
      </div>

      {/* 추천 이유 요약 */}
      <p className="text-[11px] text-[#555] mt-1 leading-relaxed">{rec.whyRecommended}</p>

      {/* 하단: 차트 표시 토글 + 상세 분석 */}
      <div className="flex items-center justify-between mt-1">
        <button
          onClick={(e) => { e.stopPropagation(); toggleCaseVisibility(rec.caseNumber) }}
          className="text-[10px] font-medium px-1.5 py-0.5 rounded"
          style={{
            background: isVisible ? `${color}15` : 'transparent',
            color: isVisible ? color : '#8e8e93',
            border: `1px solid ${isVisible ? `${color}30` : 'rgba(0,0,0,0.08)'}`,
          }}
        >
          {isVisible ? '차트에서 숨기기' : '차트에 표시'}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDetail(rec) }}
          className="text-[10px] font-semibold px-2 py-0.5 rounded"
          style={{
            background: 'rgba(10,132,255,0.1)',
            color: '#0A84FF',
            border: '1px solid rgba(10,132,255,0.2)',
          }}
        >
          상세 분석
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Danger zone preview (for normal state)                              */
/* ------------------------------------------------------------------ */
function DangerZonePreview({ zone }: { zone: DangerZone }) {
  const color = zone.severity === 'danger' ? '#FF453A' : '#FF9F0A'
  return (
    <div
      className="px-2 py-1.5 rounded-sm"
      style={{
        background: `${color}08`,
        border: `1px solid ${color}15`,
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-body-sm font-medium text-text-primary">
          {zone.startHour}시~{zone.endHour}시
        </span>
        <span
          className="text-caption font-semibold"
          style={{ color }}
        >
          {zone.severity === 'danger' ? '위험' : '주의'}
        </span>
      </div>
      <span className="text-caption text-text-muted">최소 {zone.minStorage.toFixed(0)} Gcal</span>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Normal State View                                                   */
/* ------------------------------------------------------------------ */
function NormalView() {
  const data = useDashboardStore((s) => s.data)
  const dangerZones = data?.dangerZones ?? []
  const futureDangerZones = dangerZones.filter((dz) => dz.startHour > (data?.currentHour ?? 0))

  return (
    <div className="flex flex-col items-center py-4 px-3">
      {/* Green checkmark */}
      <div
        className="w-[56px] h-[56px] rounded-full flex items-center justify-center mb-2"
        style={{ background: 'rgba(48,209,88,0.12)' }}
      >
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path d="M7 14.5l5 5L21 9" stroke="#30D158" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <span className="text-title-3 text-text-primary font-semibold mb-0.5">정상 운전 중</span>
      <span className="text-body-sm text-text-muted text-center mb-3">
        모든 운영 지표가 정상 범위 내에 있습니다
      </span>

      {/* Future danger zone previews */}
      {futureDangerZones.length > 0 && (
        <div className="w-full">
          <div className="flex items-center gap-1 mb-1.5">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6.5" stroke="#FF9F0A" strokeWidth="1.5" />
              <path d="M8 5v3.5M8 10.5v.5" stroke="#FF9F0A" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="text-body-sm font-medium text-text-secondary">향후 주의 구간</span>
          </div>
          <div className="space-y-1">
            {futureDangerZones.map((dz) => (
              <DangerZonePreview key={dz.id} zone={dz} />
            ))}
          </div>
        </div>
      )}

      {futureDangerZones.length === 0 && (
        <div
          className="w-full p-2 rounded-sm text-center"
          style={{ background: 'rgba(48,209,88,0.05)', border: '1px solid rgba(48,209,88,0.1)' }}
        >
          <span className="text-caption text-text-muted">24시간 내 위험 구간 없음</span>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Trigger Active View                                                 */
/* ------------------------------------------------------------------ */
function TriggerView() {
  const data = useDashboardStore((s) => s.data)
  const activeTrigger = data?.activeTrigger
  const recommendations = data?.recommendations ?? []
  const riskETA = data?.riskETA
  const [detailCase, setDetailCase] = useState<RecommendationCase | null>(null)

  if (!activeTrigger) return null

  const severityConfig = {
    critical: { color: '#FF453A', bg: 'rgba(255,69,58,0.08)', border: 'rgba(255,69,58,0.2)', label: '심각' },
    warning: { color: '#FF9F0A', bg: 'rgba(255,159,10,0.08)', border: 'rgba(255,159,10,0.2)', label: '주의' },
    info: { color: '#0A84FF', bg: 'rgba(10,132,255,0.08)', border: 'rgba(10,132,255,0.2)', label: '정보' },
  }

  const sc = severityConfig[activeTrigger.severity]

  // Find earliest danger zone for response times
  const nextDanger = data?.dangerZones.find((dz) => dz.startHour > (data?.currentHour ?? 0))

  return (
    <div className="flex flex-col">
      {/* Trigger severity banner */}
      <div
        className="px-2 py-1.5 flex items-center gap-2 animate-fade-in"
        style={{
          background: sc.bg,
          borderBottom: `1px solid ${sc.border}`,
        }}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M9 2l7 13H2L9 2z" fill={sc.color} fillOpacity="0.15" stroke={sc.color} strokeWidth="1.5" />
          <path d="M9 7v3M9 12v.5" stroke={sc.color} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className="text-body-sm font-bold" style={{ color: sc.color }}>{sc.label}</span>
            <span className="text-body-sm font-semibold text-text-primary truncate">{activeTrigger.title}</span>
          </div>
          <span className="text-caption text-text-muted">{activeTrigger.currentState}</span>
        </div>
      </div>

      {/* Response time */}
      {nextDanger && (
        <div className="px-2 py-1.5 flex items-center gap-3 border-b border-separator">
          <div className="flex flex-col flex-1">
            <span className="text-caption text-text-muted">최적 대응 시한</span>
            <span className="text-body-sm font-bold tabular-nums text-accent">{nextDanger.optimalResponseTime}</span>
          </div>
          <div className="w-px h-[28px] bg-separator" />
          <div className="flex flex-col flex-1">
            <span className="text-caption text-text-muted">한계 대응 시한</span>
            <span className="text-body-sm font-bold tabular-nums text-status-danger">{nextDanger.latestResponseTime}</span>
          </div>
          {riskETA !== null && (
            <>
              <div className="w-px h-[28px] bg-separator" />
              <div className="flex flex-col flex-1">
                <span className="text-caption text-text-muted">위험까지</span>
                <span className="text-body-sm font-bold tabular-nums text-status-caution">{riskETA}시간</span>
              </div>
            </>
          )}
        </div>
      )}

      {/* Recommendation cases */}
      <div className="px-2 py-1.5">
        <span className="text-body-sm font-semibold text-text-primary mb-1 block">대응 추천안</span>
        <div className="space-y-1.5">
          {recommendations.map((rec, i) => (
            <CaseCard key={rec.caseNumber} rec={rec} isRecommended={i === 0} index={i} onDetail={setDetailCase} />
          ))}
        </div>
      </div>

      {/* 최적운전 보고서 모달 */}
      {detailCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }} onClick={() => setDetailCase(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-[720px] max-w-[92vw] max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {/* 보고서 헤더 */}
            <div className="sticky top-0 bg-white border-b border-[#e5e5e7] px-6 py-4 rounded-t-2xl z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-0.5">최적운전 보고서</p>
                  <h2 className="text-[18px] font-bold text-[#1d1d1f]">
                    Case {detailCase.caseNumber}: {detailCase.strategyLabel}
                  </h2>
                </div>
                <button onClick={() => setDetailCase(null)} className="w-8 h-8 rounded-lg bg-[#f2f2f7] text-[#8e8e93] hover:bg-[#e5e5ea] flex items-center justify-center text-[16px]">✕</button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* 1. 추천 근거 */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-5 h-5 rounded-full bg-[#0A84FF] text-white text-[10px] font-bold flex items-center justify-center">1</span>
                  <h3 className="text-[14px] font-semibold text-[#1d1d1f]">추천 근거</h3>
                </div>
                <div className="ml-7 p-3 rounded-lg bg-[#f9f9fb] border border-[#e5e5e7]">
                  <div className="flex items-center gap-2 mb-2">
                    <SafetyBadge level={detailCase.safetyLevel} />
                    {recommendations.indexOf(detailCase) === 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(10,132,255,0.12)', color: '#0A84FF' }}>AI 추천</span>
                    )}
                  </div>
                  <p className="text-[13px] text-[#1d1d1f] leading-relaxed">{detailCase.whyRecommended}</p>
                </div>
              </div>

              {/* 2. 핵심 지표 */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-5 h-5 rounded-full bg-[#0A84FF] text-white text-[10px] font-bold flex items-center justify-center">2</span>
                  <h3 className="text-[14px] font-semibold text-[#1d1d1f]">핵심 지표</h3>
                </div>
                <div className="ml-7 grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-[#f2f2f7]">
                    <p className="text-[10px] text-[#8e8e93] mb-1">예상 최종 보유량</p>
                    <p className="text-[20px] font-bold text-[#1d1d1f] tabular-nums">{detailCase.expectedStorageAtEnd.toFixed(0)}<span className="text-[11px] text-[#8e8e93] ml-1">Gcal</span></p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#f2f2f7]">
                    <p className="text-[10px] text-[#8e8e93] mb-1">예상 비용</p>
                    <p className="text-[20px] font-bold text-[#1d1d1f] tabular-nums">{detailCase.estimatedCost.toLocaleString()}<span className="text-[11px] text-[#8e8e93] ml-1">만원</span></p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#f2f2f7]">
                    <p className="text-[10px] text-[#8e8e93] mb-1">안전 등급</p>
                    <p className="text-[20px] font-bold tabular-nums" style={{ color: detailCase.safetyLevel === 'safe' ? '#30D158' : detailCase.safetyLevel === 'marginal' ? '#FF9F0A' : '#FF453A' }}>
                      {detailCase.safetyLevel === 'safe' ? '안전' : detailCase.safetyLevel === 'marginal' ? '주의' : '위험'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. 시간별 행동 계획 */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-5 h-5 rounded-full bg-[#0A84FF] text-white text-[10px] font-bold flex items-center justify-center">3</span>
                  <h3 className="text-[14px] font-semibold text-[#1d1d1f]">시간별 행동 계획</h3>
                </div>
                <div className="ml-7">
                  <table className="w-full text-[12px]">
                    <thead>
                      <tr className="border-b border-[#e5e5e7]">
                        <th className="text-left py-2 text-[#8e8e93] font-medium">시간</th>
                        <th className="text-left py-2 text-[#8e8e93] font-medium">융통</th>
                        <th className="text-left py-2 text-[#8e8e93] font-medium">PLB</th>
                        <th className="text-left py-2 text-[#8e8e93] font-medium">HOB</th>
                        <th className="text-left py-2 text-[#8e8e93] font-medium">사유</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailCase.actions.map((act, i) => (
                        <tr key={i} className="border-b border-[#f2f2f7]">
                          <td className="py-1.5 tabular-nums font-medium">{act.startHour}~{act.endHour}시</td>
                          <td className="py-1.5">{act.swapDirection === 'receive' ? `INT→WITH ${act.swapAmount}` : act.swapDirection === 'send' ? `WITH→INT ${act.swapAmount}` : '-'}</td>
                          <td className="py-1.5">{act.plbAction}</td>
                          <td className="py-1.5">{act.hobAction}</td>
                          <td className="py-1.5 text-[#8e8e93]">{act.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. 장점 / 위험 분석 */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-5 h-5 rounded-full bg-[#0A84FF] text-white text-[10px] font-bold flex items-center justify-center">4</span>
                  <h3 className="text-[14px] font-semibold text-[#1d1d1f]">장점 / 위험 분석</h3>
                </div>
                <div className="ml-7 grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg border border-[#30D158]/20 bg-[#30D158]/5">
                    <h4 className="text-[12px] font-semibold text-[#30D158] mb-1.5">장점</h4>
                    {detailCase.advantages.map((a, i) => (
                      <p key={i} className="text-[12px] text-[#555] flex items-start gap-1.5 mb-1 leading-relaxed">
                        <span className="text-[#30D158] font-bold flex-shrink-0">+</span> {a}
                      </p>
                    ))}
                  </div>
                  <div className="p-3 rounded-lg border border-[#FF453A]/20 bg-[#FF453A]/5">
                    <h4 className="text-[12px] font-semibold text-[#FF453A] mb-1.5">위험 요소</h4>
                    {detailCase.risks.map((r, i) => (
                      <p key={i} className="text-[12px] text-[#555] flex items-start gap-1.5 mb-1 leading-relaxed">
                        <span className="text-[#FF453A] font-bold flex-shrink-0">-</span> {r}
                      </p>
                    ))}
                  </div>
                </div>
              </div>

              {/* 5. 종합 판단 */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-5 h-5 rounded-full bg-[#0A84FF] text-white text-[10px] font-bold flex items-center justify-center">5</span>
                  <h3 className="text-[14px] font-semibold text-[#1d1d1f]">종합 판단</h3>
                </div>
                <div className="ml-7 p-3 rounded-lg bg-[#0A84FF]/5 border border-[#0A84FF]/15">
                  <p className="text-[12px] text-[#1d1d1f] leading-relaxed mb-2">
                    본 Case는 <span className="font-semibold">{detailCase.strategyLabel}</span> 전략으로,
                    예상 최종 보유량 <span className="font-semibold tabular-nums">{detailCase.expectedStorageAtEnd.toFixed(0)} Gcal</span>,
                    비용 <span className="font-semibold tabular-nums">{detailCase.estimatedCost.toLocaleString()}만원</span>이
                    예상됩니다.
                  </p>
                  <p className="text-[12px] text-[#555] leading-relaxed">
                    안전 등급은 <span className="font-semibold" style={{ color: detailCase.safetyLevel === 'safe' ? '#30D158' : detailCase.safetyLevel === 'marginal' ? '#FF9F0A' : '#FF453A' }}>
                      {detailCase.safetyLevel === 'safe' ? '안전' : detailCase.safetyLevel === 'marginal' ? '주의' : '위험'}
                    </span>으로 판단되며,
                    {detailCase.advantages.length > 0 && ` 주요 장점 ${detailCase.advantages.length}건,`}
                    {detailCase.risks.length > 0 && ` 위험 요소 ${detailCase.risks.length}건이 식별되었습니다.`}
                  </p>
                  {activeTrigger && (
                    <p className="text-[11px] text-[#8e8e93] mt-2 pt-2 border-t border-[#0A84FF]/10">
                      트리거: {activeTrigger.title} | 현재 상태: {activeTrigger.currentState}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Status Panel (main export)                                          */
/* ------------------------------------------------------------------ */
export default function StatusPanel() {
  const data = useDashboardStore((s) => s.data)
  const activeTrigger = data?.activeTrigger ?? null
  const hasTrigger = activeTrigger !== null

  if (!data) {
    return (
      <div
        className="h-[500px] animate-pulse"
        style={{
          background: 'linear-gradient(180deg, #f0f0f5, #e8e8ed)',
          borderRadius: 14,
        }}
      />
    )
  }

  return (
    <div
      className="overflow-hidden card flex-1 flex flex-col"
      style={{
        overflowY: 'auto',
      }}
    >
      {hasTrigger ? <TriggerView /> : <NormalView />}
    </div>
  )
}
