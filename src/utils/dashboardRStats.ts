/**
 * R-multiple based stats for dashboard. No $ or % (except Time in Drawdown as %).
 */
import type { Trade } from '../types'

export type GetR = (t: Trade) => number | null

function toR(t: Trade, getR: GetR): number {
  const r = getR(t)
  return r != null ? r : 0
}

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export interface RStats {
  expectancyR: number
  profitFactorR: number | null
  profitFactorRInf: boolean
  avgR: number | null
  medianR: number | null
  maxDrawdownR: number
  timeInDrawdownPct: number
  tailContributionPct: number | null
  tradesSinceLastHigh: number
  totalTrades: number
  totalR: number
}

/**
 * Compute R-based stats from trades (ordered by entry time).
 */
export function computeRStats(trades: Trade[], getR: GetR): RStats {
  const totalTrades = trades.length
  const rValues = trades.map((t) => toR(t, getR))

  const sumR = rValues.reduce((s, r) => s + r, 0)
  const wins = rValues.filter((r) => r > 0)
  const losses = rValues.filter((r) => r < 0)
  const sumWinsR = wins.reduce((s, r) => s + r, 0)
  const sumLossesR = losses.reduce((s, r) => s + Math.abs(r), 0)
  const countWins = wins.length
  const countLosses = losses.length

  const winRate = totalTrades > 0 ? countWins / totalTrades : 0
  const avgWinR = countWins > 0 ? sumWinsR / countWins : 0
  const avgLossR = countLosses > 0 ? sumLossesR / countLosses : 0
  const expectancyR = totalTrades > 0 ? winRate * avgWinR - (1 - winRate) * avgLossR : 0

  const profitFactorR = sumLossesR > 0 ? sumWinsR / sumLossesR : null
  const profitFactorRInf = sumLossesR === 0 && sumWinsR > 0

  const avgR = totalTrades > 0 ? sumR / totalTrades : null
  const medianR = median(rValues)

  // Cumulative R and drawdown
  let cumR = 0
  let peak = -Infinity
  let maxDD = 0
  let stepsInDD = 0
  let tradesSinceLastHigh = 0
  let countSinceHigh = 0

  for (let i = 0; i < rValues.length; i++) {
    cumR += rValues[i]
    if (cumR >= peak) {
      peak = cumR
      countSinceHigh = 0
    } else {
      countSinceHigh++
      const dd = peak - cumR
      if (dd > maxDD) maxDD = dd
      stepsInDD++
    }
  }
  tradesSinceLastHigh = countSinceHigh

  const timeInDrawdownPct = totalTrades > 0 ? (stepsInDD / totalTrades) * 100 : 0

  // Tail contribution: top 10% of trades by R, their R sum / total R
  let tailContributionPct: number | null = null
  if (totalTrades >= 10 && sumR !== 0) {
    const byR = [...rValues].sort((a, b) => b - a)
    const top10Count = Math.max(1, Math.floor(totalTrades * 0.1))
    const sumTop10R = byR.slice(0, top10Count).reduce((s, r) => s + r, 0)
    tailContributionPct = (sumTop10R / sumR) * 100
  }

  return {
    expectancyR,
    profitFactorR,
    profitFactorRInf,
    avgR,
    medianR,
    maxDrawdownR: maxDD,
    timeInDrawdownPct,
    tailContributionPct,
    tradesSinceLastHigh,
    totalTrades,
    totalR: sumR,
  }
}

/** Cumulative R series (by trade index) for equity curve. */
export function cumulativeRSeries(trades: Trade[], getR: GetR): number[] {
  const out: number[] = []
  let cum = 0
  for (const t of trades) {
    cum += toR(t, getR)
    out.push(cum)
  }
  return out
}

/** Rolling average of R over last N trades (by index). */
export function rollingAverageR(trades: Trade[], getR: GetR, window: number): number[] {
  const rValues = trades.map((t) => toR(t, getR))
  const out: number[] = []
  for (let i = 0; i < rValues.length; i++) {
    const start = Math.max(0, i - window + 1)
    const slice = rValues.slice(start, i + 1)
    const avg = slice.reduce((s, r) => s + r, 0) / slice.length
    out.push(avg)
  }
  return out
}

const MIN_SAMPLE_FOR_EXPECTANCY = 30

export interface ExpectancyByConditionRow {
  condition: string
  expectancyR: number
  count: number
  lowSample: boolean
}

/**
 * Expectancy (R) by dimension. Groups trades by getGroup(t) and computes expectancy per group.
 * Groups with count < MIN_SAMPLE_FOR_EXPECTANCY are lowSample.
 */
export function expectancyByCondition(
  trades: Trade[],
  getR: GetR,
  getGroup: (t: Trade) => string
): ExpectancyByConditionRow[] {
  const byGroup = new Map<string, number[]>()
  for (const t of trades) {
    const g = getGroup(t) || '—'
    if (!byGroup.has(g)) byGroup.set(g, [])
    byGroup.get(g)!.push(toR(t, getR))
  }

  const rows: ExpectancyByConditionRow[] = []
  for (const [condition, rValues] of byGroup.entries()) {
    const n = rValues.length
    const wins = rValues.filter((r) => r > 0)
    const losses = rValues.filter((r) => r < 0)
    const winRate = n > 0 ? wins.length / n : 0
    const avgWinR = wins.length > 0 ? wins.reduce((s, r) => s + r, 0) / wins.length : 0
    const avgLossR = losses.length > 0 ? losses.reduce((s, r) => s + Math.abs(r), 0) / losses.length : 0
    const expectancyR = winRate * avgWinR - (1 - winRate) * avgLossR
    rows.push({
      condition,
      expectancyR,
      count: n,
      lowSample: n < MIN_SAMPLE_FOR_EXPECTANCY,
    })
  }
  return rows.sort((a, b) => b.expectancyR - a.expectancyR)
}

/** Histogram buckets: [bucketLabel, count]. */
export function rDistributionHistogram(
  trades: Trade[],
  getR: GetR,
  bucketSize: number = 0.5
): { rMin: number; count: number }[] {
  const rValues = trades.map((t) => toR(t, getR)).filter((r) => Number.isFinite(r))
  if (rValues.length === 0) return []

  const buckets = new Map<number, number>()
  for (const r of rValues) {
    const bucket = Math.floor(r / bucketSize) * bucketSize
    buckets.set(bucket, (buckets.get(bucket) ?? 0) + 1)
  }
  const sortedBuckets = Array.from(buckets.entries()).sort((a, b) => a[0] - b[0])
  return sortedBuckets.map(([rMin, count]) => ({ rMin, count }))
}
