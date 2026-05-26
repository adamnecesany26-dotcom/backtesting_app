/**
 * Load MES (Micro S&P 500 Futures) daily OHLC data from priceData/MES-Historical-data/
 * Format: CSV with header "Date","Price","Open","High","Low","Vol.","Change %"
 * Date format: MM/DD/YYYY
 * Price is the close price
 */

import type { DayBar } from './priceDataLoader'

let mesDataModule: (() => Promise<string>) | null = null

function getMESDataLoader(): () => Promise<string> {
  if (mesDataModule) return mesDataModule
  const glob = import.meta.glob<string>('../priceData/MES-Historical-data/*.csv', {
    query: '?raw',
    import: 'default',
  })
  const keys = Object.keys(glob)
  if (keys.length === 0) {
    throw new Error('No MES data files found')
  }
  // Use the first CSV file found
  mesDataModule = glob[keys[0]!]!
  return mesDataModule
}

/** Parse CSV line: "02/12/2026","6,869.25","6,982.00","6,992.50","6,863.00","1.15M","-1.31%" */
function parseMESLine(line: string): DayBar | null {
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
  
  // Parse OHLC values (remove commas from numbers)
  const parseNum = (s: string) => parseFloat(s.replace(/,/g, ''))
  const close = parseNum(priceStr!)
  const open = parseNum(openStr!)
  const high = parseNum(highStr!)
  const low = parseNum(lowStr!)
  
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
 * Load all daily bars for the given date range from MES CSV file.
 */
export async function loadMESBarsForDateRange(
  startDate: Date,
  endDate: Date
): Promise<DayBar[]> {
  if (startDate > endDate) return []

  const startUTC = new Date(Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()))
  const endUTC = new Date(Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59))
  const startTimeSec = Math.floor(startUTC.getTime() / 1000)
  const endTimeSec = Math.floor(endUTC.getTime() / 1000)

  const raw = await getMESDataLoader()()
  const lines = raw.split(/\r?\n/)
  const all: DayBar[] = []

  // Skip header line (first line)
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]
    if (!line?.trim()) continue
    
    const bar = parseMESLine(line)
    if (bar && bar.time >= startTimeSec && bar.time <= endTimeSec) {
      all.push(bar)
    }
  }

  // Sort by time (ascending)
  all.sort((a, b) => a.time - b.time)
  return all
}
