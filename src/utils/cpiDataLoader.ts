/**
 * Load and parse CPI data from priceData/RedFolderNews/CPI_y-y.txt
 * Columns: Datum, Actual, Forecast, Previous (tab-separated, values like "2.7%")
 */

export interface CPIRow {
  date: Date
  actual: number
  forecast: number
  previous: number
}

let cached: CPIRow[] | null = null

function parsePercent(s: string): number {
  const n = parseFloat(String(s).trim().replace('%', '').replace(',', '.'))
  return Number.isNaN(n) ? 0 : n
}

function parseDate(s: string): Date | null {
  const trimmed = s.trim()
  if (!trimmed) return null
  const d = new Date(trimmed)
  return Number.isNaN(d.getTime()) ? null : d
}

export async function loadCPIData(): Promise<CPIRow[]> {
  if (cached) return cached

  const glob = import.meta.glob<string>('../priceData/RedFolderNews/*.txt', {
    query: '?raw',
    import: 'default',
  })
  const key = Object.keys(glob).find((k) => k.includes('CPI'))
  if (!key) return []

  const load = glob[key]
  const raw = await load()
  const lines = raw.split(/\r?\n/).filter((line) => line.trim())

  const rows: CPIRow[] = []
  for (const line of lines) {
    const parts = line.split('\t')
    if (parts.length < 4) continue
    const [dateStr, actualStr, forecastStr, previousStr] = parts
    const date = parseDate(dateStr)
    if (!date) continue
    const actual = parsePercent(actualStr)
    const forecast = parsePercent(forecastStr)
    const previous = parsePercent(previousStr)
    rows.push({ date, actual, forecast, previous })
  }

  rows.sort((a, b) => a.date.getTime() - b.date.getTime())
  cached = rows
  return rows
}
