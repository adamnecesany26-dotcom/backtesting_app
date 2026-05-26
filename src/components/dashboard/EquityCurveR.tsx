import { useMemo, useState } from 'react'
import { Box, Typography, Paper, FormControlLabel, Checkbox, useTheme } from '@mui/material'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from 'recharts'
import type { Trade } from '../../types'
import { cumulativeRSeries, rollingAverageR } from '../../utils/dashboardRStats'
import type { GetR } from '../../utils/dashboardRStats'

const ROLLING_WINDOW = 25

function formatR(n: number): string {
  if (n === 0) return '0R'
  return `${n >= 0 ? '+' : ''}${n.toFixed(2)}R`
}

interface EquityCurveRProps {
  trades: Trade[]
  filteredTrades: Trade[] | null
  getR: GetR
  hasFilter: boolean
}

export function EquityCurveR({ trades, filteredTrades, getR, hasFilter }: EquityCurveRProps) {
  const theme = useTheme()
  const [showRolling, setShowRolling] = useState(true)
  const [showFiltered, setShowFiltered] = useState(true)

  const chartData = useMemo(() => {
    if (trades.length === 0) return []
    const cumR = cumulativeRSeries(trades, getR)
    const rollR = rollingAverageR(trades, getR, ROLLING_WINDOW)
    const filteredSet = hasFilter && filteredTrades && filteredTrades.length > 0
      ? new Set(filteredTrades.map((t) => t.id))
      : null
    let filteredCum = 0
    const rows: { index: number; cumulativeR: number; rollingR: number; filteredR?: number }[] = []
    for (let i = 0; i < trades.length; i++) {
      if (filteredSet && filteredSet.has(trades[i].id)) {
        const r = getR(trades[i]) ?? 0
        filteredCum += r
      }
      rows.push({
        index: i + 1,
        cumulativeR: cumR[i],
        rollingR: rollR[i],
        ...(filteredSet && { filteredR: filteredCum }),
      })
    }
    return rows
  }, [trades, filteredTrades, hasFilter, getR])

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
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
          Equity curve (R)
        </Typography>
        <Box sx={{ height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Equity curve (R)
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <FormControlLabel
            control={
              <Checkbox
                checked={showRolling}
                onChange={(_, v) => setShowRolling(v)}
                size="small"
              />
            }
            label="Rolling avg"
          />
          {hasFilter && (
            <FormControlLabel
              control={
                <Checkbox
                  checked={showFiltered}
                  onChange={(_, v) => setShowFiltered(v)}
                  size="small"
                />
              }
              label="Filtered"
            />
          )}
        </Box>
      </Box>
      <Box sx={{ width: '100%', height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <ReferenceLine y={0} stroke={theme.palette.text.disabled} strokeDasharray="4 4" />
            <XAxis
              dataKey="index"
              name="Trade"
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
              formatter={(value: number, name: string) => [formatR(value), name]}
              labelFormatter={(label) => `Trade #${label}`}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="cumulativeR"
              name="Cumulative R"
              stroke={theme.palette.primary.main}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            {showRolling && (
              <Line
                type="monotone"
                dataKey="rollingR"
                name={`Rolling ${ROLLING_WINDOW}`}
                stroke={theme.palette.secondary.main}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
                activeDot={{ r: 3 }}
              />
            )}
            {hasFilter && showFiltered && 'filteredR' in (chartData[0] ?? {}) && (
              <Line
                type="monotone"
                dataKey="filteredR"
                name="Filtered cumulative R"
                stroke={theme.palette.info.main}
                strokeWidth={1.5}
                dot={false}
                activeDot={{ r: 3 }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}
