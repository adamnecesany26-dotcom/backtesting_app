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
import { useSession } from '../../context/SessionContext'
import { aggregateCumulativeTimeSeries } from '../../utils/chartHelpers'
import type { Trade } from '../../types'

function dateStr(t: Trade): string {
  const d = t.entryTime
  return typeof d === 'string' ? d.slice(0, 10) : new Date(d).toISOString().slice(0, 10)
}

export function EquityCurve() {
  const theme = useTheme()
  const { currentSession, initialCapital } = useSession()
  const rawTrades = currentSession?.trades ?? []
  const trades = useMemo(
    () =>
      [...rawTrades].sort(
        (a, b) => new Date(a.entryTime).getTime() - new Date(b.entryTime).getTime()
      ),
    [rawTrades]
  )

  const equityData = useMemo(() => {
    if (trades.length === 0) {
      return [{ date: new Date().toISOString().slice(0, 10), value: initialCapital }]
    }
    let cumulative = 0
    const points: { date: string; value: number }[] = []
    for (const t of trades) {
      cumulative += t.pnl
      points.push({
        date: dateStr(t),
        value: initialCapital + cumulative,
      })
    }
    const aggregated = aggregateCumulativeTimeSeries(points)
    const firstDate = aggregated[0]?.date ?? dateStr(trades[0])
    return [
      { date: firstDate, value: initialCapital },
      ...aggregated,
    ]
  }, [trades, initialCapital])

  const formatUsd = (n: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(n)

  const isDark = theme.palette.mode === 'dark'
  const gridStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'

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
        Equity curve
      </Typography>
      <Box sx={{ width: '100%', height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={equityData}
            margin={{ top: 8, right: 8, left: 8, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <ReferenceLine
              y={initialCapital}
              stroke={theme.palette.text.disabled}
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="date"
              tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              tickLine={{ stroke: theme.palette.divider }}
              axisLine={{ stroke: theme.palette.divider }}
            />
            <YAxis
              tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              tickLine={{ stroke: theme.palette.divider }}
              axisLine={{ stroke: theme.palette.divider }}
              tickFormatter={(v) => formatUsd(v)}
              domain={['auto', 'auto']}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: theme.palette.background.paper,
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: 8,
              }}
              formatter={(value: number) => [formatUsd(value), 'Capital']}
              labelFormatter={(label) => String(label)}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={theme.palette.primary.main}
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}
