import { Card, CardMedia, CardContent, Typography, Box } from '@mui/material'
import { Image as ImageIcon } from '@mui/icons-material'
import { motion } from 'framer-motion'
import type { Trade } from '../../types'
import { formatTradeDate, getRRR } from '../../utils/tradeHelpers'

interface JournalTradeCardProps {
  trade: Trade
  onClick: () => void
}

function formatUsd(n: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)
}

export function JournalTradeCard({ trade, onClick }: JournalTradeCardProps) {
  const imageUrl = trade.details?.screenshots?.[0]
  const rrr = getRRR(trade)

  return (
    <Card
      component={motion.div}
      whileHover={{ y: -4, boxShadow: 8 }}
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
        <Typography
          variant="h6"
          sx={{
            fontWeight: 600,
            color: trade.pnl >= 0 ? 'success.main' : 'error.main',
            mt: 0.25,
          }}
        >
          {formatUsd(trade.pnl)}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
          <Typography variant="caption" color="text.secondary">
            {trade.side === 'long' ? 'Long' : 'Short'} {trade.symbol}
          </Typography>
          {rrr != null && (
            <Typography variant="caption" color="text.secondary">
              R/R {rrr.toFixed(2)}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  )
}
