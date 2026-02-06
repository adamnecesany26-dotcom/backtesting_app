import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  useTheme,
  useColorScheme,
} from '@mui/material'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import type { ChartDataPoint } from '../../utils/chartHelpers'

interface ChartModalProps {
  open: boolean
  onClose: () => void
  title: string
  data: ChartDataPoint[]
  valueLabel?: string
  value2Label?: string
  formatValue?: (n: number) => string
}

export function ChartModal({
  open,
  onClose,
  title,
  data,
  valueLabel = 'Value',
  value2Label,
  formatValue = (n) => n.toFixed(2),
}: ChartModalProps) {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const gridStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'
  const lineStroke = theme.palette.primary.main
  const lineStroke2 = theme.palette.secondary.main

  const hasTwoSeries = value2Label != null && data.some((d) => d.value2 != null)

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Box sx={{ width: '100%', height: 360 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 8, right: 8, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis
                dataKey="date"
                tick={{ fill: theme.palette.text.secondary, fontSize: 12 }}
                tickLine={{ stroke: theme.palette.divider }}
                axisLine={{ stroke: theme.palette.divider }}
              />
              <YAxis
                tick={{ fill: theme.palette.text.secondary, fontSize: 12 }}
                tickLine={{ stroke: theme.palette.divider }}
                axisLine={{ stroke: theme.palette.divider }}
                tickFormatter={formatValue}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: theme.palette.background.paper,
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 8,
                }}
                labelStyle={{ color: theme.palette.text.primary }}
                formatter={(value: number, name: string) => [
                  formatValue(value),
                  name || valueLabel,
                ]}
                labelFormatter={(label) => String(label)}
              />
              {hasTwoSeries && <Legend />}
              <Line
                type="monotone"
                dataKey="value"
                name={valueLabel}
                stroke={lineStroke}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              {hasTwoSeries && (
                <Line
                  type="monotone"
                  dataKey="value2"
                  name={value2Label}
                  stroke={lineStroke2}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </Box>
      </DialogContent>
    </Dialog>
  )
}
