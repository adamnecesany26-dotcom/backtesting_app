import { useState, useEffect, useRef } from 'react'
import {
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Typography,
} from '@mui/material'
import {
  createChart,
  ColorType,
  CandlestickSeries,
  LineSeries,
  createSeriesMarkers,
  type UTCTimestamp,
  type SeriesMarker,
  type ISeriesMarkersPluginApi,
} from 'lightweight-charts'
import { loadBarsForDateRange, aggregateBars, aggregateDailyToWeekly } from '../../utils/priceDataLoader'
import type { DayBar } from '../../utils/priceDataLoader'
import { loadCPIData, type RedFolderNewsType } from '../../utils/cpiDataLoader'
import { loadEarningsData } from '../../utils/earningsDataLoader'
import { loadFederalFundsRateData } from '../../utils/federalFundsRateLoader'
import { loadGCBarsForDateRange } from '../../utils/gcDataLoader'
import { loadDXYBarsForDateRange } from '../../utils/dxyDataLoader'
import { loadTreasury10YBarsForDateRange } from '../../utils/treasury10YLoader'
import { loadTreasury2YBarsForDateRange } from '../../utils/treasury2YLoader'
import { loadM2SLBarsForDateRange } from '../../utils/m2slLoader'
import { loadVIXBarsForDateRange } from '../../utils/vixLoader'
import { loadMESBarsForDateRange } from '../../utils/mesDataLoader'

const YEAR_MIN = 2020
const YEAR_MAX = 2026
const MINUTES_PER_DAY = 24 * 60

/** Možnosti Red folder news pro markery na grafu. */
const RED_FOLDER_NEWS_CHART_OPTIONS = [
  'CPI y/y',
  'CPI core m/m',
  'Core PPI m/m',
  'Core PCE price index',
  'Average hourly earnings',
  'ADP non-farm employment',
  'ISM manufacturing PMI',
  'ISM services PMI',
  'JOLTS job openings',
  'Non-farm employment',
  'Unemployment claims',
  'Federal funds rate',
] as const

/** Mag7 tickery pro Earnings graf. */
const MAG7_TICKERS = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'META', 'TSLA', 'NVDA'] as const

/** Graf pro vybrané období (MNQ, denní nebo týdenní svíčky). */
function FundamentalsChartsBlock() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ReturnType<typeof createChart> | null>(null)
  const seriesMarkersApiRef = useRef<ISeriesMarkersPluginApi<UTCTimestamp> | null>(null)
  const cpiMarkersRef = useRef<Record<RedFolderNewsType, Array<SeriesMarker<UTCTimestamp> & { originalText?: string }>>>({
    'CPI y/y': [],
    'CPI core m/m': [],
    'Core PPI m/m': [],
    'Core PCE price index': [],
    'Average hourly earnings': [],
    'ADP non-farm employment': [],
    'ISM manufacturing PMI': [],
    'ISM services PMI': [],
    'JOLTS job openings': [],
    'Non-farm employment': [],
    'Unemployment claims': [],
    'Federal funds rate': [],
  })
  const [timeframe, setTimeframe] = useState<'1D' | '1W'>('1D')
  const [period, setPeriod] = useState<'year' | '5years'>('year')
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [loading, setLoading] = useState(true)
  const [selectedRedFolder, setSelectedRedFolder] = useState<string[]>([...RED_FOLDER_NEWS_CHART_OPTIONS])
  const [showMarkerText, setShowMarkerText] = useState(true)

  useEffect(() => {
    if (!containerRef.current) return
    let cancelled = false
    setLoading(true)

    // Urči rozsah dat podle period
    let endDate: Date
    let startDate: Date
    if (period === '5years') {
      endDate = new Date()
      endDate.setHours(23, 59, 59, 999)
      // Data začínají v MARCH 2020, použijeme všechna dostupná data
      startDate = new Date(2020, 2, 1) // MARCH 2020 (měsíc je 0-indexovaný)
      startDate.setHours(0, 0, 0, 0)
    } else {
      endDate = new Date(year, 11, 31)
      endDate.setHours(23, 59, 59, 999)
      startDate = new Date(year, 0, 1) // 1. leden vybraného roku
      startDate.setHours(0, 0, 0, 0)
    }

    seriesMarkersApiRef.current = null

    // Načti všechna dostupná data v rozsahu (i když některé dny chybí)
    loadBarsForDateRange(startDate, endDate, 'MNQ')
      .then((bars: DayBar[]) => {
        if (cancelled || !containerRef.current) return
        const dailyBars = aggregateBars(bars, MINUTES_PER_DAY)
        const chartBars = timeframe === '1W' ? aggregateDailyToWeekly(dailyBars) : dailyBars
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

        if (chartBars.length > 0) {
          const series = chart.addSeries(CandlestickSeries, {
            upColor: '#26a69a',
            downColor: '#ef5350',
            borderVisible: true,
            wickUpColor: '#26a69a',
            wickDownColor: '#ef5350',
          })
          series.setData(
            chartBars.map((b) => ({
              time: b.time as UTCTimestamp,
              open: b.open,
              high: b.high,
              low: b.low,
              close: b.close,
            }))
          )

          loadCPIData().then((cpiRows) => {
            if (cancelled || !containerRef.current) return
            // Filtruj CPI data podle vybraného období (stejný rozsah jako graf)
            const periodStart = startDate.getTime()
            const periodEnd = endDate.getTime()
            const cpiFiltered = cpiRows.filter(
              (r) => r.date.getTime() >= periodStart && r.date.getTime() <= periodEnd
            )

            const markersByType: Record<RedFolderNewsType, SeriesMarker<UTCTimestamp>[]> = {
              'CPI y/y': [],
              'CPI core m/m': [],
              'Core PPI m/m': [],
              'Core PCE price index': [],
              'Average hourly earnings': [],
              'ADP non-farm employment': [],
              'ISM manufacturing PMI': [],
              'ISM services PMI': [],
              'JOLTS job openings': [],
              'Non-farm employment': [],
              'Unemployment claims': [],
              'Federal funds rate': [],
            }

            cpiFiltered.forEach((r) => {
              const timeSec = Math.floor(
                Date.UTC(r.date.getFullYear(), r.date.getMonth(), r.date.getDate()) / 1000
              ) as UTCTimestamp
              
              // Logika barev podle typu:
              // CPI: actual < forecast = zelená (klesá inflace)
              // Core PPI, Core PCE, Average hourly earnings, ADP, ISM, JOLTS, Non-farm: actual > forecast = červená
              // Unemployment claims: actual > forecast = zelená (více žádostí = špatně pro ekonomiku, ale zelená protože je to "dobré" pro trh)
              let isGood: boolean
              let text: string
              
              if (r.type === 'CPI y/y' || r.type === 'CPI core m/m') {
                isGood = r.actual < r.forecast
                text = r.type === 'CPI y/y' ? 'CPI y/y' : 'CPI core'
              } else if (r.type === 'Core PPI m/m') {
                isGood = r.actual <= r.forecast
                text = 'PPI'
              } else if (r.type === 'Unemployment claims') {
                // Opačná logika: actual > forecast = zelená
                isGood = r.actual > r.forecast
                text = 'Unemp'
              } else {
                // Všechny ostatní: actual > forecast = červená
                isGood = r.actual <= r.forecast
                text = r.type === 'Core PCE price index' ? 'PCE' :
                       r.type === 'Average hourly earnings' ? 'Earnings' :
                       r.type === 'ADP non-farm employment' ? 'ADP' :
                       r.type === 'ISM manufacturing PMI' ? 'ISM M' :
                       r.type === 'ISM services PMI' ? 'ISM S' :
                       r.type === 'JOLTS job openings' ? 'JOLTS' :
                       r.type === 'Non-farm employment' ? 'NFP' :
                       r.type === 'Federal funds rate' ? 'Fed Rate' : r.type
              }
              
              const marker: SeriesMarker<UTCTimestamp> & { originalText?: string } = {
                time: timeSec,
                position: 'aboveBar' as const,
                color: isGood ? '#4caf50' : '#ef5350',
                shape: 'circle' as const,
                text: showMarkerText ? text : '',
                size: 1,
                originalText: text, // Ulož původní text pro pozdější použití
              }
              markersByType[r.type].push(marker)
            })

            cpiMarkersRef.current = markersByType

            // Filtruj markery podle výběru v multiselectu
            const filteredMarkers: SeriesMarker<UTCTimestamp>[] = []
            RED_FOLDER_NEWS_CHART_OPTIONS.forEach((option) => {
              if (selectedRedFolder.includes(option)) {
                filteredMarkers.push(...markersByType[option])
              }
            })

            const api = createSeriesMarkers(series, filteredMarkers)
            seriesMarkersApiRef.current = api as ISeriesMarkersPluginApi<UTCTimestamp>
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
      seriesMarkersApiRef.current = null
      window.removeEventListener('resize', handleResize)
      if (chartRef.current) {
        chartRef.current.remove()
        chartRef.current = null
      }
    }
  }, [year, timeframe, period, showMarkerText])

  useEffect(() => {
    const api = seriesMarkersApiRef.current
    if (!api) return

    const markersByType = cpiMarkersRef.current
    const filteredMarkers: SeriesMarker<UTCTimestamp>[] = []
    RED_FOLDER_NEWS_CHART_OPTIONS.forEach((option) => {
      if (selectedRedFolder.includes(option)) {
        const markers = markersByType[option].map((m) => ({
          ...m,
          text: showMarkerText ? (m.originalText || m.text) : '',
        }))
        filteredMarkers.push(...markers)
      }
    })
    api.setMarkers(filteredMarkers)
  }, [selectedRedFolder, showMarkerText])

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
        Red Folder News
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel id="fundamentals-chart-timeframe">Timeframe</InputLabel>
          <Select
            labelId="fundamentals-chart-timeframe"
            value={timeframe}
            label="Timeframe"
            onChange={(e) => setTimeframe(e.target.value as '1D' | '1W')}
          >
            <MenuItem value="1D">1D</MenuItem>
            <MenuItem value="1W">1W</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel id="fundamentals-chart-period">Období</InputLabel>
          <Select
            labelId="fundamentals-chart-period"
            value={period}
            label="Období"
            onChange={(e) => setPeriod(e.target.value as 'year' | '5years')}
          >
            <MenuItem value="year">Rok</MenuItem>
            <MenuItem value="5years">5 let</MenuItem>
          </Select>
        </FormControl>
        {period === 'year' && (
          <FormControl size="small" sx={{ minWidth: 120 }}>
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
        )}
        <FormControl size="small" sx={{ minWidth: 200, maxWidth: 400 }}>
          <InputLabel id="fundamentals-chart-redfolder">Red folder news</InputLabel>
          <Select
            labelId="fundamentals-chart-redfolder"
            multiple
            value={selectedRedFolder}
            label="Red folder news"
            onChange={(e) => setSelectedRedFolder(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)}
            renderValue={(selected) => {
              const selectedArray = selected as string[]
              if (selectedArray.length === 0) return ''
              if (selectedArray.length === 1) return selectedArray[0]
              const text = selectedArray.join(', ')
              // Pokud je text delší než cca 50 znaků, zobraz počet místo seznamu
              if (text.length > 50) {
                return `${selectedArray.length} položek`
              }
              return text
            }}
            sx={{
              '& .MuiSelect-select': {
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              },
            }}
          >
            {RED_FOLDER_NEWS_CHART_OPTIONS.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControlLabel
          control={
            <Checkbox
              checked={showMarkerText}
              onChange={(e) => setShowMarkerText(e.target.checked)}
            />
          }
          label="Zobrazit texty markerů"
        />
      </Box>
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

/** Graf pro Earnings - podobný jako Red folder news, ale s Mag7 tickery. */
function EarningsChartsBlock() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ReturnType<typeof createChart> | null>(null)
  const seriesMarkersApiRef = useRef<ISeriesMarkersPluginApi<UTCTimestamp> | null>(null)
  const earningsMarkersRef = useRef<Record<string, SeriesMarker<UTCTimestamp>[]>>({})
  const [timeframe, setTimeframe] = useState<'1D' | '1W'>('1D')
  const [period, setPeriod] = useState<'year' | '5years'>('year')
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [loading, setLoading] = useState(true)
  const [selectedTickers, setSelectedTickers] = useState<string[]>([...MAG7_TICKERS])

  useEffect(() => {
    if (!containerRef.current) return
    let cancelled = false
    setLoading(true)

    // Urči rozsah dat podle period
    let endDate: Date
    let startDate: Date
    if (period === '5years') {
      endDate = new Date()
      endDate.setHours(23, 59, 59, 999)
      startDate = new Date(2020, 2, 1) // MARCH 2020
      startDate.setHours(0, 0, 0, 0)
    } else {
      endDate = new Date(year, 11, 31)
      endDate.setHours(23, 59, 59, 999)
      startDate = new Date(year, 0, 1)
      startDate.setHours(0, 0, 0, 0)
    }

    seriesMarkersApiRef.current = null

    loadBarsForDateRange(startDate, endDate, 'MNQ')
      .then((bars: DayBar[]) => {
        if (cancelled || !containerRef.current) return
        const dailyBars = aggregateBars(bars, MINUTES_PER_DAY)
        const chartBars = timeframe === '1W' ? aggregateDailyToWeekly(dailyBars) : dailyBars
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

        if (chartBars.length > 0) {
          const series = chart.addSeries(CandlestickSeries, {
            upColor: '#26a69a',
            downColor: '#ef5350',
            borderVisible: true,
            wickUpColor: '#26a69a',
            wickDownColor: '#ef5350',
          })
          series.setData(
            chartBars.map((b) => ({
              time: b.time as UTCTimestamp,
              open: b.open,
              high: b.high,
              low: b.low,
              close: b.close,
            }))
          )

          loadEarningsData(selectedTickers).then((earningsRows) => {
            if (cancelled || !containerRef.current) return
            const periodStart = startDate.getTime()
            const periodEnd = endDate.getTime()
            const earningsFiltered = earningsRows.filter(
              (r) => r.date.getTime() >= periodStart && r.date.getTime() <= periodEnd
            )

            const markersByTicker: Record<string, SeriesMarker<UTCTimestamp>[]> = {}
            MAG7_TICKERS.forEach((ticker) => {
              markersByTicker[ticker] = []
            })

            earningsFiltered.forEach((r) => {
              if (!selectedTickers.includes(r.ticker)) return
              const timeSec = Math.floor(
                Date.UTC(r.date.getFullYear(), r.date.getMonth(), r.date.getDate()) / 1000
              ) as UTCTimestamp
              // Zelená pokud actual > forecast (překonal očekávání)
              const isGood = r.actualEps !== undefined && r.forecastEps !== undefined && r.actualEps > r.forecastEps
              const marker: SeriesMarker<UTCTimestamp> = {
                time: timeSec,
                position: 'aboveBar' as const,
                color: isGood ? '#4caf50' : '#ef5350',
                shape: 'circle' as const,
                text: r.ticker,
                size: 1,
              }
              if (!markersByTicker[r.ticker]) {
                markersByTicker[r.ticker] = []
              }
              markersByTicker[r.ticker].push(marker)
            })

            earningsMarkersRef.current = markersByTicker

            // Filtruj markery podle výběru v multiselectu
            const filteredMarkers: SeriesMarker<UTCTimestamp>[] = []
            selectedTickers.forEach((ticker) => {
              if (markersByTicker[ticker]) {
                filteredMarkers.push(...markersByTicker[ticker])
              }
            })

            const api = createSeriesMarkers(series, filteredMarkers)
            seriesMarkersApiRef.current = api as ISeriesMarkersPluginApi<UTCTimestamp>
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
      seriesMarkersApiRef.current = null
      window.removeEventListener('resize', handleResize)
      if (chartRef.current) {
        chartRef.current.remove()
        chartRef.current = null
      }
    }
  }, [year, timeframe, period, selectedTickers])

  useEffect(() => {
    const api = seriesMarkersApiRef.current
    if (!api) return

    const markersByTicker = earningsMarkersRef.current
    const filteredMarkers: SeriesMarker<UTCTimestamp>[] = []
    selectedTickers.forEach((ticker) => {
      if (markersByTicker[ticker]) {
        filteredMarkers.push(...markersByTicker[ticker])
      }
    })
    api.setMarkers(filteredMarkers)
  }, [selectedTickers])

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
        Earnings
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel id="earnings-chart-timeframe">Timeframe</InputLabel>
          <Select
            labelId="earnings-chart-timeframe"
            value={timeframe}
            label="Timeframe"
            onChange={(e) => setTimeframe(e.target.value as '1D' | '1W')}
          >
            <MenuItem value="1D">1D</MenuItem>
            <MenuItem value="1W">1W</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel id="earnings-chart-period">Období</InputLabel>
          <Select
            labelId="earnings-chart-period"
            value={period}
            label="Období"
            onChange={(e) => setPeriod(e.target.value as 'year' | '5years')}
          >
            <MenuItem value="year">Rok</MenuItem>
            <MenuItem value="5years">5 let</MenuItem>
          </Select>
        </FormControl>
        {period === 'year' && (
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel id="earnings-chart-year">Rok</InputLabel>
            <Select
              labelId="earnings-chart-year"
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
        )}
        <FormControl size="small" sx={{ minWidth: 200, maxWidth: 400 }}>
          <InputLabel id="earnings-chart-tickers">Ticker</InputLabel>
          <Select
            labelId="earnings-chart-tickers"
            multiple
            value={selectedTickers}
            label="Ticker"
            onChange={(e) => setSelectedTickers(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)}
            renderValue={(selected) => {
              const selectedArray = selected as string[]
              if (selectedArray.length === 0) return ''
              if (selectedArray.length === 1) return selectedArray[0]
              const text = selectedArray.join(', ')
              // Pokud je text delší než cca 30 znaků, zobraz počet místo seznamu
              if (text.length > 30) {
                return `${selectedArray.length} tickerů`
              }
              return text
            }}
            sx={{
              '& .MuiSelect-select': {
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              },
            }}
          >
            {MAG7_TICKERS.map((ticker) => (
              <MenuItem key={ticker} value={ticker}>
                {ticker}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>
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

type InstrumentType = 'MNQ' | 'FFR' | 'GC' | 'DXY' | '10Y' | '2Y' | 'M2SL' | 'VIX' | 'MES'

const getInstrumentName = (instrument: InstrumentType): string => {
  switch (instrument) {
    case 'MNQ':
      return 'MNQ'
    case 'FFR':
      return 'Federal Funds Rate'
    case 'GC':
      return 'Gold (GC)'
    case 'DXY':
      return 'DXY (US Dollar Index)'
    case '10Y':
      return '10Y Treasury Yield'
    case '2Y':
      return '2Y Treasury Yield'
    case 'M2SL':
      return 'M2 Money Supply'
    case 'VIX':
      return 'VIX (Volatility Index)'
    case 'MES':
      return 'MES (Micro S&P 500)'
  }
}

/** Crossover graf: vybraný instrument (levá osa) + vybraný instrument (pravá osa). */
function FederalFundsRateCrossoverChart() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ReturnType<typeof createChart> | null>(null)
  const [timeframe, setTimeframe] = useState<'1D' | '1W'>('1D')
  const [period, setPeriod] = useState<'year' | '5years'>('year')
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [leftAxisType, setLeftAxisType] = useState<InstrumentType>('MNQ')
  const [rightAxisType, setRightAxisType] = useState<InstrumentType>('FFR')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!containerRef.current) return
    let cancelled = false
    setLoading(true)

    // Urči rozsah dat podle period
    let endDate: Date
    let startDate: Date
    if (period === '5years') {
      endDate = new Date()
      endDate.setHours(23, 59, 59, 999)
      startDate = new Date(2020, 2, 1) // MARCH 2020
      startDate.setHours(0, 0, 0, 0)
    } else {
      endDate = new Date(year, 11, 31)
      endDate.setHours(23, 59, 59, 999)
      startDate = new Date(year, 0, 1)
      startDate.setHours(0, 0, 0, 0)
    }

    // Helper function to load data for an instrument
    const loadInstrumentData = async (instrument: InstrumentType): Promise<DayBar[] | Awaited<ReturnType<typeof loadFederalFundsRateData>>> => {
      if (instrument === 'MNQ') {
        const bars = await loadBarsForDateRange(startDate, endDate, 'MNQ')
        const dailyBars = aggregateBars(bars, MINUTES_PER_DAY)
        return timeframe === '1W' ? aggregateDailyToWeekly(dailyBars) : dailyBars
      } else if (instrument === 'FFR') {
        return await loadFederalFundsRateData()
      } else if (instrument === 'GC') {
        const bars = await loadGCBarsForDateRange(startDate, endDate)
        return timeframe === '1W' ? aggregateDailyToWeekly(bars) : bars
      } else if (instrument === 'DXY') {
        // DXY - already weekly
        return await loadDXYBarsForDateRange(startDate, endDate)
      } else if (instrument === '10Y') {
        // 10Y Treasury Yield - daily data
        const bars = await loadTreasury10YBarsForDateRange(startDate, endDate)
        return timeframe === '1W' ? aggregateDailyToWeekly(bars) : bars
      } else if (instrument === '2Y') {
        // 2Y Treasury Yield - daily data
        const bars = await loadTreasury2YBarsForDateRange(startDate, endDate)
        return timeframe === '1W' ? aggregateDailyToWeekly(bars) : bars
      } else if (instrument === 'M2SL') {
        // M2SL - monthly data (forward-filled to daily)
        const bars = await loadM2SLBarsForDateRange(startDate, endDate)
        return timeframe === '1W' ? aggregateDailyToWeekly(bars) : bars
      } else if (instrument === 'VIX') {
        // VIX - daily data
        const bars = await loadVIXBarsForDateRange(startDate, endDate)
        return timeframe === '1W' ? aggregateDailyToWeekly(bars) : bars
      } else {
        // MES - daily data
        const bars = await loadMESBarsForDateRange(startDate, endDate)
        return timeframe === '1W' ? aggregateDailyToWeekly(bars) : bars
      }
    }

    Promise.all([loadInstrumentData(leftAxisType), loadInstrumentData(rightAxisType)])
      .then(([leftAxisData, rightAxisData]) => {
        if (cancelled || !containerRef.current) return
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
          leftPriceScale: {
            borderColor: '#485c7b',
            scaleMargins: { top: 0.1, bottom: 0.1 },
            visible: true,
          },
          rightPriceScale: {
            borderColor: '#485c7b',
            scaleMargins: { top: 0.1, bottom: 0.1 },
            visible: true,
          },
          timeScale: { borderColor: '#485c7b', timeVisible: true, secondsVisible: false },
        })
        chartRef.current = chart

        // Helper function to get instrument color and precision
        const getInstrumentConfig = (instrument: InstrumentType) => {
          switch (instrument) {
            case 'MNQ':
              return { color: '#26a69a', precision: 0, minMove: 1 }
            case 'FFR':
              return { color: '#ff9800', precision: 2, minMove: 0.01 }
            case 'GC':
              return { color: '#ffd700', precision: 2, minMove: 0.01 }
            case 'DXY':
              return { color: '#9c27b0', precision: 2, minMove: 0.01 }
            case '10Y':
              return { color: '#2196f3', precision: 2, minMove: 0.01 }
            case '2Y':
              return { color: '#00bcd4', precision: 2, minMove: 0.01 }
            case 'M2SL':
              return { color: '#4caf50', precision: 1, minMove: 0.1 }
            case 'VIX':
              return { color: '#f44336', precision: 2, minMove: 0.01 }
            case 'MES':
              return { color: '#e91e63', precision: 0, minMove: 1 }
          }
        }

        // Helper function to render instrument data on an axis
        const renderInstrument = (
          instrument: InstrumentType,
          data: DayBar[] | Awaited<ReturnType<typeof loadFederalFundsRateData>>,
          priceScaleId: 'left' | 'right'
        ) => {
          const config = getInstrumentConfig(instrument)
          
          if (instrument === 'FFR') {
            const fedRates = data as Awaited<ReturnType<typeof loadFederalFundsRateData>>
            const periodStart = startDate.getTime()
            const periodEnd = endDate.getTime()
            const fedRatesFiltered = fedRates.filter(
              (r) => r.date.getTime() >= periodStart && r.date.getTime() <= periodEnd
            )

            if (fedRatesFiltered.length > 0) {
              const series = chart.addSeries(LineSeries, {
                color: config.color,
                lineWidth: 2,
                priceScaleId,
                priceFormat: {
                  type: 'price',
                  precision: config.precision,
                  minMove: config.minMove,
                },
              })
              series.setData(
                fedRatesFiltered.map((r) => {
                  const timeSec = Math.floor(
                    Date.UTC(r.date.getFullYear(), r.date.getMonth(), r.date.getDate()) / 1000
                  ) as UTCTimestamp
                  return {
                    time: timeSec,
                    value: r.rate,
                  }
                })
              )
            }
          } else {
            const bars = data as DayBar[]
            if (bars.length > 0) {
              const series = chart.addSeries(LineSeries, {
                color: config.color,
                lineWidth: 2,
                priceScaleId,
                priceFormat: {
                  type: 'price',
                  precision: config.precision,
                  minMove: config.minMove,
                },
              })
              series.setData(
                bars.map((b) => ({
                  time: b.time as UTCTimestamp,
                  value: b.close,
                }))
              )
            }
          }
        }

        // Render left axis instrument
        renderInstrument(leftAxisType, leftAxisData, 'left')

        // Render right axis instrument (only if different from left)
        if (rightAxisType !== leftAxisType) {
          renderInstrument(rightAxisType, rightAxisData, 'right')
        }

        chart.timeScale().fitContent()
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
  }, [year, timeframe, period, leftAxisType, rightAxisType])

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
        {getInstrumentName(leftAxisType)} vs {getInstrumentName(rightAxisType)}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel id="crossover-chart-timeframe">Timeframe</InputLabel>
          <Select
            labelId="crossover-chart-timeframe"
            value={timeframe}
            label="Timeframe"
            onChange={(e) => setTimeframe(e.target.value as '1D' | '1W')}
          >
            <MenuItem value="1D">1D</MenuItem>
            <MenuItem value="1W">1W</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel id="crossover-chart-period">Období</InputLabel>
          <Select
            labelId="crossover-chart-period"
            value={period}
            label="Období"
            onChange={(e) => setPeriod(e.target.value as 'year' | '5years')}
          >
            <MenuItem value="year">Rok</MenuItem>
            <MenuItem value="5years">5 let</MenuItem>
          </Select>
        </FormControl>
        {period === 'year' && (
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel id="crossover-chart-year">Rok</InputLabel>
            <Select
              labelId="crossover-chart-year"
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
        )}
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="crossover-chart-left-axis">Levá osa</InputLabel>
          <Select
            labelId="crossover-chart-left-axis"
            value={leftAxisType}
            label="Levá osa"
            onChange={(e) => {
              const newLeft = e.target.value as InstrumentType
              setLeftAxisType(newLeft)
              // If right axis is same as new left, change right to something else
              if (newLeft === rightAxisType) {
                const options: InstrumentType[] = ['MNQ', 'FFR', 'GC', 'DXY', '10Y', '2Y', 'M2SL', 'VIX', 'MES']
                const other = options.find((opt) => opt !== newLeft)
                if (other) setRightAxisType(other)
              }
            }}
          >
            <MenuItem value="MNQ">MNQ</MenuItem>
            <MenuItem value="FFR">Federal Funds Rate</MenuItem>
            <MenuItem value="GC">Gold (GC)</MenuItem>
            <MenuItem value="DXY">DXY (US Dollar Index)</MenuItem>
            <MenuItem value="10Y">10Y Treasury Yield</MenuItem>
            <MenuItem value="2Y">2Y Treasury Yield</MenuItem>
            <MenuItem value="M2SL">M2 Money Supply</MenuItem>
            <MenuItem value="VIX">VIX (Volatility Index)</MenuItem>
            <MenuItem value="MES">MES (Micro S&P 500)</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="crossover-chart-right-axis">Pravá osa</InputLabel>
          <Select
            labelId="crossover-chart-right-axis"
            value={rightAxisType}
            label="Pravá osa"
            onChange={(e) => {
              const newRight = e.target.value as InstrumentType
              setRightAxisType(newRight)
              // If left axis is same as new right, change left to something else
              if (newRight === leftAxisType) {
                const options: InstrumentType[] = ['MNQ', 'FFR', 'GC', 'DXY', '10Y', '2Y', 'M2SL', 'VIX', 'MES']
                const other = options.find((opt) => opt !== newRight)
                if (other) setLeftAxisType(other)
              }
            }}
          >
            <MenuItem value="MNQ">MNQ</MenuItem>
            <MenuItem value="FFR">Federal Funds Rate</MenuItem>
            <MenuItem value="GC">Gold (GC)</MenuItem>
            <MenuItem value="DXY">DXY (US Dollar Index)</MenuItem>
            <MenuItem value="10Y">10Y Treasury Yield</MenuItem>
            <MenuItem value="2Y">2Y Treasury Yield</MenuItem>
            <MenuItem value="M2SL">M2 Money Supply</MenuItem>
            <MenuItem value="VIX">VIX (Volatility Index)</MenuItem>
            <MenuItem value="MES">MES (Micro S&P 500)</MenuItem>
          </Select>
        </FormControl>
      </Box>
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
  return (
    <Box>
      <FundamentalsChartsBlock />
      <Box
        sx={{
          mt: 5,
          mb: 3,
          borderTop: 2,
          borderColor: 'divider',
          pt: 4,
        }}
      >
        <EarningsChartsBlock />
      </Box>
      <Box
        sx={{
          mt: 5,
          mb: 3,
          borderTop: 2,
          borderColor: 'divider',
          pt: 4,
        }}
      >
        <FederalFundsRateCrossoverChart />
      </Box>
    </Box>
  )
}
