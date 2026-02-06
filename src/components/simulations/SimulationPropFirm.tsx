import { useState, useMemo } from 'react'
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  FormControlLabel,
  Radio,
  RadioGroup,
  Grid,
  LinearProgress,
} from '@mui/material'
import { PlayArrow as PlayIcon, Refresh as RefreshIcon, Stop as StopIcon } from '@mui/icons-material'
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
import { useSession } from '../../context/SessionContext'
import {
  runMultiplePropFirmSimulations,
  groupTradesByDay,
  type PropFirmParams,
  type PropFirmRunResult,
} from '../../utils/propFirmSimulation'

const DEFAULT_CAPITAL = 50000
const DEFAULT_TARGET = 53000
const DEFAULT_STOP = 47500
const DEFAULT_CONSISTENCY = 30
const DEFAULT_MIN_DAYS = 7
const NUM_SIMULATIONS = 30

type Phase = 'form' | 'running' | 'results'

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)
}

function getBarColor(percent: number): string {
  if (percent < 20) return '#d32f2f' // red
  if (percent < 40) return '#f9a825' // yellow
  if (percent < 50) return '#9ccc65' // light green
  if (percent < 75) return '#2e7d32' // green
  return '#1565c0' // dark blue
}

export function SimulationPropFirm() {
  const { currentSession } = useSession()
  const trades = currentSession?.trades ?? []

  const [phase, setPhase] = useState<Phase>('form')
  const [capital, setCapital] = useState(DEFAULT_CAPITAL)
  const [target, setTarget] = useState(DEFAULT_TARGET)
  const [stop, setStop] = useState(DEFAULT_STOP)
  const [consistencyRule, setConsistencyRule] = useState(DEFAULT_CONSISTENCY)
  const [minTradingDays, setMinTradingDays] = useState(DEFAULT_MIN_DAYS)
  const [stopType, setStopType] = useState<'static' | 'trailing'>('static')
  const [results, setResults] = useState<PropFirmRunResult[]>([])

  const dayGroups = useMemo(() => groupTradesByDay(trades), [trades])

  const handleRun = () => {
    setPhase('running')
    const params: PropFirmParams = {
      capital,
      target,
      stop,
      consistencyRulePercent: consistencyRule,
      minTradingDays,
      stopType,
    }
    // Always try to run multiple simulations, but engine will decide based on data
    setTimeout(() => {
      const next = runMultiplePropFirmSimulations(trades, params, NUM_SIMULATIONS)
      setResults(next)
      setPhase('results')
    }, 0)
  }

  const handleRestart = () => {
    setResults([])
    setPhase('form')
  }

  const passed = results.filter((r) => r.passed).length
  const failed = results.filter((r) => !r.passed).length
  const successPercent = results.length > 0 ? (passed / results.length) * 100 : 0

  const chartData = useMemo(() => {
    if (results.length === 0) return []
    const maxSteps = Math.max(...results.map((r) => r.equityCurve.length))
    const points: { step: number; [key: string]: number }[] = []
    for (let s = 0; s < maxSteps; s++) {
      const point: { step: number; [key: string]: number } = { step: s }
      results.forEach((r, i) => {
        const v = r.equityCurve[s]?.value
        if (v !== undefined) point[`run${i}`] = v
      })
      points.push(point)
    }
    return points
  }, [results])

  if (phase === 'form') {
    return (
      <Box>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
          Simulace Prop Firm evaluace na základě vašich obchodů. Zadejte parametry a spusťte
          simulaci.
        </Typography>

        <Paper variant="outlined" sx={{ p: 3, borderRadius: 1.5, mb: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
            Parametry evaluace
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                label="Capital (USD)"
                type="number"
                value={capital}
                onChange={(e) => setCapital(Number(e.target.value) || 0)}
                fullWidth
                size="small"
                inputProps={{ min: 0, step: 1000 }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                label="Target (USD)"
                type="number"
                value={target}
                onChange={(e) => setTarget(Number(e.target.value) || 0)}
                fullWidth
                size="small"
                inputProps={{ min: 0, step: 1000 }}
                helperText="Částka k dosažení pro úspěch"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                label="Stop (USD)"
                type="number"
                value={stop}
                onChange={(e) => setStop(Number(e.target.value) || 0)}
                fullWidth
                size="small"
                inputProps={{ min: 0, step: 500 }}
                helperText="Při dosažení = selhání"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                label="Consistency rule (%)"
                type="number"
                value={consistencyRule}
                onChange={(e) => setConsistencyRule(Number(e.target.value) || 0)}
                fullWidth
                size="small"
                inputProps={{ min: 0, max: 100, step: 5 }}
                helperText="Max. zisk na 1 obchod (% z (Target − Capital))"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                label="Min. trading days"
                type="number"
                value={minTradingDays}
                onChange={(e) => setMinTradingDays(Number(e.target.value) || 0)}
                fullWidth
                size="small"
                inputProps={{ min: 1, step: 1 }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                Stop typ
              </Typography>
              <RadioGroup
                row
                value={stopType}
                onChange={(e) => setStopType(e.target.value as 'static' | 'trailing')}
              >
                <FormControlLabel value="static" control={<Radio size="small" />} label="Static" />
                <FormControlLabel value="trailing" control={<Radio size="small" />} label="Trailing" />
              </RadioGroup>
              <Typography variant="caption" color="text.secondary">
                Trailing posouvá stop s výdělkem (vyžaduje Max equity u obchodů)
              </Typography>
            </Grid>
          </Grid>

          <Box sx={{ mt: 3, display: 'flex', gap: 2, alignItems: 'center' }}>
            <Button
              variant="contained"
              startIcon={<PlayIcon />}
              onClick={handleRun}
              disabled={trades.length === 0}
            >
              Spustit simulaci
            </Button>
            {trades.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                Přidejte obchody v Journalu pro simulaci.
              </Typography>
            )}
            {trades.length > 0 && (
              <Typography variant="body2" color="text.secondary">
                Simulace poběží přes všechny dostupné obchody. Pokud není možné dosáhnout targetu,
                poběží pouze jedna simulace.
              </Typography>
            )}
          </Box>
        </Paper>
      </Box>
    )
  }

  if (phase === 'running') {
    return (
      <Box sx={{ py: 8, textAlign: 'center' }}>
        <LinearProgress sx={{ maxWidth: 400, mx: 'auto', mb: 3 }} />
        <Typography variant="h6" sx={{ mb: 1 }}>Simulace stále probíhá</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Probíhá analýza vašich obchodů a simulace Prop Firm evaluace...
        </Typography>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={handleRestart}>
          Restartovat simulaci
        </Button>
      </Box>
    )
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={handleRestart}>
          Restartovat simulaci
        </Button>
      </Box>

      {results.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 1.5, bgcolor: 'action.hover' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Informace o simulaci
          </Typography>
          <Typography variant="body2">
            Finální equity: <strong>{formatCurrency(results[0].finalEquity)}</strong> | Target:{' '}
            <strong>{formatCurrency(target)}</strong> | Stop:{' '}
            <strong>{formatCurrency(stop)}</strong>
          </Typography>
          <Typography variant="body2">
            Obchodních dnů: <strong>{results[0].tradingDays}</strong> | Min. požadováno:{' '}
            <strong>{minTradingDays}</strong>
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            Status:{' '}
            <strong
              style={{
                color: results[0].passed ? '#2e7d32' : '#d32f2f',
              }}
            >
              {results[0].passed ? 'Úspěch' : 'Selhání'}
            </strong>
            {!results[0].passed && results[0].finalEquity > stop && (
              <span style={{ color: '#666', marginLeft: '8px' }}>
                (Equity nikdy nedosáhla targetu)
              </span>
            )}
            {!results[0].passed && results[0].finalEquity <= stop && (
              <span style={{ color: '#666', marginLeft: '8px' }}>
                (Equity dosáhla stop úrovně)
              </span>
            )}
          </Typography>
        </Paper>
      )}

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="body2" color="text.secondary">Úspěšné</Typography>
            <Typography variant="h4" color="success.main">{passed}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="body2" color="text.secondary">Selhané</Typography>
            <Typography variant="h4" color="error.main">{failed}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="body2" color="text.secondary">Úspěšnost</Typography>
            <Typography variant="h4">{successPercent.toFixed(1)} %</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="body2" color="text.secondary">Počet simulací</Typography>
            <Typography variant="h4">{results.length}</Typography>
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Úspěšnost evaluací</Typography>
          <Box
            sx={{
              height: 32,
              borderRadius: 1,
              bgcolor: 'action.hover',
              overflow: 'hidden',
              display: 'flex',
            }}
          >
            <Box
              sx={{
                width: `${Math.min(100, successPercent)}%`,
                bgcolor: getBarColor(successPercent),
                transition: 'width 0.3s ease, background-color 0.3s ease',
              }}
            />
          </Box>
          <Typography variant="caption" color="text.secondary">
            0–20 % červená · 20–40 % žlutá · 40–50 % světle zelená · 50–75 % zelená · 75 %+ modrá
          </Typography>
        </Grid>

        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle2" sx={{ mb: 2 }}>Equity curve (po simulacích)</Typography>
            <Box sx={{ height: 360 }}>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.3)" />
                    <XAxis dataKey="step" name="Krok" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => [`${Number(v).toFixed(0)} USD`, 'Equity']} />
                    <Legend />
                    {results.slice(0, 15).map((_, i) => (
                      <Line
                        key={i}
                        type="monotone"
                        dataKey={`run${i}`}
                        strokeWidth={1}
                        dot={false}
                        name={results[i].passed ? `Run ${i + 1} ✓` : `Run ${i + 1}`}
                        connectNulls
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <Typography color="text.secondary">Žádná data</Typography>
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}
