import { useMemo, useState } from 'react'
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  useTheme,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material'
import { Delete as DeleteIcon } from '@mui/icons-material'
import { useSession } from '../../context/SessionContext'
import { getDuration, getRRR, formatTradeDate } from '../../utils/tradeHelpers'
import type { Trade } from '../../types'

const ROWS_PER_PAGE = 10

function formatTime(t: Trade, field: 'entryTime' | 'exitTime'): string {
  const d = t[field]
  const date = typeof d === 'string' ? new Date(d) : d
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function TradingLog() {
  const theme = useTheme()
  const { currentSession, clearAllTrades } = useSession()
  const rawTrades = currentSession?.trades ?? []
  const trades = useMemo(
    () =>
      [...rawTrades].sort(
        (a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime()
      ),
    [rawTrades]
  )

  const [page, setPage] = useState(0)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)

  const handleClearAllTrades = () => {
    if (currentSession) {
      clearAllTrades(currentSession.id)
      setPage(0) // Reset to first page
      setConfirmDialogOpen(false)
    }
  }

  const formatUsd = (n: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(n)

  const paginatedTrades = useMemo(() => {
    const start = page * ROWS_PER_PAGE
    return trades.slice(start, start + ROWS_PER_PAGE)
  }, [trades, page])

  const isDark = theme.palette.mode === 'dark'
  const headerBg = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.95)'

  return (
    <Paper
      variant="outlined"
      sx={{
        mt: 3,
        borderRadius: 1.5,
        backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.8)',
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          p: 2,
          pb: 0,
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Trading log
        </Typography>
        {trades.length > 0 && (
          <Button
            variant="outlined"
            color="error"
            size="small"
            startIcon={<DeleteIcon />}
            onClick={() => setConfirmDialogOpen(true)}
            sx={{ minWidth: 'auto' }}
          >
            Vymazat všechny obchody
          </Button>
        )}
      </Box>
      <TableContainer sx={{ maxHeight: 440 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>#</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Date</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Position</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Ticker</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Entry</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Exit</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Duration</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Contracts</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>P/L</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>P/L %</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>RRR</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedTrades.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No trades</Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedTrades.map((t, i) => {
                const rrr = getRRR(t)
                const globalIndex = page * ROWS_PER_PAGE + i + 1
                return (
                  <TableRow key={t.id} hover>
                    <TableCell>{globalIndex}</TableCell>
                    <TableCell>{formatTradeDate(t)}</TableCell>
                    <TableCell>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color: t.side === 'long' ? 'success.main' : 'error.main',
                        }}
                      >
                        {t.side === 'long' ? 'Long' : 'Short'}
                      </Typography>
                    </TableCell>
                    <TableCell>{t.symbol}</TableCell>
                    <TableCell>{formatTime(t, 'entryTime')}</TableCell>
                    <TableCell>{formatTime(t, 'exitTime')}</TableCell>
                    <TableCell>{getDuration(t)}</TableCell>
                    <TableCell>{t.quantity}</TableCell>
                    <TableCell>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color: t.pnl >= 0 ? 'success.main' : 'error.main',
                        }}
                      >
                        {formatUsd(t.pnl)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant="body2"
                        sx={{
                          color: t.pnl >= 0 ? 'success.main' : 'error.main',
                        }}
                      >
                        {t.pnlPercent >= 0 ? '+' : ''}
                        {t.pnlPercent.toFixed(2)}%
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {rrr != null ? rrr.toFixed(2) : '—'}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {trades.length > ROWS_PER_PAGE && (
        <TablePagination
          component="div"
          count={trades.length}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={ROWS_PER_PAGE}
          rowsPerPageOptions={[ROWS_PER_PAGE]}
          labelDisplayedRows={({ from, to, count }) =>
            `${from}–${to} of ${count}`
          }
        />
      )}

      <Dialog
        open={confirmDialogOpen}
        onClose={() => setConfirmDialogOpen(false)}
        aria-labelledby="clear-trades-dialog-title"
        aria-describedby="clear-trades-dialog-description"
      >
        <DialogTitle id="clear-trades-dialog-title">
          Vymazat všechny obchody?
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="clear-trades-dialog-description">
            Opravdu chcete vymazat všechny obchody z této session? Tato akce je nevratná a
            vymaže všech {trades.length} obchodů.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialogOpen(false)} color="inherit">
            Zrušit
          </Button>
          <Button onClick={handleClearAllTrades} color="error" variant="contained">
            Vymazat všechny
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  )
}
