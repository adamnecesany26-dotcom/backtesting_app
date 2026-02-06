import type { TradeFormData } from './tradeForm'

/**
 * Trade - Represents a single trading transaction
 * details: full form data for statistics and display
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
  /** Full form data for statistics */
  details?: TradeFormData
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
