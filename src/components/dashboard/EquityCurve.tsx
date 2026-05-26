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
import { getRealizedRFromDetails } from '../../types/tradeForm'
import type { Trade } from '../../types'

function dateStr(t: Trade): string {
  const d = t.entryTime as Date | string
  return typeof d === 'string' ? d.slice(0, 10) : new Date(d).toISOString().slice(0, 10)
}

export function RMultipleCurve() {
  const theme = useTheme()
  const { currentSession } = useSession()
  const rawTrades: Trade[] = currentSession?.trades ?? []
  const trades = useMemo(
    () =>
      [...rawTrades].sort(
        (a, b) => new Date(a.entryTime).getTime() - new Date(b.entryTime).getTime()
      ),
    [rawTrades]
  )

  const rMultipleData = useMemo(() => {
    if (trades.length === 0) {
      return [{ date: new Date().toISOString().slice(0, 10), value: 0 }]
    }
    let cumulativeR = 0
    const points: { date: string; value: number }[] = []
    for (const t of trades) {
      const rMultiple = getRealizedRFromDetails(t.details, t.pnl)
      if (rMultiple !== 0 && rMultiple !== null) {
        cumulativeR += rMultiple
        points.push({
          date: dateStr(t),
          value: cumulativeR,
        })
      }
    }
    if (points.length === 0) {
      return [{ date: new Date().toISOString().slice(0, 10), value: 0 }]
    }
    const aggregated = aggregateCumulativeTimeSeries(points)
    const firstDate = aggregated[0]?.date ?? dateStr(trades[0])
    return [
      { date: firstDate, value: 0 },
      ...aggregated,
    ]
  }, [trades])

  const formatR = (n: number) => {
    if (n === 0) return '0R'
    return `${n >= 0 ? '+' : ''}${n.toFixed(2)}R`
  }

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
        R-multiple curve
      </Typography>
      <Box sx={{ width: '100%', height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={rMultipleData}
            margin={{ top: 8, right: 8, left: 8, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <ReferenceLine
              y={0}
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
              tickFormatter={(v) => formatR(v)}
              domain={['auto', 'auto']}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: theme.palette.background.paper,
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: 8,
              }}
              formatter={(value: number) => [formatR(value), 'Cumulative R']}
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
