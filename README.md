# Heat DSS - 열 운영 의사결정 지원 프론트엔드

열병합 발전소의 축열조 운영을 위한 의사결정 지원 대시보드 프로토타입입니다.

## 주요 기능

- **대시보드**: 축열조 수위, 열수요, 위험 예측 실시간 모니터링
- **시뮬레이션**: PLB/HOB/융통 조건 변경에 따른 축열조 궤적 시뮬레이션
- **추천 시스템**: 트리거 발생 시 3가지 대응 전략 자동 추천
- **학습/복기**: 과거 트리거 상황 복기 및 "이렇게 했더라면?" 시뮬레이션
- **보고서**: 운전 분석 보고서 자동 생성 및 팀 합의 기능

## 기술 스택

- Next.js 14 (App Router)
- React 18 + TypeScript
- Tailwind CSS
- Recharts (차트)
- Zustand (상태관리)

## 실행 방법

```bash
npm install
npm run dev
```

http://localhost:3000 에서 확인

> **참고**: 모든 데이터는 프론트엔드 내 시드 기반 목데이터로 생성됩니다. 별도 백엔드 서버가 필요하지 않습니다.

## 프로젝트 구조

```
app/                  # Next.js 페이지
  main/               # 메인 레이아웃 (사이드바)
    page.tsx           # 대시보드
    learning/          # 학습/시뮬레이션
    history/           # 보고서 이력
components/
  dashboard/           # 대시보드 컴포넌트
  guide/               # 가이드 기능
  layout/              # 레이아웃 (데이터 프로바이더)
stores/                # Zustand 상태 관리
lib/                   # 목데이터 생성, 시뮬레이션 엔진
config/                # 상수 (탱크 스펙, 임계값)
types/                 # TypeScript 타입 정의
```
