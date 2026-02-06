import { useMemo } from 'react'
import { Box, Paper, Typography } from '@mui/material'
import type { ReactNode } from 'react'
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
  ScatterChart,
  Scatter,
} from 'recharts'
import type { MonteCarloResults } from '../../utils/monteCarloSimulation'
import {
  calculateEquityCurvePercentiles,
  calculateDrawdownPercentiles,
  type EquityCurvePercentileData,
} from '../../utils/monteCarloStats'

interface MonteCarloChartsProps {
  results: MonteCarloResults
  tooltip?: ReactNode
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)
}

function formatNumber(n: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n)
}

/**
 * Create histogram data from array of values
 */
function createHistogram(
  values: number[],
  bins: number,
  formatLabel: (min: number, max: number) => string
): Array<{ range: string; count: number }> {
  if (values.length === 0) return []
  const min = Math.min(...values)
  const max = Math.max(...values)
  const binSize = (max - min) / bins
  const histogram: Array<{ range: string; count: number }> = []

  for (let i = 0; i < bins; i++) {
    const binStart = min + i * binSize
    const binEnd = binStart + binSize
    const count = values.filter((v) => v >= binStart && (i === bins - 1 ? v <= binEnd : v < binEnd)).length
    histogram.push({
      range: formatLabel(binStart, binEnd),
      count,
    })
  }
  return histogram
}

export function EquityCurveFanChart({ results, tooltip }: MonteCarloChartsProps) {
  const percentileData = useMemo(
    () => calculateEquityCurvePercentiles(results.simulations),
    [results.simulations]
  )

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Equity Curve Fan Chart (Percentile Bands)
        </Typography>
        {tooltip}
      </Box>
      <Box sx={{ height: 400 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={percentileData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.3)" />
            <XAxis dataKey="step" name="Trade Step" />
            <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip
              formatter={(value: number) => formatCurrency(value)}
              labelFormatter={(step) => `Trade ${step}`}
            />
            <Area
              type="monotone"
              dataKey="p5"
              stackId="1"
              stroke="none"
              fill="#ffcccc"
              fillOpacity={0.3}
            />
            <Area
              type="monotone"
              dataKey="p25"
              stackId="1"
              stroke="none"
              fill="#ffdd99"
              fillOpacity={0.3}
            />
            <Area
              type="monotone"
              dataKey="p50"
              stackId="1"
              stroke="none"
              fill="#99ddff"
              fillOpacity={0.3}
            />
            <Area
              type="monotone"
              dataKey="p75"
              stackId="1"
              stroke="none"
              fill="#99ff99"
              fillOpacity={0.3}
            />
            <Area
              type="monotone"
              dataKey="p95"
              stackId="1"
              stroke="none"
              fill="#ccffcc"
              fillOpacity={0.3}
            />
            <Line
              type="monotone"
              dataKey="p50"
              stroke="#2196f3"
              strokeWidth={2}
              dot={false}
              name="Median"
            />
            <Line
              type="monotone"
              dataKey="worst"
              stroke="#f44336"
              strokeWidth={1}
              strokeDasharray="5 5"
              dot={false}
              name="Worst"
            />
            <Line
              type="monotone"
              dataKey="best"
              stroke="#4caf50"
              strokeWidth={1}
              strokeDasharray="5 5"
              dot={false}
              name="Best"
            />
            <Legend />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}

export function FinalEquityHistogram({ results, tooltip }: MonteCarloChartsProps) {
  const histogramData = useMemo(() => {
    const equities = results.simulations.map((s) => s.finalEquity)
    return createHistogram(equities, 30, (min, max) => `${formatCurrency(min)} - ${formatCurrency(max)}`)
  }, [results.simulations])

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Final Equity Distribution
        </Typography>
        {tooltip}
      </Box>
      <Box sx={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={histogramData} margin={{ top: 5, right: 20, left: 10, bottom: 80 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" angle={-45} textAnchor="end" height={100} />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#2196f3" />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}

export function MaxDrawdownHistogram({ results, tooltip }: MonteCarloChartsProps) {
  const histogramData = useMemo(() => {
    const drawdowns = results.simulations.map((s) => s.maxDrawdown)
    return createHistogram(drawdowns, 20, (min, max) => `${formatNumber(min)}% - ${formatNumber(max)}%`)
  }, [results.simulations])

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Max Drawdown Distribution
        </Typography>
        {tooltip}
      </Box>
      <Box sx={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={histogramData} margin={{ top: 5, right: 20, left: 10, bottom: 80 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" angle={-45} textAnchor="end" height={100} />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#f44336" />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}

export function DrawdownOverTime({ results, tooltip }: MonteCarloChartsProps) {
  const percentileData = useMemo(
    () => calculateDrawdownPercentiles(results.simulations),
    [results.simulations]
  )

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Drawdown Over Time (Percentile Bands)
        </Typography>
        {tooltip}
      </Box>
      <Box sx={{ height: 400 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={percentileData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.3)" />
            <XAxis dataKey="step" name="Trade Step" />
            <YAxis tickFormatter={(v) => `${formatNumber(v)}%`} />
            <Tooltip
              formatter={(value: number) => `${formatNumber(value)}%`}
              labelFormatter={(step) => `Trade ${step}`}
            />
            <Area
              type="monotone"
              dataKey="p5"
              stackId="1"
              stroke="none"
              fill="#ccffcc"
              fillOpacity={0.3}
            />
            <Area
              type="monotone"
              dataKey="p25"
              stackId="1"
              stroke="none"
              fill="#99ff99"
              fillOpacity={0.3}
            />
            <Area
              type="monotone"
              dataKey="p50"
              stackId="1"
              stroke="none"
              fill="#ffdd99"
              fillOpacity={0.3}
            />
            <Area
              type="monotone"
              dataKey="p75"
              stackId="1"
              stroke="none"
              fill="#ffcccc"
              fillOpacity={0.3}
            />
            <Area
              type="monotone"
              dataKey="p95"
              stackId="1"
              stroke="none"
              fill="#ff9999"
              fillOpacity={0.3}
            />
            <Line
              type="monotone"
              dataKey="p50"
              stroke="#f9a825"
              strokeWidth={2}
              dot={false}
              name="Median"
            />
            <Line
              type="monotone"
              dataKey="worst"
              stroke="#d32f2f"
              strokeWidth={1}
              strokeDasharray="5 5"
              dot={false}
              name="Worst"
            />
            <Legend />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}

export function CumulativeReturnHistogram({ results, tooltip }: MonteCarloChartsProps) {
  const histogramData = useMemo(() => {
    const returns = results.simulations.map((s) => s.totalReturn * 100) // Convert to percentage
    return createHistogram(returns, 30, (min, max) => `${formatNumber(min)}% - ${formatNumber(max)}%`)
  }, [results.simulations])

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Cumulative Return Distribution
        </Typography>
        {tooltip}
      </Box>
      <Box sx={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={histogramData} margin={{ top: 5, right: 20, left: 10, bottom: 80 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" angle={-45} textAnchor="end" height={100} />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#9c27b0" />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}

export function RiskReturnScatter({ results, tooltip }: MonteCarloChartsProps) {
  const scatterData = useMemo(() => {
    return results.simulations.map((sim) => ({
      maxDrawdown: sim.maxDrawdown,
      finalEquity: sim.finalEquity,
      cagr: sim.cagr,
    }))
  }, [results.simulations])

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Risk-Return Scatter Plot
        </Typography>
        {tooltip}
      </Box>
      <Box sx={{ height: 400 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey="maxDrawdown"
              name="Max Drawdown"
              unit="%"
              label={{ value: 'Max Drawdown (%)', position: 'insideBottom', offset: -5 }}
            />
            <YAxis
              type="number"
              dataKey="finalEquity"
              name="Final Equity"
              tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
              label={{ value: 'Final Equity (USD)', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              formatter={(value: number, name: string) => {
                if (name === 'Final Equity') return formatCurrency(value)
                if (name === 'Max Drawdown') return `${formatNumber(value)}%`
                if (name === 'CAGR') return `${formatNumber(value)}%`
                return value
              }}
            />
            <Scatter
              name="Simulations"
              data={scatterData}
              fill="#2196f3"
              fillOpacity={0.6}
            />
            <Legend />
          </ScatterChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}

export function DrawdownDurationHistogram({ results, tooltip }: MonteCarloChartsProps) {
  const histogramData = useMemo(() => {
    // Calculate drawdown duration for each simulation
    const durations: number[] = []
    for (const sim of results.simulations) {
      let maxDuration = 0
      let currentDuration = 0
      let inDrawdown = false

      for (let i = 1; i < sim.equityCurve.length; i++) {
        const prev = sim.equityCurve[i - 1]
        const curr = sim.equityCurve[i]

        if (curr.equity < prev.peak) {
          if (!inDrawdown) {
            inDrawdown = true
            currentDuration = 1
          } else {
            currentDuration++
          }
          maxDuration = Math.max(maxDuration, currentDuration)
        } else if (curr.equity >= prev.peak) {
          inDrawdown = false
          currentDuration = 0
        }
      }
      durations.push(maxDuration)
    }

    return createHistogram(durations, 20, (min, max) => `${Math.round(min)} - ${Math.round(max)} trades`)
  }, [results.simulations])

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Drawdown Duration Distribution
        </Typography>
        {tooltip}
      </Box>
      <Box sx={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={histogramData} margin={{ top: 5, right: 20, left: 10, bottom: 80 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" angle={-45} textAnchor="end" height={100} />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#ff9800" />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}

export function StreakAnalysisChart({ results }: MonteCarloChartsProps) {
  const streakData = useMemo(() => {
    const losingStreaks = results.simulations.map((s) => s.longestLosingStreak)
    const winningStreaks = results.simulations.map((s) => s.longestWinningStreak)
    const maxStreak = Math.max(
      ...losingStreaks,
      ...winningStreaks
    )
    const bins = Math.min(20, maxStreak + 1)

    const losingHist = createHistogram(
      losingStreaks,
      bins,
      (min, max) => `${Math.round(min)} - ${Math.round(max)}`
    )
    const winningHist = createHistogram(
      winningStreaks,
      bins,
      (min, max) => `${Math.round(min)} - ${Math.round(max)}`
    )

    // Combine into single dataset
    const combined: Array<{ range: string; losing: number; winning: number }> = []
    const allRanges = new Set([...losingHist.map((h) => h.range), ...winningHist.map((h) => h.range)])
    for (const range of allRanges) {
      combined.push({
        range,
        losing: losingHist.find((h) => h.range === range)?.count ?? 0,
        winning: winningHist.find((h) => h.range === range)?.count ?? 0,
      })
    }
    return combined.sort((a, b) => a.range.localeCompare(b.range))
  }, [results.simulations])

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Streak Analysis
        </Typography>
        {tooltip}
      </Box>
      <Box sx={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={streakData} margin={{ top: 5, right: 20, left: 10, bottom: 80 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" angle={-45} textAnchor="end" height={100} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="losing" fill="#f44336" name="Longest Losing Streak" />
            <Bar dataKey="winning" fill="#4caf50" name="Longest Winning Streak" />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}
