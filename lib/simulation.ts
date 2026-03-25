import type {
  HourlyPlanRow,
  HourlyPrediction,
  SimulationParams,
  SimulationResult,
} from '@/types/dashboard'
import { TANK, THRESHOLDS } from '@/config/constants'

/**
 * Simulate a 24-hour storage trajectory applying user-specified parameters
 * from currentHour onwards. Past hours use plan expected_storage.
 *
 * PLB levels: 0=off, 1=20Gcal/h, 2=40Gcal/h
 * HOB levels: 0=off, 1/2/3 = 20Gcal/h each
 * swapAmount: -20 to 45 Gcal (negative = send, positive = receive)
 * withdAmount: 0 to 30 Gcal withdrawal from storage
 */
export function simulateTrajectory(
  plan: HourlyPlanRow[],
  predictions: HourlyPrediction[],
  currentHour: number,
  currentStorage: number,
  params: SimulationParams
): SimulationResult {
  const trajectory: number[] = []
  let st = currentStorage
  let minStorage = currentStorage
  let minStorageHour = currentHour
  const dangerHours: number[] = []

  const lowerThreshold =
    TANK.totalCapacity * (THRESHOLDS.optimalStorageLowerPct / 100)

  // PLB heat output per hour
  const plbHeat = params.plb === 2 ? 40 : params.plb === 1 ? 20 : 0

  // HOB heat output per hour (each unit ~ 20 Gcal)
  const hobHeat = params.hob * 20

  // Swap net: INT→WITH slider positive = sending FROM storage, so negate for supply
  const swapNet = -params.swapAmount

  // Withdrawal: direct removal from storage
  const withdrawal = params.withdAmount

  for (let h = 0; h < 24; h++) {
    if (h < currentHour) {
      // Past hours: use plan expected storage
      trajectory.push(plan[h].expected_storage)
    } else if (h === currentHour) {
      // Current hour: use actual current storage
      trajectory.push(Math.round(st * 10) / 10)
    } else {
      // Future hours: simulate with user params
      const pred = predictions[h]
      const planRow = plan[h]

      // CHP heat and wholesale from plan (not controllable by operator)
      const chp = planRow.chp_heat
      const wholesale = planRow.wholesale

      // Supply = CHP + wholesale + swap + PLB + HOB
      const totalSupply = chp + wholesale + swapNet + plbHeat + hobHeat

      // Demand = predicted demand + operator withdrawal
      const totalDemand = pred.supply_heat + withdrawal

      // Heat loss from storage
      const heatLoss = st * THRESHOLDS.heatLossRatePerHour

      // New storage
      st = st + totalSupply - totalDemand - heatLoss
      st = Math.max(0, Math.min(TANK.totalCapacity, st))
      st = Math.round(st * 10) / 10

      trajectory.push(st)
    }

    // Track min storage from current hour onwards
    const val = trajectory[h]
    if (h >= currentHour && val < minStorage) {
      minStorage = val
      minStorageHour = h
    }

    // Track danger hours
    if (h >= currentHour && val <= THRESHOLDS.minSafeStorage) {
      dangerHours.push(h)
    }
  }

  const finalStorage = trajectory[23]

  // Deviation from plan at final hour
  const planFinal = plan[23].expected_storage
  const deviationFromPlan = Math.round((finalStorage - planFinal) * 10) / 10

  return {
    trajectory,
    finalStorage,
    minStorage: Math.round(minStorage * 10) / 10,
    minStorageHour,
    dangerHours,
    deviationFromPlan,
  }
}
