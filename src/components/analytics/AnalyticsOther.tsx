import { Box, Grid, Typography, Paper } from '@mui/material'
import { StatCard } from '../dashboard/StatCard'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ScatterChart,
  Scatter,
} from 'recharts'

const formatUsd = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)

const formatPercent = (n: number) => `${n.toFixed(1)}%`

// Mock data: Day of week performance
const dayOfWeekData = [
  { day: 'Pondělí', trades: 18, winRate: 61.1, totalPnl: 22100 },
  { day: 'Úterý', trades: 22, winRate: 63.6, totalPnl: 26800 },
  { day: 'Středa', trades: 20, winRate: 65.0, totalPnl: 24500 },
  { day: 'Čtvrtek', trades: 25, winRate: 64.0, totalPnl: 30500 },
  { day: 'Pátek', trades: 20, winRate: 60.0, totalPnl: 24000 },
]

// Mock data: Market session performance
const sessionPerformanceData = [
  { session: 'Asian', trades: 15, winRate: 53.3, totalPnl: 16200 },
  { session: 'European', trades: 35, winRate: 65.7, totalPnl: 45200 },
  { session: 'US', trades: 55, winRate: 63.6, totalPnl: 69800 },
]

// Mock data: Trade duration analysis
const durationAnalysisData = [
  { duration: '< 1h', trades: 28, winRate: 57.1, avgPnl: 850 },
  { duration: '1-4h', trades: 45, winRate: 66.7, avgPnl: 1350 },
  { duration: '4-8h', trades: 22, winRate: 63.6, avgPnl: 1200 },
  { duration: '> 8h', trades: 10, winRate: 50.0, avgPnl: 1100 },
]

// Mock data: Symbol performance
const symbolPerformanceData = [
  { symbol: 'EUR/USD', trades: 35, winRate: 65.7, totalPnl: 48200 },
  { symbol: 'GBP/USD', trades: 28, winRate: 60.7, totalPnl: 34200 },
  { symbol: 'USD/JPY', trades: 22, winRate: 59.1, totalPnl: 26100 },
  { symbol: 'AUD/USD', trades: 20, winRate: 55.0, totalPnl: 19800 },
]

// Mock data: Emotional state correlation
const emotionalStateData = [
  { state: 'Confident', trades: 45, winRate: 68.9, totalPnl: 62300 },
  { state: 'Neutral', trades: 38, winRate: 60.5, totalPnl: 45800 },
  { state: 'Cautious', trades: 22, winRate: 54.5, totalPnl: 24100 },
]

// Mock data: Trade frequency vs performance
const frequencyPerformanceData = [
  { frequency: '1-2/day', winRate: 66.7, avgPnl: 1450 },
  { frequency: '3-5/day', winRate: 63.2, avgPnl: 1200 },
  { frequency: '6-10/day', winRate: 58.5, avgPnl: 980 },
  { frequency: '>10/day', winRate: 52.3, avgPnl: 750 },
]

export function AnalyticsOther() {
  return (
    <Box>
      <Grid container spacing={2}>
        {/* Day of Week Performance */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 1 }}>
            Day of Week Performance
          </Typography>
        </Grid>

        {dayOfWeekData.map((item) => (
          <Grid item xs={12} sm={6} md={2.4} key={item.day} sx={{ flexBasis: { md: '19.2%' }, maxWidth: { md: '19.2%' } }}>
            <StatCard title={item.day} noChart>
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

        {/* Day of Week Chart */}
        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Performance by Day of Week
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dayOfWeekData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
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

        {/* Market Session Performance */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Market Session Performance
          </Typography>
        </Grid>

        {sessionPerformanceData.map((item) => (
          <Grid item xs={12} sm={6} md={4} key={item.session}>
            <StatCard title={item.session} noChart>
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

        {/* Trade Duration Analysis */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Trade Duration Analysis
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Performance by Trade Duration
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={durationAnalysisData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="duration" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="winRate" fill="#2196f3" name="Win Rate %" />
                  <Bar yAxisId="right" dataKey="avgPnl" fill="#4caf50" name="Avg P/L" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Symbol Performance */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Symbol Performance
          </Typography>
        </Grid>

        {symbolPerformanceData.map((item) => (
          <Grid item xs={12} sm={6} md={3} key={item.symbol}>
            <StatCard title={item.symbol} noChart>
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

        {/* Emotional State Correlation */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Emotional State Correlation
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Performance by Emotional State
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={emotionalStateData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="state" />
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

        {/* Trade Frequency vs Performance */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Trade Frequency vs Performance
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Frequency Impact Analysis
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="avgPnl"
                    name="Avg P/L"
                    label={{ value: 'Average P/L (USD)', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="winRate"
                    name="Win Rate"
                    label={{ value: 'Win Rate (%)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter name="Frequency Groups" data={frequencyPerformanceData} fill="#2196f3" />
                  <Legend />
                </ScatterChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}
