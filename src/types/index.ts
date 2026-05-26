import type { TradeFormData, LegacyDetails, OldFormDetails } from './tradeForm'

// --- Development tests (non-trade data) ---

export type DevTimeframe = '1D' | '4h' | '1h'
export type DevBias = 'up' | 'down' | 'range'
export type DevZoneType = 'supply' | 'demand'
export type DevZoneVariation = 'reversal' | 'continuation' | 'flip'
export type DevRetracement = 'fast' | 'mediocre' | 'slow'
export type DevPricedDipped = '0-25' | '25-50' | '50-75' | '75-100' | '100+'
export type DevZoneWidth = '1 bar' | 'Multiple bars' | 'Whole range'

export interface DevTest {
  id: string
  sessionId: string
  date: string // YYYY-MM-DD
  timeframe: DevTimeframe
  htfBias: DevBias
  zoneType: DevZoneType
  zoneVariation: DevZoneVariation
  /** @deprecated removed from form; kept for legacy data */
  zoneWidth?: DevZoneWidth
  maxPossibleR: number
  zoneSucceeded: boolean
  zoneFailed: boolean
  trapZone: boolean
  priceReachedSL: boolean
  zoneAlignedWithSR: boolean
  zoneAlignedWithPrevZone: boolean
  zoneAlignedWithPrevOppositeZone: boolean
  zoneBrokeSwingStructure: boolean
  zoneBrokeInternalStructure: boolean
  strongImbalance: boolean
  priceFarInPastNotRangeHL: boolean
  zoneHasLargeWickOverlayInBase: boolean
  inducement: boolean
  retracement: DevRetracement
  priceWellPricedHTF: boolean
  anotherZoneNearby: boolean
  baseLength: number
  zoneIsFresh: boolean
  pricedDipped: DevPricedDipped
  /** Derived: true if loser (max R <= 1 or Zone failed). */
  isLoser: boolean
  createdAt: Date
  updatedAt: Date
}

/**
 * Trade - Represents a single trading transaction
 * details: full form data (new or legacy) for statistics and display
 */
export interface Trade {
  id: string
  sessionId: string
  symbol: string
  entryPrice: number
  exitPrice: number
  quantity: number
  side: 'long' | 'short'
  entryTime: Date
  exitTime: Date
  pnl: number
  pnlPercent: number
  fees?: number
  notes?: string
  tags?: string[]
  /** Full form data (new or legacy shape) */
  details?: TradeFormData | LegacyDetails | OldFormDetails
}

/**
 * Session - Represents a backtesting session containing multiple trades
 */
export interface Session {
  id: string
  userId: string
  name: string
  description?: string
  startDate: Date
  endDate?: Date
  trades: Trade[]
  totalTrades: number
  winningTrades: number
  losingTrades: number
  totalPnl: number
  totalPnlPercent: number
  /** Non-trade development tests stored per session. */
  devTests?: DevTest[]
  createdAt: Date
  updatedAt: Date
}

/**
 * User - Represents the application user
 */
export interface User {
  id: string
  name: string
  email?: string
  sessions: Session[]
  createdAt: Date
}
