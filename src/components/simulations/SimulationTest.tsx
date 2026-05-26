import { useState, useEffect, useRef } from 'react'
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
} from '@mui/material'
import {
  ArrowBack as ArrowBackIcon,
  ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material'
import {
  createChart,
  ColorType,
  CandlestickSeries,
  type UTCTimestamp,
  LineStyle,
  type ISeriesApi,
} from 'lightweight-charts'
import { loadBarsForDateRange, aggregateBars, type DayBar } from '../../utils/priceDataLoader'
import { getAvailableMNQDates } from '../../utils/mnqDataHelper'

const TIMEFRAMES = [
  { value: 1, label: '1 min' },
  { value: 5, label: '5 min' },
  { value: 15, label: '15 min' },
  { value: 60, label: '1 hour' },
  { value: 240, label: '4 hours' },
  { value: 1440, label: '1 day' },
] as const

type Timeframe = (typeof TIMEFRAMES)[number]['value']

/**
 * Calculate how many days back we need for a given timeframe.
 * For larger timeframes, we need more historical data.
 */
function getDaysBackForTimeframe(tf: Timeframe): number {
  if (tf <= 1) return 0
  if (tf <= 5) return 1
  if (tf <= 15) return 3
  if (tf <= 60) return 7
  if (tf <= 240) return 14
  return 30 // for daily
}

export function SimulationTest() {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ReturnType<typeof createChart> | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)

  const [availableDates, setAvailableDates] = useState<Date[]>([])
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [timeframe, setTimeframe] = useState<Timeframe>(1)
  const [loading, setLoading] = useState(false)
  const [allBars, setAllBars] = useState<DayBar[]>([])
  const [currentBarIndex, setCurrentBarIndex] = useState(0)
  const currentTimeRef = useRef<number | null>(null) // Ref pro zachování času při změně timeframe

  // Načti dostupné datumy při mount
  useEffect(() => {
    getAvailableMNQDates().then((dates) => {
      setAvailableDates(dates)
      if (dates.length > 0) {
        setSelectedDate(dates[0])
      }
    })
  }, [])

  // Načti data když se změní datum nebo timeframe
  useEffect(() => {
    if (!selectedDate) return

    setLoading(true)
    const daysBack = getDaysBackForTimeframe(timeframe)
    const startDate = new Date(selectedDate)
    startDate.setDate(startDate.getDate() - daysBack)
    startDate.setHours(0, 0, 0, 0)

    const endDate = new Date(selectedDate)
    endDate.setHours(23, 59, 59, 999)

    loadBarsForDateRange(startDate, endDate, 'MNQ')
      .then((bars) => {
        if (bars.length === 0) {
          setAllBars([])
          setCurrentBarIndex(0)
          currentTimeRef.current = null
          setLoading(false)
          return
        }

        // Agreguj podle timeframe
        const aggregated = timeframe === 1 ? bars : aggregateBars(bars, timeframe)

        // Najdi správnou svíčku
        let startIndex = 0
        const startOfDay = new Date(selectedDate)
        startOfDay.setUTCHours(0, 0, 0, 0)
        const startOfDaySec = Math.floor(startOfDay.getTime() / 1000)

        // Pokud máme uložený čas v refu a je v rámci načteného rozsahu, použij ho
        if (currentTimeRef.current !== null) {
          const savedTime = currentTimeRef.current
          const endOfRange = aggregated[aggregated.length - 1]?.time || 0
          if (savedTime >= startOfDaySec && savedTime <= endOfRange) {
            startIndex = aggregated.findIndex((b) => b.time >= savedTime)
            if (startIndex === -1) {
              // Najdi nejbližší svíčku
              startIndex = aggregated.findIndex((b) => b.time > savedTime) - 1
              if (startIndex < 0) startIndex = 0
            }
          } else {
            // Čas je mimo rozsah, začni od začátku dne
            startIndex = aggregated.findIndex((b) => b.time >= startOfDaySec)
            if (startIndex === -1) startIndex = 0
          }
        } else {
          // První svíčka od začátku selectedDate
          startIndex = aggregated.findIndex((b) => b.time >= startOfDaySec)
          if (startIndex === -1) startIndex = 0
        }

        setAllBars(aggregated)
        setCurrentBarIndex(startIndex)
        if (aggregated[startIndex]) {
          currentTimeRef.current = aggregated[startIndex].time
        } else {
          currentTimeRef.current = null
        }
        setLoading(false)
      })
      .catch(() => {
        setAllBars([])
        setCurrentBarIndex(0)
        currentTimeRef.current = null
        setLoading(false)
      })
  }, [selectedDate, timeframe])

  // Vykresli graf s jednou svíčkou
  useEffect(() => {
    if (!containerRef.current || loading || allBars.length === 0 || currentBarIndex < 0) return

    // Vyčisti předchozí graf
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
      height: 500,
      rightPriceScale: {
        borderColor: '#485c7b',
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderColor: '#485c7b',
        timeVisible: true,
        secondsVisible: timeframe <= 5,
      },
      crosshair: {
        vertLine: { color: '#758696', width: 1, style: LineStyle.Dashed },
        horzLine: { color: '#758696', width: 1, style: LineStyle.Dashed },
      },
    })

    chartRef.current = chart

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderVisible: true,
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    })

    seriesRef.current = candlestickSeries

    // Zobraz pouze jednu svíčku (od currentBarIndex)
    const currentBar = allBars[currentBarIndex]
    if (currentBar) {
      candlestickSeries.setData([
        {
          time: currentBar.time as UTCTimestamp,
          open: currentBar.open,
          high: currentBar.high,
          low: currentBar.low,
          close: currentBar.close,
        },
      ])
    }

    return () => {
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
    }
  }, [allBars, currentBarIndex, loading, timeframe])

  const handlePrev = () => {
    if (currentBarIndex > 0) {
      const newIndex = currentBarIndex - 1
      setCurrentBarIndex(newIndex)
      if (allBars[newIndex]) {
        currentTimeRef.current = allBars[newIndex].time
      }
    }
  }

  const handleNext = () => {
    if (currentBarIndex < allBars.length - 1) {
      const newIndex = currentBarIndex + 1
      setCurrentBarIndex(newIndex)
      if (allBars[newIndex]) {
        currentTimeRef.current = allBars[newIndex].time
      }
    }
  }

  const handleDateChange = (dateStr: string) => {
    const date = new Date(dateStr)
    if (!isNaN(date.getTime())) {
      setSelectedDate(date)
      // Reset čas na začátek nového dne
      currentTimeRef.current = null
    }
  }

  const handleTimeframeChange = (tf: Timeframe) => {
    setTimeframe(tf)
    // currentTimeRef zůstane zachován, useEffect ho použije pro nalezení správné svíčky
  }

  const currentBar = allBars[currentBarIndex] || null
  const dateStr = selectedDate ? selectedDate.toISOString().split('T')[0] : ''
  const minDate = availableDates.length > 0 ? availableDates[0].toISOString().split('T')[0] : ''
  const maxDate = availableDates.length > 0 ? availableDates[availableDates.length - 1].toISOString().split('T')[0] : ''

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 2 }}>
          <TextField
            type="date"
            label="Datum"
            value={dateStr}
            onChange={(e) => handleDateChange(e.target.value)}
            InputLabelProps={{ shrink: true }}
            inputProps={{ min: minDate, max: maxDate }}
            size="small"
            sx={{ minWidth: 180 }}
            helperText={availableDates.length > 0 ? `${availableDates.length} dostupných dní` : 'Načítání...'}
          />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Time frame</InputLabel>
            <Select value={timeframe} label="Time frame" onChange={(e) => handleTimeframeChange(e.target.value as Timeframe)}>
              {TIMEFRAMES.map((tf) => (
                <MenuItem key={tf.value} value={tf.value}>
                  {tf.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {currentBar && (
            <Typography variant="body2" color="text.secondary">
              {new Date(currentBar.time * 1000).toLocaleString('cs-CZ', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Typography>
          )}
          <Typography variant="body2" color="text.secondary">
            {currentBarIndex + 1} / {allBars.length}
          </Typography>
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 500 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box ref={containerRef} sx={{ width: '100%', height: 500 }} />
        )}

        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 2 }}>
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={handlePrev}
            disabled={currentBarIndex === 0 || loading}
          >
            Předchozí
          </Button>
          <Button
            variant="outlined"
            endIcon={<ArrowForwardIcon />}
            onClick={handleNext}
            disabled={currentBarIndex >= allBars.length - 1 || loading}
          >
            Další
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}
