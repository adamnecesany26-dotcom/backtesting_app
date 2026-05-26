/**
 * Helpers for Edge Analytics: distribution stats (skewness, kurtosis), tail metrics, etc.
 * All in R-multiple.
 */

/** Sample skewness (adjusted). */
export function skewness(values: number[]): number | null {
  const n = values.length
  if (n < 3) return null
  const mean = values.reduce((s, x) => s + x, 0) / n
  const m2 = values.reduce((s, x) => s + (x - mean) ** 2, 0) / n
  const m3 = values.reduce((s, x) => s + (x - mean) ** 3, 0) / n
  if (m2 === 0) return null
  const g1 = m3 / Math.pow(m2, 1.5)
  const adj = Math.sqrt((n * (n - 1)) / (n - 2))
  return g1 * adj
}

/** Excess kurtosis (0 = normal). */
export function kurtosis(values: number[]): number | null {
  const n = values.length
  if (n < 4) return null
  const mean = values.reduce((s, x) => s + x, 0) / n
  const m2 = values.reduce((s, x) => s + (x - mean) ** 2, 0) / n
  const m4 = values.reduce((s, x) => s + (x - mean) ** 4, 0) / n
  if (m2 === 0) return null
  const g2 = m4 / (m2 * m2) - 3
  const adj = ((n + 1) * n * (n - 1)) / ((n - 2) * (n - 3))
  return g2 * adj
}

/** Rolling expectancy over sliding window. */
export function rollingExpectancy(
  rValues: number[],
  window: number
): { index: number; expectancy: number }[] {
  const out: { index: number; expectancy: number }[] = []
  for (let i = 0; i < rValues.length; i++) {
    const start = Math.max(0, i - window + 1)
    const slice = rValues.slice(start, i + 1)
    const wins = slice.filter((r) => r > 0)
    const losses = slice.filter((r) => r < 0)
    const n = slice.length
    const winRate = n > 0 ? wins.length / n : 0
    const avgWin = wins.length > 0 ? wins.reduce((s, r) => s + r, 0) / wins.length : 0
    const avgLoss = losses.length > 0 ? losses.reduce((s, r) => s + Math.abs(r), 0) / losses.length : 0
    const exp = winRate * avgWin - (1 - winRate) * avgLoss
    out.push({ index: i + 1, expectancy: exp })
  }
  return out
}

export const MIN_SAMPLE = 30
