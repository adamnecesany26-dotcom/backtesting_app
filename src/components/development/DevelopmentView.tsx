import { useMemo, useState } from 'react'
import {
  Box,
  Card,
  CardContent,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormGroup,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Tab,
  Tabs,
  TextField,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  IconButton,
  Chip,
} from '@mui/material'
import { Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material'
import { useSession } from '../../context/SessionContext'
import type { DevTest, DevPricedDipped, DevRetracement, DevTimeframe, DevBias, DevZoneType, DevZoneVariation } from '../../types'

interface DevFormState {
  date: string
  timeframe: DevTimeframe
  htfBias: DevBias
  zoneType: DevZoneType
  zoneVariation: DevZoneVariation
  maxPossibleR: string
  zoneSucceeded: boolean
  zoneFailed: boolean
  trapZone: boolean
  priceReachedSL: boolean
  zoneAlignedWithSR: boolean
  zoneAlignedWithPrevZone: boolean
  zoneAlignedWithPrevOppositeZone: boolean
  zoneBrokeSwingStructure: boolean
  zoneBrokeInternalStructure: boolean
  strongImbalance: boolean
  priceFarInPastNotRangeHL: boolean
  zoneHasLargeWickOverlayInBase: boolean
  inducement: boolean
  retracement: DevRetracement
  priceWellPricedHTF: boolean
  anotherZoneNearby: boolean
  baseLength: string
  zoneIsFresh: boolean
  pricedDipped: DevPricedDipped
}

const TF_OPTIONS: DevTimeframe[] = ['1D', '4h', '1h']
const BIAS_OPTIONS_DEV: DevBias[] = ['up', 'down', 'range']
const ZONE_TYPE_OPTIONS_DEV: DevZoneType[] = ['supply', 'demand']
const ZONE_VARIATION_OPTIONS: DevZoneVariation[] = ['reversal', 'continuation', 'flip']
const RETRACEMENT_OPTIONS_DEV: DevRetracement[] = ['fast', 'mediocre', 'slow']
const PRICED_DIPPED_OPTIONS_DEV: DevPricedDipped[] = ['0-25', '25-50', '50-75', '75-100', '100+']

const RISK_PER_R_USD = 500
const CAPITAL_USD = 50_000

function getRPerTrade(t: DevTest): number {
  return t.isLoser ? -1 : t.maxPossibleR
}

interface DevDashboardStats {
  rAverage: number | null
  rMedian: number | null
  winRatePct: number | null
  totalTrades: number
  longs: number
  shorts: number
  totalPnLUsd: number | null
  totalEarningsPct: number | null
  expectancyR: number | null
  sharpeRatio: number | null
  maxDrawdownR: number | null
  maxDrawdownDays: number | null
}

function computeDevStats(tests: DevTest[]): DevDashboardStats {
  const sorted = [...tests].sort((a, b) => a.date.localeCompare(b.date))
  const totalTrades = sorted.length
  const longs = sorted.filter((t) => t.zoneType === 'demand').length
  const shorts = sorted.filter((t) => t.zoneType === 'supply').length

  if (totalTrades === 0) {
    return {
      rAverage: null,
      rMedian: null,
      winRatePct: null,
      totalTrades: 0,
      longs: 0,
      shorts: 0,
      totalPnLUsd: null,
      totalEarningsPct: null,
      expectancyR: null,
      sharpeRatio: null,
      maxDrawdownR: null,
      maxDrawdownDays: null,
    }
  }

  const rPerTrade = sorted.map(getRPerTrade)
  const wins = sorted.filter((t) => !t.isLoser).length
  const rAverage = rPerTrade.reduce((a, b) => a + b, 0) / totalTrades
  const sortedR = [...rPerTrade].sort((a, b) => a - b)
  const rMedian = totalTrades % 2 === 0
    ? (sortedR[totalTrades / 2 - 1]! + sortedR[totalTrades / 2]!) / 2
    : sortedR[Math.floor(totalTrades / 2)]!
  const winRatePct = (wins / totalTrades) * 100
  const totalR = rPerTrade.reduce((a, b) => a + b, 0)
  const totalPnLUsd = totalR * RISK_PER_R_USD
  const totalEarningsPct = (totalPnLUsd / CAPITAL_USD) * 100
  const expectancyR = totalR / totalTrades

  // Equity curve by date (ascending) for Sharpe, max DD, max DD days
  const byDate = new Map<string, number>()
  for (const t of sorted) {
    const r = getRPerTrade(t)
    byDate.set(t.date, (byDate.get(t.date) ?? 0) + r)
  }
  const dates = [...byDate.keys()].sort()
  let cumulative = 0
  const equityByDate: { date: string; equityR: number }[] = []
  for (const d of dates) {
    cumulative += byDate.get(d)!
    equityByDate.push({ date: d, equityR: cumulative })
  }

  // Build daily equity (fill missing days with previous value) for Sharpe, max DD
  const minDate = new Date(dates[0]!)
  const maxDate = new Date(dates[dates.length - 1]!)
  const dayMs = 24 * 60 * 60 * 1000
  const equityMap = new Map(equityByDate.map((e) => [e.date, e.equityR]))
  let prevEquity = 0
  const dailyEquity: number[] = []
  for (let t = minDate.getTime(); t <= maxDate.getTime(); t += dayMs) {
    const d = new Date(t).toISOString().slice(0, 10)
    const eq = equityMap.get(d) ?? prevEquity
    dailyEquity.push(eq)
    prevEquity = eq
  }

  let sharpeRatio: number | null = null
  if (dailyEquity.length >= 2) {
    const dailyReturns = dailyEquity.slice(1).map((eq, i) => eq - dailyEquity[i]!)
    const mean = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length
    const variance = dailyReturns.reduce((s, r) => s + (r - mean) ** 2, 0) / dailyReturns.length
    const std = Math.sqrt(variance)
    if (std > 1e-10) {
      sharpeRatio = (mean / std) * Math.sqrt(252)
    }
  }

  let maxDrawdownR: number | null = null
  let maxDrawdownDays: number | null = null
  if (dailyEquity.length >= 1) {
    let peak = dailyEquity[0]!
    let maxDd = 0
    let ddDays = 0
    let maxDdDays = 0
    for (const eq of dailyEquity) {
      if (eq > peak) peak = eq
      const dd = peak - eq
      if (dd > maxDd) maxDd = dd
      if (eq < peak) ddDays += 1
      else ddDays = 0
      if (ddDays > maxDdDays) maxDdDays = ddDays
    }
    maxDrawdownR = maxDd
    maxDrawdownDays = maxDdDays
  }

  return {
    rAverage,
    rMedian,
    winRatePct,
    totalTrades,
    longs,
    shorts,
    totalPnLUsd,
    totalEarningsPct,
    expectancyR,
    sharpeRatio,
    maxDrawdownR,
    maxDrawdownDays,
  }
}

/** Filters for Analytics gallery – every form field that can help find edge (no date) */
interface DevAnalyticsFilters {
  timeframes: DevTimeframe[]
  htfBiases: DevBias[]
  zoneTypes: DevZoneType[]
  zoneVariations: DevZoneVariation[]
  rMin: number | null
  rMax: number | null
  baseLengthMin: number | null
  baseLengthMax: number | null
  retracements: DevRetracement[]
  pricedDipped: DevPricedDipped[]
  zoneSucceeded: boolean | null
  zoneFailed: boolean | null
  trapZone: boolean | null
  priceReachedSL: boolean | null
  zoneAlignedWithSR: boolean | null
  zoneAlignedWithPrevZone: boolean | null
  zoneAlignedWithPrevOppositeZone: boolean | null
  zoneBrokeSwingStructure: boolean | null
  zoneBrokeInternalStructure: boolean | null
  strongImbalance: boolean | null
  priceFarInPastNotRangeHL: boolean | null
  zoneHasLargeWickOverlayInBase: boolean | null
  inducement: boolean | null
  priceWellPricedHTF: boolean | null
  anotherZoneNearby: boolean | null
  zoneIsFresh: boolean | null
}

const defaultAnalyticsFilters: DevAnalyticsFilters = {
  timeframes: [],
  htfBiases: [],
  zoneTypes: [],
  zoneVariations: [],
  rMin: null,
  rMax: null,
  baseLengthMin: null,
  baseLengthMax: null,
  retracements: [],
  pricedDipped: [],
  zoneSucceeded: null,
  zoneFailed: null,
  trapZone: null,
  priceReachedSL: null,
  zoneAlignedWithSR: null,
  zoneAlignedWithPrevZone: null,
  zoneAlignedWithPrevOppositeZone: null,
  zoneBrokeSwingStructure: null,
  zoneBrokeInternalStructure: null,
  strongImbalance: null,
  priceFarInPastNotRangeHL: null,
  zoneHasLargeWickOverlayInBase: null,
  inducement: null,
  priceWellPricedHTF: null,
  anotherZoneNearby: null,
  zoneIsFresh: null,
}

function applyAnalyticsFilters(tests: DevTest[], f: DevAnalyticsFilters): DevTest[] {
  return tests.filter((t) => {
    const r = getRPerTrade(t)
    if (f.timeframes.length > 0 && !f.timeframes.includes(t.timeframe)) return false
    if (f.htfBiases.length > 0 && !f.htfBiases.includes(t.htfBias)) return false
    if (f.zoneTypes.length > 0 && !f.zoneTypes.includes(t.zoneType)) return false
    if (f.zoneVariations.length > 0 && !f.zoneVariations.includes(t.zoneVariation)) return false
    if (f.rMin != null && r < f.rMin) return false
    if (f.rMax != null && r > f.rMax) return false
    if (f.baseLengthMin != null && t.baseLength < f.baseLengthMin) return false
    if (f.baseLengthMax != null && t.baseLength > f.baseLengthMax) return false
    if (f.retracements.length > 0 && !f.retracements.includes(t.retracement)) return false
    if (f.pricedDipped.length > 0 && !f.pricedDipped.includes(t.pricedDipped)) return false
    if (f.zoneSucceeded != null && t.zoneSucceeded !== f.zoneSucceeded) return false
    if (f.zoneFailed != null && t.zoneFailed !== f.zoneFailed) return false
    if (f.trapZone != null && t.trapZone !== f.trapZone) return false
    if (f.priceReachedSL != null && t.priceReachedSL !== f.priceReachedSL) return false
    if (f.zoneAlignedWithSR != null && t.zoneAlignedWithSR !== f.zoneAlignedWithSR) return false
    if (f.zoneAlignedWithPrevZone != null && t.zoneAlignedWithPrevZone !== f.zoneAlignedWithPrevZone) return false
    if (f.zoneAlignedWithPrevOppositeZone != null && t.zoneAlignedWithPrevOppositeZone !== f.zoneAlignedWithPrevOppositeZone) return false
    if (f.zoneBrokeSwingStructure != null && t.zoneBrokeSwingStructure !== f.zoneBrokeSwingStructure) return false
    if (f.zoneBrokeInternalStructure != null && t.zoneBrokeInternalStructure !== f.zoneBrokeInternalStructure) return false
    if (f.strongImbalance != null && t.strongImbalance !== f.strongImbalance) return false
    if (f.priceFarInPastNotRangeHL != null && t.priceFarInPastNotRangeHL !== f.priceFarInPastNotRangeHL) return false
    if (f.zoneHasLargeWickOverlayInBase != null && t.zoneHasLargeWickOverlayInBase !== f.zoneHasLargeWickOverlayInBase) return false
    if (f.inducement != null && t.inducement !== f.inducement) return false
    if (f.priceWellPricedHTF != null && t.priceWellPricedHTF !== f.priceWellPricedHTF) return false
    if (f.anotherZoneNearby != null && t.anotherZoneNearby !== f.anotherZoneNearby) return false
    if (f.zoneIsFresh != null && t.zoneIsFresh !== f.zoneIsFresh) return false
    return true
  })
}

function createEmptyForm(): DevFormState {
  const today = new Date().toISOString().slice(0, 10)
  return {
    date: today,
    timeframe: '4h',
    htfBias: 'up',
    zoneType: 'supply',
    zoneVariation: 'reversal',
    maxPossibleR: '',
    zoneSucceeded: false,
    zoneFailed: false,
    trapZone: false,
    priceReachedSL: false,
    zoneAlignedWithSR: false,
    zoneAlignedWithPrevZone: false,
    zoneAlignedWithPrevOppositeZone: false,
    zoneBrokeSwingStructure: false,
    zoneBrokeInternalStructure: false,
    strongImbalance: false,
    priceFarInPastNotRangeHL: false,
    zoneHasLargeWickOverlayInBase: false,
    inducement: false,
    retracement: 'fast',
    priceWellPricedHTF: false,
    anotherZoneNearby: false,
    baseLength: '',
    zoneIsFresh: false,
    pricedDipped: '0-25',
  }
}

export function DevelopmentView() {
  const { currentSession, updateSession } = useSession()
  const [form, setForm] = useState<DevFormState>(() => createEmptyForm())
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTest, setEditingTest] = useState<DevTest | null>(null)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics'>('dashboard')
  const [analyticsFilters, setAnalyticsFilters] = useState<DevAnalyticsFilters>(defaultAnalyticsFilters)

  const devTests: DevTest[] = (currentSession?.devTests ?? []) as DevTest[]
  const devStats = useMemo(() => computeDevStats(devTests), [devTests])
  const filteredDevTests = useMemo(
    () => applyAnalyticsFilters(devTests, analyticsFilters),
    [devTests, analyticsFilters]
  )
  const filteredStats = useMemo(() => computeDevStats(filteredDevTests), [filteredDevTests])

  const exportDevData = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      sessionName: currentSession?.name ?? 'unknown',
      sessionId: currentSession?.id ?? null,
      devTests: devTests.map((t) => ({
        ...t,
        createdAt: t.createdAt instanceof Date ? t.createdAt.toISOString() : t.createdAt,
        updatedAt: t.updatedAt instanceof Date ? t.updatedAt.toISOString() : t.updatedAt,
      })),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `development-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleChange = <K extends keyof DevFormState>(key: K, value: DevFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const openNewTestModal = () => {
    setEditingTest(null)
    setForm(createEmptyForm())
    setModalOpen(true)
  }

  const openEditModal = (test: DevTest) => {
    setEditingTest(test)
    const t = test as DevTest & { zoneSucceeded?: boolean; zoneFailed?: boolean; priceReachedSL?: boolean }
    setForm({
      date: test.date,
      timeframe: test.timeframe,
      htfBias: test.htfBias,
      zoneType: test.zoneType,
      zoneVariation: test.zoneVariation,
      maxPossibleR: String(test.maxPossibleR ?? ''),
      zoneSucceeded: t.zoneSucceeded ?? false,
      zoneFailed: t.zoneFailed ?? test.trapZone,
      trapZone: test.trapZone,
      priceReachedSL: t.priceReachedSL ?? false,
      zoneAlignedWithSR: (test as DevTest & { zoneAlignedWithSR?: boolean }).zoneAlignedWithSR ?? false,
      zoneAlignedWithPrevZone: (test as DevTest & { zoneAlignedWithPrevZone?: boolean }).zoneAlignedWithPrevZone ?? false,
      zoneAlignedWithPrevOppositeZone: (test as DevTest & { zoneAlignedWithPrevOppositeZone?: boolean }).zoneAlignedWithPrevOppositeZone ?? false,
      zoneBrokeSwingStructure: (test as DevTest & { zoneBrokeSwingStructure?: boolean }).zoneBrokeSwingStructure ?? false,
      zoneBrokeInternalStructure: (test as DevTest & { zoneBrokeInternalStructure?: boolean }).zoneBrokeInternalStructure ?? false,
      strongImbalance: (test as DevTest & { strongImbalance?: boolean }).strongImbalance ?? false,
      priceFarInPastNotRangeHL: (test as DevTest & { priceFarInPastNotRangeHL?: boolean }).priceFarInPastNotRangeHL ?? false,
      zoneHasLargeWickOverlayInBase: (test as DevTest & { zoneHasLargeWickOverlayInBase?: boolean }).zoneHasLargeWickOverlayInBase ?? false,
      inducement: test.inducement,
      retracement: test.retracement,
      priceWellPricedHTF: test.priceWellPricedHTF,
      anotherZoneNearby: test.anotherZoneNearby,
      baseLength: String(test.baseLength ?? ''),
      zoneIsFresh: test.zoneIsFresh,
      pricedDipped: test.pricedDipped,
    })
    setModalOpen(true)
  }

  const handleDelete = (id: string) => {
    if (!currentSession) return
    const updatedTests = devTests.filter((t) => t.id !== id)
    updateSession(currentSession.id, { devTests: updatedTests })
  }

  const handleSubmit = () => {
    if (!currentSession) return

    const maxRNum = Number(form.maxPossibleR || 0)
    const baseLengthNum = Number(form.baseLength || 0)
    const isLoser = (!Number.isNaN(maxRNum) && maxRNum <= 1) || form.zoneFailed

    const now = new Date()

    if (editingTest) {
      const updatedTest: DevTest = {
        ...editingTest,
        date: form.date,
        timeframe: form.timeframe,
        htfBias: form.htfBias,
        zoneType: form.zoneType,
        zoneVariation: form.zoneVariation,
        maxPossibleR: Number.isNaN(maxRNum) ? 0 : maxRNum,
        zoneSucceeded: form.zoneSucceeded,
        zoneFailed: form.zoneFailed,
        trapZone: form.trapZone,
        priceReachedSL: form.priceReachedSL,
        zoneAlignedWithSR: form.zoneAlignedWithSR,
        zoneAlignedWithPrevZone: form.zoneAlignedWithPrevZone,
        zoneAlignedWithPrevOppositeZone: form.zoneAlignedWithPrevOppositeZone,
        zoneBrokeSwingStructure: form.zoneBrokeSwingStructure,
        zoneBrokeInternalStructure: form.zoneBrokeInternalStructure,
        strongImbalance: form.strongImbalance,
        priceFarInPastNotRangeHL: form.priceFarInPastNotRangeHL,
        zoneHasLargeWickOverlayInBase: form.zoneHasLargeWickOverlayInBase,
        inducement: form.inducement,
        retracement: form.retracement,
        priceWellPricedHTF: form.priceWellPricedHTF,
        anotherZoneNearby: form.anotherZoneNearby,
        baseLength: Number.isNaN(baseLengthNum) ? 0 : baseLengthNum,
        zoneIsFresh: form.zoneIsFresh,
        pricedDipped: form.pricedDipped,
        isLoser,
        updatedAt: now,
      }
      const updatedTests = devTests.map((t) => (t.id === updatedTest.id ? updatedTest : t))
      updateSession(currentSession.id, { devTests: updatedTests })
    } else {
      const newTest: DevTest = {
        id: `devtest-${Date.now()}`,
        sessionId: currentSession.id,
        date: form.date,
        timeframe: form.timeframe,
        htfBias: form.htfBias,
        zoneType: form.zoneType,
        zoneVariation: form.zoneVariation,
        maxPossibleR: Number.isNaN(maxRNum) ? 0 : maxRNum,
        zoneSucceeded: form.zoneSucceeded,
        zoneFailed: form.zoneFailed,
        trapZone: form.trapZone,
        priceReachedSL: form.priceReachedSL,
        zoneAlignedWithSR: form.zoneAlignedWithSR,
        zoneAlignedWithPrevZone: form.zoneAlignedWithPrevZone,
        zoneAlignedWithPrevOppositeZone: form.zoneAlignedWithPrevOppositeZone,
        zoneBrokeSwingStructure: form.zoneBrokeSwingStructure,
        zoneBrokeInternalStructure: form.zoneBrokeInternalStructure,
        strongImbalance: form.strongImbalance,
        priceFarInPastNotRangeHL: form.priceFarInPastNotRangeHL,
        zoneHasLargeWickOverlayInBase: form.zoneHasLargeWickOverlayInBase,
        inducement: form.inducement,
        retracement: form.retracement,
        priceWellPricedHTF: form.priceWellPricedHTF,
        anotherZoneNearby: form.anotherZoneNearby,
        baseLength: Number.isNaN(baseLengthNum) ? 0 : baseLengthNum,
        zoneIsFresh: form.zoneIsFresh,
        pricedDipped: form.pricedDipped,
        isLoser,
        createdAt: now,
        updatedAt: now,
      }
      const updatedTests = [...devTests, newTest]
      updateSession(currentSession.id, { devTests: updatedTests })
    }

    setModalOpen(false)
    setEditingTest(null)
    setForm(createEmptyForm())
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Tabs for Development section */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
        >
          <Tab label="Dashboard" value="dashboard" />
          <Tab label="Analytics" value="analytics" />
        </Tabs>
      </Box>

      {activeTab === 'dashboard' && (
        <>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">R multiple avg / median</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {devStats.rAverage != null && devStats.rMedian != null
                    ? `${devStats.rAverage.toFixed(2)} / ${devStats.rMedian.toFixed(2)}`
                    : '—'}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">WR %</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {devStats.winRatePct != null ? `${devStats.winRatePct.toFixed(1)}%` : '—'}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">Total trades (long / short)</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {devStats.totalTrades} ({devStats.longs} / {devStats.shorts})
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">Total PnL (1R = $500)</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {devStats.totalPnLUsd != null
                    ? `${devStats.totalPnLUsd >= 0 ? '' : '-'}$${Math.abs(devStats.totalPnLUsd).toLocaleString('en-US', { maximumFractionDigits: 0 })}`
                    : '—'}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">Total earnings % (50k cap)</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {devStats.totalEarningsPct != null ? `${devStats.totalEarningsPct >= 0 ? '+' : ''}${devStats.totalEarningsPct.toFixed(2)}%` : '—'}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">Expectancy (R)</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {devStats.expectancyR != null ? devStats.expectancyR.toFixed(2) : '—'}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">Sharpe ratio</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {devStats.sharpeRatio != null ? devStats.sharpeRatio.toFixed(2) : '—'}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">Max drawdown (R)</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {devStats.maxDrawdownR != null ? devStats.maxDrawdownR.toFixed(2) : '—'}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">Max drawdown (days)</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {devStats.maxDrawdownDays != null ? devStats.maxDrawdownDays : '—'}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* Actions */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 1 }}>
            <Button variant="outlined" onClick={exportDevData} disabled={!currentSession}>
              Export do souboru
            </Button>
            <Button variant="contained" onClick={openNewTestModal} disabled={!currentSession}>
              Add trade
            </Button>
          </Box>

          {/* Trading log for development tests */}
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
              Development trading log
            </Typography>
            {devTests.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No development tests yet. Use &quot;Add trade&quot; to create one.
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>TF</TableCell>
                    <TableCell>HTF bias</TableCell>
                    <TableCell>Zone</TableCell>
                    <TableCell align="right">Max R</TableCell>
                    <TableCell>Result</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {devTests
                    .slice()
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((t) => (
                      <TableRow key={t.id} hover>
                        <TableCell>{t.date}</TableCell>
                        <TableCell>{t.timeframe}</TableCell>
                        <TableCell>{t.htfBias}</TableCell>
                        <TableCell>
                          {t.zoneType} / {t.zoneVariation}
                        </TableCell>
                        <TableCell align="right">{t.maxPossibleR.toFixed(2)}</TableCell>
                        <TableCell>
                          <Chip
                            label={t.isLoser ? 'Loser' : 'OK'}
                            size="small"
                            color={t.isLoser ? 'error' : 'success'}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <IconButton size="small" onClick={() => openEditModal(t)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => handleDelete(t.id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            )}
          </Paper>
        </>
      )}

      {activeTab === 'analytics' && (
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          {/* Left: filter sidebar */}
          <Paper
            variant="outlined"
            sx={{
              width: 280,
              flexShrink: 0,
              maxHeight: 'calc(100vh - 220px)',
              overflow: 'auto',
              p: 2,
              borderRadius: 1.5,
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
              Filtry
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Zone */}
              <FormGroup>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>Zone type</Typography>
                {ZONE_TYPE_OPTIONS_DEV.map((z) => (
                  <FormControlLabel
                    key={z}
                    control={
                      <Checkbox
                        size="small"
                        checked={analyticsFilters.zoneTypes.includes(z)}
                        onChange={(_, c) =>
                          setAnalyticsFilters((prev) => ({
                            ...prev,
                            zoneTypes: c ? [...prev.zoneTypes, z] : prev.zoneTypes.filter((x) => x !== z),
                          }))
                        }
                      />
                    }
                    label={z}
                  />
                ))}
              </FormGroup>
              <FormGroup>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>Zone variation</Typography>
                {ZONE_VARIATION_OPTIONS.map((z) => (
                  <FormControlLabel
                    key={z}
                    control={
                      <Checkbox
                        size="small"
                        checked={analyticsFilters.zoneVariations.includes(z)}
                        onChange={(_, c) =>
                          setAnalyticsFilters((prev) => ({
                            ...prev,
                            zoneVariations: c ? [...prev.zoneVariations, z] : prev.zoneVariations.filter((x) => x !== z),
                          }))
                        }
                      />
                    }
                    label={z}
                  />
                ))}
              </FormGroup>
              {/* Timeframe & bias */}
              <FormGroup>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>Timeframe</Typography>
                {TF_OPTIONS.map((tf) => (
                  <FormControlLabel
                    key={tf}
                    control={
                      <Checkbox
                        size="small"
                        checked={analyticsFilters.timeframes.includes(tf)}
                        onChange={(_, c) =>
                          setAnalyticsFilters((prev) => ({
                            ...prev,
                            timeframes: c ? [...prev.timeframes, tf] : prev.timeframes.filter((x) => x !== tf),
                          }))
                        }
                      />
                    }
                    label={tf}
                  />
                ))}
              </FormGroup>
              <FormGroup>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>HTF bias</Typography>
                {BIAS_OPTIONS_DEV.map((b) => (
                  <FormControlLabel
                    key={b}
                    control={
                      <Checkbox
                        size="small"
                        checked={analyticsFilters.htfBiases.includes(b)}
                        onChange={(_, c) =>
                          setAnalyticsFilters((prev) => ({
                            ...prev,
                            htfBiases: c ? [...prev.htfBiases, b] : prev.htfBiases.filter((x) => x !== b),
                          }))
                        }
                      />
                    }
                    label={b}
                  />
                ))}
              </FormGroup>
              {/* R range */}
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>R (min – max)</Typography>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <TextField
                    size="small"
                    type="number"
                    placeholder="Min"
                    value={analyticsFilters.rMin ?? ''}
                    onChange={(e) => {
                      const v = e.target.value === '' ? null : Number(e.target.value)
                      setAnalyticsFilters((prev) => ({ ...prev, rMin: v === null || !Number.isNaN(v) ? v : prev.rMin }))
                    }}
                    inputProps={{ min: -10, max: 20, step: 0.5 }}
                    sx={{ width: 70 }}
                  />
                  <TextField
                    size="small"
                    type="number"
                    placeholder="Max"
                    value={analyticsFilters.rMax ?? ''}
                    onChange={(e) => {
                      const v = e.target.value === '' ? null : Number(e.target.value)
                      setAnalyticsFilters((prev) => ({ ...prev, rMax: v === null || !Number.isNaN(v) ? v : prev.rMax }))
                    }}
                    inputProps={{ min: -10, max: 20, step: 0.5 }}
                    sx={{ width: 70 }}
                  />
                </Box>
              </Box>
              {/* Base length */}
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>Base length</Typography>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <TextField
                    size="small"
                    type="number"
                    placeholder="Min"
                    value={analyticsFilters.baseLengthMin ?? ''}
                    onChange={(e) => {
                      const v = e.target.value === '' ? null : Number(e.target.value)
                      setAnalyticsFilters((prev) => ({ ...prev, baseLengthMin: v === null || !Number.isNaN(v) ? v : prev.baseLengthMin }))
                    }}
                    inputProps={{ min: 0, step: 1 }}
                    sx={{ width: 70 }}
                  />
                  <TextField
                    size="small"
                    type="number"
                    placeholder="Max"
                    value={analyticsFilters.baseLengthMax ?? ''}
                    onChange={(e) => {
                      const v = e.target.value === '' ? null : Number(e.target.value)
                      setAnalyticsFilters((prev) => ({ ...prev, baseLengthMax: v === null || !Number.isNaN(v) ? v : prev.baseLengthMax }))
                    }}
                    inputProps={{ min: 0, step: 1 }}
                    sx={{ width: 70 }}
                  />
                </Box>
              </Box>
              {/* Retracement & Priced dipped */}
              <FormGroup>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>Retracement</Typography>
                {RETRACEMENT_OPTIONS_DEV.map((r) => (
                  <FormControlLabel
                    key={r}
                    control={
                      <Checkbox
                        size="small"
                        checked={analyticsFilters.retracements.includes(r)}
                        onChange={(_, c) =>
                          setAnalyticsFilters((prev) => ({
                            ...prev,
                            retracements: c ? [...prev.retracements, r] : prev.retracements.filter((x) => x !== r),
                          }))
                        }
                      />
                    }
                    label={r}
                  />
                ))}
              </FormGroup>
              <FormGroup>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>Priced dipped</Typography>
                {PRICED_DIPPED_OPTIONS_DEV.map((p) => (
                  <FormControlLabel
                    key={p}
                    control={
                      <Checkbox
                        size="small"
                        checked={analyticsFilters.pricedDipped.includes(p)}
                        onChange={(_, c) =>
                          setAnalyticsFilters((prev) => ({
                            ...prev,
                            pricedDipped: c ? [...prev.pricedDipped, p] : prev.pricedDipped.filter((x) => x !== p),
                          }))
                        }
                      />
                    }
                    label={p}
                  />
                ))}
              </FormGroup>
              {/* Boolean filters: Any / Yes / No */}
              {(
                [
                  ['zoneSucceeded', 'Zone succeeded'],
                  ['zoneFailed', 'Zone failed'],
                  ['trapZone', 'Trap zone'],
                  ['priceReachedSL', 'Price reached SL'],
                  ['zoneAlignedWithSR', 'Zone aligned S/R'],
                  ['zoneAlignedWithPrevZone', 'Zone aligned prev zone'],
                  ['zoneAlignedWithPrevOppositeZone', 'Zone aligned prev opposite'],
                  ['zoneBrokeSwingStructure', 'Broke swing structure'],
                  ['zoneBrokeInternalStructure', 'Broke internal structure'],
                  ['strongImbalance', 'Strong imbalance'],
                  ['priceFarInPastNotRangeHL', 'Price far in past'],
                  ['zoneHasLargeWickOverlayInBase', 'Large wick overlay'],
                  ['inducement', 'Inducement'],
                  ['priceWellPricedHTF', 'Well priced HTF'],
                  ['anotherZoneNearby', 'Another zone nearby'],
                  ['zoneIsFresh', 'Zone is fresh'],
                ] as const
              ).map(([key, label]) => (
                <FormControl key={key} size="small" fullWidth>
                  <InputLabel>{label}</InputLabel>
                  <Select
                    value={analyticsFilters[key] === null ? 'any' : analyticsFilters[key] ? 'yes' : 'no'}
                    label={label}
                    onChange={(e) => {
                      const v = e.target.value === 'any' ? null : e.target.value === 'yes'
                      setAnalyticsFilters((prev) => ({ ...prev, [key]: v }))
                    }}
                  >
                    <MenuItem value="any">Any</MenuItem>
                    <MenuItem value="yes">Yes</MenuItem>
                    <MenuItem value="no">No</MenuItem>
                  </Select>
                </FormControl>
              ))}
              <Button
                size="small"
                variant="outlined"
                onClick={() => setAnalyticsFilters(defaultAnalyticsFilters)}
                sx={{ mt: 1 }}
              >
                Reset filtrů
              </Button>
            </Box>
          </Paper>

          {/* Right: gallery + top stats bar */}
          <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Top bar: stats for currently displayed (filtered) trades */}
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 1.5 }}>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={4} md={2}>
                  <Typography variant="caption" color="text.secondary">R (avg / med)</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {filteredStats.rAverage != null && filteredStats.rMedian != null
                      ? `${filteredStats.rAverage.toFixed(2)} / ${filteredStats.rMedian.toFixed(2)}`
                      : '—'}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <Typography variant="caption" color="text.secondary">WR %</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {filteredStats.winRatePct != null ? `${filteredStats.winRatePct.toFixed(1)}%` : '—'}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <Typography variant="caption" color="text.secondary">Total trades</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {filteredStats.totalTrades}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <Typography variant="caption" color="text.secondary">Max DD (R)</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {filteredStats.maxDrawdownR != null ? filteredStats.maxDrawdownR.toFixed(2) : '—'}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                  <Typography variant="caption" color="text.secondary">Expectancy (R)</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {filteredStats.expectancyR != null ? filteredStats.expectancyR.toFixed(2) : '—'}
                  </Typography>
                </Grid>
              </Grid>
            </Paper>

            <Typography variant="body2" color="text.secondary">
              {filteredDevTests.length} obchodů
            </Typography>
            <Grid container spacing={2}>
              {filteredDevTests
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((t) => {
                  const r = getRPerTrade(t)
                  const isWin = !t.isLoser
                  return (
                    <Grid item xs={12} sm={6} md={4} lg={3} key={t.id}>
                      <Card
                        variant="outlined"
                        sx={{
                          height: '100%',
                          borderRadius: 1.5,
                          borderColor: isWin ? 'success.light' : 'error.light',
                          borderWidth: 1,
                          transition: 'box-shadow 0.2s',
                          '&:hover': { boxShadow: 2 },
                        }}
                      >
                        <CardContent sx={{ p: 2 }}>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                            {t.date}
                          </Typography>
                          <Chip
                            size="small"
                            label={t.zoneType === 'supply' ? 'Supply (short)' : 'Demand (long)'}
                            color={t.zoneType === 'supply' ? 'warning' : 'info'}
                            sx={{ mb: 1 }}
                          />
                          <Typography variant="h6" sx={{ fontWeight: 600 }} color={isWin ? 'success.main' : 'error.main'}>
                            {isWin ? `+${r.toFixed(2)}` : r.toFixed(2)} R
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  )
                })}
            </Grid>
            {filteredDevTests.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                Žádné obchody nevyhovují filtrům. Zkuste je uvolnit nebo přidejte vývojové testy na dashboardu.
              </Typography>
            )}
          </Box>
        </Box>
      )}

      {/* Modal form for new/edit dev test */}
      <Dialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingTest(null)
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingTest ? 'Edit development trade' : 'Add development trade'}
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            {/* Pravý sloupec: date + čísla + selecty (vše v jednom sloupci) */}
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField
                  label="Date"
                  type="date"
                  value={form.date}
                  onChange={(e) => handleChange('date', e.target.value)}
                  size="small"
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
                <FormControl size="small" fullWidth>
                  <InputLabel>TF</InputLabel>
                  <Select
                    value={form.timeframe}
                    label="TF"
                    onChange={(e) => handleChange('timeframe', e.target.value as DevTimeframe)}
                  >
                    {TF_OPTIONS.map((o) => (
                      <MenuItem key={o} value={o}>
                        {o}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl size="small" fullWidth>
                  <InputLabel>HTF bias</InputLabel>
                  <Select
                    value={form.htfBias}
                    label="HTF bias"
                    onChange={(e) => handleChange('htfBias', e.target.value as DevBias)}
                  >
                    {BIAS_OPTIONS_DEV.map((o) => (
                      <MenuItem key={o} value={o}>
                        {o}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl size="small" fullWidth>
                  <InputLabel>Zone type</InputLabel>
                  <Select
                    value={form.zoneType}
                    label="Zone type"
                    onChange={(e) => handleChange('zoneType', e.target.value as DevZoneType)}
                  >
                    {ZONE_TYPE_OPTIONS_DEV.map((o) => (
                      <MenuItem key={o} value={o}>
                        {o}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl size="small" fullWidth>
                  <InputLabel>Zone variation</InputLabel>
                  <Select
                    value={form.zoneVariation}
                    label="Zone variation"
                    onChange={(e) =>
                      handleChange('zoneVariation', e.target.value as DevZoneVariation)
                    }
                  >
                    {ZONE_VARIATION_OPTIONS.map((o) => (
                      <MenuItem key={o} value={o}>
                        {o}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Max possible R"
                  type="number"
                  value={form.maxPossibleR}
                  onChange={(e) => handleChange('maxPossibleR', e.target.value)}
                  size="small"
                  fullWidth
                  inputProps={{ step: 0.1 }}
                />
                <TextField
                  label="Base length"
                  type="number"
                  value={form.baseLength}
                  onChange={(e) => handleChange('baseLength', e.target.value)}
                  size="small"
                  fullWidth
                />
                <FormControl size="small" fullWidth>
                  <InputLabel>Retracement</InputLabel>
                  <Select
                    value={form.retracement}
                    label="Retracement"
                    onChange={(e) =>
                      handleChange('retracement', e.target.value as DevRetracement)
                    }
                  >
                    {RETRACEMENT_OPTIONS_DEV.map((o) => (
                      <MenuItem key={o} value={o}>
                        {o}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl size="small" fullWidth>
                  <InputLabel>Priced dipped</InputLabel>
                  <Select
                    value={form.pricedDipped}
                    label="Priced dipped"
                    onChange={(e) =>
                      handleChange('pricedDipped', e.target.value as DevPricedDipped)
                    }
                  >
                    {PRICED_DIPPED_OPTIONS_DEV.map((o) => (
                      <MenuItem key={o} value={o}>
                        {o}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Grid>

            {/* Levý sloupec: všechny checkboxy v jednom sloupci */}
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.zoneSucceeded}
                      onChange={(_, c) => handleChange('zoneSucceeded', c)}
                      size="small"
                    />
                  }
                  label="Zone succeeded"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.zoneFailed}
                      onChange={(_, c) => handleChange('zoneFailed', c)}
                      size="small"
                    />
                  }
                  label="Zone failed"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.trapZone}
                      onChange={(_, c) => handleChange('trapZone', c)}
                      size="small"
                      disabled={!form.zoneFailed}
                    />
                  }
                  label="Trap zone"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.priceReachedSL}
                      onChange={(_, c) => handleChange('priceReachedSL', c)}
                      size="small"
                      disabled={!form.zoneFailed}
                    />
                  }
                  label="Price reached SL"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.zoneAlignedWithSR}
                      onChange={(_, c) => handleChange('zoneAlignedWithSR', c)}
                      size="small"
                    />
                  }
                  label="Zone is aligned with S/R levels"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.zoneAlignedWithPrevZone}
                      onChange={(_, c) => handleChange('zoneAlignedWithPrevZone', c)}
                      size="small"
                    />
                  }
                  label="Zone is aligned with prev. zone"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.zoneAlignedWithPrevOppositeZone}
                      onChange={(_, c) => handleChange('zoneAlignedWithPrevOppositeZone', c)}
                      size="small"
                    />
                  }
                  label="Zone is aligned with prev. opposite zone"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.zoneBrokeSwingStructure}
                      onChange={(_, c) => handleChange('zoneBrokeSwingStructure', c)}
                      size="small"
                    />
                  }
                  label="Zone broke swing structure"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.zoneBrokeInternalStructure}
                      onChange={(_, c) => handleChange('zoneBrokeInternalStructure', c)}
                      size="small"
                    />
                  }
                  label="Zone broke internal structure"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.strongImbalance}
                      onChange={(_, c) => handleChange('strongImbalance', c)}
                      size="small"
                    />
                  }
                  label="Strong imbalance"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.priceFarInPastNotRangeHL}
                      onChange={(_, c) => handleChange('priceFarInPastNotRangeHL', c)}
                      size="small"
                    />
                  }
                  label="Price is far in the past & not range H/L"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.zoneHasLargeWickOverlayInBase}
                      onChange={(_, c) => handleChange('zoneHasLargeWickOverlayInBase', c)}
                      size="small"
                    />
                  }
                  label="Zone has large wick overlay in base"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.inducement}
                      onChange={(_, c) => handleChange('inducement', c)}
                      size="small"
                    />
                  }
                  label="Inducement?"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.priceWellPricedHTF}
                      onChange={(_, c) => handleChange('priceWellPricedHTF', c)}
                      size="small"
                    />
                  }
                  label="Price is well priced on HTF?"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.anotherZoneNearby}
                      onChange={(_, c) => handleChange('anotherZoneNearby', c)}
                      size="small"
                    />
                  }
                  label="Another zone nearby?"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.zoneIsFresh}
                      onChange={(_, c) => handleChange('zoneIsFresh', c)}
                      size="small"
                    />
                  }
                  label="Zone is fresh?"
                />
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setModalOpen(false)
              setEditingTest(null)
            }}
          >
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSubmit} disabled={!currentSession}>
            {editingTest ? 'Save changes' : 'Save test'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

