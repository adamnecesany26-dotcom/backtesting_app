import { Card, CardMedia, CardContent, Typography, Box, Chip } from '@mui/material'
import { Image as ImageIcon } from '@mui/icons-material'
import { motion } from 'framer-motion'
import type { Trade } from '../../types'
import { formatTradeDate, getRRR, formatR, getMaeR, getMfeR, getRealizedR } from '../../utils/tradeHelpers'
import { isTradeFormData, type TradeFormData } from '../../types/tradeForm'

interface JournalTradeCardProps {
  trade: Trade
  onClick: () => void
  /** All trades for historical MAE comparison */
  allTrades?: Trade[]
  /** Edge stats for positive expectancy subset check */
  edgeStats?: { expectancyR: number; totalTrades: number }
}

function getContextKey(t: Trade): string {
  if (!isTradeFormData(t.details)) return ''
  const d = t.details as TradeFormData
  const bias = (d as { bias1D?: string }).bias1D ?? d.htfBias ?? '—'
  const zone = (d as { zoneIsFresh?: string }).zoneIsFresh ?? (d.zoneType ?? '—')
  return `${bias}|${zone}`
}

function getHistoricalMaeForContext(t: Trade, allTrades: Trade[]): number | null {
  const contextKey = getContextKey(t)
  const contextTrades = allTrades.filter((ot) => getContextKey(ot) === contextKey && ot.id !== t.id)
  const maeValues = contextTrades.map((ot) => getMaeR(ot)).filter((r): r is number => r != null && r > 0)
  if (maeValues.length === 0) return null
  return maeValues.reduce((s, r) => s + r, 0) / maeValues.length
}

function getExecutionFlags(
  t: Trade,
  allTrades: Trade[],
  edgeStats?: { expectancyR: number; totalTrades: number }
): string[] {
  const flags: string[] = []
  if (!isTradeFormData(t.details)) return flags
  const d = t.details as TradeFormData
  const sl = Number((d as { slPrice?: number }).slPrice)
  const entry = t.entryPrice ?? Number((d as { entryPrice?: number }).entryPrice)
  const realizedR = getRealizedR(t)
  const maeR = getMaeR(t)
  const mfeR = getMfeR(t)

  if (allTrades?.length > 0 && sl && entry) {
    const histMae = getHistoricalMaeForContext(t, allTrades)
    if (histMae != null && maeR != null && maeR < histMae * 0.8) {
      flags.push('SL < hist MAE')
    }
  }
  if (mfeR != null && realizedR != null && realizedR > 0 && mfeR > realizedR * 1.5) {
    flags.push('MFE >> R')
  }
  if (edgeStats && edgeStats.expectancyR > 0 && edgeStats.totalTrades >= 30) {
    if (realizedR == null || realizedR <= 0) flags.push('Out of edge')
  }
  return flags
}

export function JournalTradeCard({ trade, onClick, allTrades = [], edgeStats }: JournalTradeCardProps) {
  const d = trade.details as { screenshots?: string[]; gallery?: string[] } | undefined
  const imageUrl = Array.isArray(d?.gallery) && d.gallery.length > 0 ? d.gallery[0] : d?.screenshots?.[0]
  const realizedR = getRRR(trade)
  const isNewForm = isTradeFormData(trade.details)
  const formData = isNewForm ? (trade.details as TradeFormData) : null

  const contextBadges: { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'error' }[] = []
  if (formData) {
    const legacy = formData as { bias1D?: string; bias4h?: string; zoneIsFresh?: string; zoneStackedWithTF?: string[]; priceBrokeStructure?: string }
    if (legacy.bias1D) contextBadges.push({ label: `1D: ${legacy.bias1D}`, color: 'primary' })
    if (legacy.bias4h) contextBadges.push({ label: `4h: ${legacy.bias4h}`, color: 'default' })
    if (legacy.zoneIsFresh === 'yes') contextBadges.push({ label: 'Fresh', color: 'success' })
    if (Array.isArray(legacy.zoneStackedWithTF) && legacy.zoneStackedWithTF.length > 0) contextBadges.push({ label: `Stacked: ${legacy.zoneStackedWithTF.join(', ')}`, color: 'default' })
    if (legacy.priceBrokeStructure) contextBadges.push({ label: legacy.priceBrokeStructure, color: 'warning' })
    if (formData.htfBias) contextBadges.push({ label: formData.htfBias, color: 'primary' })
    if (formData.zoneTf) contextBadges.push({ label: formData.zoneTf, color: 'default' })
    if (formData.trapZone) contextBadges.push({ label: 'Trap', color: 'error' })
    if (Array.isArray(formData.zoneOverlapsWithHtfZone) && formData.zoneOverlapsWithHtfZone.length > 0) contextBadges.push({ label: `HTF: ${formData.zoneOverlapsWithHtfZone.join(', ')}`, color: 'default' })
  }

  const executionFlags = getExecutionFlags(trade, allTrades, edgeStats)

  return (
    <Card
      component={motion.div}
      whileHover={{ y: -4, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}
      onClick={onClick}
      sx={{
        cursor: 'pointer',
        borderRadius: 1.5,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        transition: 'box-shadow 0.2s',
      }}
    >
      <CardMedia
        component="div"
        sx={{
          height: 160,
          backgroundColor: 'action.hover',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {imageUrl ? (
          <Box
            component="img"
            src={imageUrl}
            alt="Trade"
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        ) : (
          <ImageIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
        )}
      </CardMedia>
      <CardContent sx={{ py: 1.25, px: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Typography variant="body2" color="text.secondary">
          {formatTradeDate(trade)}
        </Typography>
        {/* Dominantní R výsledek */}
        <Typography
          variant="h5"
          sx={{
            fontWeight: 700,
            color: realizedR != null && realizedR > 0 ? 'success.main' : realizedR != null && realizedR < 0 ? 'error.main' : 'text.secondary',
            mt: 0.25,
            mb: 0.5,
          }}
        >
          {realizedR != null ? formatR(realizedR) : '—'}
        </Typography>
        {/* Context badges */}
        {contextBadges.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 0.5 }}>
            {contextBadges.map((badge, idx) => (
              <Chip
                key={idx}
                label={badge.label}
                size="small"
                color={badge.color}
                variant="outlined"
                sx={{ height: 20, fontSize: '0.65rem', '& .MuiChip-label': { px: 0.75 } }}
              />
            ))}
          </Box>
        )}
        {/* Execution flags */}
        {executionFlags.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 0.5 }}>
            {executionFlags.map((flag, idx) => (
              <Chip
                key={idx}
                label={flag}
                size="small"
                color="warning"
                variant="filled"
                sx={{ height: 18, fontSize: '0.6rem', '& .MuiChip-label': { px: 0.5 } }}
              />
            ))}
          </Box>
        )}
        <Box sx={{ display: 'flex', gap: 1, mt: 0.5, flexWrap: 'wrap' }}>
          <Typography variant="caption" color="text.secondary">
            {trade.side === 'long' ? 'Long' : 'Short'} {trade.symbol}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  )
}
