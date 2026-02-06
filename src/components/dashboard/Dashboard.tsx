import { useMemo, useState } from 'react'
import { Box, Grid, Typography } from '@mui/material'
import { useSession } from '../../context/SessionContext'
import { StatCard } from './StatCard'
import { ChartModal } from './ChartModal'
import { EquityCurve } from './EquityCurve'
import { TradingLog } from './TradingLog'
import { OptionsManager } from './OptionsManager'
import type { Trade } from '../../types'
import type { ChartDataPoint } from '../../utils/chartHelpers'
import { aggregateCumulativeTimeSeries, aggregateCumulativeDual } from '../../utils/chartHelpers'

function getRiskAndRewards(trades: Trade[]) {
  let totalRisk = 0
  let totalRealizedReward = 0
  let totalTargetReward = 0
  for (const t of trades) {
    const d = t.details
    if (!d || d.stopLossPoints === '' || d.stopLossPoints === undefined) continue
    const sl = Number(d.stopLossPoints)
    const vpp = d.valuePerPoint
    const contracts = d.totalContracts
    const risk = sl * contracts * vpp
    totalRisk += risk
    for (const tp of d.takeProfits ?? []) {
      const c = tp.contracts || 0
      totalRealizedReward += (Number(tp.realizedPoints) || 0) * c * vpp
      totalTargetReward += (Number(tp.targetInPoints) || 0) * c * vpp
    }
  }
  return { totalRisk, totalRealizedReward, totalTargetReward }
}

function dateStr(t: Trade): string {
  const d = t.entryTime
  return typeof d === 'string' ? d.slice(0, 10) : new Date(d).toISOString().slice(0, 10)
}

export function Dashboard() {
  const { currentSession, initialCapital } = useSession()
  const rawTrades = currentSession?.trades ?? []
  const trades = useMemo(
    () => [...rawTrades].sort((a, b) => new Date(a.entryTime).getTime() - new Date(b.entryTime).getTime()),
    [rawTrades]
  )

  const [chartModal, setChartModal] = useState<{
    title: string
    data: ChartDataPoint[]
    valueLabel?: string
    value2Label?: string
    formatValue?: (n: number) => string
  } | null>(null)

  const stats = useMemo(() => {
    const { totalRisk, totalRealizedReward, totalTargetReward } =
      getRiskAndRewards(trades)

    const totalTrades = trades.length
    const longs = trades.filter((t) => t.side === 'long').length
    const shorts = trades.filter((t) => t.side === 'short').length
    const winningTrades = trades.filter((t) => t.pnl > 0)
    const losingTrades = trades.filter((t) => t.pnl < 0)
    const breakEvenTrades = trades.filter((t) => t.pnl === 0).length
    const winRate =
      totalTrades > 0 ? (winningTrades.length / totalTrades) * 100 : 0

    const grossProfit = winningTrades.reduce((s, t) => s + t.pnl, 0)
    const grossLoss = Math.abs(losingTrades.reduce((s, t) => s + t.pnl, 0))
    const avgWin =
      winningTrades.length > 0 ? grossProfit / winningTrades.length : 0
    const avgLoss =
      losingTrades.length > 0 ? grossLoss / losingTrades.length : 0

    const totalPnl = trades.reduce((s, t) => s + t.pnl, 0)
    const expectancy =
      totalTrades > 0
        ? (winRate / 100) * avgWin - ((100 - winRate) / 100) * avgLoss
        : 0

    const pnls = trades.map((t) => t.pnl)
    const meanPnl = totalTrades > 0 ? totalPnl / totalTrades : 0
    const variance =
      totalTrades > 1
        ? pnls.reduce((s, p) => s + (p - meanPnl) ** 2, 0) / (totalTrades - 1)
        : 0
    const stdDev = Math.sqrt(variance)
    const sharpeRatio =
      stdDev > 0 ? meanPnl / stdDev : (totalTrades === 0 ? 0 : meanPnl >= 0 ? 99 : -99)

    const profitFactor =
      grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 1 : 0

    const realizedRR = totalRisk > 0 ? totalRealizedReward / totalRisk : 0
    const idealRR = totalRisk > 0 ? totalTargetReward / totalRisk : 0

    return {
      realizedRR,
      idealRR,
      totalTrades,
      longs,
      shorts,
      winRate,
      expectancy,
      sharpeRatio,
      avgWin,
      avgLoss,
      breakEvenTrades,
      profitFactor,
      totalPnl,
      initialCapital,
    }
  }, [trades, initialCapital])

  const chartSeries = useMemo(() => {
    if (trades.length === 0) return null

    let cumulativePnl = 0
    let wins = 0
    let losses = 0
    let sumWins = 0
    let sumLosses = 0
    const rrrPerTrade: ChartDataPoint[] = []
    const winRateSeries: ChartDataPoint[] = []
    const expectancySeries: ChartDataPoint[] = []
    const sharpeSeries: ChartDataPoint[] = []
    const pnlSeries: ChartDataPoint[] = []
    const profitFactorSeries: ChartDataPoint[] = []
    const avgWinLossSeries: ChartDataPoint[] = []

    const pnlsSoFar: number[] = []

    for (const t of trades) {
      const d = dateStr(t)
      cumulativePnl += t.pnl
      pnlSeries.push({ date: d, value: cumulativePnl })

      if (t.pnl > 0) {
        wins += 1
        sumWins += t.pnl
      } else if (t.pnl < 0) {
        losses += 1
        sumLosses += Math.abs(t.pnl)
      }
      const n = wins + losses
      const wr = n > 0 ? (wins / n) * 100 : 0
      winRateSeries.push({ date: d, value: wr })

      const avgW = wins > 0 ? sumWins / wins : 0
      const avgL = losses > 0 ? sumLosses / losses : 0
      const exp = n > 0 ? (wins / n) * avgW - (losses / n) * avgL : 0
      expectancySeries.push({ date: d, value: exp })
      avgWinLossSeries.push({ date: d, value: avgW, value2: -avgL })

      pnlsSoFar.push(t.pnl)
      const mean = pnlsSoFar.reduce((a, b) => a + b, 0) / pnlsSoFar.length
      const variance =
        pnlsSoFar.length > 1
          ? pnlsSoFar.reduce((s, p) => s + (p - mean) ** 2, 0) / (pnlsSoFar.length - 1)
          : 0
      const std = Math.sqrt(variance)
      const sharpe = std > 0 ? mean / std : 0
      sharpeSeries.push({ date: d, value: sharpe })

      const gp = pnlsSoFar.filter((p) => p > 0).reduce((a, b) => a + b, 0)
      const gl = Math.abs(pnlsSoFar.filter((p) => p < 0).reduce((a, b) => a + b, 0))
      const pf = gl > 0 ? gp / gl : gp > 0 ? 1 : 0
      profitFactorSeries.push({ date: d, value: pf })

      const det = t.details
      if (det?.stopLossPoints != null && det.stopLossPoints !== '') {
        const sl = Number(det.stopLossPoints)
        const vpp = det.valuePerPoint
        const contracts = det.totalContracts
        const risk = sl * contracts * vpp
        let reward = 0
        for (const tp of det.takeProfits ?? []) {
          reward += (Number(tp.realizedPoints) || 0) * (tp.contracts || 0) * vpp
        }
        const rr = risk > 0 ? reward / risk : 0
        // RRR 0 doesn't make sense; minimum meaningful is 1:1
        rrrPerTrade.push({ date: d, value: rr === 0 ? 1 : rr })
      }
    }

    return {
      rrr: aggregateCumulativeTimeSeries(rrrPerTrade).length ? aggregateCumulativeTimeSeries(rrrPerTrade) : rrrPerTrade,
      winRate: aggregateCumulativeTimeSeries(winRateSeries),
      expectancy: aggregateCumulativeTimeSeries(expectancySeries),
      sharpe: aggregateCumulativeTimeSeries(sharpeSeries),
      pnl: aggregateCumulativeTimeSeries(pnlSeries),
      profitFactor: aggregateCumulativeTimeSeries(profitFactorSeries),
      avgWinLoss: aggregateCumulativeDual(avgWinLossSeries),
    }
  }, [trades])

  const formatNum = (n: number, decimals = 2) =>
    new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(n)
  const formatUsd = (n: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(n)

  const openChart = (config: typeof chartModal) => {
    setChartModal(config)
  }

  return (
    <>
      <Grid container spacing={2}>
        {/* 1) RRR */}
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="RRR"
            onClick={() =>
              chartSeries?.rrr?.length &&
              openChart({
                title: 'Risk/Reward over time',
                data: chartSeries.rrr,
                valueLabel: 'Realized R/R',
                formatValue: formatNum,
              })
            }
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              <Typography variant="body2" color="text.secondary">
                Risk/Reward
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {stats.totalTrades > 0 ? formatNum(stats.realizedRR) : '—'}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              <Typography variant="body2" color="text.secondary">
                Ideal R/R
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {stats.totalTrades > 0 ? formatNum(stats.idealRR) : '—'}
              </Typography>
            </Box>
          </StatCard>
        </Grid>

        {/* 2) Total trades - no chart */}
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Trades" noChart>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              <Typography variant="body2" color="text.secondary">
                Total
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {stats.totalTrades}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              <Typography variant="body2" color="text.secondary">
                Longs / Shorts
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {stats.longs} / {stats.shorts}
              </Typography>
            </Box>
          </StatCard>
        </Grid>

        {/* 3) Win rate */}
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Win rate"
            onClick={() =>
              chartSeries?.winRate?.length &&
              openChart({
                title: 'Win rate over time',
                data: chartSeries.winRate,
                valueLabel: 'Win rate %',
                formatValue: (n) => formatNum(n, 1) + '%',
              })
            }
          >
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {formatNum(stats.winRate, 1)}%
            </Typography>
          </StatCard>
        </Grid>

        {/* 4) Expectancy */}
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Expectancy"
            onClick={() =>
              chartSeries?.expectancy?.length &&
              openChart({
                title: 'Expectancy over time',
                data: chartSeries.expectancy,
                valueLabel: 'Expectancy (USD)',
                formatValue: formatUsd,
              })
            }
          >
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {formatUsd(stats.expectancy)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              per trade
            </Typography>
          </StatCard>
        </Grid>

        {/* 5) Sharpe ratio */}
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Sharpe ratio"
            onClick={() =>
              chartSeries?.sharpe?.length &&
              openChart({
                title: 'Sharpe ratio over time',
                data: chartSeries.sharpe,
                valueLabel: 'Sharpe',
                formatValue: formatNum,
              })
            }
          >
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {stats.sharpeRatio === Infinity || stats.sharpeRatio > 50
                ? '∞'
                : formatNum(stats.sharpeRatio)}
            </Typography>
          </StatCard>
        </Grid>

        {/* 6) Avg win, Avg loss, Break-even */}
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Avg win / Avg loss"
            onClick={() =>
              chartSeries?.avgWinLoss?.length &&
              openChart({
                title: 'Avg win & Avg loss over time',
                data: chartSeries.avgWinLoss,
                valueLabel: 'Avg win (USD)',
                value2Label: 'Avg loss (USD)',
                formatValue: formatUsd,
              })
            }
          >
            <Typography variant="body2" color="success.main" sx={{ fontWeight: 600 }}>
              {formatUsd(stats.avgWin)}
            </Typography>
            <Typography variant="body2" color="error.main" sx={{ fontWeight: 600 }}>
              {formatUsd(-stats.avgLoss)}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
              <Typography variant="body2" color="text.secondary">
                BE
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {stats.breakEvenTrades}
              </Typography>
            </Box>
          </StatCard>
        </Grid>

        {/* 7) Profit factor */}
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Profit factor"
            onClick={() =>
              chartSeries?.profitFactor?.length &&
              openChart({
                title: 'Profit factor over time',
                data: chartSeries.profitFactor,
                valueLabel: 'Profit factor',
                formatValue: formatNum,
              })
            }
          >
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {formatNum(stats.profitFactor)}
            </Typography>
          </StatCard>
        </Grid>

        {/* 8) Total earnings, Capital size */}
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Earnings & capital"
            onClick={() =>
              chartSeries?.pnl?.length &&
              openChart({
                title: 'Cumulative P/L over time',
                data: chartSeries.pnl,
                valueLabel: 'Cumulative P/L (USD)',
                formatValue: formatUsd,
              })
            }
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              <Typography variant="body2" color="text.secondary">
                Total earnings
              </Typography>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                  color: stats.totalPnl >= 0 ? 'success.main' : 'error.main',
                }}
              >
                {formatUsd(stats.totalPnl)}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              <Typography variant="body2" color="text.secondary">
                Capital size
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {formatUsd(stats.initialCapital)}
              </Typography>
            </Box>
          </StatCard>
        </Grid>
      </Grid>

      <EquityCurve />
      <TradingLog />
      <OptionsManager />

      {chartModal && (
        <ChartModal
          open={!!chartModal}
          onClose={() => setChartModal(null)}
          title={chartModal.title}
          data={chartModal.data}
          valueLabel={chartModal.valueLabel}
          value2Label={chartModal.value2Label}
          formatValue={chartModal.formatValue}
        />
      )}
    </>
  )
}
