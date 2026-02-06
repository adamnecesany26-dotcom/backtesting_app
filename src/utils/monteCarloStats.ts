import type { SimulationResult, EquityPoint } from './monteCarloSimulation'

/**
 * Statistical aggregation functions for Monte Carlo simulation results.
 * Pure functions with no side effects.
 */

export interface MetricStats {
  mean: number
  median: number
  stdDev: number
  min: number
  max: number
  percentiles: { [key: number]: number }
}

export interface AggregatedMetrics {
  // Performance Metrics
  finalEquity: MetricStats & { percentiles: { [key: number]: number } }
  totalReturn: MetricStats & { percentiles: { [key: number]: number } }
  cagr: MetricStats & { percentiles: { [key: number]: number } }
  expectancy: MetricStats
  winRate: MetricStats
  payoffRatio: MetricStats

  // Risk Metrics (Primary Focus)
  maxDrawdown: MetricStats & { worst: number; percentiles: { [key: number]: number } }
  avgDrawdown: { mean: number; median: number }
  ulcerIndex: { mean: number; median: number }
  riskOfRuin: number // probability %
  probabilityOfBreach: { [key: number]: number } // % drawdown -> probability %
  tailRisk: {
    worst1Percent: number // 1st percentile final equity
    worst5Percent: number // 5th percentile final equity
    maxDrawdownAtWorst1Percent: number
    maxDrawdownAtWorst5Percent: number
  }
  valueAtRisk: {
    var95: number // 95% VaR
    var99: number // 99% VaR
  }
  conditionalVaR: {
    cvar95: number // Expected loss beyond 95% VaR
    cvar99: number // Expected loss beyond 99% VaR
  }
  probabilityBelowStartingCapital: number // %

  // Risk-Adjusted Performance
  sharpeRatio: MetricStats
  sortinoRatio: MetricStats
  calmarRatio: MetricStats
  sterlingRatio: { mean: number; median: number }
  omegaRatio: { mean: number; median: number }

  // Path Behavior Metrics
  longestLosingStreak: MetricStats & { max: number; percentiles: { [key: number]: number } }
  longestWinningStreak: MetricStats & { max: number; percentiles: { [key: number]: number } }
  avgLosingStreak: { mean: number }
  avgWinningStreak: { mean: number }
  timeToRecovery: { mean: number; median: number; max: number }
  drawdownDuration: { mean: number; median: number; max: number }
  equityCurveVolatility: number // std dev of final equity across simulations
  pathVariance: number // measure of divergence between paths

  // Robustness & Confidence
  confidenceIntervals: {
    finalEquity: { ci90: [number, number]; ci95: [number, number]; ci99: [number, number] }
    cagr: { ci90: [number, number]; ci95: [number, number]; ci99: [number, number] }
  }
  percentileBands: {
    p5to95: { finalEquity: [number, number]; cagr: [number, number] }
    p10to90: { finalEquity: [number, number]; cagr: [number, number] }
    p25to75: { finalEquity: [number, number]; cagr: [number, number] }
  }
  skewness: number
  kurtosis: number
}

export interface EquityCurvePercentileData {
  step: number
  p5: number
  p25: number
  p50: number
  p75: number
  p95: number
  worst: number
  best: number
}

/**
 * Calculate mean of array
 */
function mean(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

/**
 * Calculate median of array
 */
function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}

/**
 * Calculate standard deviation
 */
function stdDev(values: number[], m: number): number {
  if (values.length === 0) return 0
  const variance = values.reduce((sum, v) => sum + (v - m) ** 2, 0) / values.length
  return Math.sqrt(variance)
}

/**
 * Calculate percentiles from an array
 */
function percentiles(values: number[], ps: number[]): { [key: number]: number } {
  if (values.length === 0) {
    const result: { [key: number]: number } = {}
    for (const p of ps) result[p] = 0
    return result
  }
  const sorted = [...values].sort((a, b) => a - b)
  const result: { [key: number]: number } = {}
  for (const p of ps) {
    const index = Math.floor((p / 100) * (sorted.length - 1))
    result[p] = sorted[index] ?? sorted[sorted.length - 1] ?? 0
  }
  return result
}

/**
 * Calculate skewness (third moment)
 */
function skewness(values: number[]): number {
  if (values.length === 0) return 0
  const m = mean(values)
  const sd = stdDev(values, m)
  if (sd === 0) return 0
  const skew =
    values.reduce((sum, v) => sum + Math.pow((v - m) / sd, 3), 0) / values.length
  return skew
}

/**
 * Calculate excess kurtosis (fourth moment - 3)
 */
function kurtosis(values: number[]): number {
  if (values.length === 0) return 0
  const m = mean(values)
  const sd = stdDev(values, m)
  if (sd === 0) return 0
  const kurt =
    values.reduce((sum, v) => sum + Math.pow((v - m) / sd, 4), 0) / values.length
  return kurt - 3 // excess kurtosis
}

/**
 * Calculate confidence interval
 */
function confidenceInterval(
  values: number[],
  confidence: number
): [number, number] {
  if (values.length === 0) return [0, 0]
  const sorted = [...values].sort((a, b) => a - b)
  const alpha = 1 - confidence
  const lowerIndex = Math.floor((alpha / 2) * sorted.length)
  const upperIndex = Math.ceil((1 - alpha / 2) * sorted.length) - 1
  return [
    sorted[Math.max(0, lowerIndex)] ?? sorted[0] ?? 0,
    sorted[Math.min(sorted.length - 1, upperIndex)] ?? sorted[sorted.length - 1] ?? 0,
  ]
}

/**
 * Calculate Value at Risk (VaR)
 */
function valueAtRisk(values: number[], confidence: number): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const index = Math.floor((1 - confidence) * sorted.length)
  return sorted[index] ?? sorted[0] ?? 0
}

/**
 * Calculate Conditional VaR (Expected Shortfall)
 */
function conditionalVaR(values: number[], varLevel: number): number {
  if (values.length === 0) return 0
  const tailValues = values.filter((v) => v <= varLevel)
  if (tailValues.length === 0) return varLevel
  return mean(tailValues)
}

/**
 * Calculate Sterling Ratio (CAGR / Average Drawdown)
 */
function sterlingRatio(cagr: number, avgDrawdown: number): number {
  if (avgDrawdown === 0) return cagr > 0 ? Infinity : 0
  return cagr / (avgDrawdown / 100) // avgDrawdown is in %
}

/**
 * Calculate Omega Ratio (probability-weighted ratio of gains vs losses)
 */
function omegaRatio(returns: number[], threshold = 0): number {
  if (returns.length === 0) return 0
  let gains = 0
  let losses = 0
  for (const r of returns) {
    if (r > threshold) {
      gains += r - threshold
    } else if (r < threshold) {
      losses += threshold - r
    }
  }
  if (losses === 0) return gains > 0 ? Infinity : 0
  return gains / losses
}

/**
 * Calculate average streak length
 */
function averageStreak(returns: number[], isWin: boolean): number {
  if (returns.length === 0) return 0
  const streaks: number[] = []
  let currentStreak = 0
  for (const r of returns) {
    const isCurrentWin = r > 0
    if (isCurrentWin === isWin) {
      currentStreak++
    } else {
      if (currentStreak > 0) {
        streaks.push(currentStreak)
      }
      currentStreak = isCurrentWin === isWin ? 1 : 0
    }
  }
  if (currentStreak > 0) {
    streaks.push(currentStreak)
  }
  return streaks.length > 0 ? mean(streaks) : 0
}

/**
 * Calculate drawdown duration from equity curve
 */
function calculateDrawdownDuration(equityCurve: EquityPoint[]): number {
  if (equityCurve.length === 0) return 0
  let maxDuration = 0
  let currentDuration = 0
  let inDrawdown = false

  for (let i = 1; i < equityCurve.length; i++) {
    const prev = equityCurve[i - 1]
    const curr = equityCurve[i]

    if (curr.equity < prev.peak) {
      if (!inDrawdown) {
        inDrawdown = true
        currentDuration = 1
      } else {
        currentDuration++
      }
      maxDuration = Math.max(maxDuration, currentDuration)
    } else if (curr.equity >= prev.peak) {
      inDrawdown = false
      currentDuration = 0
    }
  }

  return maxDuration
}

/**
 * Aggregate all metrics from simulation results
 */
export function aggregateMonteCarloResults(
  simulations: SimulationResult[],
  startingCapital: number
): AggregatedMetrics {
  if (simulations.length === 0) {
    throw new Error('No simulation results to aggregate')
  }

  // Extract arrays for each metric
  const finalEquities = simulations.map((s) => s.finalEquity)
  const totalReturns = simulations.map((s) => s.totalReturn)
  const cagrs = simulations.map((s) => s.cagr)
  const maxDrawdowns = simulations.map((s) => s.maxDrawdown)
  const avgDrawdowns = simulations.map((s) => s.avgDrawdown)
  const ulcerIndexes = simulations.map((s) => s.ulcerIndex)
  const sharpeRatios = simulations.map((s) => s.sharpeRatio)
  const sortinoRatios = simulations.map((s) => s.sortinoRatio)
  const calmarRatios = simulations.map((s) => s.calmarRatio)
  const expectancies = simulations.map((s) => s.expectancy)
  const winRates = simulations.map((s) => s.winRate)
  const payoffRatios = simulations.map((s) => s.payoffRatio)
  const longestLosingStreaks = simulations.map((s) => s.longestLosingStreak)
  const longestWinningStreaks = simulations.map((s) => s.longestWinningStreak)
  const timeToRecoveries = simulations
    .map((s) => s.timeToRecovery)
    .filter((t): t is number => t !== null)
  const riskOfRuinCount = simulations.filter((s) => s.riskOfRuin).length

  // Calculate returns for omega ratio and streak analysis
  const allReturns: number[][] = []
  for (const sim of simulations) {
    const returns: number[] = []
    for (let i = 1; i < sim.equityCurve.length; i++) {
      const prev = sim.equityCurve[i - 1].equity
      const curr = sim.equityCurve[i].equity
      if (prev > 0) {
        returns.push((curr - prev) / prev)
      }
    }
    allReturns.push(returns)
  }

  // Calculate average streaks
  const avgLosingStreak = mean(
    allReturns.map((returns) => averageStreak(returns, false))
  )
  const avgWinningStreak = mean(
    allReturns.map((returns) => averageStreak(returns, true))
  )

  // Calculate drawdown durations
  const drawdownDurations = simulations.map((s) =>
    calculateDrawdownDuration(s.equityCurve)
  )

  // Calculate Sterling ratios
  const sterlingRatios = simulations.map((s) =>
    sterlingRatio(s.cagr, s.avgDrawdown)
  )

  // Calculate Omega ratios
  const omegaRatios = allReturns.map((returns) => omegaRatio(returns))

  // Calculate probability below starting capital
  const belowStartingCapital = finalEquities.filter(
    (e) => e < startingCapital
  ).length

  // Calculate tail risk scenarios
  const worst1PercentEquity = percentiles(finalEquities, [1])[1]
  const worst5PercentEquity = percentiles(finalEquities, [5])[5]
  const worst1PercentSim = simulations.find(
    (s) => s.finalEquity <= worst1PercentEquity
  )
  const worst5PercentSim = simulations.find(
    (s) => s.finalEquity <= worst5PercentEquity
  )

  // Calculate VaR and CVaR
  const var95 = valueAtRisk(finalEquities, 0.95)
  const var99 = valueAtRisk(finalEquities, 0.99)
  const cvar95 = conditionalVaR(finalEquities, var95)
  const cvar99 = conditionalVaR(finalEquities, var99)

  // Calculate probability of breaching drawdown levels
  const breachLevels = [10, 20, 30, 40, 50, 60, 70, 80, 90]
  const probabilityOfBreach: { [key: number]: number } = {}
  for (const level of breachLevels) {
    const breaches = maxDrawdowns.filter((d) => d >= level).length
    probabilityOfBreach[level] = (breaches / simulations.length) * 100
  }

  // Calculate percentile bands
  const finalEquityP5 = percentiles(finalEquities, [5])[5]
  const finalEquityP95 = percentiles(finalEquities, [95])[95]
  const finalEquityP10 = percentiles(finalEquities, [10])[10]
  const finalEquityP90 = percentiles(finalEquities, [90])[90]
  const finalEquityP25 = percentiles(finalEquities, [25])[25]
  const finalEquityP75 = percentiles(finalEquities, [75])[75]

  const cagrP5 = percentiles(cagrs, [5])[5]
  const cagrP95 = percentiles(cagrs, [95])[95]
  const cagrP10 = percentiles(cagrs, [10])[10]
  const cagrP90 = percentiles(cagrs, [90])[90]
  const cagrP25 = percentiles(cagrs, [25])[25]
  const cagrP75 = percentiles(cagrs, [75])[75]

  return {
    // Performance Metrics
    finalEquity: {
      mean: mean(finalEquities),
      median: median(finalEquities),
      stdDev: stdDev(finalEquities, mean(finalEquities)),
      min: Math.min(...finalEquities),
      max: Math.max(...finalEquities),
      percentiles: percentiles(finalEquities, [1, 5, 10, 25, 50, 75, 90, 95, 99]),
    },
    totalReturn: {
      mean: mean(totalReturns),
      median: median(totalReturns),
      stdDev: stdDev(totalReturns, mean(totalReturns)),
      min: Math.min(...totalReturns),
      max: Math.max(...totalReturns),
      percentiles: percentiles(totalReturns, [1, 5, 10, 25, 50, 75, 90, 95, 99]),
    },
    cagr: {
      mean: mean(cagrs),
      median: median(cagrs),
      stdDev: stdDev(cagrs, mean(cagrs)),
      min: Math.min(...cagrs),
      max: Math.max(...cagrs),
      percentiles: percentiles(cagrs, [1, 5, 10, 25, 50, 75, 90, 95, 99]),
    },
    expectancy: {
      mean: mean(expectancies),
      median: median(expectancies),
      stdDev: stdDev(expectancies, mean(expectancies)),
      min: Math.min(...expectancies),
      max: Math.max(...expectancies),
      percentiles: percentiles(expectancies, [1, 5, 10, 25, 50, 75, 90, 95, 99]),
    },
    winRate: {
      mean: mean(winRates),
      median: median(winRates),
      stdDev: stdDev(winRates, mean(winRates)),
      min: Math.min(...winRates),
      max: Math.max(...winRates),
      percentiles: percentiles(winRates, [1, 5, 10, 25, 50, 75, 90, 95, 99]),
    },
    payoffRatio: {
      mean: mean(payoffRatios.filter((p) => isFinite(p))),
      median: median(payoffRatios.filter((p) => isFinite(p))),
      stdDev: stdDev(
        payoffRatios.filter((p) => isFinite(p)),
        mean(payoffRatios.filter((p) => isFinite(p)))
      ),
      min: Math.min(...payoffRatios.filter((p) => isFinite(p))),
      max: Math.max(...payoffRatios.filter((p) => isFinite(p))),
      percentiles: percentiles(
        payoffRatios.filter((p) => isFinite(p)),
        [1, 5, 10, 25, 50, 75, 90, 95, 99]
      ),
    },

    // Risk Metrics
    maxDrawdown: {
      mean: mean(maxDrawdowns),
      median: median(maxDrawdowns),
      stdDev: stdDev(maxDrawdowns, mean(maxDrawdowns)),
      min: Math.min(...maxDrawdowns),
      max: Math.max(...maxDrawdowns),
      worst: Math.max(...maxDrawdowns),
      percentiles: percentiles(maxDrawdowns, [1, 5, 10, 25, 50, 75, 90, 95, 99]),
    },
    avgDrawdown: {
      mean: mean(avgDrawdowns),
      median: median(avgDrawdowns),
    },
    ulcerIndex: {
      mean: mean(ulcerIndexes),
      median: median(ulcerIndexes),
    },
    riskOfRuin: (riskOfRuinCount / simulations.length) * 100,
    probabilityOfBreach,
    tailRisk: {
      worst1Percent: worst1PercentEquity,
      worst5Percent: worst5PercentEquity,
      maxDrawdownAtWorst1Percent: worst1PercentSim?.maxDrawdown ?? 0,
      maxDrawdownAtWorst5Percent: worst5PercentSim?.maxDrawdown ?? 0,
    },
    valueAtRisk: {
      var95,
      var99,
    },
    conditionalVaR: {
      cvar95,
      cvar99,
    },
    probabilityBelowStartingCapital: (belowStartingCapital / simulations.length) * 100,

    // Risk-Adjusted Performance
    sharpeRatio: {
      mean: mean(sharpeRatios),
      median: median(sharpeRatios),
      stdDev: stdDev(sharpeRatios, mean(sharpeRatios)),
      min: Math.min(...sharpeRatios),
      max: Math.max(...sharpeRatios),
      percentiles: percentiles(sharpeRatios, [1, 5, 10, 25, 50, 75, 90, 95, 99]),
    },
    sortinoRatio: {
      mean: mean(sortinoRatios.filter((r) => isFinite(r))),
      median: median(sortinoRatios.filter((r) => isFinite(r))),
      stdDev: stdDev(
        sortinoRatios.filter((r) => isFinite(r)),
        mean(sortinoRatios.filter((r) => isFinite(r)))
      ),
      min: Math.min(...sortinoRatios.filter((r) => isFinite(r))),
      max: Math.max(...sortinoRatios.filter((r) => isFinite(r))),
      percentiles: percentiles(
        sortinoRatios.filter((r) => isFinite(r)),
        [1, 5, 10, 25, 50, 75, 90, 95, 99]
      ),
    },
    calmarRatio: {
      mean: mean(calmarRatios.filter((r) => isFinite(r))),
      median: median(calmarRatios.filter((r) => isFinite(r))),
      stdDev: stdDev(
        calmarRatios.filter((r) => isFinite(r)),
        mean(calmarRatios.filter((r) => isFinite(r)))
      ),
      min: Math.min(...calmarRatios.filter((r) => isFinite(r))),
      max: Math.max(...calmarRatios.filter((r) => isFinite(r))),
      percentiles: percentiles(
        calmarRatios.filter((r) => isFinite(r)),
        [1, 5, 10, 25, 50, 75, 90, 95, 99]
      ),
    },
    sterlingRatio: {
      mean: mean(sterlingRatios.filter((r) => isFinite(r))),
      median: median(sterlingRatios.filter((r) => isFinite(r))),
    },
    omegaRatio: {
      mean: mean(omegaRatios.filter((r) => isFinite(r))),
      median: median(omegaRatios.filter((r) => isFinite(r))),
    },

    // Path Behavior Metrics
    longestLosingStreak: {
      mean: mean(longestLosingStreaks),
      median: median(longestLosingStreaks),
      stdDev: stdDev(longestLosingStreaks, mean(longestLosingStreaks)),
      min: Math.min(...longestLosingStreaks),
      max: Math.max(...longestLosingStreaks),
      percentiles: percentiles(longestLosingStreaks, [50, 75, 90, 95, 99]),
    },
    longestWinningStreak: {
      mean: mean(longestWinningStreaks),
      median: median(longestWinningStreaks),
      stdDev: stdDev(longestWinningStreaks, mean(longestWinningStreaks)),
      min: Math.min(...longestWinningStreaks),
      max: Math.max(...longestWinningStreaks),
      percentiles: percentiles(longestWinningStreaks, [50, 75, 90, 95, 99]),
    },
    avgLosingStreak: {
      mean: avgLosingStreak,
    },
    avgWinningStreak: {
      mean: avgWinningStreak,
    },
    timeToRecovery: {
      mean: timeToRecoveries.length > 0 ? mean(timeToRecoveries) : 0,
      median: timeToRecoveries.length > 0 ? median(timeToRecoveries) : 0,
      max: timeToRecoveries.length > 0 ? Math.max(...timeToRecoveries) : 0,
    },
    drawdownDuration: {
      mean: mean(drawdownDurations),
      median: median(drawdownDurations),
      max: Math.max(...drawdownDurations),
    },
    equityCurveVolatility: stdDev(finalEquities, mean(finalEquities)),
    pathVariance: stdDev(finalEquities, mean(finalEquities)) ** 2,

    // Robustness & Confidence
    confidenceIntervals: {
      finalEquity: {
        ci90: confidenceInterval(finalEquities, 0.9),
        ci95: confidenceInterval(finalEquities, 0.95),
        ci99: confidenceInterval(finalEquities, 0.99),
      },
      cagr: {
        ci90: confidenceInterval(cagrs, 0.9),
        ci95: confidenceInterval(cagrs, 0.95),
        ci99: confidenceInterval(cagrs, 0.99),
      },
    },
    percentileBands: {
      p5to95: {
        finalEquity: [finalEquityP5, finalEquityP95],
        cagr: [cagrP5, cagrP95],
      },
      p10to90: {
        finalEquity: [finalEquityP10, finalEquityP90],
        cagr: [cagrP10, cagrP90],
      },
      p25to75: {
        finalEquity: [finalEquityP25, finalEquityP75],
        cagr: [cagrP25, cagrP75],
      },
    },
    skewness: skewness(finalEquities),
    kurtosis: kurtosis(finalEquities),
  }
}

/**
 * Calculate percentile bands for equity curves across all simulations
 */
export function calculateEquityCurvePercentiles(
  simulations: SimulationResult[]
): EquityCurvePercentileData[] {
  if (simulations.length === 0) return []

  const maxSteps = Math.max(...simulations.map((s) => s.equityCurve.length))
  const result: EquityCurvePercentileData[] = []

  for (let step = 0; step < maxSteps; step++) {
    const equitiesAtStep = simulations
      .map((s) => s.equityCurve[step]?.equity)
      .filter((e): e is number => e !== undefined)

    if (equitiesAtStep.length === 0) continue

    equitiesAtStep.sort((a, b) => a - b)
    const ps = percentiles(equitiesAtStep, [5, 25, 50, 75, 95])

    result.push({
      step,
      p5: ps[5] ?? equitiesAtStep[0] ?? 0,
      p25: ps[25] ?? equitiesAtStep[0] ?? 0,
      p50: ps[50] ?? equitiesAtStep[Math.floor(equitiesAtStep.length / 2)] ?? 0,
      p75: ps[75] ?? equitiesAtStep[equitiesAtStep.length - 1] ?? 0,
      p95: ps[95] ?? equitiesAtStep[equitiesAtStep.length - 1] ?? 0,
      worst: equitiesAtStep[0] ?? 0,
      best: equitiesAtStep[equitiesAtStep.length - 1] ?? 0,
    })
  }

  return result
}

/**
 * Calculate drawdown percentile bands across all simulations
 */
export function calculateDrawdownPercentiles(
  simulations: SimulationResult[]
): EquityCurvePercentileData[] {
  if (simulations.length === 0) return []

  const maxSteps = Math.max(...simulations.map((s) => s.equityCurve.length))
  const result: EquityCurvePercentileData[] = []

  for (let step = 0; step < maxSteps; step++) {
    const drawdownsAtStep = simulations
      .map((s) => s.equityCurve[step]?.drawdown)
      .filter((d): d is number => d !== undefined)

    if (drawdownsAtStep.length === 0) continue

    drawdownsAtStep.sort((a, b) => a - b)
    const ps = percentiles(drawdownsAtStep, [5, 25, 50, 75, 95])

    result.push({
      step,
      p5: ps[5] ?? drawdownsAtStep[0] ?? 0,
      p25: ps[25] ?? drawdownsAtStep[0] ?? 0,
      p50: ps[50] ?? drawdownsAtStep[Math.floor(drawdownsAtStep.length / 2)] ?? 0,
      p75: ps[75] ?? drawdownsAtStep[drawdownsAtStep.length - 1] ?? 0,
      p95: ps[95] ?? drawdownsAtStep[drawdownsAtStep.length - 1] ?? 0,
      worst: drawdownsAtStep[drawdownsAtStep.length - 1] ?? 0, // highest drawdown
      best: drawdownsAtStep[0] ?? 0, // lowest drawdown
    })
  }

  return result
}
