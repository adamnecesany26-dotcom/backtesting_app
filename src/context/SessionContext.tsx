import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Session, Trade, User } from '../types'
import {
  saveUser,
  loadUser,
  saveSessions,
  loadSessions,
  saveCurrentSessionId,
  loadCurrentSessionId,
  saveInitialCapital,
  loadInitialCapital,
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
  setSessions: (sessions: Session[]) => void
  addSession: (session: Session) => void
  updateSession: (sessionId: string, updates: Partial<Session>) => void
  addTrade: (sessionId: string, trade: Trade) => void
  updateTrade: (sessionId: string, tradeId: string, updates: Partial<Trade>) => void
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

  const setSessions = (newSessions: Session[]) => {
    setSessionsState(newSessions)
    saveSessions(newSessions)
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
    setSessions(newSessions)
    if (user) {
      const newUser = { ...user, sessions: [...user.sessions, session] }
      setUser(newUser)
    }
  }

  const updateSession = (sessionId: string, updates: Partial<Session>) => {
    const newSessions = sessions.map((s) => (s.id === sessionId ? { ...s, ...updates } : s))
    setSessions(newSessions)
    if (user) {
      const newUser = {
        ...user,
        sessions: user.sessions.map((s) => (s.id === sessionId ? { ...s, ...updates } : s)),
      }
      setUser(newUser)
    }
  }

  const addTrade = (sessionId: string, trade: Trade) => {
    const session = sessions.find((s) => s.id === sessionId)
    if (session) {
      const updatedSession: Session = {
        ...session,
        trades: [...session.trades, trade],
        totalTrades: session.trades.length + 1,
        winningTrades: trade.pnl > 0 ? session.winningTrades + 1 : session.winningTrades,
        losingTrades: trade.pnl < 0 ? session.losingTrades + 1 : session.losingTrades,
        totalPnl: session.totalPnl + trade.pnl,
        updatedAt: new Date(),
      }
      updateSession(sessionId, updatedSession)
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
        addTrade,
        updateTrade,
        clearAllTrades,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}
