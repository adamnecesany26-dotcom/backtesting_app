export const NEWS_TYPES = ['CPI', 'PPI', 'FOMC'] as const
export type NewsType = (typeof NEWS_TYPES)[number]

export interface RedFolderNewsRow {
  id: string
  /** Type from stored options (defaults: CPI, PPI, FOMC; user can add more) */
  type: string
  forecast: number | ''
  actual: number | ''
  previous: number | ''
  /** Derived from data - not edited */
  bullishBearish?: string
}

export interface EarningsRow {
  id: string
  ticker: string
  forecast: number | ''
  actual: number | ''
  /** surprise% = ((actual - forecast) / forecast) * 100 */
  surprisePercent?: number
}

export const MARKET_SENTIMENT_OPTIONS = ['Bullish', 'Neutral', 'Bearish'] as const
export const MMM_OPTIONS = ['Bullish', 'Neutral', 'Bearish'] as const
export const CANDLE_OPTIONS = [
  'Strong bullish',
  'Bullish',
  'Neutral',
  'Bearish',
  'Strong bearish',
] as const
export const TREND_OPTIONS = ['Up', 'Consolidating', 'Down'] as const
export const HTF_SMT_OPTIONS = ['Bullish', 'Bearish', 'None'] as const

export const SL_STRATEGY_OPTIONS = ['Static SL', 'BE SL', 'Trailing SL'] as const

export interface TakeProfitRow {
  id: string
  index: number
  targetOption: string
  contracts: number
  targetInPoints: number | ''
  realizedPoints: number | ''
}

export type Position = 'long' | 'short'

export interface TradeFormData {
  // 1. Basic info
  date: string
  entryTime: string
  exitTime: string
  position: Position
  ticker: string
  entryPrice: number
  exitPrice: number
  valuePerPoint: number
  totalContracts: number

  // 2. Fundamentals
  redFolderNews: RedFolderNewsRow[]
  earnings: EarningsRow[]

  // 3. Technicals
  marketSentiment: string
  mmm: string
  candle1W: string
  trend1D: string
  trend4h: string
  trend1h: string
  trend15m: string
  htfSmt: string

  // 4. Strategy (selects with add option)
  setupStrategy: string
  setupConfirmation: string
  entryStrategy: string
  extraConfluences: string

  // 5. SL/TP
  stopLossPoints: number | ''
  stopLossFinalPoints: number | ''
  slStrategy: string
  takeProfits: TakeProfitRow[]

  // 6. Additional
  notes: string
  rating: number
  feelings: string
  screenshots: string[]
  /** Max account equity during this trade (for Prop Firm trailing stop) */
  maxEquity?: number
}

export const defaultTradeFormData: TradeFormData = {
  date: new Date().toISOString().slice(0, 10),
  entryTime: '09:30',
  exitTime: '10:00',
  position: 'long',
  ticker: 'MNQ',
  entryPrice: 0,
  exitPrice: 0,
  valuePerPoint: 2,
  totalContracts: 1,
  redFolderNews: [],
  earnings: [],
  marketSentiment: '',
  mmm: '',
  candle1W: '',
  trend1D: '',
  trend4h: '',
  trend1h: '',
  trend15m: '',
  htfSmt: '',
  setupStrategy: '',
  setupConfirmation: '',
  entryStrategy: '',
  extraConfluences: '',
  stopLossPoints: '',
  stopLossFinalPoints: '',
  slStrategy: 'Static SL',
  takeProfits: [] as TakeProfitRow[],
  notes: '',
  rating: 0,
  feelings: '',
  screenshots: [],
  maxEquity: undefined,
}

function generateId(): string {
  return crypto.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function createEmptyRedFolderNewsRow(
  firstNewsType: string = 'CPI'
): RedFolderNewsRow {
  return {
    id: generateId(),
    type: firstNewsType,
    forecast: '',
    actual: '',
    previous: '',
  }
}

export function createEmptyEarningsRow(): EarningsRow {
  return {
    id: generateId(),
    ticker: '',
    forecast: '',
    actual: '',
  }
}

export function createEmptyTakeProfitRow(index: number): TakeProfitRow {
  return {
    id: generateId(),
    index,
    targetOption: '',
    contracts: 1,
    targetInPoints: '',
    realizedPoints: '',
  }
}

/** Normalize time to "HH:mm" string (handles both string and Date from localStorage). */
function toTimeString(v: string | Date): string {
  if (typeof v === 'string') return v
  const d = v instanceof Date ? v : new Date(String(v))
  if (Number.isNaN(d.getTime())) return '00:00'
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function computeDuration(entryTime: string | Date, exitTime: string | Date): string {
  const entry = toTimeString(entryTime)
  const exit = toTimeString(exitTime)
  const [eh, em] = entry.split(':').map(Number)
  const [xh, xm] = exit.split(':').map(Number)
  let minutes = (xh * 60 + xm) - (eh * 60 + em)
  if (minutes < 0) minutes += 24 * 60
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h}h ${m}m`
}

export function getDayOfWeek(dateStr: string): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const d = new Date(dateStr)
  return days[d.getDay()]
}

export function computeRiskUsd(
  stopLossPoints: number,
  totalContracts: number,
  valuePerPoint: number
): number {
  return stopLossPoints * totalContracts * valuePerPoint
}

const CAPITAL = 50000

export function computeRiskPercent(riskUsd: number): number {
  return (riskUsd / CAPITAL) * 100
}

export function computeSurprisePercent(forecast: number, actual: number): number {
  if (forecast === 0) return 0
  return ((actual - forecast) / forecast) * 100
}

export function computePlFromTakeProfits(
  rows: TakeProfitRow[],
  valuePerPoint: number
): number {
  return rows.reduce(
    (sum, r) =>
      sum +
      (Number(r.realizedPoints) || 0) * (r.contracts || 0) * valuePerPoint,
    0
  )
}

export function getDefaultTradeFormData(): TradeFormData {
  return {
    ...defaultTradeFormData,
    takeProfits: [createEmptyTakeProfitRow(1)],
  }
}
