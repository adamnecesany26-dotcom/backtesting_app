import { Box, Grid, Typography, Paper } from '@mui/material'
import { StatCard } from '../dashboard/StatCard'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts'

const formatPercent = (n: number) => `${n.toFixed(1)}%`

// Mock data: Sentiment analysis
const sentimentData = [
  { period: 'Leden', bullish: 52, bearish: 28, neutral: 20 },
  { period: 'Únor', bullish: 58, bearish: 22, neutral: 20 },
  { period: 'Březen', bullish: 55, bearish: 25, neutral: 20 },
  { period: 'Duben', bullish: 62, bearish: 18, neutral: 20 },
  { period: 'Květen', bullish: 60, bearish: 20, neutral: 20 },
]

// Mock data: Trend performance
const trendPerformanceData = [
  { trend: 'Uptrend', trades: 45, winRate: 68.9, avgPnl: 1450, totalPnl: 65250 },
  { trend: 'Downtrend', trades: 38, winRate: 55.3, avgPnl: 1200, totalPnl: 45600 },
  { trend: 'Sideways', trades: 22, winRate: 45.5, avgPnl: 850, totalPnl: 18700 },
]

// Mock data: HTF (Higher Timeframe) analysis
const htfData = [
  { timeframe: 'Daily', trades: 65, winRate: 64.6, totalPnl: 89500 },
  { timeframe: '4H', trades: 28, winRate: 57.1, totalPnl: 31200 },
  { timeframe: '1H', trades: 12, winRate: 50.0, totalPnl: 10850 },
]

// Mock data: Technical indicators effectiveness
const indicatorData = [
  { indicator: 'RSI', effectiveness: 72, usage: 45 },
  { indicator: 'MACD', effectiveness: 68, usage: 52 },
  { indicator: 'Bollinger Bands', effectiveness: 65, usage: 38 },
  { indicator: 'Moving Averages', effectiveness: 70, usage: 58 },
  { indicator: 'Support/Resistance', effectiveness: 75, usage: 62 },
]

// Mock data: Market structure performance
const marketStructureData = [
  { structure: 'Breakout', trades: 35, winRate: 62.9, totalPnl: 48900 },
  { structure: 'Pullback', trades: 42, winRate: 66.7, totalPnl: 56200 },
  { structure: 'Reversal', trades: 28, winRate: 53.6, totalPnl: 28650 },
]

export function AnalyticsTechnicals() {
  return (
    <Box>
      <Grid container spacing={2}>
        {/* Sentiment Analysis */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 1 }}>
            Market Sentiment Analysis
          </Typography>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Current Sentiment" noChart>
            <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
              Bullish
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {formatPercent(60)} bullish
            </Typography>
          </StatCard>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Sentiment Trades" noChart>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              105
            </Typography>
            <Typography variant="body2" color="text.secondary">
              total trades
            </Typography>
          </StatCard>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Bullish Win Rate" noChart>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {formatPercent(65.2)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              in bullish conditions
            </Typography>
          </StatCard>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Bearish Win Rate" noChart>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {formatPercent(52.8)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              in bearish conditions
            </Typography>
          </StatCard>
        </Grid>

        {/* Sentiment Chart */}
        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Sentiment Over Time
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sentimentData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="bullish"
                    stroke="#4caf50"
                    name="Bullish %"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="bearish"
                    stroke="#f44336"
                    name="Bearish %"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="neutral"
                    stroke="#9e9e9e"
                    name="Neutral %"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Trend Performance */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Trend Performance
          </Typography>
        </Grid>

        {trendPerformanceData.map((item, idx) => (
          <Grid item xs={12} sm={6} md={4} key={idx}>
            <StatCard title={item.trend} noChart>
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
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  minimumFractionDigits: 0,
                }).format(item.totalPnl)}
              </Typography>
            </StatCard>
          </Grid>
        ))}

        {/* Trend Performance Chart */}
        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Trend Performance Comparison
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendPerformanceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="trend" />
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

        {/* HTF Analysis */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Higher Timeframe Analysis
          </Typography>
        </Grid>

        {htfData.map((item, idx) => (
          <Grid item xs={12} sm={6} md={4} key={idx}>
            <StatCard title={item.timeframe} noChart>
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
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  minimumFractionDigits: 0,
                }).format(item.totalPnl)}
              </Typography>
            </StatCard>
          </Grid>
        ))}

        {/* Technical Indicators Effectiveness */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Technical Indicators Effectiveness
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Indicator Performance Radar
            </Typography>
            <Box sx={{ height: 400 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={indicatorData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="indicator" />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} />
                  <Radar
                    name="Effectiveness"
                    dataKey="effectiveness"
                    stroke="#2196f3"
                    fill="#2196f3"
                    fillOpacity={0.6}
                  />
                  <Radar
                    name="Usage"
                    dataKey="usage"
                    stroke="#4caf50"
                    fill="#4caf50"
                    fillOpacity={0.6}
                  />
                  <Legend />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Market Structure Performance */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 2 }}>
            Market Structure Performance
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
              Market Structure Comparison
            </Typography>
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={marketStructureData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="structure" />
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
      </Grid>
    </Box>
  )
}
