import { useMemo } from 'react'
import { Box, Typography, Paper, useTheme } from '@mui/material'
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ZAxis,
  Legend,
} from 'recharts'
import type { Trade } from '../../types'
import { getRealizedR, getMaeR, getMfeR } from '../../utils/tradeHelpers'

interface MaeMfeScatterProps {
  trades: Trade[]
}

export function MaeMfeScatter({ trades }: MaeMfeScatterProps) {
  const theme = useTheme()

  const points = useMemo(() => {
    const out: { maeR: number; mfeR: number; win: boolean; r: number }[] = []
    for (const t of trades) {
      const mae = getMaeR(t)
      const mfe = getMfeR(t)
      const r = getRealizedR(t)
      if (mae == null || mfe == null || r == null) continue
      if (!Number.isFinite(mae) || !Number.isFinite(mfe)) continue
      out.push({
        maeR: Math.round(mae * 100) / 100,
        mfeR: Math.round(mfe * 100) / 100,
        win: r > 0,
        r,
      })
    }
    return out
  }, [trades])

  const wins = points.filter((p) => p.win)
  const losses = points.filter((p) => !p.win)
  const isDark = theme.palette.mode === 'dark'
  const gridStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'

  if (points.length === 0) {
    return (
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: 1.5,
          mt: 3,
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
          MAE vs MFE (R)
        </Typography>
        <Typography variant="caption" display="block" color="text.secondary" sx={{ mb: 1 }}>
          Každý bod = obchod. MAE/MFE pouze u obchodů s vyplněnými cenami.
        </Typography>
        <Box sx={{ height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography color="text.secondary">Žádná data (vyplňte MAE/MFE v detailech)</Typography>
        </Box>
      </Paper>
    )
  }

  const formatR = (v: number) => (v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2)) + 'R'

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
      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
        MAE vs MFE (R)
      </Typography>
      <Typography variant="caption" display="block" color="text.secondary" sx={{ mb: 1.5 }}>
        X = MAE (R), Y = MFE (R). Barva = win / loss (podle R).
      </Typography>
      <Box sx={{ width: '100%', height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis
              type="number"
              dataKey="maeR"
              name="MAE (R)"
              tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              tickFormatter={(v) => formatR(v)}
              domain={['auto', 'auto']}
            />
            <YAxis
              type="number"
              dataKey="mfeR"
              name="MFE (R)"
              tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              tickFormatter={(v) => formatR(v)}
              domain={['auto', 'auto']}
            />
            <ZAxis range={[50, 200]} />
            <ReferenceLine y={0} stroke={theme.palette.text.disabled} strokeDasharray="2 2" />
            <ReferenceLine x={0} stroke={theme.palette.text.disabled} strokeDasharray="2 2" />
            <Tooltip
              contentStyle={{
                backgroundColor: theme.palette.background.paper,
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: 8,
              }}
              formatter={(value: number, name: string) => [formatR(value), name]}
              labelFormatter={() => ''}
            />
            <Legend />
            <Scatter name="Win" data={wins} fill={theme.palette.success.main} fillOpacity={0.8} />
            <Scatter name="Loss" data={losses} fill={theme.palette.error.main} fillOpacity={0.8} />
          </ScatterChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}
