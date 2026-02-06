/**
 * Load MNQ minute OHLC data for a specific day from NinjaTrader-style export files.
 * Format: YYYYMMDD HHMMSS;open;high;low;close;volume (semicolon-separated).
 * Files are named by contract: MNQMAR24, MNQJUN24, MNQSEP24, MNQDEC24 (SEB used for Sep in some files).
 */

export interface DayBar {
  time: number // UTCTimestamp (seconds since epoch)
  open: number
  high: number
  low: number
  close: number
  volume?: number
}

const CONTRACT_MONTHS = ['MAR', 'JUN', 'SEP', 'DEC'] as const

/** Get the contract filename (e.g. MNQMAR24) for a given date. */
export function getFileNameForDate(date: Date): string {
  const year = date.getFullYear()
  const month = date.getMonth() // 0-11
  const idx = Math.floor(month / 3)
  const contract = CONTRACT_MONTHS[idx]
  const yy = String(year).slice(-2)
  return `MNQ${contract}${yy}`
}

/** September files use SEB in this repo (MNQSEB21..25), only MNQSEP20 exists. */
function getPossibleFileNames(date: Date): string[] {
  const base = getFileNameForDate(date)
  if (base.includes('SEP')) {
    const yy = base.slice(-2)
    return [`MNQSEB${yy}`, `MNQSEP${yy}`]
  }
  return [base]
}

/** Parse one line: "20240102 093500;17029.75;17030;17029.5;17029.75;16" */
function parseLine(line: string): DayBar | null {
  const parts = line.trim().split(';')
  if (parts.length < 5) return null
  const [dateTime, openS, highS, lowS, closeS] = parts
  const [datePart, timePart] = dateTime.split(' ')
  if (!datePart || !timePart || datePart.length !== 8 || timePart.length !== 6) return null
  const y = parseInt(datePart.slice(0, 4), 10)
  const m = parseInt(datePart.slice(4, 6), 10) - 1
  const d = parseInt(datePart.slice(6, 8), 10)
  const hr = parseInt(timePart.slice(0, 2), 10)
  const min = parseInt(timePart.slice(2, 4), 10)
  const sec = parseInt(timePart.slice(4, 6), 10)
  if (Number.isNaN(y + m + d + hr + min + sec)) return null
  // Treat file time as UTC so chart scale is consistent
  const timeSec = Math.floor(Date.UTC(y, m, d, hr, min, sec) / 1000)
  const open = parseFloat(openS)
  const high = parseFloat(highS)
  const low = parseFloat(lowS)
  const close = parseFloat(closeS)
  if (Number.isNaN(open + high + low + close)) return null
  return { time: timeSec, open, high, low, close }
}

/** Get date string YYYYMMDD for filtering. */
function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}${m}${d}`
}

// Lazy map of glob: only load when first needed
let globModules: Record<string, () => Promise<string>> | null = null

function getGlob(): Record<string, () => Promise<string>> {
  if (globModules) return globModules
  // Vite: glob relative to this file (src/utils/)
  globModules = import.meta.glob<string>('../priceData/MNQ-Historical-data/*.txt', {
    query: '?raw',
    import: 'default',
  }) as Record<string, () => Promise<string>>
  return globModules
}

/**
 * Load all minute bars for the given date and symbol.
 * Only MNQ is supported; data is loaded from src/priceData/MNQ-Historical-data.
 */
export async function loadBarsForDay(date: Date, symbol: string): Promise<DayBar[]> {
  if (symbol !== 'MNQ') return []

  const dateKey = toDateKey(date)
  const possibleNames = getPossibleFileNames(date)
  const glob = getGlob()

  for (const fileName of possibleNames) {
    const key = Object.keys(glob).find((k) => k.endsWith(`${fileName}.txt`))
    if (!key) continue
    try {
      const load = glob[key]
      const raw = await load()
      const lines = raw.split(/\r?\n/)
      const bars: DayBar[] = []
      for (const line of lines) {
        if (!line.trim() || !line.startsWith(dateKey)) continue
        const bar = parseLine(line)
        if (bar) bars.push(bar)
      }
      bars.sort((a, b) => a.time - b.time)
      return bars
    } catch {
      continue
    }
  }
  return []
}

/**
 * Load minute bars for tradeDate and N days before (into the past).
 * tradeDate is inclusive; daysBack = 0 means only tradeDate.
 */
export async function loadBarsForDayRange(
  tradeDate: Date,
  daysBack: number,
  symbol: string
): Promise<DayBar[]> {
  if (symbol !== 'MNQ' || daysBack < 0) return []
  if (daysBack === 0) return loadBarsForDay(tradeDate, symbol)

  const all: DayBar[] = []
  for (let i = 0; i <= daysBack; i++) {
    const d = new Date(tradeDate)
    d.setDate(d.getDate() - daysBack + i)
    const dayBars = await loadBarsForDay(d, symbol)
    all.push(...dayBars)
  }
  all.sort((a, b) => a.time - b.time)
  return all
}

/**
 * Aggregate 1m bars into larger intervals (5, 15, 60 minutes).
 * Each output bar: open = first open, high = max high, low = min low, close = last close; time = bucket start (UTC).
 */
export function aggregateBars(bars: DayBar[], intervalMinutes: number): DayBar[] {
  if (intervalMinutes <= 1 || bars.length === 0) return bars
  const intervalSec = intervalMinutes * 60
  const map = new Map<number, { open: number; high: number; low: number; close: number }>()

  for (const b of bars) {
    const bucket = Math.floor(b.time / intervalSec) * intervalSec
    const existing = map.get(bucket)
    if (!existing) {
      map.set(bucket, { open: b.open, high: b.high, low: b.low, close: b.close })
    } else {
      existing.high = Math.max(existing.high, b.high)
      existing.low = Math.min(existing.low, b.low)
      existing.close = b.close
    }
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([time, ohlc]) => ({ time, ...ohlc }))
}
