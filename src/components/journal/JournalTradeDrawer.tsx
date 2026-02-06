import {
  Drawer,
  IconButton,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Rating,
} from '@mui/material'
import { Close as CloseIcon } from '@mui/icons-material'
import type { Trade } from '../../types'
import { getDayOfWeek, computeDuration } from '../../types/tradeForm'
import { formatTradeDate } from '../../utils/tradeHelpers'
import { TradeDetailChart } from './TradeDetailChart'

/** Drawer takes almost full screen; chart left, info right */
const DRAWER_WIDTH = '94vw'
const CHART_PANEL_WIDTH = '62%'
const INFO_PANEL_WIDTH = '38%'

interface JournalTradeDrawerProps {
  trade: Trade | null
  open: boolean
  onClose: () => void
}

function formatUsd(n: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 2.5 }}>
      <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 600, mb: 1 }}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}

export function JournalTradeDrawer({ trade, open, onClose }: JournalTradeDrawerProps) {
  const d = trade?.details
  if (!trade) return null

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: DRAWER_WIDTH },
          maxWidth: { xs: '100%', sm: 1920 },
          minWidth: { sm: 800 },
          borderRadius: 0,
        },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'row', height: '100%', minHeight: 0 }}>
        {/* Left: Chart panel (TradingView-style) */}
        <Box
          sx={{
            flex: `0 0 ${CHART_PANEL_WIDTH}`,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            borderRight: 1,
            borderColor: 'divider',
          }}
        >
          <Box sx={{ p: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {trade.symbol} · {trade.side === 'long' ? 'Long' : 'Short'}
            </Typography>
            <IconButton onClick={onClose} size="small" sx={{ mr: 0.5 }}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Box sx={{ flex: 1, minHeight: 0, p: 1 }}>
            <TradeDetailChart trade={trade} height={600} />
          </Box>
        </Box>

        {/* Right: Info panel (30–40%) */}
        <Box
          sx={{
            flex: `0 0 ${INFO_PANEL_WIDTH}`,
            minWidth: 280,
            overflow: 'auto',
            p: 2,
            pb: 4,
          }}
        >
          <Typography variant="h6" sx={{ mb: 1 }}>
            {formatTradeDate(trade)}
          </Typography>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              color: trade.pnl >= 0 ? 'success.main' : 'error.main',
              mb: 2,
            }}
          >
            {formatUsd(trade.pnl)} ({trade.pnlPercent >= 0 ? '+' : ''}{trade.pnlPercent.toFixed(2)}%)
          </Typography>

          {!d && (
            <Typography color="text.secondary">No detailed data for this trade.</Typography>
          )}

          {d && (
          <>
            <Section title="1. Basic info">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>Date: {d.date}</span>
                <span>Day: {getDayOfWeek(d.date)}</span>
                <span>Entry: {d.entryTime} → Exit: {d.exitTime}</span>
                <span>Duration: {computeDuration(d.entryTime, d.exitTime)}</span>
                <span>Position: {d.position}</span>
                <span>Ticker: {d.ticker}</span>
                <span>Value per point: {d.valuePerPoint} USD</span>
                <span>Total contracts: {d.totalContracts}</span>
              </Typography>
            </Section>

            {d.redFolderNews.length > 0 && (
              <Section title="2. Red folder news">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Type</TableCell>
                      <TableCell>Forecast</TableCell>
                      <TableCell>Actual</TableCell>
                      <TableCell>Previous</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.redFolderNews.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.type}</TableCell>
                        <TableCell>{row.forecast}</TableCell>
                        <TableCell>{row.actual}</TableCell>
                        <TableCell>{row.previous}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Section>
            )}

            {d.earnings.length > 0 && (
              <Section title="2. Earnings">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Ticker</TableCell>
                      <TableCell>Forecast</TableCell>
                      <TableCell>Actual</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.earnings.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.ticker}</TableCell>
                        <TableCell>{row.forecast}</TableCell>
                        <TableCell>{row.actual}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Section>
            )}

            <Section title="3. Technicals">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                <span>Market sentiment: {d.marketSentiment || '—'}</span>
                <span>MMM: {d.mmm || '—'}</span>
                <span>1W candle: {d.candle1W || '—'}</span>
                <span>1D trend: {d.trend1D || '—'}</span>
                <span>4h trend: {d.trend4h || '—'}</span>
                <span>1h trend: {d.trend1h || '—'}</span>
                <span>15m trend: {d.trend15m || '—'}</span>
                <span>HTF SMT: {d.htfSmt || '—'}</span>
              </Typography>
            </Section>

            <Section title="4. Strategy">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                <span>Set up strategy: {d.setupStrategy || '—'}</span>
                <span>Set up confirmation: {d.setupConfirmation || '—'}</span>
                <span>Entry strategy: {d.entryStrategy || '—'}</span>
                <span>Extra confluences: {d.extraConfluences || '—'}</span>
              </Typography>
            </Section>

            <Section title="5. SL/TP">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>Stop loss (points): {d.stopLossPoints ?? '—'}</span>
                <span>Stop loss final (points): {d.stopLossFinalPoints ?? '—'}</span>
                <span>SL Strategy: {d.slStrategy || '—'}</span>
              </Typography>
              {d.takeProfits.length > 0 && (
                <Table size="small" sx={{ mt: 1 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>#</TableCell>
                      <TableCell>Target</TableCell>
                      <TableCell>Contracts</TableCell>
                      <TableCell>Target pts</TableCell>
                      <TableCell>Realized pts</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.takeProfits.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.index}</TableCell>
                        <TableCell>{row.targetOption || '—'}</TableCell>
                        <TableCell>{row.contracts}</TableCell>
                        <TableCell>{row.targetInPoints ?? '—'}</TableCell>
                        <TableCell>{row.realizedPoints ?? '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Section>

            <Section title="6. Additional">
              {d.notes && (
                <Typography variant="body2" sx={{ mb: 1, whiteSpace: 'pre-wrap' }}>
                  {d.notes}
                </Typography>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="body2">Rating:</Typography>
                <Rating value={d.rating} readOnly size="small" />
              </Box>
              {d.feelings && (
                <Typography variant="body2">Feelings: {d.feelings}</Typography>
              )}
            </Section>

            {d.screenshots && d.screenshots.length > 0 && (
              <Section title="Screenshots">
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                    gap: 1,
                  }}
                >
                  {d.screenshots.map((url, i) => (
                    <Box
                      key={i}
                      component="img"
                      src={url}
                      alt={`Screenshot ${i + 1}`}
                      sx={{
                        width: '100%',
                        aspectRatio: '1',
                        objectFit: 'cover',
                        borderRadius: 1,
                        border: '1px solid',
                        borderColor: 'divider',
                        cursor: 'pointer',
                        '&:hover': { opacity: 0.9 },
                      }}
                      onClick={() => window.open(url, '_blank')}
                    />
                  ))}
                </Box>
              </Section>
            )}
          </>
        )}
        </Box>
      </Box>
    </Drawer>
  )
}
