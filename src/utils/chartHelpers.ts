/**
 * Aggregate time series for display: by day (if range <= 31 days) or by month (if longer).
 * dataPoints: sorted by date ascending, each { date: YYYY-MM-DD, value: number }
 * Returns aggregated points for the chart.
 */
export interface ChartDataPoint {
  date: string
  value: number
  value2?: number
}

export function aggregateTimeSeries(
  dataPoints: ChartDataPoint[],
  _options?: { value2Key?: string }
): ChartDataPoint[] {
  if (dataPoints.length === 0) return []
  const dates = dataPoints.map((p) => p.date)
  const min = new Date(dates[0])
  const max = new Date(dates[dates.length - 1])
  const rangeDays = (max.getTime() - min.getTime()) / (1000 * 60 * 60 * 24)

  const useMonthly = rangeDays > 31

  if (useMonthly) {
    const byMonth = new Map<string, { sum: number; count: number; sum2?: number }>()
    for (const p of dataPoints) {
      const monthKey = p.date.slice(0, 7)
      const cur = byMonth.get(monthKey) ?? { sum: 0, count: 0, sum2: 0 }
      cur.sum += p.value
      cur.count += 1
      if (p.value2 != null) cur.sum2! += p.value2
      byMonth.set(monthKey, cur)
    }
    return Array.from(byMonth.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, { sum, count, sum2 }]) => ({
        date: month,
        value: count > 0 ? sum / count : sum,
        ...(sum2 != null && { value2: count > 0 ? sum2 / count : sum2 }),
      }))
  }

  const byDay = new Map<string, { value: number; value2?: number }>()
  for (const p of dataPoints) {
    const dayKey = p.date
    const existing = byDay.get(dayKey)
    if (!existing) {
      byDay.set(dayKey, { value: p.value, value2: p.value2 })
    } else {
      byDay.set(dayKey, {
        value: p.value,
        value2: p.value2 != null && existing.value2 != null ? p.value2 + existing.value2 : p.value2 ?? existing.value2,
      })
    }
  }
  return Array.from(byDay.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, { value, value2 }]) => ({ date, value, ...(value2 != null && { value2 }) }))
}

/**
 * For cumulative series we want the last value per period (day or month), not average.
 */
export function aggregateCumulativeTimeSeries(
  dataPoints: ChartDataPoint[]
): ChartDataPoint[] {
  if (dataPoints.length === 0) return []
  const min = new Date(dataPoints[0].date)
  const max = new Date(dataPoints[dataPoints.length - 1].date)
  const rangeDays = (max.getTime() - min.getTime()) / (1000 * 60 * 60 * 24)
  const useMonthly = rangeDays > 31

  if (useMonthly) {
    const byMonth = new Map<string, number>()
    for (const p of dataPoints) {
      const monthKey = p.date.slice(0, 7)
      byMonth.set(monthKey, p.value)
    }
    return Array.from(byMonth.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, value]) => ({ date, value }))
  }

  const byDay = new Map<string, number>()
  for (const p of dataPoints) {
    byDay.set(p.date, p.value)
  }
  return Array.from(byDay.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, value }))
}

/** Like above but keeps value2 (for dual series e.g. avg win / avg loss). */
export function aggregateCumulativeDual(
  dataPoints: (ChartDataPoint & { value2?: number })[]
): ChartDataPoint[] {
  if (dataPoints.length === 0) return []
  const min = new Date(dataPoints[0].date)
  const max = new Date(dataPoints[dataPoints.length - 1].date)
  const rangeDays = (max.getTime() - min.getTime()) / (1000 * 60 * 60 * 24)
  const useMonthly = rangeDays > 31

  if (useMonthly) {
    const byMonth = new Map<string, { value: number; value2?: number }>()
    for (const p of dataPoints) {
      const monthKey = p.date.length >= 7 ? p.date.slice(0, 7) : p.date
      byMonth.set(monthKey, { value: p.value, value2: p.value2 })
    }
    return Array.from(byMonth.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, v]) => ({ date, value: v.value, ...(v.value2 != null && { value2: v.value2 }) }))
  }

  const byDay = new Map<string, { value: number; value2?: number }>()
  for (const p of dataPoints) {
    byDay.set(p.date, { value: p.value, value2: p.value2 })
  }
  return Array.from(byDay.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({ date, value: v.value, ...(v.value2 != null && { value2: v.value2 }) }))
}
