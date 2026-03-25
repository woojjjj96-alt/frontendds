import { PeakTimeZone } from "@/types/dashboard";

// --- Tank capacity (Gcal) ---
export const TANK = {
  totalCapacity: 1654,
  oldTank: 1013,
  newTank: 641,
} as const;

// --- Operational thresholds ---
export const THRESHOLDS = {
  minSafeStorage: 200,
  optimalStorageLowerPct: 30,
  deviationWarning: 30,
  deviationCritical: 60,
  heatLossRatePerHour: 0.005,
} as const;

// --- Peak demand time zones ---
export const PEAK_ZONES: PeakTimeZone[] = [
  {
    id: "morning",
    label: "아침 피크",
    startHour: 6,
    endHour: 9,
    risk: "high",
    color: "#FF9F0A",
    description: "출근 시간대 난방 수요 급증",
  },
  {
    id: "evening",
    label: "저녁 피크",
    startHour: 17,
    endHour: 21,
    risk: "high",
    color: "#FF453A",
    description: "퇴근 후 난방 수요 최대",
  },
];

// --- 6-zone operation mode ---
export const OPERATION_ZONES = [
  { id: 'dawn', label: '심야축열', startHour: 0, endHour: 5, mode: 'charge', description: '심야 축열 적립 구간' },
  { id: 'morning_peak', label: '조조피크', startHour: 6, endHour: 9, mode: 'discharge', description: '아침 수요 피크' },
  { id: 'midday', label: '주간안정', startHour: 10, endHour: 13, mode: 'balance', description: '주간 안정 운전' },
  { id: 'afternoon', label: '오후전환', startHour: 14, endHour: 16, mode: 'prepare', description: '저녁 피크 대비' },
  { id: 'evening_peak', label: '저녁피크', startHour: 17, endHour: 21, mode: 'discharge', description: '저녁 수요 피크' },
  { id: 'night', label: '야간안정', startHour: 22, endHour: 23, mode: 'charge', description: '야간 안정 및 축열' },
] as const

// --- Swap limits (Gcal) ---
export const SWAP_LIMITS = {
  min: -20,
  max: 45,
  step: 5,
} as const;
