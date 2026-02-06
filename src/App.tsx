import { useState, useMemo, useEffect } from 'react'
import { ThemeProvider, CssBaseline } from '@mui/material'
import { theme } from './theme/theme'
import { Layout } from './components/layout/Layout'
import { SessionProvider, useSession } from './context/SessionContext'
import { User, Session } from './types'
import { mockTradesSession1 } from './data/mockTrades'

const AppContent = () => {
  const { user, sessions, setUser, setSessions, setCurrentSession } = useSession()

  useEffect(() => {
    // Only initialize with mock data if no data exists in localStorage (first run)
    if (user || sessions.length > 0) {
      return // Data already loaded from localStorage
    }

    const totalPnlSession1 = mockTradesSession1.reduce((sum, t) => sum + t.pnl, 0)
    const winningTradesSession1 = mockTradesSession1.filter((t) => t.pnl > 0).length
    const losingTradesSession1 = mockTradesSession1.filter((t) => t.pnl < 0).length
    const CAPITAL = 50000
    const totalPnlPercentSession1 = (totalPnlSession1 / CAPITAL) * 100

    const mockSessions: Session[] = [
      {
        id: 'session-1',
        userId: 'user-1',
        name: 'Session #1',
        description: 'Backtesting session',
        startDate: new Date('2026-02-01'),
        endDate: new Date('2026-02-28'),
        trades: mockTradesSession1,
        totalTrades: mockTradesSession1.length,
        winningTrades: winningTradesSession1,
        losingTrades: losingTradesSession1,
        totalPnl: totalPnlSession1,
        totalPnlPercent: totalPnlPercentSession1,
        createdAt: new Date('2026-02-01'),
        updatedAt: new Date('2026-02-02'),
      },
    ]

    const mockUser: User = {
      id: 'user-1',
      name: 'Adam Nečesaný',
      sessions: mockSessions,
      createdAt: new Date('2026-02-01'),
    }

    setUser(mockUser)
    setSessions(mockSessions)
    setCurrentSession(mockSessions[0]?.id || null)
  }, [user, sessions, setUser, setSessions, setCurrentSession])

  return null
}

function App() {
  const [mode, setMode] = useState<'light' | 'dark'>('dark')

  const currentTheme = useMemo(() => theme(mode), [mode])

  const toggleTheme = () => {
    setMode((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  return (
    <ThemeProvider theme={currentTheme}>
      <CssBaseline />
      <SessionProvider>
        <AppContent />
        <Layout mode={mode} onToggleTheme={toggleTheme} />
      </SessionProvider>
    </ThemeProvider>
  )
}

export default App
