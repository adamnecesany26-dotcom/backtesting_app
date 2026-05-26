/**
 * Load 10Y Treasury Yield data from priceData/10Y-treasury-yield/DGS10.csv
 * Format: CSV with header "observation_date,DGS10"
 * Date format: YYYY-MM-DD
 * Some days may be missing (weekends, holidays) - we'll forward fill missing values
 */

import type { DayBar } from './priceDataLoader'

let treasury10YModule: (() => Promise<string>) | null = null

function getTreasury10YLoader(): () => Promise<string> {
  if (treasury10YModule) return treasury10YModule
  const glob = import.meta.glob<string>('../priceData/10Y-treasury-yield/*.csv', {
    query: '?raw',
    import: 'default',
  })
  const keys = Object.keys(glob)
  if (keys.length === 0) {
    throw new Error('No 10Y Treasury Yield data files found')
  }
  treasury10YModule = glob[keys[0]!]!
  return treasury10YModule
}

/**
 * Load all daily bars for the given date range from DGS10.csv.
 * Missing days (weekends, holidays) are forward-filled with the last known value.
 */
export async function loadTreasury10YBarsForDateRange(
  startDate: Date,
  endDate: Date
): Promise<DayBar[]> {
  if (startDate > endDate) return []

  const startUTC = new Date(Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()))
  const endUTC = new Date(Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59))
  const startTimeSec = Math.floor(startUTC.getTime() / 1000)
  const endTimeSec = Math.floor(endUTC.getTime() / 1000)

  const raw = await getTreasury10YLoader()()
  const lines = raw.split(/\r?\n/)
  const all: DayBar[] = []
  let lastValue: number | null = null

  // Skip header line (first line)
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]
    if (!line?.trim()) continue

    const parts = line.split(',')
    if (parts.length < 2) continue

    const [dateStr, valueStr] = parts
    if (!dateStr) continue

    // Parse date YYYY-MM-DD
    const dateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!dateMatch) continue

    const [, yearStr, monthStr, dayStr] = dateMatch
    const y = parseInt(yearStr!, 10)
    const m = parseInt(monthStr!, 10) - 1 // 0-11
    const d = parseInt(dayStr!, 10)

    if (Number.isNaN(y + m + d)) continue

    const timeSec = Math.floor(Date.UTC(y, m, d) / 1000)

    // Parse value - if empty, use last known value (forward fill)
    let value: number | null = null
    const trimmedValue = valueStr?.trim()
    if (trimmedValue && trimmedValue !== '') {
      value = parseFloat(trimmedValue)
      if (!Number.isNaN(value)) {
        lastValue = value
      }
    } else if (lastValue !== null) {
      // Forward fill: use last known value
      value = lastValue
    } else {
      // No value yet, skip this day
      continue
    }

    // Only include dates within the requested range
    if (timeSec >= startTimeSec && timeSec <= endTimeSec) {
      all.push({
        time: timeSec,
        open: value,
        high: value,
        low: value,
        close: value,
      })
    }
  }

  // Sort by time (ascending)
  all.sort((a, b) => a.time - b.time)
  return all
}
