/**
 * Load and parse Red Folder News data from priceData/RedFolderNews/
 * Supports multiple data types: CPI, PPI, PCE, Employment, ISM, JOLTS, Unemployment
 * Columns: Datum, Actual, Forecast, Previous (tab-separated)
 * Values can be percentages (2.7%), thousands (22K), millions (6.54M), or plain numbers
 */

export type RedFolderNewsType =
  | 'CPI y/y'
  | 'CPI core m/m'
  | 'Core PPI m/m'
  | 'Core PCE price index'
  | 'Average hourly earnings'
  | 'ADP non-farm employment'
  | 'ISM manufacturing PMI'
  | 'ISM services PMI'
  | 'JOLTS job openings'
  | 'Non-farm employment'
  | 'Unemployment claims'
  | 'Federal funds rate'

export interface CPIRow {
  date: Date
  actual: number
  forecast: number
  previous: number
  type: RedFolderNewsType
}

const cache: Record<string, CPIRow[]> = {}

function parseValue(s: string): number {
  const trimmed = String(s).trim().toUpperCase()
  if (!trimmed) return 0
  
  // Podporuj hodnoty s K (tisíce), M (miliony) nebo % (procenta)
  let numStr = trimmed.replace('%', '').replace(',', '.')
  let multiplier = 1
  
  if (numStr.endsWith('K')) {
    numStr = numStr.slice(0, -1)
    multiplier = 1000
  } else if (numStr.endsWith('M')) {
    numStr = numStr.slice(0, -1)
    multiplier = 1000000
  }
  
  const n = parseFloat(numStr)
  return Number.isNaN(n) ? 0 : n * multiplier
}

function parseDate(s: string): Date | null {
  const trimmed = s.trim()
  if (!trimmed) return null
  const d = new Date(trimmed)
  return Number.isNaN(d.getTime()) ? null : d
}

async function loadCPIFile(filename: string, type: RedFolderNewsType): Promise<CPIRow[]> {
  if (cache[filename]) return cache[filename]

  const glob = import.meta.glob<string>('../priceData/RedFolderNews/*.txt', {
    query: '?raw',
    import: 'default',
  })
  const key = Object.keys(glob).find((k) => k.includes(filename.replace('.txt', '')))
  if (!key) return []

  const load = glob[key]
  const raw = await load()
  const lines = raw.split(/\r?\n/).filter((line) => line.trim())

  const rows: CPIRow[] = []
  for (const line of lines) {
    const parts = line.split('\t')
    if (parts.length < 3) continue // Minimálně datum, actual, forecast
    const [dateStr, actualStr, forecastStr, previousStr] = parts
    const date = parseDate(dateStr)
    if (!date) continue
    const actual = parseValue(actualStr)
    const forecast = parseValue(forecastStr || '') // Forecast může být prázdný
    const previous = parseValue(previousStr || '')
    rows.push({ date, actual, forecast, previous, type })
  }

  rows.sort((a, b) => a.date.getTime() - b.date.getTime())
  cache[filename] = rows
  return rows
}

async function loadFederalFundsRateFile(): Promise<CPIRow[]> {
  const glob = import.meta.glob<string>('../priceData/RedFolderNews/*.txt', {
    query: '?raw',
    import: 'default',
  })
  const key = Object.keys(glob).find((k) => k.includes('Federal_funds_rates'))
  if (!key) return []

  const load = glob[key]
  const raw = await load()
  const lines = raw.split(/\r?\n/).filter((line) => line.trim())

  const rows: CPIRow[] = []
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
    // Federal funds rate nemá forecast/previous, použijeme actual jako všechny hodnoty
    rows.push({ date, actual: rate, forecast: rate, previous: rate, type: 'Federal funds rate' })
  }

  rows.sort((a, b) => a.date.getTime() - b.date.getTime())
  return rows
}

export async function loadCPIData(): Promise<CPIRow[]> {
  const [
    yoy,
    core,
    ppi,
    pce,
    hourlyEarnings,
    adp,
    ismManufacturing,
    ismServices,
    jolts,
    nonFarm,
    unemployment,
    fedFunds,
  ] = await Promise.all([
    loadCPIFile('CPI_y-y.txt', 'CPI y/y'),
    loadCPIFile('CPI_core_m-m.txt', 'CPI core m/m'),
    loadCPIFile('Core_PPI_m-m.txt', 'Core PPI m/m'),
    loadCPIFile('Core_PCE_price_index_m-m.txt', 'Core PCE price index'),
    loadCPIFile('Average_hourly_earnings_m-m.txt', 'Average hourly earnings'),
    loadCPIFile('ADP_non_farm_employment_change.txt', 'ADP non-farm employment'),
    loadCPIFile('ISM_manufacturing_PMI.txt', 'ISM manufacturing PMI'),
    loadCPIFile('ISM_services_PMI.txt', 'ISM services PMI'),
    loadCPIFile('JOLTS_job_openings.txt', 'JOLTS job openings'),
    loadCPIFile('Non_farm_employment_change.txt', 'Non-farm employment'),
    loadCPIFile('Unemployment_claims.txt', 'Unemployment claims'),
    loadFederalFundsRateFile(),
  ])
  return [
    ...yoy,
    ...core,
    ...ppi,
    ...pce,
    ...hourlyEarnings,
    ...adp,
    ...ismManufacturing,
    ...ismServices,
    ...jolts,
    ...nonFarm,
    ...unemployment,
    ...fedFunds,
  ].sort((a, b) => a.date.getTime() - b.date.getTime())
}
