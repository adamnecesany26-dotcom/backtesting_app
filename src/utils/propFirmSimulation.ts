import type { Trade } from '../types'
import { getTradeDate } from './tradeHelpers'

export interface PropFirmParams {
  capital: number
  target: number
  stop: number
  consistencyRulePercent: number
  minTradingDays: number
  stopType: 'static' | 'trailing'
}

export interface PropFirmRunResult {
  passed: boolean
  equityCurve: { step: number; value: number }[]
  finalEquity: number
  tradingDays: number
}

function getDayKey(t: Trade): string {
  const d = getTradeDate(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Group trades by day, sorted chronologically. Each day's trades sorted by entry time. */
export function groupTradesByDay(trades: Trade[]): { dayKey: string; trades: Trade[] }[] {
  const byDay = new Map<string, Trade[]>()
  for (const t of trades) {
    const key = getDayKey(t)
    if (!byDay.has(key)) byDay.set(key, [])
    byDay.get(key)!.push(t)
  }
  for (const arr of byDay.values()) {
    arr.sort((a, b) => getTradeDate(a).getTime() - getTradeDate(b).getTime())
  }
  const days = Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dayKey, trades]) => ({ dayKey, trades }))
  return days
}

/** Run a single Prop Firm simulation chronologically through all trades. */
export function runPropFirmSimulation(
  dayGroups: { dayKey: string; trades: Trade[] }[],
  params: PropFirmParams
): PropFirmRunResult {
  const {
    capital,
    target,
    stop,
    consistencyRulePercent,
    minTradingDays,
    stopType,
  } = params

  const maxProfitPerTrade = (consistencyRulePercent / 100) * (target - capital)
  const capitalMinusStop = capital - stop

  let equity = capital
  let maxEquity = capital
  let trailingStop = stop
  let tradingDays = 0
  let failed = false
  let targetReached = false
  const equityCurve: { step: number; value: number }[] = [{ step: 0, value: capital }]
  let step = 0
  let lastDayKey: string | null = null

  // Process all days chronologically
  for (const { dayKey, trades } of dayGroups) {
    // Track trading days (count unique days)
    if (dayKey !== lastDayKey) {
      tradingDays++
      lastDayKey = dayKey
    }

    // Process all trades in this day
    for (const trade of trades) {
      const rawPnl = trade.pnl
      const cappedPnl =
        rawPnl > 0
          ? Math.min(rawPnl, maxProfitPerTrade)
          : rawPnl

      equity += cappedPnl
      step++
      equityCurve.push({ step, value: equity })

      // Update trailing stop if needed
      if (stopType === 'trailing') {
        const tradeMaxEquity = trade.details?.maxEquity ?? equity
        maxEquity = Math.max(maxEquity, tradeMaxEquity)
        trailingStop = maxEquity - capitalMinusStop
      }

      const effectiveStop = stopType === 'static' ? stop : trailingStop
      
      // Check stop loss - immediate failure (must stop immediately)
      if (equity <= effectiveStop) {
        failed = true
        break
      }
      
      // Check if target reached (but must have minTradingDays)
      if (equity >= target && tradingDays >= minTradingDays) {
        targetReached = true
        // Continue processing all trades to see final equity
      }
    }

    // If we hit stop loss, must stop immediately
    if (failed) break
    
    // Continue processing all days even if target is reached
    // This ensures we process all available trades
  }

  // Determine if passed: must not have failed AND must have reached target with min trading days
  // Important: If equity never reached target (even if above stop), evaluation fails
  // If equity hit stop, evaluation fails immediately
  const passed = !failed && equity >= target && tradingDays >= minTradingDays

  return {
    passed,
    equityCurve,
    finalEquity: equity,
    tradingDays,
  }
}

/** Shuffle array (Fisher–Yates). */
function shuffle<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Run multiple simulations with shuffled day order. If count === 1, runs chronologically. */
export function runMultiplePropFirmSimulations(
  trades: Trade[],
  params: PropFirmParams,
  count: number
): PropFirmRunResult[] {
  const dayGroups = groupTradesByDay(trades)
  if (dayGroups.length === 0) return []

  const results: PropFirmRunResult[] = []
  
  // Always run chronologically first to check if we can reach target
  const chronologicalResult = runPropFirmSimulation(dayGroups, params)
  
  // If we can't reach target with chronological data, only run one simulation
  if (!chronologicalResult.passed && chronologicalResult.finalEquity < params.target) {
    return [chronologicalResult]
  }
  
  // If only one simulation requested, return chronological
  if (count === 1) {
    return [chronologicalResult]
  }
  
  // Multiple simulations with shuffled day order
  results.push(chronologicalResult) // Include the chronological one
  for (let i = 1; i < count; i++) {
    const shuffled = shuffle(dayGroups)
    results.push(runPropFirmSimulation(shuffled, params))
  }
  
  return results
}
