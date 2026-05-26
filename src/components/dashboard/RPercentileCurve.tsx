import { useMemo } from 'react'
import { Box, Typography, Paper, useTheme } from '@mui/material'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import type { Trade } from '../../types'
import { getRealizedR } from '../../utils/tradeHelpers'

interface RPercentileCurveProps {
  trades: Trade[]
}

/** R hodnota pro obchod (pro řazení a percentily); null => 0. */
function rForTrade(t: Trade): number {
  const r = getRealizedR(t)
  return r ?? 0
}

/**
 * Data pro křivku: X = procento obchodů (0..100), Y = R v daném percentilu.
 * Obchody seřazené podle R (vzestupně), na ose X kumulativní % obchodů, na Y odpovídající R.
 */
function buildPercentileData(trades: Trade[]): { pct: number; r: number }[] {
  if (trades.length === 0) return []
  const rValues = trades.map(rForTrade).sort((a, b) => a - b)
  const n = rValues.length
  const points: { pct: number; r: number }[] = []
  for (let i = 0; i <= 100; i += 10) {
    const idx = n === 1 ? 0 : Math.min(Math.floor((i / 100) * (n - 1)), n - 1)
    points.push({ pct: i, r: rValues[idx] })
  }
  return points
}

export function RPercentileCurve({ trades }: RPercentileCurveProps) {
  const theme = useTheme()
  const data = useMemo(() => buildPercentileData(trades), [trades])

  const formatR = (n: number) => {
    if (n === 0) return '0R'
    if (n === -1) return '-1R'
    return `${n.toFixed(2)}R`
  }

  const isDark = theme.palette.mode === 'dark'
  const gridStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'

  if (trades.length === 0) {
    return (
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: 1.5,
          mt: 3,
          backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.8)',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
          R podle percentilu obchodů
        </Typography>
        <Box sx={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography color="text.secondary">Žádné obchody</Typography>
        </Box>
      </Paper>
    )
  }

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 1.5,
        mt: 3,
        backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.8)',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
        R podle percentilu obchodů
      </Typography>
      <Typography variant="caption" display="block" color="text.secondary" sx={{ mb: 1 }}>
        Na ose X procento obchodů (seřazených podle R od nejnižšího). Na ose Y odpovídající R (jaké R má „10 %“, „20 %“ … obchodů).
      </Typography>
      <Box sx={{ width: '100%', height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 8, left: 8, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <ReferenceLine
              y={0}
              stroke={theme.palette.text.disabled}
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="pct"
              tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              tickLine={{ stroke: theme.palette.divider }}
              axisLine={{ stroke: theme.palette.divider }}
              tickFormatter={(v) => `${v}%`}
              domain={[0, 100]}
            />
            <YAxis
              tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              tickLine={{ stroke: theme.palette.divider }}
              axisLine={{ stroke: theme.palette.divider }}
              tickFormatter={(v) => formatR(v)}
              domain={['auto', 'auto']}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: theme.palette.background.paper,
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: 8,
              }}
              formatter={(value: number) => [formatR(value), 'R']}
              labelFormatter={(label) => `${label}% obchodů`}
            />
            <Line
              type="monotone"
              dataKey="r"
              stroke={theme.palette.primary.main}
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}
