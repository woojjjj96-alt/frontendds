import { create } from 'zustand'
import type {
  DashboardData,
  SimulationParams,
  SimulationResult,
} from '@/types/dashboard'
import { simulateTrajectory } from '@/lib/simulation'

interface DashboardStore {
  // --- Data ---
  data: DashboardData | null

  // --- Simulation ---
  simParams: SimulationParams
  simResult: SimulationResult | null
  simActive: boolean

  // --- Recommendation case visibility ---
  visibleCases: Set<number>

  // --- Actions ---
  setData: (data: DashboardData) => void
  setSimParams: (params: Partial<SimulationParams>) => void
  runSimulation: () => void
  clearSimulation: () => void
  toggleCaseVisibility: (caseNum: number) => void
  refreshData: () => void
}

const DEFAULT_SIM_PARAMS: SimulationParams = {
  plb: 0,
  hob: 0,
  swapAmount: 0,
  withdAmount: 0,
}

export const useDashboardStore = create<DashboardStore>((set, get) => ({
  // --- Initial state ---
  data: null,
  simParams: { ...DEFAULT_SIM_PARAMS },
  simResult: null,
  simActive: false,
  visibleCases: new Set<number>(),

  // --- Actions ---
  setData: (data) => {
    set({ data })
  },

  setSimParams: (params) => {
    const currentParams = get().simParams
    const newParams = { ...currentParams, ...params }
    set({ simParams: newParams })

    // If simulation is active, re-run with new params
    if (get().simActive) {
      const { data } = get()
      if (data) {
        const result = simulateTrajectory(
          data.plan,
          data.predictions,
          data.currentHour,
          data.currentStorage,
          newParams
        )
        set({ simResult: result })
      }
    }
  },

  runSimulation: () => {
    const { data, simParams } = get()
    if (!data) return

    const result = simulateTrajectory(
      data.plan,
      data.predictions,
      data.currentHour,
      data.currentStorage,
      simParams
    )

    set({ simResult: result, simActive: true })
  },

  clearSimulation: () => {
    set({
      simResult: null,
      simActive: false,
      simParams: { ...DEFAULT_SIM_PARAMS },
    })
  },

  toggleCaseVisibility: (caseNum) => {
    const current = get().visibleCases
    const next = new Set(current)
    if (next.has(caseNum)) {
      next.delete(caseNum)
    } else {
      next.add(caseNum)
    }
    set({ visibleCases: next })
  },

  refreshData: () => {
    // Import dynamically to avoid circular deps at module level
    // The caller (HeatDataProvider) will handle regeneration and call setData
    // This action is a no-op signal; the provider listens for it
  },
}))
