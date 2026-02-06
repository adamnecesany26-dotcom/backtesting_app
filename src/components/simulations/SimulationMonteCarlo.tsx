import { useState, useMemo, useEffect } from 'react'
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  FormControl,

  
  InputLabel,
  Select,
  MenuItem,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  LinearProgress,
  Chip,
  Divider,
  Tooltip,
  IconButton,
} from '@mui/material'
import {
  PlayArrow as PlayIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  ExpandMore as ExpandMoreIcon,
  HelpOutline as HelpIcon,
} from '@mui/icons-material'
import { useSession } from '../../context/SessionContext'
import {
  runMonteCarloSimulation,
  createMonteCarloResults,
  type MonteCarloParams,
  type MonteCarloResults,
} from '../../utils/monteCarloSimulation'
import { exportToJSON, exportToCSV, exportToMarkdown } from '../../utils/monteCarloExport'
import {
  EquityCurveFanChart,
  FinalEquityHistogram,
  MaxDrawdownHistogram,
  DrawdownOverTime,
  CumulativeReturnHistogram,
  RiskReturnScatter,
  DrawdownDurationHistogram,
  StreakAnalysisChart,
} from './MonteCarloCharts'

// Default values optimized for MNQ futures trading
const DEFAULT_STARTING_CAPITAL = 50000
const DEFAULT_NUM_SIMULATIONS = 1000
const DEFAULT_NUM_TRADES = 150 // Typical for active day trading
const DEFAULT_AVG_WIN = 200 // Typical win for MNQ (1 contract, ~4 point move)
const DEFAULT_AVG_LOSS = 120 // Typical loss for MNQ (1 contract, ~2.4 point stop)
const DEFAULT_WIN_LOSS_VARIATION = 25 // 25% variation
const DEFAULT_SLIPPAGE = 0.3 // 0.3% slippage for futures
const DEFAULT_COMMISSION = 1.5 // $1.5 per contract per side (typical futures commission)
const DEFAULT_RISK_FREE_RATE = 5.0 // Current risk-free rate %
const DEFAULT_RUIN_THRESHOLD = 10 // 10% of capital

type Phase = 'form' | 'running' | 'results'

function formatNumber(n: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n)
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)
}

// Tooltip component with question mark icon
function StatTooltip({ title, description }: { title: string; description: string }) {
  return (
    <Tooltip
      title={
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
            {title}
          </Typography>
          <Typography variant="body2">{description}</Typography>
        </Box>
      }
      arrow
      placement="top"
    >
      <IconButton size="small" sx={{ p: 0.25, ml: 0.5, color: 'text.secondary' }}>
        <HelpIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}

// Dictionary of explanations in Czech (simple enough for a 14-year-old)
const STAT_EXPLANATIONS: Record<string, { title: string; description: string }> = {
  finalEquityMean: {
    title: 'Finální kapitál (průměr)',
    description:
      'Průměrná hodnota kapitálu na konci všech simulací. Pokud je vyšší než výchozí kapitál, strategie je zisková. Pokud je nižší, strategie ztrácí peníze.',
  },
  finalEquityMedian: {
    title: 'Finální kapitál (medián)',
    description:
      'Střední hodnota kapitálu na konci simulací. Polovina simulací skončila s vyšším kapitálem, polovina s nižším. Medián je lepší než průměr, protože není ovlivněn extrémními hodnotami.',
  },
  cagrMean: {
    title: 'CAGR - Průměrný roční růst',
    description:
      'Průměrný roční výnos strategie v procentech. Pokud je CAGR 20%, znamená to, že strategie v průměru vydělává 20% ročně. Čím vyšší, tím lepší.',
  },
  cagrMedian: {
    title: 'CAGR (medián)',
    description:
      'Střední hodnota ročního výnosu. Polovina simulací měla vyšší CAGR, polovina nižší. Medián je spolehlivější než průměr.',
  },
  maxDrawdownMean: {
    title: 'Maximální propad (průměr)',
    description:
      'Průměrná největší ztráta z vrcholu. Pokud je 30%, znamená to, že strategie v průměru klesla o 30% z nejvyššího bodu. Čím nižší, tím lepší - menší propad znamená menší riziko.',
  },
  maxDrawdownWorst: {
    title: 'Nejhorší maximální propad',
    description:
      'Největší propad ze všech simulací. Ukazuje, jak špatně to může dopadnout v nejhorším případě. Pokud je vysoký, strategie má velké riziko velkých ztrát.',
  },
  sharpeRatioMean: {
    title: 'Sharpe Ratio (průměr)',
    description:
      'Měří, jak dobře strategie vydělává vzhledem k riziku. Hodnota nad 1 je dobrá, nad 2 je velmi dobrá, nad 3 je výborná. Čím vyšší, tím lepší poměr výnos/riziko.',
  },
  sharpeRatioMedian: {
    title: 'Sharpe Ratio (medián)',
    description:
      'Střední hodnota Sharpe Ratio. Polovina simulací měla vyšší Sharpe Ratio, polovina nižší.',
  },
  riskOfRuin: {
    title: 'Riziko zkázy',
    description:
      'Pravděpodobnost, že kapitál klesne pod kritickou úroveň (ruin threshold). Pokud je 5%, znamená to, že v 5% simulací došlo ke zkáze. Čím nižší, tím bezpečnější strategie.',
  },
  sortinoRatio: {
    title: 'Sortino Ratio',
    description:
      'Podobné jako Sharpe Ratio, ale počítá pouze se špatnými výkyvy (ztrátami). Lepší než Sharpe Ratio, protože ignoruje dobré výkyvy. Čím vyšší, tím lepší.',
  },
  calmarRatio: {
    title: 'Calmar Ratio',
    description:
      'Poměr mezi ročním výnosem (CAGR) a maximálním propadem. Pokud je 2, znamená to, že výnos je dvojnásobek maximálního propadu. Čím vyšší, tím lepší.',
  },
  avgDrawdown: {
    title: 'Průměrný propad',
    description:
      'Průměrná hodnota všech propadů během simulace. Ukazuje, jak často a jak moc strategie klesá. Čím nižší, tím lepší.',
  },
  ulcerIndex: {
    title: 'Ulcer Index',
    description:
      'Měří, jak hluboké a dlouhé jsou propady. Čím nižší hodnota, tím lepší. Hodnota pod 5 je dobrá, pod 3 je výborná.',
  },
  var95: {
    title: 'Value at Risk (VaR) 95%',
    description:
      'Maximální ztráta, kterou můžete očekávat v 95% případů. Pokud je VaR -$5000, znamená to, že v 95% simulací byla ztráta maximálně $5000. Čím nižší (méně negativní), tím lepší.',
  },
  cvar95: {
    title: 'Conditional VaR (CVaR) 95%',
    description:
      'Průměrná ztráta v těch nejhorších 5% případů. Pokud je VaR -$5000, CVaR může být -$8000, protože počítá průměr z těch nejhorších případů. Čím nižší, tím lepší.',
  },
  probabilityBelowStartingCapital: {
    title: 'Pravděpodobnost pod výchozím kapitálem',
    description:
      'Jak často strategie skončí s nižším kapitálem než na začátku. Pokud je 30%, znamená to, že v 30% simulací jste ztratili peníze. Čím nižší, tím lepší.',
  },
  longestLosingStreak: {
    title: 'Nejdelší série ztrát',
    description:
      'Nejdelší počet ztrát za sebou. Pokud je 5, znamená to, že nejhorší série byla 5 ztrát v řadě. Čím nižší, tím lepší - kratší série ztrát znamenají menší psychologický tlak.',
  },
  longestWinningStreak: {
    title: 'Nejdelší série výher',
    description:
      'Nejdelší počet výher za sebou. Pokud je 8, znamená to, že nejlepší série byla 8 výher v řadě. Čím vyšší, tím lepší - delší série výher znamenají větší zisky.',
  },
  avgLosingStreak: {
    title: 'Průměrná série ztrát',
    description:
      'Průměrná délka série ztrát. Pokud je 2.5, znamená to, že v průměru máte 2-3 ztráty za sebou. Čím nižší, tím lepší.',
  },
  avgWinningStreak: {
    title: 'Průměrná série výher',
    description:
      'Průměrná délka série výher. Pokud je 3.2, znamená to, že v průměru máte 3-4 výhry za sebou. Čím vyšší, tím lepší.',
  },
  timeToRecovery: {
    title: 'Čas na zotavení',
    description:
      'Průměrný počet obchodů potřebných k návratu na předchozí vrchol po propadu. Pokud je 15, znamená to, že v průměru potřebujete 15 obchodů, abyste se vrátili na vrchol. Čím nižší, tím lepší - rychlejší zotavení.',
  },
  drawdownDuration: {
    title: 'Délka propadu',
    description:
      'Průměrná délka propadu v počtu obchodů. Pokud je 20, znamená to, že propad trvá v průměru 20 obchodů. Čím nižší, tím lepší - kratší propady jsou psychologicky snazší.',
  },
  sterlingRatio: {
    title: 'Sterling Ratio',
    description:
      'Poměr mezi výnosem a průměrným propadem. Podobné jako Calmar Ratio, ale používá průměrný propad místo maximálního. Čím vyšší, tím lepší.',
  },
  omegaRatio: {
    title: 'Omega Ratio',
    description:
      'Poměr mezi pravděpodobností zisku a ztráty, vážený podle velikosti zisku a ztráty. Hodnota nad 1 znamená, že strategie je zisková. Čím vyšší, tím lepší.',
  },
  percentiles: {
    title: 'Percentily',
    description:
      'Rozdělení výsledků do kategorií. P5 znamená, že 5% simulací bylo horších. P50 je medián (polovina horších, polovina lepších). P95 znamená, že 95% simulací bylo horších. Pomáhá pochopit rozložení výsledků.',
  },
  worst1Percent: {
    title: 'Nejhorší 1% výsledek',
    description:
      'Výsledek z těch nejhorších 1% simulací. Pokud je -$10000, znamená to, že v nejhorším 1% případů jste ztratili $10000 nebo více. Ukazuje extrémní riziko.',
  },
  worst5Percent: {
    title: 'Nejhorší 5% výsledek',
    description:
      'Výsledek z těch nejhorších 5% simulací. Pokud je -$5000, znamená to, že v nejhorším 5% případů jste ztratili $5000 nebo více. Ukazuje vysoké riziko.',
  },
  maxDrawdownAtWorst1Percent: {
    title: 'Max propad v nejhorším 1%',
    description:
      'Maximální propad v těch nejhorších 1% simulací. Ukazuje, jak hluboký může být propad v extrémních případech.',
  },
  maxDrawdownAtWorst5Percent: {
    title: 'Max propad v nejhorším 5%',
    description:
      'Maximální propad v těch nejhorších 5% simulací. Ukazuje, jak hluboký může být propad v špatných případech.',
  },
  probabilityOfBreach: {
    title: 'Pravděpodobnost překročení úrovně propadu',
    description:
      'Jak často strategie překročí určitou úroveň propadu. Pokud je pravděpodobnost překročení 20% propadu 15%, znamená to, že v 15% simulací došlo k propadu většímu než 20%. Čím nižší, tím lepší.',
  },
  confidenceIntervals: {
    title: 'Intervaly spolehlivosti',
    description:
      'Rozsah hodnot, ve kterém se s určitou pravděpodobností nachází skutečný výsledek. 95% CI znamená, že v 95% případů bude výsledek v tomto rozsahu. Širší interval = větší nejistota.',
  },
  skewness: {
    title: 'Šikmost',
    description:
      'Měří, jestli jsou výsledky symetrické nebo zkosené. Hodnota blízko 0 = symetrické rozložení. Pozitivní hodnota = více extrémně dobrých výsledků. Negativní hodnota = více extrémně špatných výsledků.',
  },
  kurtosis: {
    title: 'Špičatost',
    description:
      'Měří, jak často se vyskytují extrémní výsledky. Hodnota kolem 3 = normální rozložení. Vyšší hodnota = více extrémních výsledků (více rizika). Nižší hodnota = méně extrémních výsledků (méně rizika).',
  },
  equityCurveVolatility: {
    title: 'Volatilita křivky kapitálu',
    description:
      'Měří, jak moc kolísá kapitál během simulace. Vysoká volatilita = velké výkyvy nahoru a dolů. Nízká volatilita = plynulejší růst. Obecně je lepší nižší volatilita.',
  },
  equityCurveFanChart: {
    title: 'Graf křivky kapitálu (fan chart)',
    description:
      'Zobrazuje, jak se kapitál vyvíjí v průběhu času. Barevné pásy ukazují různé percentily - například zelený pás uprostřed je medián (50% simulací), modré pásy ukazují lepší výsledky, červené horší. Širší pásy = větší nejistota.',
  },
  finalEquityHistogram: {
    title: 'Histogram finálního kapitálu',
    description:
      'Zobrazuje, jak často se vyskytují různé hodnoty finálního kapitálu. Vysoké sloupce = častější hodnoty. Pokud jsou sloupce vpravo (vyšší hodnoty), strategie je zisková. Pokud jsou vlevo (nižší hodnoty), strategie ztrácí peníze.',
  },
  maxDrawdownHistogram: {
    title: 'Histogram maximálního propadu',
    description:
      'Zobrazuje, jak často se vyskytují různé hodnoty maximálního propadu. Sloupce vlevo (menší propady) = lepší. Sloupce vpravo (větší propady) = horší. Čím více sloupců vlevo, tím bezpečnější strategie.',
  },
  drawdownOverTime: {
    title: 'Propad v průběhu času',
    description:
      'Zobrazuje, jak se propad mění během simulace. Červená čára uprostřed je průměrný propad. Modré čáry ukazují lepší výsledky (menší propady), červené horší (větší propady). Čím nižší čáry, tím lepší.',
  },
  cumulativeReturnHistogram: {
    title: 'Histogram celkového výnosu',
    description:
      'Zobrazuje, jak často se vyskytují různé hodnoty celkového výnosu v procentech. Sloupce vpravo (pozitivní hodnoty) = ziskové simulace. Sloupce vlevo (negativní hodnoty) = ztrátové simulace. Čím více sloupců vpravo, tím lepší strategie.',
  },
  riskReturnScatter: {
    title: 'Graf riziko vs výnos',
    description:
      'Zobrazuje vztah mezi rizikem (maximální propad) a výnosem (CAGR). Každý bod = jedna simulace. Body vpravo nahoře = vysoký výnos, nízké riziko (nejlepší). Body vlevo dole = nízký výnos, vysoké riziko (nejhorší). Ideální strategie má body vpravo nahoře.',
  },
  drawdownDurationHistogram: {
    title: 'Histogram délky propadu',
    description:
      'Zobrazuje, jak dlouho trvají propady v počtu obchodů. Sloupce vlevo = kratší propady (lepší). Sloupce vpravo = delší propady (horší). Kratší propady jsou psychologicky snazší zvládnout.',
  },
  streakAnalysisChart: {
    title: 'Analýza sérií výher a ztrát',
    description:
      'Zobrazuje průměrnou délku sérií výher (zelené) a ztrát (červené). Delší zelené sloupce = delší série výher (lepší). Kratší červené sloupce = kratší série ztrát (lepší). Pomáhá pochopit, jak často přicházejí výhry a ztráty.',
  },
}

export function SimulationMonteCarlo() {
  const { currentSession } = useSession()
  const trades = currentSession?.trades ?? []

  const [phase, setPhase] = useState<Phase>('form')
  const [startingCapital, setStartingCapital] = useState(DEFAULT_STARTING_CAPITAL)
  const [numSimulations, setNumSimulations] = useState(DEFAULT_NUM_SIMULATIONS)
  const [numTradesPerSimulation, setNumTradesPerSimulation] = useState(DEFAULT_NUM_TRADES)
  const [capitalModel, setCapitalModel] = useState<'fixed' | 'compounding'>('compounding')
  
  // Calculate default avg win/loss from historical trades
  const defaultAvgWinLoss = useMemo(() => {
    if (trades.length === 0) {
      return { avgWin: DEFAULT_AVG_WIN, avgLoss: DEFAULT_AVG_LOSS }
    }
    const wins = trades.filter((t) => t.pnl > 0)
    const losses = trades.filter((t) => t.pnl < 0)
    const avgWin = wins.length > 0 ? wins.reduce((sum, t) => sum + t.pnl, 0) / wins.length : DEFAULT_AVG_WIN
    const avgLoss = losses.length > 0 ? Math.abs(losses.reduce((sum, t) => sum + t.pnl, 0) / losses.length) : DEFAULT_AVG_LOSS
    return { avgWin, avgLoss }
  }, [trades])

  const [avgWin, setAvgWin] = useState(defaultAvgWinLoss.avgWin)
  const [avgLoss, setAvgLoss] = useState(defaultAvgWinLoss.avgLoss)
  const [winLossVariationPercent, setWinLossVariationPercent] = useState(DEFAULT_WIN_LOSS_VARIATION)
  const [shuffleMethod, setShuffleMethod] = useState<'full' | 'block' | 'none'>('full')
  const [blockSize, setBlockSize] = useState(10)
  const [slippagePercent, setSlippagePercent] = useState(DEFAULT_SLIPPAGE)
  const [commissionPerTrade, setCommissionPerTrade] = useState(DEFAULT_COMMISSION)
  const [leverage, setLeverage] = useState<number | undefined>(undefined) // No additional leverage by default (futures have inherent leverage)
  const [riskFreeRate, setRiskFreeRate] = useState<number | undefined>(DEFAULT_RISK_FREE_RATE)
  const [ruinThresholdPercent, setRuinThresholdPercent] = useState(DEFAULT_RUIN_THRESHOLD)

  // Update avg win/loss when trades change
  useEffect(() => {
    if (trades.length > 0) {
      setAvgWin(defaultAvgWinLoss.avgWin)
      setAvgLoss(defaultAvgWinLoss.avgLoss)
    }
  }, [defaultAvgWinLoss])

  const [results, setResults] = useState<MonteCarloResults | null>(null)

  const handleRun = () => {
    if (trades.length === 0) return

    setPhase('running')
    const params: MonteCarloParams = {
      startingCapital,
      numSimulations,
      numTradesPerSimulation,
      capitalModel,
      avgWin,
      avgLoss,
      winLossVariationPercent,
      shuffleMethod,
      blockSize: shuffleMethod === 'block' ? blockSize : undefined,
      slippagePercent: slippagePercent > 0 ? slippagePercent : undefined,
      commissionPerTrade: commissionPerTrade > 0 ? commissionPerTrade : undefined,
      leverage: leverage && leverage > 1 ? leverage : undefined,
      riskFreeRate: riskFreeRate !== undefined && riskFreeRate > 0 ? riskFreeRate / 100 : undefined, // Convert % to decimal
      ruinThresholdPercent: ruinThresholdPercent !== 10 ? ruinThresholdPercent : undefined,
    }

    setTimeout(() => {
      try {
        const simulations = runMonteCarloSimulation(trades, params)
        const next = createMonteCarloResults(simulations, params)
        setResults(next)
        setPhase('results')
      } catch (error) {
        console.error('Simulation error:', error)
        setPhase('form')
      }
    }, 0)
  }

  const handleRestart = () => {
    setResults(null)
    setPhase('form')
  }

  const handleExportJSON = () => {
    if (!results) return
    const dataStr = exportToJSON(results)
    const blob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `monte-carlo-results-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleExportCSV = () => {
    if (!results) return
    const csv = exportToCSV(results)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `monte-carlo-results-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleExportMarkdown = () => {
    if (!results) return
    const md = exportToMarkdown(results)
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `monte-carlo-report-${new Date().toISOString().slice(0, 10)}.md`
    link.click()
    URL.revokeObjectURL(url)
  }


  if (phase === 'form') {
    return (
      <Box>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Professional Monte Carlo simulation based on your historical trade data. Configure
          parameters and run multiple simulations to assess performance distribution and risk
          metrics.
        </Typography>

        <Grid container spacing={3}>
          {/* Simulation Parameters */}
          <Grid item xs={12} md={6}>
            <Paper variant="outlined" sx={{ p: 3, borderRadius: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                Simulation Parameters
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    label="Starting Capital (USD)"
                    type="number"
                    value={startingCapital}
                    onChange={(e) => setStartingCapital(Number(e.target.value) || 0)}
                    fullWidth
                    size="small"
                    inputProps={{ min: 0, step: 1000 }}
                    helperText="Recommended: $30k-$100k for MNQ futures"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Number of Simulations"
                    type="number"
                    value={numSimulations}
                    onChange={(e) => setNumSimulations(Number(e.target.value) || 0)}
                    fullWidth
                    size="small"
                    inputProps={{ min: 1, max: 100000, step: 100 }}
                    helperText="1k - 100k recommended"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Trades per Simulation"
                    type="number"
                    value={numTradesPerSimulation}
                    onChange={(e) => setNumTradesPerSimulation(Number(e.target.value) || 0)}
                    fullWidth
                    size="small"
                    inputProps={{ min: 1, step: 10 }}
                    helperText="Recommended: 100-300 for active day trading"
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Capital Model</InputLabel>
                    <Select
                      value={capitalModel}
                      label="Capital Model"
                      onChange={(e) => setCapitalModel(e.target.value as 'fixed' | 'compounding')}
                    >
                      <MenuItem value="fixed">Fixed Capital</MenuItem>
                      <MenuItem value="compounding">Compounding</MenuItem>
                    </Select>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, ml: 1.5 }}>
                      Default: Compounding (reinvest profits for realistic growth)
                    </Typography>
                  </FormControl>
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Win/Loss Parameters */}
          <Grid item xs={12} md={6}>
            <Paper variant="outlined" sx={{ p: 3, borderRadius: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                Win/Loss Parameters
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Average Win (USD)"
                    type="number"
                    value={avgWin}
                    onChange={(e) => setAvgWin(Number(e.target.value) || 0)}
                    fullWidth
                    size="small"
                    inputProps={{ min: 0, step: 10 }}
                    helperText="Avg profit per winning trade"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Average Loss (USD)"
                    type="number"
                    value={avgLoss}
                    onChange={(e) => setAvgLoss(Number(e.target.value) || 0)}
                    fullWidth
                    size="small"
                    inputProps={{ min: 0, step: 10 }}
                    helperText="Default: $120 (MNQ: ~2.4 point stop, 1 contract)"
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Win/Loss Variation (%)"
                    type="number"
                    value={winLossVariationPercent}
                    onChange={(e) => setWinLossVariationPercent(Number(e.target.value) || 0)}
                    fullWidth
                    size="small"
                    inputProps={{ min: 0, max: 100, step: 1 }}
                    helperText="Random variation applied to each trade (±%)"
                  />
                </Grid>
                {trades.length > 0 && (
                  <Grid item xs={12}>
                    <Typography variant="caption" color="text.secondary">
                      Calculated from {trades.length} historical trades: Avg Win ={' '}
                      {formatCurrency(defaultAvgWinLoss.avgWin)}, Avg Loss ={' '}
                      {formatCurrency(defaultAvgWinLoss.avgLoss)}
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </Paper>
          </Grid>

          {/* Randomization */}
          <Grid item xs={12} md={6}>
            <Paper variant="outlined" sx={{ p: 3, borderRadius: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                Randomization
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Shuffle Method</InputLabel>
                    <Select
                      value={shuffleMethod}
                      label="Shuffle Method"
                      onChange={(e) =>
                        setShuffleMethod(e.target.value as 'full' | 'block' | 'none')
                      }
                    >
                      <MenuItem value="full">Full Shuffle</MenuItem>
                      <MenuItem value="block">Block Shuffle</MenuItem>
                      <MenuItem value="none">Chronological</MenuItem>
                    </Select>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, ml: 1.5 }}>
                      Default: Full Shuffle (randomizes trade sequence)
                    </Typography>
                  </FormControl>
                </Grid>
                {shuffleMethod === 'block' && (
                  <Grid item xs={12}>
                    <TextField
                      label="Block Size"
                      type="number"
                      value={blockSize}
                      onChange={(e) => setBlockSize(Number(e.target.value) || 0)}
                      fullWidth
                      size="small"
                      inputProps={{ min: 1 }}
                    />
                  </Grid>
                )}
              </Grid>
            </Paper>
          </Grid>

          {/* Advanced */}
          <Grid item xs={12} md={6}>
            <Paper variant="outlined" sx={{ p: 3, borderRadius: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                Advanced Options
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Slippage (%)"
                    type="number"
                    value={slippagePercent}
                    onChange={(e) => setSlippagePercent(Number(e.target.value) || 0)}
                    fullWidth
                    size="small"
                    inputProps={{ min: 0, max: 100, step: 0.1 }}
                    helperText="Default: 0.3% (typical for MNQ futures)"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Commission per Trade (USD)"
                    type="number"
                    value={commissionPerTrade}
                    onChange={(e) => setCommissionPerTrade(Number(e.target.value) || 0)}
                    fullWidth
                    size="small"
                    inputProps={{ min: 0, step: 0.01 }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Leverage (optional)"
                    type="number"
                    value={leverage ?? ''}
                    onChange={(e) =>
                      setLeverage(e.target.value === '' ? undefined : Number(e.target.value))
                    }
                    fullWidth
                    size="small"
                    inputProps={{ min: 1, step: 0.1 }}
                    helperText="Default: None (futures have inherent leverage, leave empty)"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Risk-Free Rate (%)"
                    type="number"
                    value={riskFreeRate ?? ''}
                    onChange={(e) =>
                      setRiskFreeRate(e.target.value === '' ? undefined : Number(e.target.value))
                    }
                    fullWidth
                    size="small"
                    inputProps={{ min: 0, max: 100, step: 0.1 }}
                    helperText="For Sharpe/Sortino calculations"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Ruin Threshold (%)"
                    type="number"
                    value={ruinThresholdPercent}
                    onChange={(e) => setRuinThresholdPercent(Number(e.target.value) || 10)}
                    fullWidth
                    size="small"
                    inputProps={{ min: 1, max: 100, step: 1 }}
                    helperText="Default: 10% (equity ≤ 10% of starting capital = ruin)"
                  />
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          <Grid item xs={12}>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Button
                variant="contained"
                size="large"
                startIcon={<PlayIcon />}
                onClick={handleRun}
                disabled={trades.length === 0}
              >
                Run Monte Carlo Simulation
              </Button>
              {trades.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  Add trades in Journal to run simulation.
                </Typography>
              )}
              {trades.length > 0 && (
                <Typography variant="body2" color="text.secondary">
                  {trades.length} trades available
                </Typography>
              )}
            </Box>
          </Grid>
        </Grid>
      </Box>
    )
  }

  if (phase === 'running') {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <LinearProgress sx={{ maxWidth: 600, mx: 'auto', mb: 2 }} />
        <Typography variant="h6">Running Monte Carlo Simulation</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Processing {numSimulations.toLocaleString()} simulations...
        </Typography>
      </Box>
    )
  }

  if (!results) return null

  const agg = results.aggregated

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={handleRestart}>
          Restart Simulation
        </Button>
        <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExportJSON}>
          Export JSON
        </Button>
        <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExportCSV}>
          Export CSV
        </Button>
        <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExportMarkdown}>
          Export Markdown
        </Button>
        <Chip label={`${numSimulations.toLocaleString()} simulations`} size="small" />
      </Box>

      {/* Core Performance Metrics */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Core Performance Metrics
          </Typography>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">Final Equity (Mean)</Typography>
              <StatTooltip
                title={STAT_EXPLANATIONS.finalEquityMean.title}
                description={STAT_EXPLANATIONS.finalEquityMean.description}
              />
            </Box>
            <Typography variant="h5">{formatCurrency(agg.finalEquity.mean)}</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                Median: {formatCurrency(agg.finalEquity.median)}
              </Typography>
              <StatTooltip
                title={STAT_EXPLANATIONS.finalEquityMedian.title}
                description={STAT_EXPLANATIONS.finalEquityMedian.description}
              />
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">CAGR (Mean)</Typography>
              <StatTooltip
                title={STAT_EXPLANATIONS.cagrMean.title}
                description={STAT_EXPLANATIONS.cagrMean.description}
              />
            </Box>
            <Typography variant="h5">{formatNumber(agg.cagr.mean, 2)}%</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                Median: {formatNumber(agg.cagr.median, 2)}%
              </Typography>
              <StatTooltip
                title={STAT_EXPLANATIONS.cagrMedian.title}
                description={STAT_EXPLANATIONS.cagrMedian.description}
              />
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">Max Drawdown (Mean)</Typography>
              <StatTooltip
                title={STAT_EXPLANATIONS.maxDrawdownMean.title}
                description={STAT_EXPLANATIONS.maxDrawdownMean.description}
              />
            </Box>
            <Typography variant="h5" color="error.main">
              {formatNumber(agg.maxDrawdown.mean, 2)}%
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                Worst: {formatNumber(agg.maxDrawdown.worst, 2)}%
              </Typography>
              <StatTooltip
                title={STAT_EXPLANATIONS.maxDrawdownWorst.title}
                description={STAT_EXPLANATIONS.maxDrawdownWorst.description}
              />
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">Sharpe Ratio (Mean)</Typography>
              <StatTooltip
                title={STAT_EXPLANATIONS.sharpeRatioMean.title}
                description={STAT_EXPLANATIONS.sharpeRatioMean.description}
              />
            </Box>
            <Typography variant="h5">{formatNumber(agg.sharpeRatio.mean, 2)}</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                Median: {formatNumber(agg.sharpeRatio.median, 2)}
              </Typography>
              <StatTooltip
                title={STAT_EXPLANATIONS.sharpeRatioMedian.title}
                description={STAT_EXPLANATIONS.sharpeRatioMedian.description}
              />
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <EquityCurveFanChart
            results={results}
            tooltip={
              <StatTooltip
                title={STAT_EXPLANATIONS.equityCurveFanChart.title}
                description={STAT_EXPLANATIONS.equityCurveFanChart.description}
              />
            }
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <FinalEquityHistogram
            results={results}
            tooltip={
              <StatTooltip
                title={STAT_EXPLANATIONS.finalEquityHistogram.title}
                description={STAT_EXPLANATIONS.finalEquityHistogram.description}
              />
            }
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <MaxDrawdownHistogram
            results={results}
            tooltip={
              <StatTooltip
                title={STAT_EXPLANATIONS.maxDrawdownHistogram.title}
                description={STAT_EXPLANATIONS.maxDrawdownHistogram.description}
              />
            }
          />
        </Grid>
        <Grid item xs={12}>
          <DrawdownOverTime
            results={results}
            tooltip={
              <StatTooltip
                title={STAT_EXPLANATIONS.drawdownOverTime.title}
                description={STAT_EXPLANATIONS.drawdownOverTime.description}
              />
            }
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <CumulativeReturnHistogram
            results={results}
            tooltip={
              <StatTooltip
                title={STAT_EXPLANATIONS.cumulativeReturnHistogram.title}
                description={STAT_EXPLANATIONS.cumulativeReturnHistogram.description}
              />
            }
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <RiskReturnScatter
            results={results}
            tooltip={
              <StatTooltip
                title={STAT_EXPLANATIONS.riskReturnScatter.title}
                description={STAT_EXPLANATIONS.riskReturnScatter.description}
              />
            }
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <DrawdownDurationHistogram
            results={results}
            tooltip={
              <StatTooltip
                title={STAT_EXPLANATIONS.drawdownDurationHistogram.title}
                description={STAT_EXPLANATIONS.drawdownDurationHistogram.description}
              />
            }
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <StreakAnalysisChart
            results={results}
            tooltip={
              <StatTooltip
                title={STAT_EXPLANATIONS.streakAnalysisChart.title}
                description={STAT_EXPLANATIONS.streakAnalysisChart.description}
              />
            }
          />
        </Grid>
      </Grid>

      {/* Advanced Metrics */}
      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Advanced Risk & Performance Metrics
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Risk Metrics</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Risk of Ruin:</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.riskOfRuin.title}
                      description={STAT_EXPLANATIONS.riskOfRuin.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.riskOfRuin, 2)}%
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Sortino Ratio (Mean):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.sortinoRatio.title}
                      description={STAT_EXPLANATIONS.sortinoRatio.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.sortinoRatio.mean, 2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Calmar Ratio (Mean):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.calmarRatio.title}
                      description={STAT_EXPLANATIONS.calmarRatio.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.calmarRatio.mean, 2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Avg Drawdown:</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.avgDrawdown.title}
                      description={STAT_EXPLANATIONS.avgDrawdown.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.avgDrawdown.mean, 2)}%
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Ulcer Index (Mean):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.ulcerIndex.title}
                      description={STAT_EXPLANATIONS.ulcerIndex.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.ulcerIndex.mean, 2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">VaR (95%):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.var95.title}
                      description={STAT_EXPLANATIONS.var95.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatCurrency(agg.valueAtRisk.var95)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">CVaR (95%):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.cvar95.title}
                      description={STAT_EXPLANATIONS.cvar95.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatCurrency(agg.conditionalVaR.cvar95)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Prob. Below Starting Capital:</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.probabilityBelowStartingCapital.title}
                      description={STAT_EXPLANATIONS.probabilityBelowStartingCapital.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.probabilityBelowStartingCapital, 2)}%
                  </Typography>
                </Box>
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Streak Metrics</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Longest Losing Streak (Mean):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.longestLosingStreak.title}
                      description={STAT_EXPLANATIONS.longestLosingStreak.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.longestLosingStreak.mean, 1)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Longest Winning Streak (Mean):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.longestWinningStreak.title}
                      description={STAT_EXPLANATIONS.longestWinningStreak.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.longestWinningStreak.mean, 1)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Avg Losing Streak:</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.avgLosingStreak.title}
                      description={STAT_EXPLANATIONS.avgLosingStreak.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.avgLosingStreak.mean, 1)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Avg Winning Streak:</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.avgWinningStreak.title}
                      description={STAT_EXPLANATIONS.avgWinningStreak.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.avgWinningStreak.mean, 1)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Time to Recovery (Mean):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.timeToRecovery.title}
                      description={STAT_EXPLANATIONS.timeToRecovery.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.timeToRecovery.mean, 1)} trades
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Drawdown Duration (Mean):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.drawdownDuration.title}
                      description={STAT_EXPLANATIONS.drawdownDuration.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.drawdownDuration.mean, 1)} trades
                  </Typography>
                </Box>
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Risk-Adjusted Performance</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Sterling Ratio (Mean):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.sterlingRatio.title}
                      description={STAT_EXPLANATIONS.sterlingRatio.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.sterlingRatio.mean, 2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Omega Ratio (Mean):</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.omegaRatio.title}
                      description={STAT_EXPLANATIONS.omegaRatio.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.omegaRatio.mean, 2)}
                  </Typography>
                </Box>
              </Box>
            </Grid>
            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2">Percentiles</Typography>
                <StatTooltip
                  title={STAT_EXPLANATIONS.percentiles.title}
                  description={STAT_EXPLANATIONS.percentiles.description}
                />
              </Box>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <Typography variant="caption" color="text.secondary">Final Equity</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                    {[1, 5, 25, 50, 75, 95, 99].map((p) => (
                      <Chip
                        key={p}
                        label={`P${p}: ${formatCurrency(agg.finalEquity.percentiles[p])}`}
                        size="small"
                      />
                    ))}
                  </Box>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Typography variant="caption" color="text.secondary">Max Drawdown</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                    {[1, 5, 25, 50, 75, 95, 99].map((p) => (
                      <Chip
                        key={p}
                        label={`P${p}: ${formatNumber(agg.maxDrawdown.percentiles[p], 2)}%`}
                        size="small"
                      />
                    ))}
                  </Box>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Typography variant="caption" color="text.secondary">CAGR</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                    {[1, 5, 25, 50, 75, 95, 99].map((p) => (
                      <Chip
                        key={p}
                        label={`P${p}: ${formatNumber(agg.cagr.percentiles[p], 2)}%`}
                        size="small"
                      />
                    ))}
                  </Box>
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2">Worst-Case Scenarios</Typography>
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Worst 1% Outcome:</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.worst1Percent.title}
                      description={STAT_EXPLANATIONS.worst1Percent.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600} color="error.main">
                    {formatCurrency(agg.tailRisk.worst1Percent)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Worst 5% Outcome:</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.worst5Percent.title}
                      description={STAT_EXPLANATIONS.worst5Percent.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600} color="error.main">
                    {formatCurrency(agg.tailRisk.worst5Percent)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Max Drawdown at Worst 1%:</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.maxDrawdownAtWorst1Percent.title}
                      description={STAT_EXPLANATIONS.maxDrawdownAtWorst1Percent.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.tailRisk.maxDrawdownAtWorst1Percent, 2)}%
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2">Max Drawdown at Worst 5%:</Typography>
                    <StatTooltip
                      title={STAT_EXPLANATIONS.maxDrawdownAtWorst5Percent.title}
                      description={STAT_EXPLANATIONS.maxDrawdownAtWorst5Percent.description}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {formatNumber(agg.tailRisk.maxDrawdownAtWorst5Percent, 2)}%
                  </Typography>
                </Box>
              </Box>
            </Grid>
            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Probability of Breaching Drawdown Levels</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((level) => (
                  <Box key={level} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2">{level}% drawdown:</Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {formatNumber(agg.probabilityOfBreach[level], 2)}%
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Grid>
            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2">Confidence Intervals</Typography>
                <StatTooltip
                  title={STAT_EXPLANATIONS.confidenceIntervals.title}
                  description={STAT_EXPLANATIONS.confidenceIntervals.description}
                />
              </Box>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Typography variant="caption" color="text.secondary">Final Equity</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 0.5 }}>
                    <Typography variant="body2">
                      90% CI: {formatCurrency(agg.confidenceIntervals.finalEquity.ci90[0])} -{' '}
                      {formatCurrency(agg.confidenceIntervals.finalEquity.ci90[1])}
                    </Typography>
                    <Typography variant="body2">
                      95% CI: {formatCurrency(agg.confidenceIntervals.finalEquity.ci95[0])} -{' '}
                      {formatCurrency(agg.confidenceIntervals.finalEquity.ci95[1])}
                    </Typography>
                    <Typography variant="body2">
                      99% CI: {formatCurrency(agg.confidenceIntervals.finalEquity.ci99[0])} -{' '}
                      {formatCurrency(agg.confidenceIntervals.finalEquity.ci99[1])}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="caption" color="text.secondary">CAGR</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 0.5 }}>
                    <Typography variant="body2">
                      90% CI: {formatNumber(agg.confidenceIntervals.cagr.ci90[0], 2)}% -{' '}
                      {formatNumber(agg.confidenceIntervals.cagr.ci90[1], 2)}%
                    </Typography>
                    <Typography variant="body2">
                      95% CI: {formatNumber(agg.confidenceIntervals.cagr.ci95[0], 2)}% -{' '}
                      {formatNumber(agg.confidenceIntervals.cagr.ci95[1], 2)}%
                    </Typography>
                    <Typography variant="body2">
                      99% CI: {formatNumber(agg.confidenceIntervals.cagr.ci99[0], 2)}% -{' '}
                      {formatNumber(agg.confidenceIntervals.cagr.ci99[1], 2)}%
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </Grid>
            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2">Distribution Properties</Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Chip label={`Skewness: ${formatNumber(agg.skewness, 3)}`} />
                  <StatTooltip
                    title={STAT_EXPLANATIONS.skewness.title}
                    description={STAT_EXPLANATIONS.skewness.description}
                  />
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Chip label={`Kurtosis: ${formatNumber(agg.kurtosis, 3)}`} />
                  <StatTooltip
                    title={STAT_EXPLANATIONS.kurtosis.title}
                    description={STAT_EXPLANATIONS.kurtosis.description}
                  />
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Chip
                    label={`Equity Curve Volatility: ${formatCurrency(agg.equityCurveVolatility)}`}
                  />
                  <StatTooltip
                    title={STAT_EXPLANATIONS.equityCurveVolatility.title}
                    description={STAT_EXPLANATIONS.equityCurveVolatility.description}
                  />
                </Box>
              </Box>
            </Grid>
          </Grid>
        </AccordionDetails>
      </Accordion>
    </Box>
  )
}
