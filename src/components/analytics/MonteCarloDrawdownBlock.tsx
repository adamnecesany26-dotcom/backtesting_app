import { useState, useMemo } from 'react'
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  LinearProgress,
} from '@mui/material'
import { PlayArrow as PlayIcon } from '@mui/icons-material'
import {
  runMonteCarloDrawdown,
  type MonteCarloDrawdownParams,
  type DrawdownSimulationResults,
} from '../../utils/monteCarloDrawdownSimulation'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

const DEFAULT_SIMULATIONS = 10000
const DEFAULT_STARTING_EQUITY_R = 0
const DEFAULT_RUIN_THRESHOLD_R = -5

function createHistogram(
  values: number[],
  bins: number,
  formatLabel: (min: number, max: number) => string
): Array<{ range: string; count: number }> {
  if (values.length === 0) return []
  const min = Math.min(...values)
  const max = Math.max(...values)
  if (min === max) {
    return [{ range: formatLabel(min, max), count: values.length }]
  }
  const binSize = (max - min) / bins
  const out: Array<{ range: string; count: number }> = []
  for (let i = 0; i < bins; i++) {
    const binStart = min + i * binSize
    const binEnd = binStart + binSize
    const count = values.filter(
      (v) => v >= binStart && (i === bins - 1 ? v <= binEnd : v < binEnd)
    ).length
    out.push({ range: formatLabel(binStart, binEnd), count })
  }
  return out
}

function formatR(n: number): string {
  if (n === -1) return '-1R'
  if (n === 0) return '0R'
  return `${n.toFixed(2)}R`
}

interface MonteCarloDrawdownBlockProps {
  tradesR: number[]
}

export function MonteCarloDrawdownBlock({ tradesR }: MonteCarloDrawdownBlockProps) {
  const [simulations, setSimulations] = useState(DEFAULT_SIMULATIONS)
  const [startingEquityR, setStartingEquityR] = useState(DEFAULT_STARTING_EQUITY_R)
  const [ruinThresholdR, setRuinThresholdR] = useState(DEFAULT_RUIN_THRESHOLD_R)
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState<DrawdownSimulationResults | null>(null)

  const handleRun = () => {
    if (tradesR.length === 0) return
    setRunning(true)
    setResults(null)
    setTimeout(() => {
      const params: Partial<MonteCarloDrawdownParams> = {
        simulations,
        starting_equity_R: startingEquityR,
        capital_ruin_threshold_R: ruinThresholdR,
      }
      const res = runMonteCarloDrawdown(tradesR, params)
      setResults(res)
      setRunning(false)
    }, 0)
  }

  const maxDrawdownHistogram = useMemo(() => {
    if (!results) return []
    const values = results.outcomes.map((o) => o.max_drawdown)
    return createHistogram(values, 25, (a, b) => `${a.toFixed(1)}R - ${b.toFixed(1)}R`)
  }, [results])

  const maxStreakHistogram = useMemo(() => {
    if (!results) return []
    const values = results.outcomes.map((o) => o.max_losing_streak)
    const maxVal = Math.max(...values, 0)
    const bins = Math.min(20, Math.max(1, Math.ceil(maxVal)))
    return createHistogram(values, bins, (a, b) => `${Math.round(a)} - ${Math.round(b)}`)
  }, [results])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="body2" color="text.secondary">
        Monte Carlo v jednotkách R: odhad nejhoršího drawdownu, sérií ztrát a pravděpodobnosti zkázy
        (equity ≤ práh). Obchody se v každé simulaci náhodně permutují.
      </Typography>

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
          Parametry
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              type="number"
              label="Počet simulací"
              value={simulations}
              onChange={(e) => setSimulations(Math.max(1, parseInt(e.target.value, 10) || 0))}
              inputProps={{ min: 100, max: 100000, step: 1000 }}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              type="number"
              label="Počáteční equity (R)"
              value={startingEquityR}
              onChange={(e) => setStartingEquityR(parseFloat(e.target.value) || 0)}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              type="number"
              label="Práh zkázy (R)"
              value={ruinThresholdR}
              onChange={(e) => setRuinThresholdR(parseFloat(e.target.value) ?? -5)}
              size="small"
              helperText="Equity ≤ tento práh = zkáza"
            />
          </Grid>
        </Grid>
        <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button
            variant="contained"
            startIcon={<PlayIcon />}
            onClick={handleRun}
            disabled={running || tradesR.length === 0}
          >
            {running ? 'Běží…' : 'Spustit simulaci'}
          </Button>
          <Typography variant="body2" color="text.secondary">
            Obchodů (R): {tradesR.length}
          </Typography>
        </Box>
        {running && <LinearProgress sx={{ mt: 2 }} />}
      </Paper>

      {results && (
        <>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 1.5,
                  borderColor: results.ruin_probability > 0.1 ? 'error.main' : 'divider',
                  borderWidth: results.ruin_probability > 0.1 ? 2 : 1,
                }}
              >
                <Typography variant="overline" color="text.secondary">
                  Pravděpodobnost zkázy
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                  {(results.ruin_probability * 100).toFixed(2)}%
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {results.outcomes.filter((o) => o.ruined).length} / {results.params.simulations}{' '}
                  simulací
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                <Typography variant="overline" color="text.secondary">
                  Max drawdown (medián)
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  {formatR(results.max_drawdown_median)}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                <Typography variant="overline" color="text.secondary">
                  Max drawdown (75. percentil)
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  {formatR(results.max_drawdown_p75)}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                <Typography variant="overline" color="text.secondary">
                  Max drawdown (90. percentil)
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  {formatR(results.max_drawdown_p90)}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                <Typography variant="overline" color="text.secondary">
                  Max drawdown (nejhorší)
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }} color="error.main">
                  {formatR(results.max_drawdown_worst)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                <Typography variant="overline" color="text.secondary">
                  Max série ztrát (medián)
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  {results.max_losing_streak_median.toFixed(0)}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                <Typography variant="overline" color="text.secondary">
                  Max série ztrát (75. percentil)
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  {results.max_losing_streak_p75.toFixed(0)}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                <Typography variant="overline" color="text.secondary">
                  Max série ztrát (90. percentil)
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  {results.max_losing_streak_p90.toFixed(0)}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                <Typography variant="overline" color="text.secondary">
                  Max série ztrát (nejhorší)
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }} color="error.main">
                  {results.max_losing_streak_worst}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Rozložení maximálního drawdownu (R)
            </Typography>
            <Box sx={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={maxDrawdownHistogram}
                  margin={{ top: 5, right: 20, left: 10, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" angle={-45} textAnchor="end" height={60} tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="var(--mui-palette-primary-main)" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Rozložení maximální série ztrát (počet obchodů)
            </Typography>
            <Box sx={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={maxStreakHistogram}
                  margin={{ top: 5, right: 20, left: 10, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" angle={-45} textAnchor="end" height={60} tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="var(--mui-palette-secondary-main)" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </>
      )}

      {!results && !running && tradesR.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Přidej obchody s vyplněným R (SL a TP), poté spusť simulaci.
        </Typography>
      )}
    </Box>
  )
}
