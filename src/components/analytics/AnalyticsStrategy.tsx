import { Box, Grid, Typography, Paper } from '@mui/material'
import { StatCard } from '../dashboard/StatCard'
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
} from 'recharts'

const formatUsd = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)

const formatPercent = (n: number) => `${n.toFixed(1)}%`

const COLORS = ['#4caf50', '#2196f3', '#ff9800', '#9c27b0', '#f44336', '#00bcd4']

// Mock data: Setup performance
const setupPerformanceData = [
  { setup: 'Breakout', trades: 42, winRate: 66.7, avgPnl: 1350, totalPnl: 56700 },
  { setup: 'Pullback', trades: 38, winRate: 63.2, avgPnl: 1200, totalPnl: 45600 },
  { setup: 'Reversal', trades: 25, winRate: 56.0, avgPnl: 1100, totalPnl: 27500 },
]

// Mock data: Entry strategy effectiveness
const entryStrategyData = [
  { strategy: 'Market Order', trades: 35, winRate: 60.0, totalPnl: 42000 },
  { strategy: 'Limit Order', trades: 45, winRate: 66.7, totalPnl: 60300 },
  { strategy: 'Stop Order', trades: 25, winRate: 56.0, totalPnl: 27500 },
]

// Mock data: Confluence analysis
const confluenceData = [
  { confluence: '2 Confluences', trades: 28, winRate: 57.1, totalPnl: 31200 },
  { confluence: '3 Confluences', trades: 45, winRate: 66.7, totalPnl: 60300 },
  { confluence: '4+ Confluences', trades: 32, winRate: 71.9, totalPnl: 46000 },
]

// Mock data: Setup distribution
const setupDistributionData = [
  { name: 'Breakout', value: 40 },
  { name: 'Pullback', value: 36 },
  { name: 'Reversal', value: 24 },
]

// Mock data: Strategy combinations
const strategyCombinationsData = [
  { combination: 'Setup + Entry', winRate: 65.2, trades: 68 },
  { combination: 'Setup + Confluence', winRate: 68.5, trades: 54 },
  { combination: 'Entry + Confluence', winRate: 62.3, trades: 47 },
  { combination: 'All Three', winRate: 72.1, trades: 36 },
]

// Mock data: Time-based strategy performance
const timeBasedStrategyData = [
  { time: 'Opening', trades: 25, winRate: 64.0, totalPnl: 32000 },
  { time: 'Mid-day', trades: 35, winRate: 60.0, totalPnl: 42000 },
  { time: 'Closing', trades: 45, winRate: 68.9, totalPnl: 62000 },
]

export function AnalyticsStrategy() {
  return (
    <Box>
      <Grid container spacing={2}>
        {/* Setup Performance */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 1 }}>
            Setup Performance
          </Typography>
        </Grid>

        {setupPerformanceData.map((item, idx) => (
          <Grid item xs={12} sm={6} md={4} key={idx}>
            <StatCard title={item.setup} noChart>
              <Typography variant="body2" color="text.secondary">
                Win Rate
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {formatPercent(item.winRate)}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {item.trades} trades
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>
                {formatUsd(item.totalPnl)}
              </Typography>
            </StatCard>
          </Grid>
        ))}

        {/* Setup Performance Chart */}
        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Setup Performance Comparison
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={setupPerformanceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="setup" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="winRate" fill="#2196f3" name="Win Rate %" />
                  <Bar yAxisId="right" dataKey="totalPnl" fill="#4caf50" name="Total P/L" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Setup Distribution */}
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Setup Distribution
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={setupDistributionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {setupDistributionData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Entry Strategy Effectiveness */}
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Entry Strategy Effectiveness
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={entryStrategyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="strategy" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="winRate" fill="#2196f3" name="Win Rate %" />
                  <Bar yAxisId="right" dataKey="totalPnl" fill="#4caf50" name="Total P/L" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Confluence Analysis */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Confluence Analysis
          </Typography>
        </Grid>

        {confluenceData.map((item, idx) => (
          <Grid item xs={12} sm={6} md={4} key={idx}>
            <StatCard title={item.confluence} noChart>
              <Typography variant="body2" color="text.secondary">
                Win Rate
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {formatPercent(item.winRate)}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {item.trades} trades
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>
                {formatUsd(item.totalPnl)}
              </Typography>
            </StatCard>
          </Grid>
        ))}

        {/* Strategy Combinations */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Strategy Combinations Performance
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Combination Effectiveness
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={strategyCombinationsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="combination" angle={-45} textAnchor="end" height={100} />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="winRate" fill="#2196f3" name="Win Rate %" />
                  <Bar yAxisId="right" dataKey="trades" fill="#9c27b0" name="Trades" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Time-based Strategy Performance */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Time-based Strategy Performance
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Performance by Trading Time
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeBasedStrategyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="winRate"
                    stroke="#2196f3"
                    name="Win Rate %"
                    strokeWidth={2}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="totalPnl"
                    stroke="#4caf50"
                    name="Total P/L"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}
