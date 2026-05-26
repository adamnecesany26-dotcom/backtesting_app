/**
 * Monte Carlo simulation focused on drawdown, losing streaks, and capital ruin probability.
 * Works strictly in R units (realized R per trade). No smoothing, no averaging.
 */

export interface MonteCarloDrawdownParams {
  simulations: number
  starting_equity_R: number
  capital_ruin_threshold_R: number
  seed?: number
}

export interface DrawdownSimulationOutcome {
  max_drawdown: number
  max_losing_streak: number
  ruined: boolean
}

export interface DrawdownSimulationResults {
  outcomes: DrawdownSimulationOutcome[]
  ruin_probability: number
  max_drawdown_median: number
  max_drawdown_p75: number
  max_drawdown_p90: number
  max_drawdown_worst: number
  max_losing_streak_median: number
  max_losing_streak_p75: number
  max_losing_streak_p90: number
  max_losing_streak_worst: number
  params: MonteCarloDrawdownParams
  numTrades: number
}

const DEFAULT_PARAMS: MonteCarloDrawdownParams = {
  simulations: 10000,
  starting_equity_R: 0,
  capital_ruin_threshold_R: -5,
}

function seededRng(seed: number) {
  let s = seed
  return function next(): number {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

function shuffle<T>(arr: T[], next: () => number): T[] {
  const result = [...arr]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  const index = (p / 100) * (sorted.length - 1)
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  if (lower === upper) return sorted[lower]
  const w = index - lower
  return sorted[lower] * (1 - w) + sorted[upper] * w
}

/**
 * Run one simulation: random permutation of trades, track equity, drawdown, losing streak, ruin.
 */
function runOneSimulation(
  tradesR: number[],
  params: MonteCarloDrawdownParams,
  next: () => number
): DrawdownSimulationOutcome {
  const perm = shuffle(tradesR, next)
  let equity = params.starting_equity_R
  let high_watermark = equity
  let max_drawdown = 0
  let current_losing_streak = 0
  let max_losing_streak = 0
  let ruined = false

  for (const R of perm) {
    equity += R
    high_watermark = Math.max(high_watermark, equity)
    const drawdown = high_watermark - equity
    max_drawdown = Math.max(max_drawdown, drawdown)

    if (R < 0) {
      current_losing_streak += 1
      max_losing_streak = Math.max(max_losing_streak, current_losing_streak)
    } else {
      current_losing_streak = 0
    }

    if (equity <= params.capital_ruin_threshold_R) {
      ruined = true
      break
    }
  }

  return { max_drawdown, max_losing_streak, ruined }
}

/**
 * Run Monte Carlo drawdown simulation.
 * @param trades - array of realized R per trade (positive, zero, or negative)
 * @param params - optional overrides for simulations, starting_equity_R, capital_ruin_threshold_R, seed
 */
export function runMonteCarloDrawdown(
  trades: number[],
  params: Partial<MonteCarloDrawdownParams> = {}
): DrawdownSimulationResults {
  const p: MonteCarloDrawdownParams = { ...DEFAULT_PARAMS, ...params }
  const n = trades.length
  if (n === 0) {
    return {
      outcomes: [],
      ruin_probability: 0,
      max_drawdown_median: 0,
      max_drawdown_p75: 0,
      max_drawdown_p90: 0,
      max_drawdown_worst: 0,
      max_losing_streak_median: 0,
      max_losing_streak_p75: 0,
      max_losing_streak_p90: 0,
      max_losing_streak_worst: 0,
      params: p,
      numTrades: 0,
    }
  }

  const seed = p.seed ?? Math.floor(Math.random() * 233280)
  const next = seededRng(seed)

  const outcomes: DrawdownSimulationOutcome[] = []
  for (let i = 0; i < p.simulations; i++) {
    outcomes.push(runOneSimulation(trades, p, next))
  }

  const ruinedCount = outcomes.filter((o) => o.ruined).length
  const maxDrawdowns = outcomes.map((o) => o.max_drawdown).sort((a, b) => a - b)
  const maxStreaks = outcomes.map((o) => o.max_losing_streak).sort((a, b) => a - b)

  return {
    outcomes,
    ruin_probability: ruinedCount / p.simulations,
    max_drawdown_median: percentile(maxDrawdowns, 50),
    max_drawdown_p75: percentile(maxDrawdowns, 75),
    max_drawdown_p90: percentile(maxDrawdowns, 90),
    max_drawdown_worst: maxDrawdowns[maxDrawdowns.length - 1] ?? 0,
    max_losing_streak_median: percentile(maxStreaks, 50),
    max_losing_streak_p75: percentile(maxStreaks, 75),
    max_losing_streak_p90: percentile(maxStreaks, 90),
    max_losing_streak_worst: maxStreaks[maxStreaks.length - 1] ?? 0,
    params: p,
    numTrades: n,
  }
}
