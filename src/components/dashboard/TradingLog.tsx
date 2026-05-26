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
  useTheme,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  IconButton,
} from '@mui/material'
import { Delete as DeleteIcon, Edit as EditIcon, Add as AddIcon } from '@mui/icons-material'
import { useSession } from '../../context/SessionContext'
import { getDuration, getRRR, formatTradeDate, formatR } from '../../utils/tradeHelpers'
import type { Trade } from '../../types'
import { AddTradeModal } from '../add-trade-modal/AddTradeModal'

const MAX_VISIBLE_TRADES = 50

export function TradingLog() {
  const theme = useTheme()
  const { currentSession, clearAllTrades, deleteTrade } = useSession()
  const rawTrades = currentSession?.trades ?? []
  const trades = useMemo(
    () =>
      [...rawTrades].sort(
        (a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime()
      ),
    [rawTrades]
  )

  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [deleteOneTrade, setDeleteOneTrade] = useState<Trade | null>(null)
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null)
  const [addModalOpen, setAddModalOpen] = useState(false)

  const handleDeleteOneTrade = () => {
    if (currentSession && deleteOneTrade) {
      deleteTrade(currentSession.id, deleteOneTrade.id)
      setDeleteOneTrade(null)
    }
  }

  const handleClearAllTrades = () => {
    if (currentSession) {
      clearAllTrades(currentSession.id)
      setConfirmDialogOpen(false)
    }
  }

  const visibleTrades = useMemo(() => trades.slice(0, MAX_VISIBLE_TRADES), [trades])
  const isDark = theme.palette.mode === 'dark'
  const headerBg = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.95)'

  const modalOpen = addModalOpen || Boolean(editingTrade)
  const handleCloseModal = () => {
    setAddModalOpen(false)
    setEditingTrade(null)
  }

  return (
    <Paper
      variant="outlined"
      sx={{
        mt: 2,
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
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={() => setAddModalOpen(true)}
            disabled={!currentSession}
          >
            Přidat obchod
          </Button>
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
      </Box>
      <TableContainer sx={{ maxHeight: 440 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Date</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Position</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>R</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }}>Duration</TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }} align="center">
                Upravit
              </TableCell>
              <TableCell sx={{ fontWeight: 600, backgroundColor: headerBg }} align="center">
                Smazat
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visibleTrades.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">Žádné obchody. Klikněte na „Přidat obchod“.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              visibleTrades.map((t) => {
                const r = getRRR(t)
                return (
                  <TableRow key={t.id} hover>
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
                    <TableCell>{formatR(r)}</TableCell>
                    <TableCell>{getDuration(t)}</TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        color="primary"
                        aria-label="Upravit obchod"
                        onClick={() => setEditingTrade(t)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        color="error"
                        aria-label="Smazat obchod"
                        onClick={() => setDeleteOneTrade(t)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {trades.length > MAX_VISIBLE_TRADES && (
        <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1 }}>
          Zobrazeno posledních {MAX_VISIBLE_TRADES} z {trades.length} obchodů. Celou historii najdete v Journalu.
        </Typography>
      )}

      <Dialog
        open={Boolean(deleteOneTrade)}
        onClose={() => setDeleteOneTrade(null)}
        aria-labelledby="delete-one-trade-dialog-title"
        aria-describedby="delete-one-trade-dialog-description"
      >
        <DialogTitle id="delete-one-trade-dialog-title">
          Smazat tento obchod?
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-one-trade-dialog-description">
            {deleteOneTrade && (
              <>
                Opravdu chcete smazat obchod {deleteOneTrade.symbol}{' '}
                {deleteOneTrade.side === 'long' ? 'Long' : 'Short'} ze dne{' '}
                {formatTradeDate(deleteOneTrade)}? Tato akce je nevratná.
              </>
            )}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOneTrade(null)} color="inherit">
            Zrušit
          </Button>
          <Button onClick={handleDeleteOneTrade} color="error" variant="contained">
            Smazat obchod
          </Button>
        </DialogActions>
      </Dialog>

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

      <AddTradeModal
        open={modalOpen}
        onClose={handleCloseModal}
        editTrade={editingTrade}
      />
    </Paper>
  )
}
