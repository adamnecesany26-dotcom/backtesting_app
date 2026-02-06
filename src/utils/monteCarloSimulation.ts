import type { Trade } from '../types'
import type { AggregatedMetrics } from './monteCarloStats'
import { aggregateMonteCarloResults } from './monteCarloStats'

export interface MonteCarloParams {
  startingCapital: number
  numSimulations: number
  numTradesPerSimulation: number
  capitalModel: 'fixed' | 'compounding'
  avgWin: number // Average win amount (USD)
  avgLoss: number // Average loss amount (USD)
  winLossVariationPercent: number // Variation % for win/loss amounts (e.g. 20 = ±20%)
  shuffleMethod: 'full' | 'block' | 'none'
  blockSize?: number // for block shuffle
  seed?: number // for deterministic results
  slippagePercent?: number // optional slippage assumption
  commissionPerTrade?: number // optional commission
  leverage?: number // optional leverage multiplier
  riskFreeRate?: number // risk-free rate for Sharpe/Sortino (as decimal, e.g. 0.02 for 2%)
  ruinThresholdPercent?: number // ruin threshold as % of starting capital (default 10%)
}

export interface EquityPoint {
  step: number
  equity: number
  drawdown: number
  peak: number
}

export interface SimulationResult {
  equityCurve: EquityPoint[]
  finalEquity: number
  totalReturn: number
  cagr: number
  maxDrawdown: number
  avgDrawdown: number
  ulcerIndex: number
  sharpeRatio: number
  sortinoRatio: number
  calmarRatio: number
  expectancy: number
  longestLosingStreak: number
  longestWinningStreak: number
  winRate: number
  payoffRatio: number
  riskOfRuin: boolean
  timeToRecovery: number | null
}

/**
 * Complete Monte Carlo results with aggregated metrics.
 * Use aggregateMonteCarloResults() from monteCarloStats.ts to generate aggregated metrics.
 */
export interface MonteCarloResults {
  simulations: SimulationResult[]
  aggregated: AggregatedMetrics
  config: MonteCarloParams
  timestamp: string
}

/** Seeded random number generator for deterministic results */
class SeededRNG {
  private seed: number

  constructor(seed: number) {
    this.seed = seed
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280
    return this.seed / 233280
  }
}

/** Fisher-Yates shuffle with optional seed */
function shuffle<T>(arr: T[], rng?: SeededRNG): T[] {
  const result = [...arr]
  for (let i = result.length - 1; i > 0; i--) {
    const j = rng
      ? Math.floor(rng.next() * (i + 1))
      : Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** Block shuffle: shuffle blocks of trades, then shuffle within blocks */
function blockShuffle<T>(arr: T[], blockSize: number, rng?: SeededRNG): T[] {
  const blocks: T[][] = []
  for (let i = 0; i < arr.length; i += blockSize) {
    blocks.push(arr.slice(i, i + blockSize))
  }
  const shuffledBlocks = shuffle(blocks, rng)
  return shuffledBlocks.flatMap((block) => shuffle(block, rng))
}

/**
 * Calculate simulated PnL based on avg win/loss with variation.
 * Uses the trade's win/loss direction but applies avg win/loss amounts with random variation.
 */
function calculateSimulatedPnL(
  trade: Trade,
  params: MonteCarloParams,
  rng?: SeededRNG
): number {
  const { avgWin, avgLoss, winLossVariationPercent } = params

  // Determine if original trade was win or loss
  const isWin = trade.pnl > 0
  const isLoss = trade.pnl < 0

  if (!isWin && !isLoss) {
    return 0 // Break-even trade stays break-even
  }

  // Generate random variation factor between (1 - variation%) and (1 + variation%)
  const random = rng ? rng.next() : Math.random()
  const variationFactor = 1 + (random * 2 - 1) * (winLossVariationPercent / 100)

  // Apply avg win/loss with variation
  if (isWin) {
    return avgWin * variationFactor
  } else {
    return -avgLoss * Math.abs(variationFactor) // Loss is always negative
  }
}

/** Calculate drawdown from equity curve */
function calculateDrawdown(equity: number, peak: number): number {
  if (peak <= 0) return 0
  return ((peak - equity) / peak) * 100
}

/** Calculate Ulcer Index */
function calculateUlcerIndex(equityCurve: EquityPoint[]): number {
  if (equityCurve.length === 0) return 0
  let sumSquaredDD = 0
  for (const point of equityCurve) {
    const dd = point.drawdown / 100 // convert % to decimal
    sumSquaredDD += dd * dd
  }
  return Math.sqrt(sumSquaredDD / equityCurve.length) * 100
}

/** Calculate Sharpe Ratio */
function calculateSharpeRatio(returns: number[], riskFreeRate = 0): number {
  if (returns.length === 0) return 0
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length
  const variance =
    returns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / returns.length
  const stdDev = Math.sqrt(variance)
  if (stdDev === 0) return 0
  return (mean - riskFreeRate) / stdDev
}

/** Calculate Sortino Ratio (downside deviation only) */
function calculateSortinoRatio(returns: number[], riskFreeRate = 0): number {
  if (returns.length === 0) return 0
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length
  const downsideReturns = returns.filter((r) => r < riskFreeRate)
  if (downsideReturns.length === 0) return mean > riskFreeRate ? Infinity : 0
  const downsideVariance =
    downsideReturns.reduce((sum, r) => sum + (r - riskFreeRate) ** 2, 0) /
    returns.length
  const downsideStdDev = Math.sqrt(downsideVariance)
  if (downsideStdDev === 0) return mean > riskFreeRate ? Infinity : 0
  return (mean - riskFreeRate) / downsideStdDev
}

/** Calculate Calmar Ratio (CAGR / Max Drawdown) */
function calculateCalmarRatio(cagr: number, maxDrawdown: number): number {
  if (maxDrawdown === 0) return cagr > 0 ? Infinity : 0
  return cagr / (maxDrawdown / 100) // maxDrawdown is in %
}

/** Calculate CAGR from total return and number of periods */
function calculateCAGR(totalReturn: number, numPeriods: number): number {
  if (numPeriods === 0) return 0
  const finalValue = 1 + totalReturn
  if (finalValue <= 0) return -100
  return (Math.pow(finalValue, 1 / numPeriods) - 1) * 100
}

/** Run a single Monte Carlo simulation */
function runSingleSimulation(
  trades: Trade[],
  params: MonteCarloParams,
  simulationIndex: number
): SimulationResult {
  const rng = params.seed !== undefined ? new SeededRNG(params.seed + simulationIndex) : undefined

  // Prepare trade sequence based on shuffle method
  let tradeSequence: Trade[]
  if (params.shuffleMethod === 'none') {
    tradeSequence = trades.slice(0, params.numTradesPerSimulation)
  } else if (params.shuffleMethod === 'block' && params.blockSize) {
    tradeSequence = blockShuffle(trades, params.blockSize, rng).slice(
      0,
      params.numTradesPerSimulation
    )
  } else {
    tradeSequence = shuffle(trades, rng).slice(0, params.numTradesPerSimulation)
  }

  // If we need more trades than available, repeat the sequence
  while (tradeSequence.length < params.numTradesPerSimulation) {
    const additional = shuffle(trades, rng).slice(
      0,
      params.numTradesPerSimulation - tradeSequence.length
    )
    tradeSequence.push(...additional)
  }

  let equity = params.startingCapital
  let peak = equity
  const equityCurve: EquityPoint[] = [{ step: 0, equity, drawdown: 0, peak }]
  const returns: number[] = []
  let maxDrawdown = 0
  let totalDrawdown = 0
  let drawdownCount = 0
  let longestLosingStreak = 0
  let longestWinningStreak = 0
  let currentLosingStreak = 0
  let currentWinningStreak = 0
  let wins = 0
  let losses = 0
  let totalWin = 0
  let totalLoss = 0
  let timeToRecovery: number | null = null
  let recoveryStartStep: number | null = null

  for (let i = 0; i < tradeSequence.length; i++) {
    const trade = tradeSequence[i]
    const currentCapital = params.capitalModel === 'compounding' ? equity : params.startingCapital

    // Calculate simulated PnL based on avg win/loss with variation
    let tradePnL = calculateSimulatedPnL(trade, params, rng)

    // Apply slippage and commission if specified
    if (params.slippagePercent) {
      tradePnL *= 1 - params.slippagePercent / 100
    }
    if (params.commissionPerTrade) {
      tradePnL -= params.commissionPerTrade
    }

    // Apply leverage if specified
    const leveragedPnL = params.leverage ? tradePnL * params.leverage : tradePnL

    // Update equity
    equity += leveragedPnL

    // Track recovery
    if (equity < peak && recoveryStartStep === null) {
      recoveryStartStep = i
    }
    if (equity >= peak && recoveryStartStep !== null) {
      timeToRecovery = i - recoveryStartStep
      recoveryStartStep = null
    }

    // Update peak and drawdown
    if (equity > peak) {
      peak = equity
    }
    const drawdown = calculateDrawdown(equity, peak)
    if (drawdown > 0) {
      maxDrawdown = Math.max(maxDrawdown, drawdown)
      totalDrawdown += drawdown
      drawdownCount++
    }

    // Track streaks
    if (leveragedPnL > 0) {
      currentWinningStreak++
      currentLosingStreak = 0
      longestWinningStreak = Math.max(longestWinningStreak, currentWinningStreak)
      wins++
      totalWin += leveragedPnL
    } else if (leveragedPnL < 0) {
      currentLosingStreak++
      currentWinningStreak = 0
      longestLosingStreak = Math.max(longestLosingStreak, currentLosingStreak)
      losses++
      totalLoss += Math.abs(leveragedPnL)
    }

    // Calculate return for this period
    const periodReturn = currentCapital > 0 ? leveragedPnL / currentCapital : 0
    returns.push(periodReturn)

    equityCurve.push({
      step: i + 1,
      equity,
      drawdown,
      peak,
    })
  }

  const totalReturn = (equity - params.startingCapital) / params.startingCapital
  const cagr = calculateCAGR(totalReturn, tradeSequence.length)
  const avgDrawdown = drawdownCount > 0 ? totalDrawdown / drawdownCount : 0
  const ulcerIndex = calculateUlcerIndex(equityCurve)
  const sharpeRatio = calculateSharpeRatio(returns)
  const sortinoRatio = calculateSortinoRatio(returns)
  const calmarRatio = calculateCalmarRatio(cagr, maxDrawdown)
  const expectancy = returns.reduce((a, b) => a + b, 0) / returns.length
  const winRate = wins + losses > 0 ? (wins / (wins + losses)) * 100 : 0
  const payoffRatio = totalLoss > 0 ? totalWin / totalLoss : totalWin > 0 ? Infinity : 0
  const ruinThreshold = params.ruinThresholdPercent ?? 10
  const riskOfRuin = equity <= params.startingCapital * (ruinThreshold / 100)

  return {
    equityCurve,
    finalEquity: equity,
    totalReturn,
    cagr,
    maxDrawdown,
    avgDrawdown,
    ulcerIndex,
    sharpeRatio,
    sortinoRatio,
    calmarRatio,
    expectancy,
    longestLosingStreak,
    longestWinningStreak,
    winRate,
    payoffRatio,
    riskOfRuin,
    timeToRecovery,
  }
}

/** Run Monte Carlo simulation - pure engine, returns raw simulation results */
export function runMonteCarloSimulation(
  trades: Trade[],
  params: MonteCarloParams
): SimulationResult[] {
  if (trades.length === 0) {
    throw new Error('No trades available for simulation')
  }

  const simulations: SimulationResult[] = []
  for (let i = 0; i < params.numSimulations; i++) {
    simulations.push(runSingleSimulation(trades, params, i))
  }

  return simulations
}

/**
 * Create complete Monte Carlo results with aggregated metrics.
 * This is the main entry point that combines simulation engine with statistical analysis.
 */
export function createMonteCarloResults(
  simulations: SimulationResult[],
  params: MonteCarloParams
): MonteCarloResults {
  return {
    simulations,
    aggregated: aggregateMonteCarloResults(simulations, params.startingCapital),
    config: params,
    timestamp: new Date().toISOString(),
  }
}
