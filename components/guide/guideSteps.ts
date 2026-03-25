export interface GuideStep {
  id: string
  title: string
  content: string
  placement: 'top' | 'bottom' | 'left' | 'right'
}

export const ALL_GUIDES: Record<string, GuideStep> = {
  // ── Dashboard ──
  'kpi-strip': {
    id: 'kpi-strip',
    title: 'KPI 요약',
    content: '축열조 보유량, 계획 대비 차이, 설비 현황 등 핵심 운영 지표를 한눈에 확인합니다.',
    placement: 'bottom',
  },
  'storage-chart': {
    id: 'storage-chart',
    title: '축열조 수위 현황',
    content: '24시간 축열조 수위 궤적을 실적·계획·예측으로 비교합니다. 우측 SIM 버튼으로 시뮬레이션을 실행할 수 있습니다.',
    placement: 'bottom',
  },
  'demand-chart': {
    id: 'demand-chart',
    title: '열수요 현황',
    content: '열수요 실적과 계획을 비교하여 수요 예측 괴리를 파악합니다. 15% 이상 차이 구간이 강조됩니다.',
    placement: 'bottom',
  },
  'status-panel': {
    id: 'status-panel',
    title: '대응 추천안',
    content: '트리거 발생 시 AI가 안전 우선·균형·비용 최적 3가지 전략을 추천합니다. "상세 분석" 버튼으로 최적운전 보고서를 확인하세요.',
    placement: 'left',
  },
  'hourly-summary': {
    id: 'hourly-summary',
    title: '시간별 운영 요약',
    content: '24시간 시간별 운영 데이터를 표 형태로 확인합니다. 클릭하여 상세/간략 보기를 전환할 수 있습니다.',
    placement: 'top',
  },

  // ── Learning Page ──
  'trigger-history': {
    id: 'trigger-history',
    title: '트리거 이력',
    content: '과거 위험 상황(트리거) 목록입니다. 날짜별 필터링 후 케이스를 선택하면 당시 상황을 복기할 수 있습니다.',
    placement: 'right',
  },
  'situation-card': {
    id: 'situation-card',
    title: '당시 상황',
    content: '선택한 트리거 발생 시점의 축열량, 수요, CHP열, PLB 가동시간, 추정 비용을 보여줍니다.',
    placement: 'bottom',
  },
  'hourly-input': {
    id: 'hourly-input',
    title: '시간별 운영 입력',
    content: '24시간 CHP/PLB/수열/송열 값을 수정하여 "이렇게 했더라면?" 시나리오를 만듭니다. 수정 후 하단 시뮬레이션 버튼을 누르세요.',
    placement: 'right',
  },
  'learning-chart': {
    id: 'learning-chart',
    title: '보유량 & 수요 추이',
    content: '실적(빨강)·최적(초록)·내 시나리오(파랑) 궤적을 비교합니다. 200 Gcal 위험선 이하로 내려가지 않도록 운전 전략을 세워보세요.',
    placement: 'left',
  },
  'comparison-table': {
    id: 'comparison-table',
    title: '실적 vs 최적 vs 사용자',
    content: '최종 보유량, 최저 보유량, 위험 시간, PLB 비용을 실적·최적·사용자 시나리오별로 비교합니다.',
    placement: 'left',
  },
  'opinion-report': {
    id: 'opinion-report',
    title: '의견 & 보고서',
    content: '시뮬레이션 실행 시 운전 분석 보고서가 자동 생성됩니다. 의견을 추가하고 팀 합의를 요청할 수 있습니다.',
    placement: 'left',
  },
}
