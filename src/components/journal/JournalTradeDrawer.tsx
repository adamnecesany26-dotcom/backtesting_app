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
import { getDayOfWeek, computeDuration, isLegacyDetails, isOldFormDetails, isTradeFormData, isNewTradeFormData } from '../../types/tradeForm'
import type { OldFormDetails, LegacyDetails } from '../../types/tradeForm'

/** Legacy details with typed arrays for red folder / earnings (index signature makes them unknown otherwise) */
type LegacyDetailsDisplay = LegacyDetails & {
  redFolderNews?: Array<{ id?: string; type?: string; forecast?: string; actual?: string; previous?: string }>
  earnings?: Array<{ id?: string; ticker?: string; forecast?: string; actual?: string }>
  notes?: string
  rating?: number
  feelings?: string
  screenshots?: string[]
}
import { formatTradeDate, getDuration } from '../../utils/tradeHelpers'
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

function openImageInNewTab(url: string, index: number, title: string = 'Image') {
  const newWindow = window.open('', '_blank')
  if (newWindow) {
    newWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${title} ${index + 1}</title>
          <style>
            body {
              margin: 0;
              padding: 20px;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              background-color: #1e1e1e;
            }
            img {
              max-width: 100%;
              max-height: 100vh;
              object-fit: contain;
            }
          </style>
        </head>
        <body>
          <img src="${url.replace(/"/g, '&quot;')}" alt="${title} ${index + 1}" />
        </body>
      </html>
    `)
    newWindow.document.close()
  }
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

          {d && isLegacyDetails(d) && (() => {
          const leg = d as LegacyDetailsDisplay
          return (
          <>
            <Section title="1. Basic info">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>Date: {leg.date ?? '—'}</span>
                <span>Day: {getDayOfWeek(leg.date ?? '')}</span>
                <span>Entry: {leg.entryTime ?? '—'} → Exit: {leg.exitTime ?? '—'}</span>
                <span>Duration: {computeDuration(leg.entryTime ?? '', leg.exitTime ?? '')}</span>
                <span>Position: {String((leg as Record<string, unknown>).position ?? '—')}</span>
                <span>Ticker: {leg.ticker ?? '—'}</span>
                <span>Value per point: {leg.valuePerPoint ?? '—'} USD</span>
                <span>Total contracts: {leg.totalContracts ?? '—'}</span>
              </Typography>
            </Section>

            {Array.isArray(leg.redFolderNews) && leg.redFolderNews.length > 0 && (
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
                    {leg.redFolderNews.map((row: { id?: string; type?: string; forecast?: string; actual?: string; previous?: string }, idx: number) => (
                      <TableRow key={row.id ?? idx}>
                        <TableCell>{String(row.type ?? '—')}</TableCell>
                        <TableCell>{String(row.forecast ?? '—')}</TableCell>
                        <TableCell>{String(row.actual ?? '—')}</TableCell>
                        <TableCell>{String(row.previous ?? '—')}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Section>
            )}

            {Array.isArray(leg.earnings) && leg.earnings.length > 0 && (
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
                    {leg.earnings.map((row: { id?: string; ticker?: string; forecast?: string; actual?: string }, idx: number) => (
                      <TableRow key={row.id ?? idx}>
                        <TableCell>{String(row.ticker ?? '—')}</TableCell>
                        <TableCell>{String(row.forecast ?? '—')}</TableCell>
                        <TableCell>{String(row.actual ?? '—')}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Section>
            )}

            <Section title="3. Technicals">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                <span>Market sentiment: {String((leg as Record<string, unknown>).marketSentiment ?? '—')}</span>
                <span>MMM: {String((leg as Record<string, unknown>).mmm ?? '—')}</span>
                <span>1W candle: {String((leg as Record<string, unknown>).candle1W ?? '—')}</span>
                <span>1D trend: {String((leg as Record<string, unknown>).trend1D ?? '—')}</span>
                <span>4h trend: {String((leg as Record<string, unknown>).trend4h ?? '—')}</span>
                <span>1h trend: {String((leg as Record<string, unknown>).trend1h ?? '—')}</span>
                <span>15m trend: {String((leg as Record<string, unknown>).trend15m ?? '—')}</span>
                <span>HTF SMT: {String((leg as Record<string, unknown>).htfSmt ?? '—')}</span>
              </Typography>
            </Section>

            <Section title="4. Strategy">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                <span>Set up strategy: {String((leg as Record<string, unknown>).setupStrategy ?? '—')}</span>
                <span>Set up confirmation: {String((leg as Record<string, unknown>).setupConfirmation ?? '—')}</span>
                <span>Entry strategy: {String((leg as Record<string, unknown>).entryStrategy ?? '—')}</span>
                <span>Extra confluences: {String((leg as Record<string, unknown>).extraConfluences ?? '—')}</span>
              </Typography>
            </Section>

            <Section title="5. SL/TP">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>Stop loss (points): {leg.stopLossPoints ?? '—'}</span>
                <span>Stop loss final (points): {String((leg as Record<string, unknown>).stopLossFinalPoints ?? '—')}</span>
                <span>SL Strategy: {String((leg as Record<string, unknown>).slStrategy ?? '—')}</span>
              </Typography>
              {Array.isArray(leg.takeProfits) && leg.takeProfits.length > 0 && (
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
                    {leg.takeProfits.map((row, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell>{row.targetOption ?? '—'}</TableCell>
                        <TableCell>{row.contracts ?? '—'}</TableCell>
                        <TableCell>{row.targetInPoints ?? '—'}</TableCell>
                        <TableCell>{row.realizedPoints ?? '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Section>

            <Section title="6. Additional">
              {leg.notes && (
                <Typography variant="body2" sx={{ mb: 1, whiteSpace: 'pre-wrap' }}>
                  {leg.notes}
                </Typography>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="body2">Rating:</Typography>
                <Rating value={Number(leg.rating) || 0} readOnly size="small" />
              </Box>
              {leg.feelings && (
                <Typography variant="body2">Feelings: {leg.feelings}</Typography>
              )}
            </Section>

            {Array.isArray(leg.screenshots) && leg.screenshots.length > 0 && (
              <Section title="Screenshots">
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 1 }}>
                  {leg.screenshots.map((url: string, i: number) => (
                    <Box key={i} component="img" src={url} alt={`Screenshot ${i + 1}`} sx={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 1, border: '1px solid', borderColor: 'divider', cursor: 'pointer', '&:hover': { opacity: 0.9 } }} onClick={() => openImageInNewTab(url, i, 'Screenshot')} />
                  ))}
                </Box>
              </Section>
            )}
          </>
          )
        })()}

          {d && isOldFormDetails(d) && (
          <>
            <Section title="1) Basics">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>Trade ID: {String((d as OldFormDetails).tradeId || '—')}</span>
                <span>Instrument: {String((d as OldFormDetails).instrument ?? '—')}</span>
                <span>Date: {String((d as OldFormDetails).date ?? '—')}</span>
                <span>Day: {getDayOfWeek(String((d as OldFormDetails).date ?? ''))}</span>
                <span>Value per tick: {String((d as OldFormDetails).valuePerTick ?? '—')} USD</span>
                <span>Contracts: {String((d as OldFormDetails).contracts ?? '—')}</span>
                <span>Position: {String((d as OldFormDetails).position ?? '—')}</span>
              </Typography>
            </Section>
            <Section title="2) Kontext">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                <span>HTF TF: {String((d as OldFormDetails).htfTimeFrame || '—')}</span>
                <span>HTF Structure: {String((d as OldFormDetails).htfStructure || '—')}</span>
                <span>Zone Type: {String((d as OldFormDetails).zoneType || '—')}</span>
                <span>Zone State: {String((d as OldFormDetails).zoneState || '—')}</span>
                <span>Zone location: {String((d as OldFormDetails).zoneLocation || '—')}</span>
                <span>Zone Strategy: {String((d as OldFormDetails).zoneStrategy || '—')}</span>
                <span>MMM: {String((d as OldFormDetails).mmm || '—')}</span>
                <span>Entry touch: {String((d as OldFormDetails).entryTouch || '—')}</span>
              </Typography>
            </Section>
            <Section title="3) Entry">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>Entry TF: {String((d as OldFormDetails).entryTimeFrame || '—')}</span>
                <span>Entry strategy: {String((d as OldFormDetails).entryStrategy || '—')}</span>
                <span>Entry price: {String((d as OldFormDetails).entryPrice ?? '—')}</span>
                <span>Entry time: {String((d as OldFormDetails).entryTime ?? '—')} → Exit: {String((d as OldFormDetails).exitTime ?? '—')}</span>
                <span>Duration: {computeDuration(String((d as OldFormDetails).entryTime ?? ''), String((d as OldFormDetails).exitTime ?? ''))}</span>
                <span>Stop loss (points): {String((d as OldFormDetails).stopLossInPoints ?? '—')}</span>
              </Typography>
              {(() => {
                const od = d as OldFormDetails
                const tp = od.takeProfits
                if (!Array.isArray(tp) || tp.length === 0) return null
                return (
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
                      {tp.map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{idx + 1}</TableCell>
                          <TableCell>{String(row.target ?? '—')}</TableCell>
                          <TableCell>{String(row.contracts ?? 1)}</TableCell>
                          <TableCell>{String(row.targetPoints ?? '—')}</TableCell>
                          <TableCell>{String(row.realizedPoints ?? '—')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )
              })()}
            </Section>
            <Section title="4) Management">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>SL type: {String((d as OldFormDetails).slType || '—')}</span>
                <span>BE used: {String((d as OldFormDetails).beUsed ?? '—')}</span>
                {(d as OldFormDetails).beUsed === 'yes' && <span>When BE used: {String((d as OldFormDetails).whenBeUsed || '—')}</span>}
                <span>Max equity: {String((d as OldFormDetails).maxEquity ?? '—')}</span>
                <span>Min equity: {String((d as OldFormDetails).minEquity ?? '—')}</span>
              </Typography>
            </Section>
            <Section title="5) Results">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>Strategy valid:</span>
                <Rating value={Number((d as OldFormDetails).strategyValid) || 0} readOnly size="small" />
              </Typography>
            </Section>
            {(() => {
              const screenshots = (d as OldFormDetails).screenshots
              return Array.isArray(screenshots) && screenshots.length > 0 && (
              <Section title="Screenshots">
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 1 }}>
                  {screenshots.map((url: string, i: number) => (
                    <Box key={i} component="img" src={url} alt={`Screenshot ${i + 1}`} sx={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 1, border: '1px solid', borderColor: 'divider', cursor: 'pointer', '&:hover': { opacity: 0.9 } }} onClick={() => openImageInNewTab(url, i, 'Screenshot')} />
                  ))}
                </Box>
              </Section>
            )
            })()}
          </>
        )}

          {d && isNewTradeFormData(d) && (
          <>
            <Section title="Trade">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>Date: {String(d.entryDate ?? '—')}</span>
                <span>Duration: {getDuration(trade)}</span>
                <span>Ticker: {String(d.ticker)}</span>
                <span>Position: {d.zoneType === 'Supply' ? 'Short' : 'Long'}</span>
                <span>Realized R: {d.realizedR !== '' && d.realizedR != null ? String(d.realizedR) : '—'}</span>
                <span>MAE (R): {d.maeR !== '' && d.maeR != null ? String(d.maeR) : '—'}</span>
                <span>MFE (R): {d.mfeR !== '' && d.mfeR != null ? String(d.mfeR) : '—'}</span>
                <span>Max possible return (R): {d.maxPossibleReturnR !== '' && d.maxPossibleReturnR != null ? String(d.maxPossibleReturnR) : '—'}</span>
              </Typography>
            </Section>
            <Section title="Zone & context">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                <span>HTF Bias: {String(d.htfBias)}</span>
                <span>TF of zone: {String(d.zoneTf)}</span>
                <span>Zone type: {String(d.zoneType)}</span>
                <span>Zone variation: {String(d.zoneVariation)}</span>
                <span>Price well priced (most rec. swing): {d.priceWellPricedMostRecSwing ? 'Yes' : 'No'}</span>
                <span>BOS: {String(d.bos)}</span>
                <span>Zone structure curr TF: {String(d.zoneStructureCurrTf)}</span>
                <span>Orderflow before entry: {String(d.orderflowBeforeEntry)}</span>
                <span>What priced achieved before returning (R): {d.whatPricedAchievedBeforeReturningR !== '' ? String(d.whatPricedAchievedBeforeReturningR) : '—'}</span>
                <span>Zone age (bars): {d.howOldZoneIsInBars !== '' ? String(d.howOldZoneIsInBars) : '—'}</span>
                <span>Where zone in swing range: {String(d.whereZoneInSwingRange)}</span>
                <span>Where zone in trend range: {String(d.whereZoneInTrendRange)}</span>
                <span>Zones nearby: {d.howManyZonesNearby !== '' ? String(d.howManyZonesNearby) : '—'}</span>
                <span>Retracement speed: {String(d.retracementSpeed)}</span>
                <span>Trap zone: {d.trapZone ? 'Yes' : 'No'}</span>
                <span>Zone overlaps with: {String(d.zoneOverlapsWith)}</span>
                <span>Liquidity: {String(d.isThereLiquidity)}</span>
                <span>Zone overlaps HTF: {Array.isArray(d.zoneOverlapsWithHtfZone) ? d.zoneOverlapsWithHtfZone.join(', ') : '—'}</span>
                <span>BE after first BOS/CHOCH: {String(d.beAfterFirstBOSCHOCH)}</span>
              </Typography>
            </Section>
          </>
        )}

          {d && isTradeFormData(d) && !isNewTradeFormData(d) && (
          <>
            <Section title="1) Trade (legacy)">
              <Typography variant="body2" component="div" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <span>Entry date: {String((d as Record<string, unknown>).entryDate ?? '—')}</span>
                <span>Exit date: {String((d as Record<string, unknown>).exitDate ?? '—')}</span>
                <span>Day: {getDayOfWeek(String((d as Record<string, unknown>).entryDate ?? ''))}</span>
                <span>Ticker: {String((d as Record<string, unknown>).ticker ?? '—')}</span>
                <span>Position: {String((d as Record<string, unknown>).position ?? '—')}</span>
                <span>Realized R: {String((d as Record<string, unknown>).realizedR ?? (d as Record<string, unknown>).rMultiple ?? '—')}</span>
              </Typography>
            </Section>
          </>
        )}
        </Box>
      </Box>
    </Drawer>
  )
}
