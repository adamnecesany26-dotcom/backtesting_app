import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Session, Trade, User } from '../types'
import { isTradeFormData } from '../types/tradeForm'
import {
  saveUser,
  loadUser,
  saveSessions,
  loadSessions,
  saveCurrentSessionId,
  loadCurrentSessionId,
  saveInitialCapital,
  loadInitialCapital,
  getSessionsPayloadSize,
  STORAGE_SAFE_LIMIT_BYTES,
} from '../utils/localStorageBackend'

const DEFAULT_CAPITAL = 50000

interface SessionContextType {
  user: User | null
  currentSession: Session | null
  sessions: Session[]
  initialCapital: number
  setInitialCapital: (value: number) => void
  setCurrentSession: (sessionId: string | null) => void
  setUser: (user: User | null) => void
  setSessions: (sessions: Session[]) => boolean
  addSession: (session: Session) => void
  updateSession: (sessionId: string, updates: Partial<Session>) => void
  deleteSession: (sessionId: string) => void
  addTrade: (sessionId: string, trade: Trade) => void
  updateTrade: (sessionId: string, tradeId: string, updates: Partial<Trade>) => void
  deleteTrade: (sessionId: string, tradeId: string) => void
  clearAllTrades: (sessionId: string) => void
}

const SessionContext = createContext<SessionContextType | undefined>(undefined)

export const useSession = () => {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider')
  }
  return context
}

interface SessionProviderProps {
  children: ReactNode
}

export const SessionProvider = ({ children }: SessionProviderProps) => {
  // Load initial state from localStorage
  const [user, setUserState] = useState<User | null>(() => loadUser())
  const [sessions, setSessionsState] = useState<Session[]>(() => loadSessions())
  const [currentSessionId, setCurrentSessionIdState] = useState<string | null>(() =>
    loadCurrentSessionId()
  )
  const [initialCapital, setInitialCapitalState] = useState<number>(() =>
    loadInitialCapital(DEFAULT_CAPITAL)
  )

  const currentSession = sessions.find((s) => s.id === currentSessionId) || null

  // Persist user to localStorage whenever it changes
  useEffect(() => {
    saveUser(user)
  }, [user])

  // Persist sessions to localStorage whenever they change
  useEffect(() => {
    saveSessions(sessions)
  }, [sessions])

  // Persist current session ID to localStorage whenever it changes
  useEffect(() => {
    saveCurrentSessionId(currentSessionId)
  }, [currentSessionId])

  // Persist initial capital to localStorage whenever it changes
  useEffect(() => {
    saveInitialCapital(initialCapital)
  }, [initialCapital])

  // Wrapper functions that update state and persist to localStorage
  const setUser = (newUser: User | null) => {
    setUserState(newUser)
    saveUser(newUser)
  }

  const setSessions = (newSessions: Session[]): boolean => {
    const ok = saveSessions(newSessions)
    if (ok) setSessionsState(newSessions)
    return ok
  }

  const setCurrentSession = (sessionId: string | null) => {
    setCurrentSessionIdState(sessionId)
    saveCurrentSessionId(sessionId)
  }

  const setInitialCapital = (capital: number) => {
    setInitialCapitalState(capital)
    saveInitialCapital(capital)
  }

  const addSession = (session: Session) => {
    const newSessions = [...sessions, session]
    if (setSessions(newSessions) && user) {
      const newUser = { ...user, sessions: [...user.sessions, session] }
      setUser(newUser)
    }
  }

  const updateSession = (sessionId: string, updates: Partial<Session>) => {
    const newSessions = sessions.map((s) => (s.id === sessionId ? { ...s, ...updates } : s))
    if (setSessions(newSessions) && user) {
      const newUser = {
        ...user,
        sessions: user.sessions.map((s) => (s.id === sessionId ? { ...s, ...updates } : s)),
      }
      setUser(newUser)
    }
  }

  const deleteSession = (sessionId: string) => {
    const newSessions = sessions.filter((s) => s.id !== sessionId)
    if (setSessions(newSessions)) {
      if (currentSessionId === sessionId) {
        const next = newSessions[0]?.id ?? null
        setCurrentSession(next)
      }
      if (user) {
        const newUser = {
          ...user,
          sessions: user.sessions.filter((s) => s.id !== sessionId),
        }
        setUser(newUser)
      }
    }
  }

  const addTrade = (sessionId: string, trade: Trade) => {
    const session = sessions.find((s) => s.id === sessionId)
    if (session) {
      const newTrades = [...session.trades, trade]
      const isWin = isTradeFormData(trade.details)
        ? (Number((trade.details as { realizedR?: number | '' }).realizedR) > 0)
        : (trade.pnl > 0)
      const isLoss = isTradeFormData(trade.details)
        ? (Number((trade.details as { realizedR?: number | '' }).realizedR) < 0)
        : (trade.pnl < 0)
      const updatedSession: Session = {
        ...session,
        trades: newTrades,
        totalTrades: newTrades.length,
        winningTrades: isWin ? session.winningTrades + 1 : session.winningTrades,
        losingTrades: isLoss ? session.losingTrades + 1 : session.losingTrades,
        totalPnl: session.totalPnl + trade.pnl,
        updatedAt: new Date(),
      }
      const newSessions = sessions.map((s) => (s.id === sessionId ? { ...s, ...updatedSession } : s))
      const payloadSize = getSessionsPayloadSize(newSessions)
      if (payloadSize !== null && payloadSize > STORAGE_SAFE_LIMIT_BYTES) {
        console.error('Payload too large:', payloadSize, 'bytes – trade not added')
        alert(
          'Přidání tohoto obchodu by přesáhlo limit úložiště (' +
            Math.round(payloadSize / 1024) +
            ' KB). Odeberte obrázky z galerie u obchodů a zkuste znovu.'
        )
        return
      }
      updateSession(sessionId, updatedSession)
    } else {
      console.error('Session not found:', sessionId)
    }
  }

  const updateTrade = (
    sessionId: string,
    tradeId: string,
    updates: Partial<Trade>
  ) => {
    const session = sessions.find((s) => s.id === sessionId)
    if (session) {
      const updatedTrades = session.trades.map((t) =>
        t.id === tradeId ? { ...t, ...updates } : t
      )
      const updatedSession: Session = {
        ...session,
        trades: updatedTrades,
        totalPnl: updatedTrades.reduce((sum, t) => sum + t.pnl, 0),
        updatedAt: new Date(),
      }
      updateSession(sessionId, updatedSession)
    }
  }

  const deleteTrade = (sessionId: string, tradeId: string) => {
    const session = sessions.find((s) => s.id === sessionId)
    if (!session) return
    const trade = session.trades.find((t) => t.id === tradeId)
    const updatedTrades = session.trades.filter((t) => t.id !== tradeId)
    const wasWin = trade && (isTradeFormData(trade.details) ? Number((trade.details as { realizedR?: number | '' }).realizedR) > 0 : trade.pnl > 0)
    const wasLoss = trade && (isTradeFormData(trade.details) ? Number((trade.details as { realizedR?: number | '' }).realizedR) < 0 : trade.pnl < 0)
    const updatedSession: Session = {
      ...session,
      trades: updatedTrades,
      totalTrades: updatedTrades.length,
      winningTrades: wasWin ? Math.max(0, session.winningTrades - 1) : session.winningTrades,
      losingTrades: wasLoss ? Math.max(0, session.losingTrades - 1) : session.losingTrades,
      totalPnl: session.totalPnl - (trade?.pnl ?? 0),
      updatedAt: new Date(),
    }
    updateSession(sessionId, updatedSession)
  }

  const clearAllTrades = (sessionId: string) => {
    const session = sessions.find((s) => s.id === sessionId)
    if (session) {
      const updatedSession: Session = {
        ...session,
        trades: [],
        totalTrades: 0,
        winningTrades: 0,
        losingTrades: 0,
        totalPnl: 0,
        totalPnlPercent: 0,
        updatedAt: new Date(),
      }
      updateSession(sessionId, updatedSession)
    }
  }

  return (
    <SessionContext.Provider
      value={{
        user,
        currentSession,
        sessions,
        initialCapital,
        setInitialCapital,
        setCurrentSession,
        setUser,
        setSessions,
        addSession,
        updateSession,
        deleteSession,
        addTrade,
        updateTrade,
        deleteTrade,
        clearAllTrades,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}
