import { useMemo, useState, useEffect, useRef } from 'react'
import {
  Box,
  Grid,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material'
import {
  createChart,
  ColorType,
  CandlestickSeries,
  createSeriesMarkers,
  type UTCTimestamp,
  type SeriesMarker,
} from 'lightweight-charts'
import { loadBarsForDayRange, aggregateBars } from '../../utils/priceDataLoader'
import { loadCPIData } from '../../utils/cpiDataLoader'
import { StatCard } from '../dashboard/StatCard'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { useSession } from '../../context/SessionContext'
import type { Trade } from '../../types'

const YEAR_MIN = 2020
const YEAR_MAX = 2026
const MINUTES_PER_DAY = 24 * 60

const formatUsd = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)

const formatPercent = (n: number) => `${n.toFixed(1)}%`

function tradeDateKey(t: Trade): string {
  const d = t.details?.date
  if (d) return typeof d === 'string' ? d.slice(0, 10) : ''
  const et = t.entryTime
  if (et instanceof Date) return et.toISOString().slice(0, 10)
  return String(et).slice(0, 10)
}

/** Trades that have at least one red folder news row (by type) */
function tradesForRedFolderType(trades: Trade[], newsType: string): Trade[] {
  return trades.filter(
    (t) =>
      t.details?.redFolderNews?.some(
        (row) => row.type?.toLowerCase().trim() === newsType.toLowerCase().trim()
      )
  )
}

export interface RedFolderNewsStatsRow {
  type: string
  trades: number
  winRate: number
  avgWin: number
  avgLoss: number
  longWinRate: number | null
  shortWinRate: number | null
}

function computeRedFolderNewsStats(trades: Trade[]): RedFolderNewsStatsRow[] {
  const withNews = trades.filter((t) => t.details?.redFolderNews?.length)
  const typesSet = new Set<string>()
  withNews.forEach((t) =>
    t.details!.redFolderNews.forEach((row) => {
      const type = (row.type || '').trim()
      if (type) typesSet.add(type)
    })
  )
  const types = Array.from(typesSet).sort()

  return types.map((type) => {
    const forType = tradesForRedFolderType(trades, type)
    const wins = forType.filter((t) => t.pnl > 0)
    const losses = forType.filter((t) => t.pnl < 0)
    const longs = forType.filter((t) => t.side === 'long')
    const shorts = forType.filter((t) => t.side === 'short')

    const winRate = forType.length ? (wins.length / forType.length) * 100 : 0
    const avgWin = wins.length ? wins.reduce((s, t) => s + t.pnl, 0) / wins.length : 0
    const avgLoss = losses.length
      ? Math.abs(losses.reduce((s, t) => s + t.pnl, 0) / losses.length)
      : 0
    const longWinRate =
      longs.length > 0
        ? (longs.filter((t) => t.pnl > 0).length / longs.length) * 100
        : null
    const shortWinRate =
      shorts.length > 0
        ? (shorts.filter((t) => t.pnl > 0).length / shorts.length) * 100
        : null

    return {
      type,
      trades: forType.length,
      winRate,
      avgWin,
      avgLoss,
      longWinRate,
      shortWinRate,
    }
  })
}

/** Trades that have at least one earnings row with this ticker */
function tradesForEarningsTicker(trades: Trade[], ticker: string): Trade[] {
  return trades.filter((t) =>
    t.details?.earnings?.some(
      (row) => (row.ticker || '').trim().toUpperCase() === ticker.trim().toUpperCase()
    )
  )
}

export interface EarningsStatsRow {
  ticker: string
  trades: number
  winRate: number
  avgWin: number
  avgLoss: number
  longWinRate: number | null
  shortWinRate: number | null
}

function computeEarningsStats(trades: Trade[]): EarningsStatsRow[] {
  const withEarnings = trades.filter((t) => t.details?.earnings?.length)
  const tickersSet = new Set<string>()
  withEarnings.forEach((t) =>
    t.details!.earnings.forEach((row) => {
      const ticker = (row.ticker || '').trim()
      if (ticker) tickersSet.add(ticker.toUpperCase())
    })
  )
  const tickers = Array.from(tickersSet).sort()

  return tickers.map((ticker) => {
    const forTicker = tradesForEarningsTicker(trades, ticker)
    const wins = forTicker.filter((t) => t.pnl > 0)
    const losses = forTicker.filter((t) => t.pnl < 0)
    const longs = forTicker.filter((t) => t.side === 'long')
    const shorts = forTicker.filter((t) => t.side === 'short')

    const winRate = forTicker.length ? (wins.length / forTicker.length) * 100 : 0
    const avgWin = wins.length ? wins.reduce((s, t) => s + t.pnl, 0) / wins.length : 0
    const avgLoss = losses.length
      ? Math.abs(losses.reduce((s, t) => s + t.pnl, 0) / losses.length)
      : 0
    const longWinRate =
      longs.length > 0
        ? (longs.filter((t) => t.pnl > 0).length / longs.length) * 100
        : null
    const shortWinRate =
      shorts.length > 0
        ? (shorts.filter((t) => t.pnl > 0).length / shorts.length) * 100
        : null

    return {
      ticker,
      trades: forTicker.length,
      winRate,
      avgWin,
      avgLoss,
      longWinRate,
      shortWinRate,
    }
  })
}

const PIE_COLORS = ['#2196f3', '#4caf50', '#ff9800', '#9c27b0', '#00bcd4', '#795548']

export type FundamentalsSubTab = 'Overview' | 'Charts'

/** 1D graf pro vybraný rok (MNQ, denní svíčky). */
function FundamentalsChartsBlock() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ReturnType<typeof createChart> | null>(null)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!containerRef.current) return
    let cancelled = false
    setLoading(true)
    const lastDayOfYear = new Date(year, 11, 31)
    const daysInYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365
    const daysBack = daysInYear - 1

    loadBarsForDayRange(lastDayOfYear, daysBack, 'MNQ')
      .then((bars) => {
        if (cancelled || !containerRef.current) return
        const dailyBars = aggregateBars(bars, MINUTES_PER_DAY)
        setLoading(false)

        while (containerRef.current.firstChild) {
          containerRef.current.removeChild(containerRef.current.firstChild)
        }
        const chart = createChart(containerRef.current, {
          layout: {
            background: { type: ColorType.Solid, color: '#131722' },
            textColor: '#d1d4dc',
          },
          grid: {
            vertLines: { color: '#2B2B43' },
            horzLines: { color: '#363C4E' },
          },
          width: containerRef.current.clientWidth,
          height: 420,
          rightPriceScale: { borderColor: '#485c7b', scaleMargins: { top: 0.1, bottom: 0.1 } },
          timeScale: { borderColor: '#485c7b', timeVisible: true, secondsVisible: false },
        })
        chartRef.current = chart

        if (dailyBars.length > 0) {
          const series = chart.addSeries(CandlestickSeries, {
            upColor: '#26a69a',
            downColor: '#ef5350',
            borderVisible: true,
            wickUpColor: '#26a69a',
            wickDownColor: '#ef5350',
          })
          series.setData(
            dailyBars.map((b) => ({
              time: b.time as UTCTimestamp,
              open: b.open,
              high: b.high,
              low: b.low,
              close: b.close,
            }))
          )

          loadCPIData().then((cpiRows) => {
            if (cancelled || !containerRef.current) return
            const yearStart = new Date(year, 0, 1).getTime()
            const yearEnd = new Date(year, 11, 31, 23, 59, 59).getTime()
            const cpiInYear = cpiRows.filter(
              (r) => r.date.getTime() >= yearStart && r.date.getTime() <= yearEnd
            )
            const markers: SeriesMarker<UTCTimestamp>[] = cpiInYear.map((r) => {
              const timeSec = Math.floor(
                Date.UTC(r.date.getFullYear(), r.date.getMonth(), r.date.getDate()) / 1000
              ) as UTCTimestamp
              const isGood = r.actual < r.forecast // Actual < Forecast = klesá inflace, zelená
              return {
                time: timeSec,
                position: 'aboveBar' as const,
                color: isGood ? '#4caf50' : '#ef5350',
                shape: 'circle' as const,
                text: 'CPI',
                size: 1,
              }
            })
            if (markers.length > 0) {
              createSeriesMarkers(series, markers)
            }
          })

          chart.timeScale().fitContent()
        }
      })
      .catch(() => setLoading(false))

    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: containerRef.current.clientWidth })
      }
    }
    window.addEventListener('resize', handleResize)
    return () => {
      cancelled = true
      window.removeEventListener('resize', handleResize)
      if (chartRef.current) {
        chartRef.current.remove()
        chartRef.current = null
      }
    }
  }, [year])

  return (
    <Box>
      <FormControl size="small" sx={{ minWidth: 120, mb: 2 }}>
        <InputLabel id="fundamentals-chart-year">Rok</InputLabel>
        <Select
          labelId="fundamentals-chart-year"
          value={year}
          label="Rok"
          onChange={(e) => setYear(Number(e.target.value))}
        >
          {Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MIN + i).map((y) => (
            <MenuItem key={y} value={y}>
              {y}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <Box sx={{ width: '100%', minHeight: 420, position: 'relative' }}>
        {loading && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#131722',
              color: '#d1d4dc',
              fontSize: '0.875rem',
            }}
          >
            Načítám data…
          </Box>
        )}
        <div ref={containerRef} style={{ width: '100%', minHeight: 420 }} />
      </Box>
    </Box>
  )
}

export function AnalyticsFundamentals() {
  const [subTab, setSubTab] = useState<FundamentalsSubTab>('Overview')
  const { sessions } = useSession()
  const allTrades = useMemo(() => sessions.flatMap((s) => s.trades), [sessions])

  const redFolderStats = useMemo(
    () => computeRedFolderNewsStats(allTrades),
    [allTrades]
  )

  const { newsDayTrades, normalDayTrades } = useMemo(() => {
    const newsDay = allTrades.filter((t) => t.details?.redFolderNews?.length)
    const normalDay = allTrades.filter(
      (t) => !t.details?.redFolderNews?.length
    )
    return { newsDayTrades: newsDay, normalDayTrades: normalDay }
  }, [allTrades])

  const newsDayStats = useMemo(() => {
    const n = newsDayTrades.length
    const wins = newsDayTrades.filter((t) => t.pnl > 0).length
    const totalEarnings = newsDayTrades.reduce((s, t) => s + t.pnl, 0)
    const uniqueDays = new Set(newsDayTrades.map(tradeDateKey)).size
    return {
      winRate: n ? (wins / n) * 100 : 0,
      totalTrades: n,
      totalEarnings,
      avgEarningsPerDay: uniqueDays ? totalEarnings / uniqueDays : 0,
    }
  }, [newsDayTrades])

  const normalDayStats = useMemo(() => {
    const n = normalDayTrades.length
    const wins = normalDayTrades.filter((t) => t.pnl > 0).length
    const totalEarnings = normalDayTrades.reduce((s, t) => s + t.pnl, 0)
    const uniqueDays = new Set(normalDayTrades.map(tradeDateKey)).size
    return {
      winRate: n ? (wins / n) * 100 : 0,
      totalTrades: n,
      totalEarnings,
      avgEarningsPerDay: uniqueDays ? totalEarnings / uniqueDays : 0,
    }
  }, [normalDayTrades])

  const pieByNewsType = useMemo(
    () =>
      redFolderStats.map((row) => ({
        name: row.type,
        value: row.trades,
      })),
    [redFolderStats]
  )

  const pieNewsVsNormal = useMemo(
    () => [
      { name: 'Red folder news day', value: newsDayTrades.length },
      { name: 'Ostatní dny', value: normalDayTrades.length },
    ],
    [newsDayTrades.length, normalDayTrades.length]
  )

  // --- Earnings: statistiky podle tickeru a Earnings day vs ostatní dny ---
  const earningsStats = useMemo(
    () => computeEarningsStats(allTrades),
    [allTrades]
  )

  const { earningsDayTrades, otherDayTradesEarnings } = useMemo(() => {
    const earningsDay = allTrades.filter((t) => t.details?.earnings?.length)
    const other = allTrades.filter((t) => !t.details?.earnings?.length)
    return { earningsDayTrades: earningsDay, otherDayTradesEarnings: other }
  }, [allTrades])

  const earningsDayStats = useMemo(() => {
    const n = earningsDayTrades.length
    const wins = earningsDayTrades.filter((t) => t.pnl > 0).length
    const totalEarnings = earningsDayTrades.reduce((s, t) => s + t.pnl, 0)
    const uniqueDays = new Set(earningsDayTrades.map(tradeDateKey)).size
    return {
      winRate: n ? (wins / n) * 100 : 0,
      totalTrades: n,
      totalEarnings,
      avgEarningsPerDay: uniqueDays ? totalEarnings / uniqueDays : 0,
    }
  }, [earningsDayTrades])

  const otherDayStatsEarnings = useMemo(() => {
    const n = otherDayTradesEarnings.length
    const wins = otherDayTradesEarnings.filter((t) => t.pnl > 0).length
    const totalEarnings = otherDayTradesEarnings.reduce((s, t) => s + t.pnl, 0)
    const uniqueDays = new Set(otherDayTradesEarnings.map(tradeDateKey)).size
    return {
      winRate: n ? (wins / n) * 100 : 0,
      totalTrades: n,
      totalEarnings,
      avgEarningsPerDay: uniqueDays ? totalEarnings / uniqueDays : 0,
    }
  }, [otherDayTradesEarnings])

  const pieByEarningsTicker = useMemo(
    () =>
      earningsStats.map((row) => ({
        name: row.ticker,
        value: row.trades,
      })),
    [earningsStats]
  )

  const pieEarningsVsNormal = useMemo(
    () => [
      { name: 'Earnings day', value: earningsDayTrades.length },
      { name: 'Ostatní dny', value: otherDayTradesEarnings.length },
    ],
    [earningsDayTrades.length, otherDayTradesEarnings.length]
  )

  return (
    <Box>
      {/* Horizontální lišta: Overview | Charts */}
      <Box
        sx={{
          display: 'flex',
          gap: 0.5,
          mb: 2,
          pb: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {(['Overview', 'Charts'] as const).map((tab) => (
          <Box
            key={tab}
            onClick={() => setSubTab(tab)}
            sx={{
              px: 2,
              py: 0.75,
              borderRadius: 1,
              cursor: 'pointer',
              fontWeight: subTab === tab ? 600 : 400,
              color: subTab === tab ? 'primary.main' : 'text.secondary',
              bgcolor: subTab === tab ? 'action.selected' : 'transparent',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <Typography variant="subtitle2" component="span">
              {tab}
            </Typography>
          </Box>
        ))}
      </Box>

      {subTab === 'Charts' && <FundamentalsChartsBlock />}

      {subTab === 'Overview' && (
      <Grid container spacing={2}>
        {/* Red Folder News – statistiky podle typu */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 1 }}>
            Red Folder News – statistiky podle typu
          </Typography>
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Typ (Red folder)</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Obchodů
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Win rate
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Prům. výhra
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Prům. ztráta
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Long win rate
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Short win rate
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {redFolderStats.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" color="text.secondary">
                      Žádné obchody s vyplněným Red folder news.
                    </TableCell>
                  </TableRow>
                ) : (
                  redFolderStats.map((row) => (
                    <TableRow key={row.type} hover>
                      <TableCell>{row.type}</TableCell>
                      <TableCell align="right">{row.trades}</TableCell>
                      <TableCell align="right">{formatPercent(row.winRate)}</TableCell>
                      <TableCell align="right" sx={{ color: 'success.main' }}>
                        {formatUsd(row.avgWin)}
                      </TableCell>
                      <TableCell align="right" sx={{ color: 'error.main' }}>
                        {formatUsd(-row.avgLoss)}
                      </TableCell>
                      <TableCell align="right">
                        {row.longWinRate != null ? formatPercent(row.longWinRate) : '—'}
                      </TableCell>
                      <TableCell align="right">
                        {row.shortWinRate != null ? formatPercent(row.shortWinRate) : '—'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>

        {/* News day vs Normal day – jeden vizuální kontejner: řádky se 1 stat blokem na sloupec, pod tím 2 koláče */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 3 }}>
            News day vs Normal day
          </Typography>
        </Grid>
        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gridTemplateRows: 'auto auto',
                minHeight: 320,
              }}
            >
              {/* Levý blok: 4 řádky, na každém řádku 1 stat blok News day a 1 Normal day */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                  p: 2,
                  borderRight: { md: 1 },
                  borderBottom: { xs: 1, md: 0 },
                  borderColor: 'divider',
                }}
              >
                <Box sx={{ display: 'flex', gap: 1, mb: 0.5 }}>
                  <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 600, flex: 1 }}>
                    News day
                  </Typography>
                  <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 600, flex: 1 }}>
                    Normal day
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'stretch' }}>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Win rate" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {formatPercent(newsDayStats.winRate)}
                      </Typography>
                    </StatCard>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Win rate" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {formatPercent(normalDayStats.winRate)}
                      </Typography>
                    </StatCard>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'stretch' }}>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Total trades" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {newsDayStats.totalTrades}
                      </Typography>
                    </StatCard>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Total trades" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {normalDayStats.totalTrades}
                      </Typography>
                    </StatCard>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'stretch' }}>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Total earnings" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
                        {formatUsd(newsDayStats.totalEarnings)}
                      </Typography>
                    </StatCard>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Total earnings" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
                        {formatUsd(normalDayStats.totalEarnings)}
                      </Typography>
                    </StatCard>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'stretch' }}>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Avg earnings/day" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {formatUsd(newsDayStats.avgEarningsPerDay)}
                      </Typography>
                    </StatCard>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Avg earnings/day" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {formatUsd(normalDayStats.avgEarningsPerDay)}
                      </Typography>
                    </StatCard>
                  </Box>
                </Box>
              </Box>

              {/* Pravý blok: 2 koláče pod sebou, stejná celková výška jako levý blok */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1,
                  minHeight: 320,
                }}
              >
                <Box sx={{ flex: 1, minHeight: 160, p: 2, display: 'flex', flexDirection: 'column' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                    Poměr obchodů podle typu Red folder news
                  </Typography>
                  <Box sx={{ flex: 1, minHeight: 140 }}>
                    {pieByNewsType.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" align="center" sx={{ pt: 2 }}>
                        Žádná data
                      </Typography>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieByNewsType}
                            cx="50%"
                            cy="50%"
                            innerRadius={40}
                            outerRadius={70}
                            paddingAngle={2}
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            labelLine={false}
                          >
                            {pieByNewsType.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: number) => [`${value} obchodů`, 'Počet']} />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </Box>
                </Box>
                <Box
                  sx={{
                    flex: 1,
                    minHeight: 160,
                    p: 2,
                    borderTop: 1,
                    borderColor: 'divider',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                    Poměr obchodů: Red folder news day vs ostatní dny
                  </Typography>
                  <Box sx={{ flex: 1, minHeight: 140 }}>
                    {newsDayTrades.length === 0 && normalDayTrades.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" align="center" sx={{ pt: 2 }}>
                        Žádné obchody
                      </Typography>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieNewsVsNormal}
                            cx="50%"
                            cy="50%"
                            innerRadius={40}
                            outerRadius={70}
                            paddingAngle={2}
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            labelLine={false}
                          >
                            <Cell fill="#2196f3" />
                            <Cell fill="#9e9e9e" />
                          </Pie>
                          <Tooltip formatter={(value: number) => [`${value} obchodů`, 'Počet']} />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </Box>
                </Box>
              </Box>
            </Box>
          </Paper>
        </Grid>

        {/* Earnings – statistiky podle tickeru */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 3 }}>
            Earnings – statistiky podle tickeru
          </Typography>
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Ticker (Earnings)</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Obchodů
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Win rate
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Prům. výhra
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Prům. ztráta
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Long win rate
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    Short win rate
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {earningsStats.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" color="text.secondary">
                      Žádné obchody s vyplněným Earnings.
                    </TableCell>
                  </TableRow>
                ) : (
                  earningsStats.map((row) => (
                    <TableRow key={row.ticker} hover>
                      <TableCell>{row.ticker}</TableCell>
                      <TableCell align="right">{row.trades}</TableCell>
                      <TableCell align="right">{formatPercent(row.winRate)}</TableCell>
                      <TableCell align="right" sx={{ color: 'success.main' }}>
                        {formatUsd(row.avgWin)}
                      </TableCell>
                      <TableCell align="right" sx={{ color: 'error.main' }}>
                        {formatUsd(-row.avgLoss)}
                      </TableCell>
                      <TableCell align="right">
                        {row.longWinRate != null ? formatPercent(row.longWinRate) : '—'}
                      </TableCell>
                      <TableCell align="right">
                        {row.shortWinRate != null ? formatPercent(row.shortWinRate) : '—'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>

        {/* Earnings day vs Ostatní dny – koláče vlevo, stat bloky vpravo */}
        <Grid item xs={12}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, mt: 3 }}>
            Earnings day vs Ostatní dny
          </Typography>
        </Grid>
        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                minHeight: 320,
              }}
            >
              {/* Levý blok: 2 koláče pod sebou */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1,
                  minHeight: 320,
                  borderRight: { md: 1 },
                  borderBottom: { xs: 1, md: 0 },
                  borderColor: 'divider',
                }}
              >
                <Box sx={{ flex: 1, minHeight: 160, p: 2, display: 'flex', flexDirection: 'column' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                    Poměr obchodů podle Earnings tickeru
                  </Typography>
                  <Box sx={{ flex: 1, minHeight: 140 }}>
                    {pieByEarningsTicker.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" align="center" sx={{ pt: 2 }}>
                        Žádná data
                      </Typography>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieByEarningsTicker}
                            cx="50%"
                            cy="50%"
                            innerRadius={40}
                            outerRadius={70}
                            paddingAngle={2}
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            labelLine={false}
                          >
                            {pieByEarningsTicker.map((_, index) => (
                              <Cell key={`cell-e-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: number) => [`${value} obchodů`, 'Počet']} />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </Box>
                </Box>
                <Box
                  sx={{
                    flex: 1,
                    minHeight: 160,
                    p: 2,
                    borderTop: 1,
                    borderColor: 'divider',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                    Poměr obchodů: Earnings day vs ostatní dny
                  </Typography>
                  <Box sx={{ flex: 1, minHeight: 140 }}>
                    {earningsDayTrades.length === 0 && otherDayTradesEarnings.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" align="center" sx={{ pt: 2 }}>
                        Žádné obchody
                      </Typography>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieEarningsVsNormal}
                            cx="50%"
                            cy="50%"
                            innerRadius={40}
                            outerRadius={70}
                            paddingAngle={2}
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            labelLine={false}
                          >
                            <Cell fill="#4caf50" />
                            <Cell fill="#9e9e9e" />
                          </Pie>
                          <Tooltip formatter={(value: number) => [`${value} obchodů`, 'Počet']} />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </Box>
                </Box>
              </Box>

              {/* Pravý blok: 4 řádky, na každém řádku 1 stat blok Earnings day a 1 Ostatní dny */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                  p: 2,
                }}
              >
                <Box sx={{ display: 'flex', gap: 1, mb: 0.5 }}>
                  <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 600, flex: 1 }}>
                    Earnings day
                  </Typography>
                  <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 600, flex: 1 }}>
                    Ostatní dny
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'stretch' }}>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Win rate" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {formatPercent(earningsDayStats.winRate)}
                      </Typography>
                    </StatCard>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Win rate" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {formatPercent(otherDayStatsEarnings.winRate)}
                      </Typography>
                    </StatCard>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'stretch' }}>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Total trades" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {earningsDayStats.totalTrades}
                      </Typography>
                    </StatCard>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Total trades" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {otherDayStatsEarnings.totalTrades}
                      </Typography>
                    </StatCard>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'stretch' }}>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Total earnings" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
                        {formatUsd(earningsDayStats.totalEarnings)}
                      </Typography>
                    </StatCard>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Total earnings" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
                        {formatUsd(otherDayStatsEarnings.totalEarnings)}
                      </Typography>
                    </StatCard>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'stretch' }}>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Avg earnings/day" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {formatUsd(earningsDayStats.avgEarningsPerDay)}
                      </Typography>
                    </StatCard>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <StatCard title="Avg earnings/day" noChart>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {formatUsd(otherDayStatsEarnings.avgEarningsPerDay)}
                      </Typography>
                    </StatCard>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Paper>
        </Grid>
      </Grid>
      )}
    </Box>
  )
}
