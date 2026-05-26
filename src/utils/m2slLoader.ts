/**
 * Load M2SL (Money Supply M2) monthly data from priceData/US-money-supply/M2SL.csv
 * Format: CSV with header "observation_date,M2SL"
 * Date format: YYYY-MM-DD (first day of each month)
 * Values are in billions of dollars
 * Since data is monthly, we'll forward fill for all days in each month
 */

import type { DayBar } from './priceDataLoader'

let m2slModule: (() => Promise<string>) | null = null

function getM2SLLoader(): () => Promise<string> {
  if (m2slModule) return m2slModule
  const glob = import.meta.glob<string>('../priceData/US-money-supply/*.csv', {
    query: '?raw',
    import: 'default',
  })
  const keys = Object.keys(glob)
  if (keys.length === 0) {
    throw new Error('No M2SL data files found')
  }
  m2slModule = glob[keys[0]!]!
  return m2slModule
}

/**
 * Load all daily bars for the given date range from M2SL.csv.
 * Since data is monthly (first day of month), we forward fill for all days in each month.
 */
export async function loadM2SLBarsForDateRange(
  startDate: Date,
  endDate: Date
): Promise<DayBar[]> {
  if (startDate > endDate) return []

  const startUTC = new Date(Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()))
  const endUTC = new Date(Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59))
  const startTimeSec = Math.floor(startUTC.getTime() / 1000)
  const endTimeSec = Math.floor(endUTC.getTime() / 1000)

  const raw = await getM2SLLoader()()
  const lines = raw.split(/\r?\n/)
  const monthlyData: Array<{ timeSec: number; value: number }> = []

  // Parse monthly data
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

    const value = parseFloat(valueStr?.trim() || '')
    if (Number.isNaN(value)) continue

    const timeSec = Math.floor(Date.UTC(y, m, d) / 1000)
    monthlyData.push({ timeSec, value })
  }

  // Sort by time
  monthlyData.sort((a, b) => a.timeSec - b.timeSec)

  // Forward fill to create daily data
  const all: DayBar[] = []
  let currentMonthValue: number | null = null

  // Iterate through each day in the date range
  const currentDate = new Date(startUTC)
  while (currentDate <= endUTC) {
    const timeSec = Math.floor(currentDate.getTime() / 1000)

    // Check if we have a new monthly value for this date (first day of month)
    const monthlyEntry = monthlyData.find((entry) => {
      const entryDate = new Date(entry.timeSec * 1000)
      return (
        entryDate.getFullYear() === currentDate.getFullYear() &&
        entryDate.getMonth() === currentDate.getMonth() &&
        entryDate.getDate() === currentDate.getDate()
      )
    })

    if (monthlyEntry) {
      currentMonthValue = monthlyEntry.value
    }

    // If we have a value (either new or forward-filled), add it
    if (currentMonthValue !== null && timeSec >= startTimeSec && timeSec <= endTimeSec) {
      all.push({
        time: timeSec,
        open: currentMonthValue,
        high: currentMonthValue,
        low: currentMonthValue,
        close: currentMonthValue,
      })
    }

    // Move to next day
    currentDate.setDate(currentDate.getDate() + 1)
  }

  return all
}
