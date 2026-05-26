import { useMemo, useState } from 'react'
import { Box, Typography, Paper, FormControl, InputLabel, Select, MenuItem, useTheme } from '@mui/material'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import type { Trade } from '../../types'
import { getRealizedR } from '../../utils/tradeHelpers'
import { getSessionFromTrade } from '../../utils/tradeHelpers'
import { expectancyByCondition } from '../../utils/dashboardRStats'

type ConditionDimension = 'session' | 'zoneType' | 'htfBias'

function getGroup(t: Trade, dim: ConditionDimension): string {
  const d = t.details as Record<string, unknown> | undefined
  if (dim === 'session') return getSessionFromTrade(t)
  if (dim === 'zoneType') return String(d?.zoneIsFresh ?? d?.zoneType ?? '—')
  if (dim === 'htfBias') return String(d?.bias1D ?? d?.htfBias ?? '—')
  return '—'
}

function formatR(r: number): string {
  if (r >= 0) return `+${r.toFixed(2)}R`
  return `${r.toFixed(2)}R`
}

interface ExpectancyByConditionChartProps {
  trades: Trade[]
}

export function ExpectancyByConditionChart({ trades }: ExpectancyByConditionChartProps) {
  const theme = useTheme()
  const [dimension, setDimension] = useState<ConditionDimension>('htfBias')

  const data = useMemo(
    () =>
      expectancyByCondition(
        trades,
        (t) => getRealizedR(t),
        (t) => getGroup(t, dimension)
      ),
    [trades, dimension]
  )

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
          Expectancy by condition
        </Typography>
        <Box sx={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography color="text.secondary">Žádné obchody</Typography>
        </Box>
      </Paper>
    )
  }

  const chartData = data.map((row) => ({
    condition: row.condition,
    expectancyR: row.expectancyR,
    count: row.count,
    lowSample: row.lowSample,
  }))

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
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, mb: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Expectancy by condition
        </Typography>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Dimension</InputLabel>
          <Select
            value={dimension}
            label="Dimension"
            onChange={(e) => setDimension(e.target.value as ConditionDimension)}
          >
            <MenuItem value="session">Session</MenuItem>
            <MenuItem value="zoneType">Zone (fresh/tested)</MenuItem>
            <MenuItem value="htfBias">HTF bias</MenuItem>
          </Select>
        </FormControl>
      </Box>
      <Typography variant="caption" display="block" color="text.secondary" sx={{ mb: 1 }}>
        &lt; 30 obchodů = šedě.
      </Typography>
      <Box sx={{ width: '100%', height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 8, right: 8, left: 80, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis
              type="number"
              dataKey="expectancyR"
              tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              tickFormatter={(v) => formatR(v)}
              domain={['auto', 'auto']}
            />
            <YAxis
              type="category"
              dataKey="condition"
              width={70}
              tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              tickLine={{ stroke: theme.palette.divider }}
              axisLine={{ stroke: theme.palette.divider }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: theme.palette.background.paper,
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: 8,
              }}
              formatter={(value: number, _name: string, item: { payload?: { count?: number; lowSample?: boolean } }) => [
                `${formatR(value)} (n=${item.payload?.count ?? 0}${item.payload?.lowSample ? ', low sample' : ''})`,
                'Expectancy (R)',
              ]}
            />
            <Bar dataKey="expectancyR" name="Expectancy (R)" radius={[0, 2, 2, 0]} minPointSize={4}>
              {chartData.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.lowSample ? theme.palette.text.disabled : theme.palette.primary.main}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}
