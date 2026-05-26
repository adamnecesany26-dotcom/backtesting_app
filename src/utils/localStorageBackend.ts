/**
 * Local storage backend for persisting trading app data.
 * Handles serialization/deserialization of User, Session, and Trade data.
 */

import type { User, Session, Trade } from '../types'
import type { LegacyDetails } from '../types/tradeForm'
import { isLegacyDetails, isTradeFormData, computeRMultiple } from '../types/tradeForm'

const STORAGE_KEY_USER = 'trading-app-user'
const STORAGE_KEY_SESSIONS = 'trading-app-sessions'
const STORAGE_KEY_CURRENT_SESSION_ID = 'trading-app-current-session-id'
const STORAGE_KEY_INITIAL_CAPITAL = 'trading-app-initial-capital'

/**
 * Serialize Date objects to ISO strings for JSON storage.
 * Invalid dates (e.g. from corrupted storage) are serialized as null to avoid RangeError.
 */
function serializeDates(obj: unknown): unknown {
  if (obj === null || obj === undefined) return obj
  if (obj instanceof Date) {
    const time = obj.getTime()
    if (Number.isNaN(time)) return null
    return obj.toISOString()
  }
  if (Array.isArray(obj)) return obj.map(serializeDates)
  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(obj)) {
      result[key] = serializeDates(value)
    }
    return result
  }
  return obj
}

/**
 * Deserialize ISO strings back to Date objects
 */
function deserializeDates(obj: unknown): unknown {
  if (obj === null || obj === undefined) return obj
  if (Array.isArray(obj)) return obj.map(deserializeDates)
  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(obj)) {
      if (
        (key === 'createdAt' ||
          key === 'updatedAt' ||
          key === 'startDate' ||
          key === 'endDate' ||
          key === 'entryTime' ||
          key === 'exitTime') &&
        typeof value === 'string'
      ) {
        const d = new Date(value)
        result[key] = Number.isNaN(d.getTime()) ? value : d
      } else {
        result[key] = deserializeDates(value)
      }
    }
    return result
  }
  return obj
}

/** Normalizuje trade: synchronizuje entryPrice/exitPrice mezi trade a details (stará data v localStorage je nemusí mít na obou místech). */
function normalizeTrade(t: Trade): Trade {
  const details = t.details
  let entry = typeof t.entryPrice === 'number' && t.entryPrice > 0 ? t.entryPrice : 0
  let exit = typeof t.exitPrice === 'number' ? t.exitPrice : 0

  if (details) {
    const de = (details as Record<string, unknown>).entryPrice
    const dx = (details as Record<string, unknown>).exitPrice
    if (entry === 0 && typeof de === 'number' && de > 0) entry = de
    if (entry === 0 && typeof de === 'string') {
      const n = Number(de)
      if (n > 0) entry = n
    }
    if (isLegacyDetails(details as LegacyDetails)) {
      if (typeof dx === 'number') exit = dx
      if (typeof dx === 'string') {
        const n = Number(dx)
        if (!Number.isNaN(n)) exit = n
      }
    }
  }

  const out: Trade = { ...t, entryPrice: entry || t.entryPrice, exitPrice: exit !== 0 ? exit : t.exitPrice }
  if (details && isLegacyDetails(details as LegacyDetails) && ((details as LegacyDetails).entryPrice === undefined || (details as LegacyDetails).exitPrice === undefined)) {
    out.details = {
      ...details,
      entryPrice: entry || ((details as LegacyDetails).entryPrice ?? 0),
      exitPrice: exit !== 0 ? exit : ((details as LegacyDetails).exitPrice ?? 0),
    } as LegacyDetails
  }
  // Legacy: dopočítej R-multiple pro starý form, pokud má entry/exit/SL
  const d = out.details as Record<string, unknown> | undefined
  if (d && isTradeFormData(d) && 'slPrice' in d) {
    const sl = Number(d.slPrice)
    const entryNum = out.entryPrice ?? Number(d.entryPrice)
    const exitNum = out.exitPrice ?? Number(d.exitPrice)
    const rMult = d.rMultiple
    const needR = sl && entryNum && exitNum && (rMult === '' || rMult === undefined || Number.isNaN(Number(rMult)))
    if (needR) {
      const computed = computeRMultiple(entryNum, exitNum, sl, out.side)
      if (computed != null) {
        out.details = { ...out.details, rMultiple: computed }
      }
    }
  }
  return out
}

/**
 * Save user data to localStorage
 */
export function saveUser(user: User | null): void {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(serializeDates(user)))
    } else {
      localStorage.removeItem(STORAGE_KEY_USER)
    }
  } catch (error) {
    console.error('Failed to save user to localStorage:', error)
  }
}

/**
 * Load user data from localStorage
 */
export function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return deserializeDates(parsed) as User
  } catch (error) {
    console.error('Failed to load user from localStorage:', error)
    return null
  }
}

/** Odhad velikosti payloadu v bytech (pro kontrolu před uložením). Vrátí null při chybě serializace. */
export function getSessionsPayloadSize(sessions: Session[]): number | null {
  try {
    const serialized = serializeDates(sessions)
    const json = JSON.stringify(serialized)
    return new TextEncoder().encode(json).length
  } catch {
    return null
  }
}

/** Maximální velikost payloadu v bytech. localStorage má typicky 5–10 MB na doménu; 4.8 MB nechává rezervu. */
export const STORAGE_SAFE_LIMIT_BYTES = 4.8 * 1024 * 1024

/**
 * Save sessions array to localStorage.
 * Při chybě (QuotaExceeded, serializace) zaloguje, vyvolá alert a vrátí false.
 * Vrátí true jen při úspěšném uložení.
 */
export function saveSessions(sessions: Session[]): boolean {
  try {
    const serialized = serializeDates(sessions)
    const json = JSON.stringify(serialized)
    const size = new TextEncoder().encode(json).length
    if (size > STORAGE_SAFE_LIMIT_BYTES) {
      console.error('Save sessions: payload too large', size, 'bytes')
      alert(
        'Data jsou příliš velká na uložení (' +
          Math.round(size / 1024) +
          ' KB). Odeberte některé obrázky z galerie u obchodů a zkuste znovu.'
      )
      return false
    }
    localStorage.setItem(STORAGE_KEY_SESSIONS, json)
    return true
  } catch (error) {
    const msg =
      error instanceof Error && error.name === 'QuotaExceededError'
        ? 'Úložiště je plné (příliš mnoho obchodů nebo velké obrázky v galerii). Odeberte obrázky a zkuste znovu.'
        : 'Uložení se nezdařilo: ' + (error instanceof Error ? error.message : String(error))
    console.error('Failed to save sessions to localStorage:', error)
    alert(msg)
    return false
  }
}

/**
 * Load sessions array from localStorage
 */
export function loadSessions(): Session[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SESSIONS)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    const sessions = deserializeDates(parsed) as Session[]
    return sessions.map((s) => {
      const raw = s as Session & { dayTrades?: Trade[]; swingTrades?: Trade[] }
      const legacyTrades =
        raw.trades?.length ? raw.trades : [...(raw.dayTrades || []), ...(raw.swingTrades || [])]
      const trades = (legacyTrades || []).map(normalizeTrade)
      const { dayTrades: _d, swingTrades: _s, ...rest } = raw
      return { ...rest, trades } as Session
    })
  } catch (error) {
    console.error('Failed to load sessions from localStorage:', error)
    return []
  }
}

/**
 * Save current session ID to localStorage
 */
export function saveCurrentSessionId(sessionId: string | null): void {
  try {
    if (sessionId) {
      localStorage.setItem(STORAGE_KEY_CURRENT_SESSION_ID, sessionId)
    } else {
      localStorage.removeItem(STORAGE_KEY_CURRENT_SESSION_ID)
    }
  } catch (error) {
    console.error('Failed to save current session ID to localStorage:', error)
  }
}

/**
 * Load current session ID from localStorage
 */
export function loadCurrentSessionId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY_CURRENT_SESSION_ID)
  } catch (error) {
    console.error('Failed to load current session ID from localStorage:', error)
    return null
  }
}

/**
 * Save initial capital to localStorage
 */
export function saveInitialCapital(capital: number): void {
  try {
    localStorage.setItem(STORAGE_KEY_INITIAL_CAPITAL, String(capital))
  } catch (error) {
    console.error('Failed to save initial capital to localStorage:', error)
  }
}

/**
 * Load initial capital from localStorage
 */
export function loadInitialCapital(defaultValue: number): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_INITIAL_CAPITAL)
    if (!raw) return defaultValue
    const parsed = Number(raw)
    return isNaN(parsed) ? defaultValue : parsed
  } catch (error) {
    console.error('Failed to load initial capital from localStorage:', error)
    return defaultValue
  }
}

/**
 * Clear all trading app data from localStorage
 */
export function clearAllData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_USER)
    localStorage.removeItem(STORAGE_KEY_SESSIONS)
    localStorage.removeItem(STORAGE_KEY_CURRENT_SESSION_ID)
    localStorage.removeItem(STORAGE_KEY_INITIAL_CAPITAL)
  } catch (error) {
    console.error('Failed to clear data from localStorage:', error)
  }
}
