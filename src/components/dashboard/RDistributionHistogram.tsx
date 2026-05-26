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
import { rDistributionHistogram } from '../../utils/dashboardRStats'

type HistogramView = 'all' | 'setup' | 'session' | 'htfBias'

function getGroup(t: Trade, view: HistogramView): string {
  if (view === 'all') return '__all__'
  const d = t.details as Record<string, unknown> | undefined
  if (view === 'htfBias') return String(d?.bias1D ?? d?.htfBias ?? '—')
  if (view === 'session') return getSessionFromTrade(t)
  if (view === 'setup') return String(d?.baseStructureCTF ?? d?.zoneStructureCurrTf ?? '—')
  return '__all__'
}

interface RDistributionHistogramProps {
  trades: Trade[]
}

export function RDistributionHistogram({ trades }: RDistributionHistogramProps) {
  const theme = useTheme()
  const [view, setView] = useState<HistogramView>('all')
  const [groupValue, setGroupValue] = useState<string>('')

  const groupOptions = useMemo(() => {
    if (view === 'all') return []
    const set = new Set<string>()
    for (const t of trades) {
      const g = getGroup(t, view)
      if (g && g !== '—') set.add(g)
    }
    return Array.from(set).sort()
  }, [trades, view])

  const effectiveGroup = groupValue || (groupOptions.length > 0 ? groupOptions[0] : '')
  const filteredTrades = useMemo(() => {
    if (view === 'all') return trades
    if (!effectiveGroup) return trades
    return trades.filter((t) => getGroup(t, view) === effectiveGroup)
  }, [trades, view, effectiveGroup])

  const bucketSize = 0.5
  const data = useMemo(
    () => rDistributionHistogram(filteredTrades, (t) => getRealizedR(t), bucketSize),
    [filteredTrades]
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
          R distribution
        </Typography>
        <Box sx={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography color="text.secondary">Žádné obchody</Typography>
        </Box>
      </Paper>
    )
  }

  const chartData = data.map(({ rMin, count }) => ({
    bucket: `${rMin >= 0 ? '+' : ''}${rMin}R`,
    rMin,
    count,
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
          R distribution
        </Typography>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>View</InputLabel>
          <Select
            value={view}
            label="View"
            onChange={(e) => {
              setView(e.target.value as HistogramView)
              setGroupValue('')
            }}
          >
            <MenuItem value="all">All trades</MenuItem>
            <MenuItem value="setup">Per setup</MenuItem>
            <MenuItem value="session">Per session</MenuItem>
            <MenuItem value="htfBias">Per HTF bias</MenuItem>
          </Select>
        </FormControl>
        {view !== 'all' && groupOptions.length > 0 && (
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Condition</InputLabel>
            <Select
              value={effectiveGroup}
              label="Condition"
              onChange={(e) => setGroupValue(e.target.value)}
            >
              {groupOptions.map((opt) => (
                <MenuItem key={opt} value={opt}>
                  {opt}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
      </Box>
      <Box sx={{ width: '100%', height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis
              dataKey="bucket"
              tick={{ fill: theme.palette.text.secondary, fontSize: 11 }}
              tickLine={{ stroke: theme.palette.divider }}
              axisLine={{ stroke: theme.palette.divider }}
            />
            <YAxis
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
              formatter={(value: number) => [value, 'Count']}
              labelFormatter={(label) => `R: ${label}`}
            />
            <Bar dataKey="count" name="Count" fill={theme.palette.primary.main} radius={[2, 2, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell
                  key={index}
                  fill={
                    entry.rMin >= 0
                      ? theme.palette.success.main
                      : theme.palette.error.main
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}
