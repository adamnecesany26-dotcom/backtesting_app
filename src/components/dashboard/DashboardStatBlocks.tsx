import { Box, Typography, Grid } from '@mui/material'
import { StatCard } from './StatCard'
import type { RStats } from '../../utils/dashboardRStats'

function formatR(r: number): string {
  if (r === -1) return '-1R'
  if (r === 0) return '0R'
  return `${r >= 0 ? '+' : ''}${r.toFixed(2)}R`
}

function formatNum(n: number, decimals = 1): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n)
}

interface DashboardStatBlocksProps {
  statsGlobal: RStats
  statsFiltered: RStats | null
  hasActiveFilter: boolean
}

/** Color by expectancy: positive = success, zero = neutral, negative = error */
function expectancyColor(expectancyR: number): 'success.main' | 'text.secondary' | 'error.main' {
  if (expectancyR > 0) return 'success.main'
  if (expectancyR < 0) return 'error.main'
  return 'text.secondary'
}

export function DashboardStatBlocks({
  statsGlobal,
  statsFiltered,
  hasActiveFilter,
}: DashboardStatBlocksProps) {
  const expColorGlobal = expectancyColor(statsGlobal.expectancyR)
  const expColorFiltered = statsFiltered ? expectancyColor(statsFiltered.expectancyR) : 'text.secondary'

  return (
    <Grid container spacing={2}>
      {/* 1. Expectancy (R) – global */}
      <Grid item xs={12} sm={6} md={4} lg={3}>
        <StatCard title="Expectancy (R) global" noChart>
          <Typography variant="h6" sx={{ fontWeight: 600, color: expColorGlobal }}>
            {statsGlobal.totalTrades > 0 ? formatR(statsGlobal.expectancyR) : '—'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            expected R per trade
          </Typography>
        </StatCard>
      </Grid>

      {/* 2. Expectancy (R) – filtered */}
      <Grid item xs={12} sm={6} md={4} lg={3}>
        <StatCard title="Expectancy (R) filtered" noChart>
          <Typography variant="h6" sx={{ fontWeight: 600, color: expColorFiltered }}>
            {hasActiveFilter && statsFiltered
              ? statsFiltered.totalTrades > 0
                ? formatR(statsFiltered.expectancyR)
                : '—'
              : '—'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {hasActiveFilter ? 'by active condition' : 'no filter'}
          </Typography>
        </StatCard>
      </Grid>

      {/* 3. Profit Factor (R) */}
      <Grid item xs={12} sm={6} md={4} lg={3}>
        <StatCard title="Profit factor (R)" noChart>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {statsGlobal.profitFactorR != null
              ? formatNum(statsGlobal.profitFactorR, 2)
              : statsGlobal.profitFactorRInf
                ? '∞'
                : '—'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            sum wins R / sum losses R
          </Typography>
        </StatCard>
      </Grid>

      {/* 4. Avg R / Median R */}
      <Grid item xs={12} sm={6} md={4} lg={3}>
        <StatCard title="Avg R / Median R" noChart>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Box>
              <Typography variant="caption" color="text.secondary">Avg</Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {statsGlobal.avgR != null ? formatR(statsGlobal.avgR) : '—'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Median</Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {statsGlobal.medianR != null ? formatR(statsGlobal.medianR) : '—'}
              </Typography>
            </Box>
          </Box>
        </StatCard>
      </Grid>

      {/* 5. Max Drawdown (R) */}
      <Grid item xs={12} sm={6} md={4} lg={3}>
        <StatCard title="Max drawdown (R)" noChart>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {statsGlobal.totalTrades > 0 ? `${statsGlobal.maxDrawdownR.toFixed(2)}R` : '—'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            peak-to-trough in R
          </Typography>
        </StatCard>
      </Grid>

      {/* 6. Time in drawdown (%) */}
      <Grid item xs={12} sm={6} md={4} lg={3}>
        <StatCard title="Time in drawdown" noChart>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {statsGlobal.totalTrades > 0 ? formatNum(statsGlobal.timeInDrawdownPct, 1) + '%' : '—'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            % of trades below equity high
          </Typography>
        </StatCard>
      </Grid>

      {/* 7. Tail contribution (optional) */}
      {statsGlobal.totalTrades >= 10 && statsGlobal.tailContributionPct != null && (
        <Grid item xs={12} sm={6} md={4} lg={3}>
          <StatCard title="Tail contribution" noChart>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {formatNum(statsGlobal.tailContributionPct, 1)}%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              top 10% trades share of total R
            </Typography>
          </StatCard>
        </Grid>
      )}

      {/* 8. Trades since last equity high */}
      <Grid item xs={12} sm={6} md={4} lg={3}>
        <StatCard title="Trades since last high" noChart>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {statsGlobal.totalTrades > 0 ? statsGlobal.tradesSinceLastHigh : '—'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            trades since new ATH in R
          </Typography>
        </StatCard>
      </Grid>
    </Grid>
  )
}
