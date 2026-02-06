import { Box, Grid, Typography, Paper } from '@mui/material'
import { StatCard } from '../dashboard/StatCard'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

const formatUsd = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)

const formatPercent = (n: number) => `${n.toFixed(1)}%`

// Mock data: Monthly P/L
const monthlyPnLData = [
  { month: 'Leden', pnl: 12500, trades: 28, winRate: 60.7 },
  { month: 'Únor', pnl: 18900, trades: 32, winRate: 65.6 },
  { month: 'Březen', pnl: 22100, trades: 35, winRate: 62.9 },
  { month: 'Duben', pnl: 17200, trades: 30, winRate: 63.3 },
  { month: 'Květen', pnl: 19800, trades: 33, winRate: 66.7 },
]

// Mock data: Risk metrics
const riskMetricsData = [
  { metric: 'Max Drawdown', value: 12.5, target: 15, status: 'good' },
  { metric: 'Avg Risk per Trade', value: 2.1, target: 2.5, status: 'good' },
  { metric: 'Risk of Ruin', value: 3.2, target: 5, status: 'good' },
  { metric: 'Sharpe Ratio', value: 1.85, target: 1.5, status: 'excellent' },
]

// Mock data: Capital evolution
const capitalEvolutionData = [
  { week: 'W1', capital: 50000, equity: 51250 },
  { week: 'W2', capital: 50000, equity: 52800 },
  { week: 'W3', capital: 50000, equity: 52100 },
  { week: 'W4', capital: 50000, equity: 53800 },
  { week: 'W5', capital: 50000, equity: 54500 },
  { week: 'W6', capital: 50000, equity: 55200 },
  { week: 'W7', capital: 50000, equity: 56100 },
  { week: 'W8', capital: 50000, equity: 57800 },
]

// Mock data: Position sizing analysis
const positionSizingData = [
  { size: '1%', trades: 45, winRate: 64.4, totalPnl: 58200 },
  { size: '2%', trades: 38, winRate: 60.5, totalPnl: 48900 },
  { size: '3%', trades: 22, winRate: 54.5, totalPnl: 21400 },
]

// Mock data: Drawdown periods
const drawdownData = [
  { period: 'Leden', drawdown: 0, recovery: 0 },
  { period: 'Únor', drawdown: 3.2, recovery: 0 },
  { period: 'Březen', drawdown: 5.8, recovery: 2.1 },
  { period: 'Duben', drawdown: 4.5, recovery: 1.8 },
  { period: 'Květen', drawdown: 2.1, recovery: 0 },
]

export function AnalyticsFinancials() {
  return (
    <Box>
      <Grid container spacing={2}>
        {/* Financial Overview */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 1 }}>
            Financial Overview
          </Typography>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total P/L" noChart>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'success.main' }}>
              {formatUsd(90500)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              All time
            </Typography>
          </StatCard>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Monthly Avg P/L" noChart>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {formatUsd(18100)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Last 5 months
            </Typography>
          </StatCard>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="ROI" noChart>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'success.main' }}>
              {formatPercent(18.1)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Return on investment
            </Typography>
          </StatCard>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Avg P/L per Trade" noChart>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {formatUsd(548)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Per trade average
            </Typography>
          </StatCard>
        </Grid>

        {/* Monthly P/L Chart */}
        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Monthly P/L Performance
            </Typography>
            <Box sx={{ height: 350 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyPnLData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="pnl"
                    stroke="#4caf50"
                    fill="#4caf50"
                    fillOpacity={0.3}
                    name="P/L"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="winRate"
                    stroke="#2196f3"
                    name="Win Rate %"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Risk Metrics */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Risk Metrics
          </Typography>
        </Grid>

        {riskMetricsData.map((item, idx) => (
          <Grid item xs={12} sm={6} md={3} key={idx}>
            <StatCard title={item.metric} noChart>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {typeof item.value === 'number' && item.value < 10
                  ? formatPercent(item.value)
                  : item.value.toFixed(2)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Target: {typeof item.target === 'number' && item.target < 10 ? formatPercent(item.target) : item.target}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color:
                    item.status === 'excellent'
                      ? 'success.main'
                      : item.status === 'good'
                      ? 'info.main'
                      : 'warning.main',
                  fontWeight: 600,
                }}
              >
                {item.status === 'excellent' ? 'Excellent' : item.status === 'good' ? 'Good' : 'Warning'}
              </Typography>
            </StatCard>
          </Grid>
        ))}

        {/* Capital Evolution */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Capital Evolution
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Equity Curve
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={capitalEvolutionData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => formatUsd(value)} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="capital"
                    stroke="#9e9e9e"
                    name="Starting Capital"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="equity"
                    stroke="#4caf50"
                    name="Current Equity"
                    strokeWidth={3}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Position Sizing Analysis */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Position Sizing Analysis
          </Typography>
        </Grid>

        {positionSizingData.map((item, idx) => (
          <Grid item xs={12} sm={6} md={4} key={idx}>
            <StatCard title={`${item.size} Position Size`} noChart>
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

        {/* Drawdown Analysis */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Drawdown Analysis
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Drawdown & Recovery Over Time
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={drawdownData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="drawdown" fill="#f44336" name="Drawdown %" />
                  <Bar dataKey="recovery" fill="#4caf50" name="Recovery %" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}
