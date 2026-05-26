import { Box, Typography, Grid, Paper } from '@mui/material'
import type { Trade } from '../../types'
import { computeRStats } from '../../utils/dashboardRStats'
import { getRealizedR } from '../../utils/tradeHelpers'
import { formatR } from '../../utils/tradeHelpers'

function formatNum(n: number, decimals = 1): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n)
}

interface JournalEdgeStatsProps {
  filteredTrades: Trade[]
}

/** Color by edge status: green (expectancy > 0 AND N ≥ 30), gray (N < 30), red (expectancy ≤ 0) */
function getStatColor(expectancyR: number, sampleSize: number): 'success.main' | 'text.secondary' | 'error.main' {
  if (sampleSize < 30) return 'text.secondary'
  if (expectancyR > 0) return 'success.main'
  return 'error.main'
}

export function JournalEdgeStats({ filteredTrades }: JournalEdgeStatsProps) {
  const stats = computeRStats(filteredTrades, (t) => getRealizedR(t))
  const statColor = getStatColor(stats.expectancyR, stats.totalTrades)

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>
        Quick Edge Stats
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
        Vypočítáno z aktuálně filtrovaných obchodů
      </Typography>
      <Grid container spacing={2}>
        {/* 1. Expectancy (R) */}
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              backgroundColor: 'background.paper',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              Expectancy (R)
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 600, color: statColor }}>
              {stats.totalTrades > 0 ? formatR(stats.expectancyR) : '—'}
            </Typography>
          </Paper>
        </Grid>

        {/* 2. Avg R / Median R */}
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              backgroundColor: 'background.paper',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              Avg R / Median R
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
                  Avg
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {stats.avgR != null ? formatR(stats.avgR) : '—'}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
                  Median
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {stats.medianR != null ? formatR(stats.medianR) : '—'}
                </Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>

        {/* 3. Profit Factor (R) */}
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              backgroundColor: 'background.paper',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              Profit Factor (R)
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {stats.profitFactorR != null
                ? formatNum(stats.profitFactorR, 2)
                : stats.profitFactorRInf
                  ? '∞'
                  : '—'}
            </Typography>
          </Paper>
        </Grid>

        {/* 4. Sample Size (N) */}
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              backgroundColor: 'background.paper',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              Sample Size (N)
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 600, color: stats.totalTrades < 30 ? 'text.secondary' : 'inherit' }}>
              {stats.totalTrades}
            </Typography>
          </Paper>
        </Grid>

        {/* 5. Max Drawdown (R) */}
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              backgroundColor: 'background.paper',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              Max Drawdown (R)
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {stats.totalTrades > 0 ? `${stats.maxDrawdownR.toFixed(2)}R` : '—'}
            </Typography>
          </Paper>
        </Grid>

        {/* 6. Tail Contribution % (volitelně) */}
        {stats.totalTrades >= 10 && stats.tailContributionPct != null && (
          <Grid item xs={12} sm={6} md={4} lg={2}>
            <Paper
              variant="outlined"
              sx={{
                p: 1.5,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                backgroundColor: 'background.paper',
              }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                Tail Contribution
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {formatNum(stats.tailContributionPct, 1)}%
              </Typography>
            </Paper>
          </Grid>
        )}
      </Grid>
    </Box>
  )
}
