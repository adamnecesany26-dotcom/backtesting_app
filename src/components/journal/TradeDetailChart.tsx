import { useEffect, useRef, useState } from 'react'
import {
  createChart,
  ColorType,
  LineStyle,
  LineSeries,
  CandlestickSeries,
  createSeriesMarkers,
  type UTCTimestamp,
  type CreatePriceLineOptions,
  type ISeriesApi,
  type SeriesMarker,
} from 'lightweight-charts'
import type { Trade } from '../../types'
import {
  loadBarsForDay,
  loadBarsForDayRange,
  aggregateBars,
  type DayBar,
} from '../../utils/priceDataLoader'

export type Timeframe = 1 | 5 | 15 | 60 | 240

const TIMEFRAME_DAYS_BACK: Record<Timeframe, number> = {
  1: 0,
  5: 2,
  15: 6,
  60: 18,
  240: 40,
}

const TF_TOOLBAR_HEIGHT = 44

interface TradeDetailChartProps {
  trade: Trade
  height?: number
}

function getTradeDate(trade: Trade): Date {
  const t = trade.entryTime
  if (t instanceof Date) return t
  if (typeof t === 'string') return new Date(t)
  return new Date(String(t))
}

function asNumber(value: unknown): number {
  if (typeof value === 'number' && !Number.isNaN(value)) return value
  if (typeof value === 'string') {
    const n = Number(value)
    return Number.isNaN(n) ? 0 : n
  }
  return 0
}

/** valuePerPoint z trade (details nebo odhad). */
function getValuePerPoint(trade: Trade): number {
  const v = asNumber(trade.details?.valuePerPoint)
  return v > 0 ? v : 2
}

/**
 * Entry: top-level, details, nebo odhad z exit + PnL (pro stará data bez entry/exit).
 */
function getEntryPrice(trade: Trade): number {
  const v = asNumber(trade.entryPrice)
  if (v > 0) return v
  const d = asNumber(trade.details?.entryPrice)
  if (d > 0) return d
  const exit = getExitPrice(trade)
  if (exit > 0 && trade.quantity && trade.pnl != null) {
    const vpp = getValuePerPoint(trade)
    const pts = vpp > 0 ? trade.pnl / (trade.quantity * vpp) : 0
    if (trade.side === 'long') return exit - pts
    if (trade.side === 'short') return exit + pts
  }
  return 0
}

/**
 * Exit: top-level, details, nebo odhad z entry + PnL.
 */
function getExitPrice(trade: Trade): number {
  const v = asNumber(trade.exitPrice)
  if (v !== 0) return v
  const d = asNumber(trade.details?.exitPrice)
  if (d !== 0) return d
  const entry = asNumber(trade.entryPrice) || asNumber(trade.details?.entryPrice)
  if (entry > 0 && trade.quantity && trade.pnl != null) {
    const vpp = getValuePerPoint(trade)
    const pts = vpp > 0 ? trade.pnl / (trade.quantity * vpp) : 0
    if (trade.side === 'long') return entry + pts
    if (trade.side === 'short') return entry - pts
  }
  return 0
}

/**
 * Vrátí úrovně pro SL a TP (ceny) z details.
 * TP bereme pouze z targetInPoints (plánovaný target), ne z realizedPoints.
 * entryOverride = použij tuto cenu místo getEntryPrice (např. odhad z barů).
 */
function getSLAndTPLevels(
  trade: Trade,
  entryOverride?: number
): { price: number; color: string; title: string }[] {
  const d = trade.details
  if (!d) return []
  const entry = entryOverride !== undefined && entryOverride > 0 ? entryOverride : getEntryPrice(trade)
  if (entry <= 0) return []
  const isLong = trade.side === 'long'
  const levels: { price: number; color: string; title: string }[] = []

  const slPoints = asNumber(d.stopLossPoints)
  if (slPoints > 0) {
    levels.push({
      price: isLong ? entry - slPoints : entry + slPoints,
      color: '#ef5350',
      title: 'SL',
    })
  }

  // Pouze plánovaný target (targetInPoints), ne realizovaný (realizedPoints)
  const tpColor = '#4caf50'
  ;(d.takeProfits ?? []).forEach((row) => {
    const pts = asNumber(row.targetInPoints)
    if (pts <= 0) return
    levels.push({
      price: isLong ? entry + pts : entry - pts,
      color: tpColor,
      title: `TP${row.index}`,
    })
  })
  return levels
}

/** Sestaví markery Entry a Exit pro createSeriesMarkers (long: Entry belowBar ↑, Exit aboveBar ↓; short: naopak). */
function buildEntryExitMarkers(
  entryTime: UTCTimestamp,
  exitTime: UTCTimestamp,
  side: 'long' | 'short'
): SeriesMarker<UTCTimestamp>[] {
  const isLong = side === 'long'
  const markerSize = 2
  return [
    {
      time: entryTime,
      position: isLong ? 'belowBar' : 'aboveBar',
      color: '#4caf50',
      shape: isLong ? 'arrowUp' : 'arrowDown',
      text: 'Entry',
      size: markerSize,
    },
    {
      time: exitTime,
      position: isLong ? 'aboveBar' : 'belowBar',
      color: '#ef5350',
      shape: isLong ? 'arrowDown' : 'arrowUp',
      text: 'Exit',
      size: markerSize,
    },
  ]
}

/** Přidá cenovou úroveň s popiskem na hlavní sérii (zobrazí se čára + text na ose). */
function addPriceLineWithTitle(
  series: ISeriesApi<'Candlestick' | 'Line'>,
  price: number,
  color: string,
  title: string
) {
  const opts: CreatePriceLineOptions = {
    price,
    color,
    title,
    lineWidth: 2,
    lineStyle: LineStyle.Dashed,
  }
  series.createPriceLine(opts)
}

/** Vrátí bar obsahující daný čas (pro agregované bary: intervalMinutes 5, 15, 60; pro 1m = 1). */
function findBarAtTime(bars: DayBar[], timestampSec: number, intervalMinutes: number): DayBar | null {
  if (bars.length === 0) return null
  const intervalSec = intervalMinutes * 60
  const containing = bars.find((b) => b.time <= timestampSec && timestampSec < b.time + intervalSec)
  if (containing) return containing
  return bars.reduce((a, b) =>
    Math.abs((b.time as number) - timestampSec) < Math.abs((a.time as number) - timestampSec) ? b : a
  )
}

function buildChartData(trade: Trade) {
  const entryTs = trade.entryTime instanceof Date ? trade.entryTime.getTime() : new Date(trade.entryTime).getTime()
  const exitTs = trade.exitTime instanceof Date ? trade.exitTime.getTime() : new Date(trade.exitTime).getTime()
  const pad = 60 * 1000
  const tEntry = Math.floor((entryTs - pad) / 1000) as number
  const tEntryExact = Math.floor(entryTs / 1000) as number
  const tExit = Math.floor(exitTs / 1000) as number
  const tExitEnd = Math.floor((exitTs + pad) / 1000) as number
  const entryPrice = getEntryPrice(trade)
  const exitPrice = getExitPrice(trade)
  return {
    lineData: [
      { time: tEntry, value: entryPrice },
      { time: tEntryExact, value: entryPrice },
      { time: tExit, value: exitPrice },
      { time: tExitEnd, value: exitPrice },
    ],
    tStart: tEntry as UTCTimestamp,
    tEnd: tExitEnd as UTCTimestamp,
    entryTime: tEntryExact as UTCTimestamp,
    exitTime: tExit as UTCTimestamp,
  }
}

export function TradeDetailChart({ trade, height = 360 }: TradeDetailChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ReturnType<typeof createChart> | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeframe, setTimeframe] = useState<Timeframe>(1)

  useEffect(() => {
    if (!containerRef.current || !trade) return

    let cancelled = false
    const tradeId = trade.id
    setLoading(true)

    const tradeDate = getTradeDate(trade)
    const daysBack = TIMEFRAME_DAYS_BACK[timeframe]

    const loadPromise =
      daysBack === 0
        ? loadBarsForDay(tradeDate, trade.symbol)
        : loadBarsForDayRange(tradeDate, daysBack, trade.symbol)

    loadPromise.then((rawBars) => {
      if (cancelled || tradeId !== trade.id || !containerRef.current) return

      const bars = timeframe === 1 ? rawBars : aggregateBars(rawBars, timeframe)

      setLoading(false)
      // Jedna instance: vyčistit kontejner (Strict Mode může nechat předchozí běh)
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
        height: height - TF_TOOLBAR_HEIGHT,
        rightPriceScale: {
          borderColor: '#485c7b',
          scaleMargins: { top: 0.1, bottom: 0.1 },
        },
        timeScale: {
          borderColor: '#485c7b',
          timeVisible: true,
          secondsVisible: true,
        },
        crosshair: {
          vertLine: { color: '#758696', width: 1, style: LineStyle.Dashed },
          horzLine: { color: '#758696', width: 1, style: LineStyle.Dashed },
        },
      })

      chartRef.current = chart

      let entryPrice = getEntryPrice(trade)
      let exitPrice = getExitPrice(trade)

      const entryTs = Math.floor(
        (trade.entryTime instanceof Date ? trade.entryTime.getTime() : new Date(trade.entryTime).getTime()) / 1000
      )
      const exitTs = Math.floor(
        (trade.exitTime instanceof Date ? trade.exitTime.getTime() : new Date(trade.exitTime).getTime()) / 1000
      )
      let barAtEntry: DayBar | null = null
      let barAtExit: DayBar | null = null
      if (bars.length > 0) {
        barAtEntry = findBarAtTime(bars, entryTs, timeframe)
        barAtExit = findBarAtTime(bars, exitTs, timeframe)
        if (entryPrice <= 0 || exitPrice === 0) {
          if (entryPrice <= 0 && barAtEntry) entryPrice = barAtEntry.open
          if (exitPrice === 0 && barAtExit) exitPrice = barAtExit.close
        }
      }

      const slTpLevels = getSLAndTPLevels(trade, entryPrice > 0 ? entryPrice : undefined)

      // Debug: log surového obchodu a vypočtených úrovní
      console.log('[TradeDetailChart] Obchod (raw):', {
        entryPrice: trade.entryPrice,
        exitPrice: trade.exitPrice,
        detailsEntry: trade.details?.entryPrice,
        detailsExit: trade.details?.exitPrice,
        detailsStopLoss: trade.details?.stopLossPoints,
        detailsTakeProfits: trade.details?.takeProfits,
      })
      console.log('[TradeDetailChart] Úrovně pro obchod (Entry, SL, TP = plánovaný target):', {
        entry: entryPrice,
        sl: slTpLevels.find((l) => l.title === 'SL')?.price,
        tps: slTpLevels.filter((l) => l.title.startsWith('TP')).map((l) => ({ [l.title]: l.price })),
        allLevels: slTpLevels,
      })
      if (entryPrice <= 0 && exitPrice === 0) {
        console.warn('[TradeDetailChart] Entry/Exit chybí – doplň je v Add trade (nebo smaž localStorage a načti znovu pro mock data).')
      }

      if (bars.length > 0) {
        const candlestickSeries = chart.addSeries(CandlestickSeries, {
          upColor: '#26a69a',
          downColor: '#ef5350',
          borderVisible: true,
          wickUpColor: '#26a69a',
          wickDownColor: '#ef5350',
          lastValueVisible: false,
          priceLineVisible: false,
        })
        const candleData = bars.map((b) => ({
          time: b.time as UTCTimestamp,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        }))
        candlestickSeries.setData(candleData)

        // Markery na vstupy/výstupy (Entry / Exit)
        if (barAtEntry && barAtExit) {
          const markers = buildEntryExitMarkers(
            barAtEntry.time as UTCTimestamp,
            barAtExit.time as UTCTimestamp,
            trade.side
          )
          createSeriesMarkers(candlestickSeries, markers)
        }

        // Entry šedá, SL červená, TP zelené – s popiskem na ose (createPriceLine); exit nekreslíme
        if (entryPrice > 0) {
          addPriceLineWithTitle(candlestickSeries as ISeriesApi<'Candlestick' | 'Line'>, entryPrice, '#9e9e9e', 'Entry')
        }
        slTpLevels.forEach(({ price, color, title }) => {
          addPriceLineWithTitle(candlestickSeries as ISeriesApi<'Candlestick' | 'Line'>, price, color, title)
        })
      } else {
        const { lineData, entryTime: chartEntryTime, exitTime: chartExitTime } = buildChartData(trade)
        const mappedData = lineData.map((p) => ({ ...p, time: p.time as UTCTimestamp }))
        const mainSeries = chart.addSeries(LineSeries, {
          color: trade.side === 'long' ? '#26a69a' : '#ef5350',
          lineWidth: 2,
          crosshairMarkerVisible: true,
          lastValueVisible: false,
          priceLineVisible: false,
        })
        mainSeries.setData(mappedData)

        // Markery Entry / Exit (režim bez minutových barů)
        const markers = buildEntryExitMarkers(chartEntryTime, chartExitTime, trade.side)
        createSeriesMarkers(mainSeries, markers)

        if (entryPrice > 0) {
          addPriceLineWithTitle(mainSeries as ISeriesApi<'Candlestick' | 'Line'>, entryPrice, '#9e9e9e', 'Entry')
        }
        slTpLevels.forEach(({ price, color, title }) => {
          addPriceLineWithTitle(mainSeries as ISeriesApi<'Candlestick' | 'Line'>, price, color, title)
        })
      }

      chart.timeScale().fitContent()
    })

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
  }, [trade, height, timeframe])

  const timeframes: Timeframe[] = [1, 5, 15, 60, 240]

  return (
    <div style={{ width: '100%', minHeight: height, position: 'relative', display: 'flex', flexDirection: 'column' }}>
      <div
        style={{
          display: 'flex',
          gap: 4,
          padding: '6px 0',
          borderBottom: '1px solid #363C4E',
          marginBottom: 4,
        }}
      >
        {timeframes.map((tf) => (
          <button
            key={tf}
            type="button"
            onClick={() => setTimeframe(tf)}
            style={{
              padding: '4px 10px',
              fontSize: '0.8125rem',
              fontWeight: timeframe === tf ? 600 : 400,
              color: timeframe === tf ? '#fff' : '#9e9e9e',
              background: timeframe === tf ? '#363C4E' : 'transparent',
              border: '1px solid #485c7b',
              borderRadius: 4,
              cursor: 'pointer',
            }}
          >
            {tf}m
          </button>
        ))}
      </div>
      {loading && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            top: TF_TOOLBAR_HEIGHT,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#131722',
            color: '#d1d4dc',
            fontSize: '0.875rem',
          }}
        >
          Načítám cenová data…
        </div>
      )}
      <div ref={containerRef} style={{ width: '100%', flex: 1, minHeight: height - TF_TOOLBAR_HEIGHT }} />
    </div>
  )
}
