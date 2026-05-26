import { useMemo, useState } from 'react'
import { Box, Typography, Paper, Grid } from '@mui/material'
import { useSession } from '../../context/SessionContext'
import { JournalTradeCard } from './JournalTradeCard'
import { JournalTradeDrawer } from './JournalTradeDrawer'
import { getTradeDate } from '../../utils/tradeHelpers'
import type { Trade } from '../../types'

const SIDEBAR_WIDTH = 280

export function JournalView() {
  const { currentSession } = useSession()
  const rawTrades = currentSession?.trades ?? []

  const trades = useMemo(
    () =>
      [...rawTrades].sort(
        (a, b) => getTradeDate(b).getTime() - getTradeDate(a).getTime()
      ),
    [rawTrades]
  )

  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const handleCardClick = (trade: Trade) => {
    setSelectedTrade(trade)
    setDrawerOpen(true)
  }

  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
      {/* Left sidebar – empty (no filters) */}
      <Paper
        variant="outlined"
        sx={{
          width: { xs: '100%', md: SIDEBAR_WIDTH },
          flexShrink: 0,
          borderRadius: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          borderLeft: '4px solid',
          borderLeftColor: 'primary.main',
          backgroundColor: 'background.paper',
          overflow: 'hidden',
          alignSelf: 'flex-start',
          boxShadow: (theme) =>
            theme.palette.mode === 'dark'
              ? '0 4px 20px rgba(0,0,0,0.2)'
              : '0 2px 12px rgba(0,0,0,0.06)',
        }}
      >
        <Box sx={{ p: 2, minHeight: 120 }} />
      </Paper>

      {/* Main content – gallery of trades */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Zobrazeno {trades.length} obchodů
        </Typography>

        {trades.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
            Žádné obchody.
          </Typography>
        ) : (
          <Grid container spacing={2}>
            {trades.map((trade) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={trade.id}>
                <JournalTradeCard
                  trade={trade}
                  onClick={() => handleCardClick(trade)}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      <JournalTradeDrawer
        trade={selectedTrade}
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false)
          setSelectedTrade(null)
        }}
      />
    </Box>
  )
}
