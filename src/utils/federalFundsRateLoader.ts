/**
 * Load and parse Federal Funds Rate data from priceData/RedFolderNews/Federal_funds_rates.txt
 * Format: CSV with header observation_date,FEDFUNDS
 */

export interface FederalFundsRateRow {
  date: Date
  rate: number
}

let cached: FederalFundsRateRow[] | null = null

function parseDate(s: string): Date | null {
  const trimmed = s.trim()
  if (!trimmed) return null
  const d = new Date(trimmed)
  return Number.isNaN(d.getTime()) ? null : d
}

export async function loadFederalFundsRateData(): Promise<FederalFundsRateRow[]> {
  if (cached) return cached

  const glob = import.meta.glob<string>('../priceData/RedFolderNews/*.txt', {
    query: '?raw',
    import: 'default',
  })
  const key = Object.keys(glob).find((k) => k.includes('Federal_funds_rates'))
  if (!key) return []

  const load = glob[key]
  const raw = await load()
  const lines = raw.split(/\r?\n/).filter((line) => line.trim())

  const rows: FederalFundsRateRow[] = []
  // Přeskoč hlavičku (první řádek)
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]
    const parts = line.split(',')
    if (parts.length < 2) continue
    const [dateStr, rateStr] = parts
    const date = parseDate(dateStr)
    if (!date) continue
    const rate = parseFloat(rateStr.trim())
    if (Number.isNaN(rate)) continue
    rows.push({ date, rate })
  }

  rows.sort((a, b) => a.date.getTime() - b.date.getTime())
  cached = rows
  return rows
}
