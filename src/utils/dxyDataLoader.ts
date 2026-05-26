/**
 * Load DXY (US Dollar Index) weekly OHLC data from priceData/DXY-Historical-data/
 * Format: CSV with header "Date","Price","Open","High","Low","Vol.","Change %"
 * Date format: MM/DD/YYYY
 * Price is the close price
 */

import type { DayBar } from './priceDataLoader'

let dxyDataModule: (() => Promise<string>) | null = null

function getDXYDataLoader(): () => Promise<string> {
  if (dxyDataModule) return dxyDataModule
  const glob = import.meta.glob<string>('../priceData/DXY-Historical-data/*.csv', {
    query: '?raw',
    import: 'default',
  })
  const keys = Object.keys(glob)
  if (keys.length === 0) {
    throw new Error('No DXY data files found')
  }
  // Use the first CSV file found
  dxyDataModule = glob[keys[0]!]!
  return dxyDataModule
}

/** Parse CSV line: "02/12/2026","96.96","96.91","97.07","96.75","","0.13%" */
function parseDXYLine(line: string): DayBar | null {
  // Remove quotes and split by comma
  const parts = line
    .split(',')
    .map((p) => p.trim().replace(/^"|"$/g, ''))
  
  if (parts.length < 6) return null
  
  const [dateStr, priceStr, openStr, highStr, lowStr] = parts
  
  // Parse date MM/DD/YYYY
  const dateMatch = dateStr?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!dateMatch) return null
  
  const [, monthStr, dayStr, yearStr] = dateMatch
  const m = parseInt(monthStr!, 10) - 1 // 0-11
  const d = parseInt(dayStr!, 10)
  const y = parseInt(yearStr!, 10)
  
  if (Number.isNaN(m + d + y)) return null
  
  // Parse OHLC values
  const close = parseFloat(priceStr!)
  const open = parseFloat(openStr!)
  const high = parseFloat(highStr!)
  const low = parseFloat(lowStr!)
  
  if (Number.isNaN(close + open + high + low)) return null
  
  // Create UTC timestamp (start of day)
  const timeSec = Math.floor(Date.UTC(y, m, d) / 1000)
  
  return {
    time: timeSec,
    open,
    high,
    low,
    close,
  }
}

/**
 * Load all weekly bars for the given date range from DXY CSV file.
 */
export async function loadDXYBarsForDateRange(
  startDate: Date,
  endDate: Date
): Promise<DayBar[]> {
  if (startDate > endDate) return []

  const startUTC = new Date(Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()))
  const endUTC = new Date(Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59))
  const startTimeSec = Math.floor(startUTC.getTime() / 1000)
  const endTimeSec = Math.floor(endUTC.getTime() / 1000)

  const raw = await getDXYDataLoader()()
  const lines = raw.split(/\r?\n/)
  const all: DayBar[] = []

  // Skip header line (first line)
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]
    if (!line?.trim()) continue
    
    const bar = parseDXYLine(line)
    if (bar && bar.time >= startTimeSec && bar.time <= endTimeSec) {
      all.push(bar)
    }
  }

  // Sort by time (ascending)
  all.sort((a, b) => a.time - b.time)
  return all
}
