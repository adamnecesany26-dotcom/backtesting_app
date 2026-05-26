/**
 * Load GC (Gold) daily OHLC data from priceData/GC-Historical-data/GoldData.txt
 * Format: 4 lines per day —
 *   Line 1: date (e.g. "Feb. 10, 2026")
 *   Line 2: open, high, low, close (tab-separated, numbers may have commas)
 *   Line 3: change (e.g. "0.29%")
 *   Line 4: volume (0)
 */

import type { DayBar } from './priceDataLoader'

const MONTH_ABBREV: Record<string, number> = {
  'Jan.': 0, 'Feb.': 1, 'Mar.': 2, 'Apr.': 3, 'May.': 4, 'Jun.': 5,
  'Jul.': 6, 'Aug.': 7, 'Sep.': 8, 'Oct.': 9, 'Nov.': 10, 'Dec.': 11,
}

/** Parse date line "Feb. 10, 2026" -> { year, month0, day } or null */
function parseDateLine(line: string): { y: number; m: number; d: number } | null {
  const trimmed = line.trim()
  const match = trimmed.match(/^(Jan\.|Feb\.|Mar\.|Apr\.|May\.|Jun\.|Jul\.|Aug\.|Sep\.|Oct\.|Nov\.|Dec\.)\s+(\d{1,2}),\s+(\d{4})$/)
  if (!match) return null
  const [, monthStr, dayStr, yearStr] = match
  const m = MONTH_ABBREV[monthStr!]
  if (m === undefined) return null
  const d = parseInt(dayStr!, 10)
  const y = parseInt(yearStr!, 10)
  if (Number.isNaN(d) || Number.isNaN(y)) return null
  return { y, m, d }
}

/** Parse OHLC line "5,041.67	5,059.84	5,020.99	5,046.15" (tab-sep, commas in numbers) */
function parseOHLCLine(line: string): { open: number; high: number; low: number; close: number } | null {
  const parts = line.trim().split(/\t/)
  if (parts.length < 4) return null
  const parseNum = (s: string) => parseFloat(s.replace(/,/g, ''))
  const open = parseNum(parts[0]!)
  const high = parseNum(parts[1]!)
  const low = parseNum(parts[2]!)
  const close = parseNum(parts[3]!)
  if (Number.isNaN(open + high + low + close)) return null
  return { open, high, low, close }
}

let goldDataModule: (() => Promise<string>) | null = null

function getGoldDataLoader(): () => Promise<string> {
  if (goldDataModule) return goldDataModule
  const glob = import.meta.glob<string>('../priceData/GC-Historical-data/*.txt', {
    query: '?raw',
    import: 'default',
  })
  const key = Object.keys(glob).find((k) => k.includes('GoldData'))
  if (!key) throw new Error('GoldData.txt not found')
  goldDataModule = glob[key]!
  return goldDataModule
}

/**
 * Load all daily bars for the given date range from GoldData.txt.
 */
export async function loadGCBarsForDateRange(
  startDate: Date,
  endDate: Date
): Promise<DayBar[]> {
  if (startDate > endDate) return []

  const startUTC = new Date(Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()))
  const endUTC = new Date(Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59))
  const startTimeSec = Math.floor(startUTC.getTime() / 1000)
  const endTimeSec = Math.floor(endUTC.getTime() / 1000)

  const raw = await getGoldDataLoader()()
  const lines = raw.split(/\r?\n/)
  const all: DayBar[] = []

  for (let i = 0; i < lines.length; i++) {
    const dateInfo = parseDateLine(lines[i]!)
    if (!dateInfo) continue
    const ohlcLine = lines[i + 1]
    if (!ohlcLine) continue
    const ohlc = parseOHLCLine(ohlcLine)
    if (!ohlc) continue

    const timeSec = Math.floor(Date.UTC(dateInfo.y, dateInfo.m, dateInfo.d) / 1000)
    if (timeSec >= startTimeSec && timeSec <= endTimeSec) {
      all.push({
        time: timeSec,
        open: ohlc.open,
        high: ohlc.high,
        low: ohlc.low,
        close: ohlc.close,
      })
    }
    i += 3 // skip change line and volume line (we already advanced by 1 for date)
  }

  all.sort((a, b) => a.time - b.time)
  return all
}
