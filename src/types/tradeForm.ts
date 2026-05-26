/**
 * Trade form data structure (Testing – normalized risk, results in R).
 * Position is derived: Supply = short, Demand = long.
 */

export type Position = 'long' | 'short'

// --- New form (single category, R-based) ---

export type HtfBiasOption = 'Up' | 'Down' | 'Range'
export type ZoneTfOption = '1D' | '4H' | '1H'
export type ZoneTypeOption = 'Supply' | 'Demand'
export type ZoneVariationOption = 'Continuation' | 'reversal' | 'flip'
export type BosOption = 'swing' | 'fractal'
export type ZoneStructureCurrTfOption =
  | 'Pullback'
  | 'Sweep'
  | 'DT'
  | "Hn'SH"
  | 'Consolidation BO'
  | 'Large range BO'
export type OrderflowOption = 'bullish' | 'bearish' | 'unclear'
export type HLRangeOption = 'H/L' | 'Lower' | 'Mid' | 'Upper'
export type RetracementSpeedOption = 'fast' | 'mediocre' | 'slow with swings'
export type ZoneOverlapsWithOption =
  | 'Major S/R'
  | 'intern S/R'
  | 'previous zone'
  | 'previous opposite zone'
  | 'large consolidation'
  | 'nothing'
  | 'unclear'
export type LiquidityOption = 'a lot' | 'some' | 'none'
export type BeAfterBOSOption = 'same' | 'BE'

export interface TradeFormData {
  tradeId: string
  entryDate: string
  ticker: string
  htfBias: HtfBiasOption
  zoneTf: ZoneTfOption
  zoneType: ZoneTypeOption
  zoneVariation: ZoneVariationOption
  priceWellPricedMostRecSwing: boolean
  bos: BosOption
  maeR: number | ''
  mfeR: number | ''
  zoneStructureCurrTf: ZoneStructureCurrTfOption
  orderflowBeforeEntry: OrderflowOption
  whatPricedAchievedBeforeReturningR: number | ''
  howOldZoneIsInBars: number | ''
  whereZoneInSwingRange: HLRangeOption
  whereZoneInTrendRange: HLRangeOption
  howManyZonesNearby: number | ''
  retracementSpeed: RetracementSpeedOption
  trapZone: boolean
  zoneOverlapsWith: ZoneOverlapsWithOption
  isThereLiquidity: LiquidityOption
  zoneOverlapsWithHtfZone: ZoneTfOption[]
  beAfterFirstBOSCHOCH: BeAfterBOSOption
  maxPossibleReturnR: number | ''
  realizedR: number | ''
}

// Option arrays for selects
export const HTF_BIAS_OPTIONS: HtfBiasOption[] = ['Up', 'Down', 'Range']
export const ZONE_TF_OPTIONS: ZoneTfOption[] = ['1D', '4H', '1H']
export const ZONE_TYPE_OPTIONS: ZoneTypeOption[] = ['Supply', 'Demand']
export const ZONE_VARIATION_OPTIONS: ZoneVariationOption[] = ['Continuation', 'reversal', 'flip']
export const BOS_OPTIONS: BosOption[] = ['swing', 'fractal']
export const ZONE_STRUCTURE_CTF_OPTIONS: ZoneStructureCurrTfOption[] = [
  'Pullback',
  'Sweep',
  'DT',
  "Hn'SH",
  'Consolidation BO',
  'Large range BO',
]
export const ORDERFLOW_OPTIONS: OrderflowOption[] = ['bullish', 'bearish', 'unclear']
export const HL_RANGE_OPTIONS: HLRangeOption[] = ['H/L', 'Lower', 'Mid', 'Upper']
export const RETRACEMENT_SPEED_OPTIONS: RetracementSpeedOption[] = ['fast', 'mediocre', 'slow with swings']
export const ZONE_OVERLAPS_WITH_OPTIONS: ZoneOverlapsWithOption[] = [
  'Major S/R',
  'intern S/R',
  'previous zone',
  'previous opposite zone',
  'large consolidation',
  'nothing',
  'unclear',
]
export const LIQUIDITY_OPTIONS: LiquidityOption[] = ['a lot', 'some', 'none']
export const BE_AFTER_BOS_OPTIONS: BeAfterBOSOption[] = ['same', 'BE']

/** Legacy / options manager */
export const YES_NO_OPTIONS = ['yes', 'no'] as const

function generateId(): string {
  return crypto.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function getDayOfWeek(dateStr: string): string {
  const days = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota']
  const d = new Date(dateStr + 'T12:00:00')
  return days[d.getDay()]
}

export function getSessionOfZone(timeStr: string): string {
  if (!timeStr) return ''
  const [hours, minutes] = timeStr.split(':').map(Number)
  const totalMinutes = (hours ?? 0) * 60 + (minutes ?? 0)
  if (totalMinutes >= 0 && totalMinutes < 480) return 'Asia'
  if (totalMinutes >= 480 && totalMinutes < 900) return 'London'
  if (totalMinutes >= 900 && totalMinutes < 1080) return 'New York'
  return 'NY afternoon'
}

export function computeDuration(entryTime: string, exitTime: string): string {
  const toM = (t: string) => {
    const [h, m] = (t || '00:00').slice(0, 5).split(':').map(Number)
    return (h ?? 0) * 60 + (m ?? 0)
  }
  let minutes = toM(exitTime) - toM(entryTime)
  if (minutes < 0) minutes += 24 * 60
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

/** Position from zone type: Supply = short, Demand = long */
export function positionFromZoneType(zoneType: ZoneTypeOption): Position {
  return zoneType === 'Supply' ? 'short' : 'long'
}

export const defaultTradeFormData: TradeFormData = {
  tradeId: '',
  entryDate: new Date().toISOString().slice(0, 10),
  ticker: 'MNQ',
  htfBias: 'Up',
  zoneTf: '4H',
  zoneType: 'Demand',
  zoneVariation: 'Continuation',
  priceWellPricedMostRecSwing: false,
  bos: 'swing',
  maeR: '',
  mfeR: '',
  zoneStructureCurrTf: 'Pullback',
  orderflowBeforeEntry: 'unclear',
  whatPricedAchievedBeforeReturningR: '',
  howOldZoneIsInBars: '',
  whereZoneInSwingRange: 'H/L',
  whereZoneInTrendRange: 'H/L',
  howManyZonesNearby: '',
  retracementSpeed: 'fast',
  trapZone: false,
  zoneOverlapsWith: 'nothing',
  isThereLiquidity: 'some',
  zoneOverlapsWithHtfZone: [],
  beAfterFirstBOSCHOCH: 'same',
  maxPossibleReturnR: '',
  realizedR: '',
}

export function getDefaultTradeFormData(lastTradeDate?: string): TradeFormData {
  const date = lastTradeDate || new Date().toISOString().slice(0, 10)
  return {
    ...defaultTradeFormData,
    tradeId: generateId(),
    entryDate: date,
  }
}

/** Normalize legacy/old details to new TradeFormData for editing */
function normalizeDetailsToNewForm(d: Record<string, unknown>): TradeFormData {
  const def = getDefaultTradeFormData()
  const entryDate = String(d.entryDate ?? d.date ?? def.entryDate)
  const zoneTypeRaw = String(d.zoneType ?? '')
  const zoneType: ZoneTypeOption = zoneTypeRaw === 'supply' || zoneTypeRaw === 'Supply' ? 'Supply' : zoneTypeRaw === 'demand' || zoneTypeRaw === 'Demand' ? 'Demand' : def.zoneType
  return {
    ...def,
    tradeId: String(d.tradeId || def.tradeId),
    entryDate,
    ticker: String(d.ticker ?? def.ticker),
    htfBias: (d.htfBias as HtfBiasOption) ?? (d.bias1D as HtfBiasOption) ?? def.htfBias,
    zoneTf: (d.zoneTf as ZoneTfOption) ?? def.zoneTf,
    zoneType,
    zoneVariation: (d.zoneVariation as ZoneVariationOption) ?? def.zoneVariation,
    priceWellPricedMostRecSwing: Boolean(d.priceWellPricedMostRecSwing),
    bos: (d.bos as BosOption) ?? def.bos,
    maeR: d.maeR !== undefined && d.maeR !== null && d.maeR !== '' ? Number(d.maeR) : '',
    mfeR: d.mfeR !== undefined && d.mfeR !== null && d.mfeR !== '' ? Number(d.mfeR) : '',
    zoneStructureCurrTf: (d.zoneStructureCurrTf as ZoneStructureCurrTfOption) ?? def.zoneStructureCurrTf,
    orderflowBeforeEntry: (d.orderflowBeforeEntry as OrderflowOption) ?? def.orderflowBeforeEntry,
    whatPricedAchievedBeforeReturningR: d.whatPricedAchievedBeforeReturningR !== undefined && d.whatPricedAchievedBeforeReturningR !== null && d.whatPricedAchievedBeforeReturningR !== '' ? Number(d.whatPricedAchievedBeforeReturningR) : '',
    howOldZoneIsInBars: d.howOldZoneIsInBars !== undefined && d.howOldZoneIsInBars !== null && d.howOldZoneIsInBars !== '' ? Number(d.howOldZoneIsInBars) : '',
    whereZoneInSwingRange: (d.whereZoneInSwingRange as HLRangeOption) ?? def.whereZoneInSwingRange,
    whereZoneInTrendRange: (d.whereZoneInTrendRange as HLRangeOption) ?? def.whereZoneInTrendRange,
    howManyZonesNearby: d.howManyZonesNearby !== undefined && d.howManyZonesNearby !== null && d.howManyZonesNearby !== '' ? Number(d.howManyZonesNearby) : '',
    retracementSpeed: (d.retracementSpeed as RetracementSpeedOption) ?? def.retracementSpeed,
    trapZone: Boolean(d.trapZone),
    zoneOverlapsWith: (d.zoneOverlapsWith as ZoneOverlapsWithOption) ?? def.zoneOverlapsWith,
    isThereLiquidity: (d.isThereLiquidity as LiquidityOption) ?? def.isThereLiquidity,
    zoneOverlapsWithHtfZone: Array.isArray(d.zoneOverlapsWithHtfZone) ? (d.zoneOverlapsWithHtfZone as ZoneTfOption[]) : def.zoneOverlapsWithHtfZone,
    beAfterFirstBOSCHOCH: (d.beAfterFirstBOSCHOCH as BeAfterBOSOption) ?? def.beAfterFirstBOSCHOCH,
    maxPossibleReturnR: d.maxPossibleReturnR !== undefined && d.maxPossibleReturnR !== null && d.maxPossibleReturnR !== '' ? Number(d.maxPossibleReturnR) : '',
    realizedR: d.realizedR !== undefined && d.realizedR !== null && d.realizedR !== '' ? Number(d.realizedR) : (d.rMultiple !== undefined && d.rMultiple !== null && d.rMultiple !== '' ? Number(d.rMultiple) : ''),
  }
}

/** Build TradeFormData from Trade (for edit modal) */
export function tradeToFormData(trade: {
  id: string
  entryTime: Date | string
  exitTime: Date | string
  symbol: string
  details?: unknown
}): TradeFormData {
  const d = trade.details as Record<string, unknown> | undefined
  const entryD = trade.entryTime instanceof Date ? trade.entryTime : new Date(trade.entryTime)
  const entryDateStr = entryD.toISOString().slice(0, 10)

  if (d && 'realizedR' in d) {
    const base = normalizeDetailsToNewForm(d as Record<string, unknown>)
    return {
      ...base,
      tradeId: trade.id,
      entryDate: entryDateStr,
      ticker: trade.symbol || base.ticker,
    }
  }

  const def = getDefaultTradeFormData(entryDateStr)
  def.tradeId = trade.id
  def.ticker = trade.symbol || def.ticker
  if (d && (d.entryDate !== undefined || d.zoneType !== undefined || d.htfBias !== undefined)) {
    return normalizeDetailsToNewForm({ ...d, tradeId: trade.id, entryDate: entryDateStr, ticker: trade.symbol })
  }
  return def
}

// --- Legacy / old details (for reading stored data) ---

export interface LegacyDetails {
  ticker?: string
  valuePerPoint?: number
  totalContracts?: number
  stopLossPoints?: number | ''
  takeProfits?: Array<{ targetOption?: string; contracts?: number; targetInPoints?: number | ''; realizedPoints?: number | '' }>
  entryPrice?: number
  exitPrice?: number
  entryTime?: string
  exitTime?: string
  date?: string
  [key: string]: unknown
}

export interface OldFormDetails {
  tradeId?: string
  valuePerTick?: number
  contracts?: number
  stopLossInPoints?: number | ''
  takeProfits?: Array<{ id?: string; index?: number; target?: string; contracts?: number; targetPoints?: number | ''; realizedPoints?: number | '' }>
  entryPrice?: number
  exitPrice?: number
  date?: string
  entryTime?: string
  exitTime?: string
  [key: string]: unknown
}

export function isLegacyDetails(d: TradeFormData | LegacyDetails | OldFormDetails | undefined): d is LegacyDetails {
  if (!d) return false
  return 'valuePerPoint' in d && !('valuePerTick' in d)
}

export function isTradeFormData(d: TradeFormData | LegacyDetails | OldFormDetails | undefined): d is TradeFormData {
  if (!d) return false
  return 'realizedR' in d || ('htfBias' in d && 'zoneTf' in d && 'zoneType' in d)
}

/** New form (R-based, single category) vs legacy new form (exitDate, bias1D, etc.) */
export function isNewTradeFormData(d: TradeFormData | LegacyDetails | OldFormDetails | undefined): d is TradeFormData {
  return isTradeFormData(d) && d != null && 'realizedR' in d && 'zoneTf' in d
}

export function isOldFormDetails(d: TradeFormData | LegacyDetails | OldFormDetails | undefined): d is OldFormDetails {
  if (!d) return false
  if (isTradeFormData(d)) return false
  return Array.isArray((d as OldFormDetails).takeProfits) && (d as OldFormDetails).takeProfits!.length > 0
}

/** Realized R: for new form use realizedR; for legacy/old compute from takeProfits or rMultiple */
export function getRealizedRFromDetails(
  d: TradeFormData | LegacyDetails | OldFormDetails | undefined,
  _pnl: number
): number {
  if (!d) return 0
  if (isTradeFormData(d)) {
    const r = Number(d.realizedR)
    return Number.isFinite(r) ? r : 0
  }
  if (isOldFormDetails(d) && (d as OldFormDetails).rMultiple !== undefined) {
    const r = Number((d as OldFormDetails).rMultiple)
    return Number.isFinite(r) ? r : 0
  }
  return 0
}

/** For legacy: stop loss points; new form has no SL price, return 0 */
export function getStopLossPoints(d: TradeFormData | LegacyDetails | OldFormDetails | undefined): number {
  if (!d) return 0
  if (isLegacyDetails(d)) return Number(d.stopLossPoints) || 0
  if (isOldFormDetails(d)) return Number(d.stopLossInPoints) || 0
  return 0
}

export function getContracts(d: TradeFormData | LegacyDetails | OldFormDetails | undefined): number {
  if (!d) return 0
  if (isLegacyDetails(d)) return Number(d.totalContracts) || 0
  return 1
}

// Unused by new form but kept for legacy
export function getTakeProfitRows(
  _d: TradeFormData | LegacyDetails | OldFormDetails | undefined
): Array<{ realizedPoints: number; contracts: number }> {
  return []
}

export function getPnLFromDetails(_d: TradeFormData | LegacyDetails | OldFormDetails | undefined): number {
  return 0
}

export function getIdealRFromDetails(_d: TradeFormData | LegacyDetails | OldFormDetails | undefined): number {
  return 0
}

export function getValuePerPoint(d: TradeFormData | LegacyDetails | OldFormDetails | undefined): number {
  if (!d) return 0
  if (isLegacyDetails(d)) return Number(d.valuePerPoint) || 0
  return 0
}

// Tick/price helpers – kept for any remaining usage
export const MNQ_TICK_SIZE = 0.25
export const TICK_SIZE_BY_TICKER: Record<string, number> = { MNQ: 0.25, NQ: 0.25, MES: 0.25, ES: 0.25 }
export function getTickSizeForTicker(ticker: string): number {
  const t = (ticker || '').trim().toUpperCase()
  return TICK_SIZE_BY_TICKER[t] ?? 0.25
}

export function computeRMultiple(
  _entryPrice: number,
  _exitPrice: number,
  _slPrice: number,
  _position: Position
): number | null {
  return null
}
