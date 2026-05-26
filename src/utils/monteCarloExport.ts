import type { MonteCarloResults, MonteCarloParams } from './monteCarloSimulation'
import type { AggregatedMetrics } from './monteCarloStats'

/**
 * Export functions for Monte Carlo simulation results.
 * Formats data according to the specification in MONTECARLO.md
 */

export interface ExportMetadata {
  timestamp: string
  version: string
  simulationConfig: MonteCarloParams
  dataSummary: {
    numSimulations: number
    numTradesPerSimulation: number
    totalTradesProcessed: number
  }
}

export interface ExportData {
  metadata: ExportMetadata
  aggregatedMetrics: AggregatedMetrics
  simulationResults: Array<{
    simulationIndex: number
    finalEquity: number
    totalReturn: number
    cagr: number
    maxDrawdown: number
    avgDrawdown: number
    ulcerIndex: number
    sharpeRatio: number
    sortinoRatio: number
    calmarRatio: number
    expectancy: number
    winRate: number
    payoffRatio: number
    longestLosingStreak: number
    longestWinningStreak: number
    riskOfRuin: boolean
    timeToRecovery: number | null
  }>
  equityCurves: Array<{
    simulationIndex: number
    points: Array<{ step: number; equity: number; drawdown: number; peak: number }>
  }>
  percentileData: {
    finalEquity: { [key: number]: number }
    maxDrawdown: { [key: number]: number }
    cagr: { [key: number]: number }
  }
}

/**
 * Export results to JSON format
 */
export function exportToJSON(results: MonteCarloResults): string {
  const exportData: ExportData = {
    metadata: {
      timestamp: results.timestamp,
      version: '1.0',
      simulationConfig: results.config,
      dataSummary: {
        numSimulations: results.simulations.length,
        numTradesPerSimulation: results.config.numTradesPerSimulation,
        totalTradesProcessed:
          results.simulations.length * results.config.numTradesPerSimulation,
      },
    },
    aggregatedMetrics: results.aggregated,
    simulationResults: results.simulations.map((sim, idx) => ({
      simulationIndex: idx,
      finalEquity: sim.finalEquity,
      totalReturn: sim.totalReturn,
      cagr: sim.cagr,
      maxDrawdown: sim.maxDrawdown,
      avgDrawdown: sim.avgDrawdown,
      ulcerIndex: sim.ulcerIndex,
      sharpeRatio: sim.sharpeRatio,
      sortinoRatio: sim.sortinoRatio,
      calmarRatio: sim.calmarRatio,
      expectancy: sim.expectancy,
      winRate: sim.winRate,
      payoffRatio: sim.payoffRatio,
      longestLosingStreak: sim.longestLosingStreak,
      longestWinningStreak: sim.longestWinningStreak,
      riskOfRuin: sim.riskOfRuin,
      timeToRecovery: sim.timeToRecovery,
    })),
    equityCurves: results.simulations.map((sim, idx) => ({
      simulationIndex: idx,
      points: sim.equityCurve,
    })),
    percentileData: {
      finalEquity: results.aggregated.finalEquity.percentiles,
      maxDrawdown: results.aggregated.maxDrawdown.percentiles,
      cagr: results.aggregated.cagr.percentiles,
    },
  }

  return JSON.stringify(exportData, null, 2)
}

/**
 * Export results to CSV format (one row per simulation)
 */
export function exportToCSV(results: MonteCarloResults): string {
  const headers = [
    'Simulation Index',
    'Final Equity',
    'Total Return',
    'CAGR',
    'Max Drawdown',
    'Avg Drawdown',
    'Ulcer Index',
    'Sharpe Ratio',
    'Sortino Ratio',
    'Calmar Ratio',
    'Expectancy',
    'Win Rate',
    'Payoff Ratio',
    'Longest Losing Streak',
    'Longest Winning Streak',
    'Risk of Ruin',
    'Time to Recovery',
  ]

  const rows = results.simulations.map((sim, idx) => [
    idx + 1,
    sim.finalEquity,
    sim.totalReturn,
    sim.cagr,
    sim.maxDrawdown,
    sim.avgDrawdown,
    sim.ulcerIndex,
    sim.sharpeRatio,
    sim.sortinoRatio,
    sim.calmarRatio,
    sim.expectancy,
    sim.winRate,
    sim.payoffRatio,
    sim.longestLosingStreak,
    sim.longestWinningStreak,
    sim.riskOfRuin ? 1 : 0,
    sim.timeToRecovery ?? '',
  ])

  const escapeCSV = (value: string | number): string => {
    const str = String(value)
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const csvRows = [
    headers.map(escapeCSV).join(','),
    ...rows.map((row) => row.map(escapeCSV).join(',')),
  ]

  return csvRows.join('\n')
}

/**
 * Export results to Markdown report format
 */
export function exportToMarkdown(results: MonteCarloResults): string {
  const agg = results.aggregated
  const config = results.config

  const formatNumber = (n: number, decimals = 2): string => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(n)
  }

  const formatCurrency = (n: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(n)
  }

  let md = `# Monte Carlo Simulation Report\n\n`
  md += `**Generated:** ${new Date(results.timestamp).toLocaleString()}\n\n`
  md += `## Simulation Configuration\n\n`
  md += `- Starting Capital: ${formatCurrency(config.startingCapital)}\n`
  md += `- Number of Simulations: ${config.numSimulations.toLocaleString()}\n`
  md += `- Trades per Simulation: ${config.numTradesPerSimulation}\n`
  md += `- Capital Model: ${config.capitalModel}\n`
  md += `- Position Sizing: ${(config as MonteCarloParams & { positionSizing?: string }).positionSizing ?? config.capitalModel}\n`
  md += `- Shuffle Method: ${config.shuffleMethod}\n\n`

  md += `## Summary Statistics\n\n`
  md += `### Performance Metrics\n\n`
  md += `| Metric | Mean | Median | Std Dev |\n`
  md += `|--------|------|--------|----------|\n`
  md += `| Final Equity | ${formatCurrency(agg.finalEquity.mean)} | ${formatCurrency(agg.finalEquity.median)} | ${formatCurrency(agg.finalEquity.stdDev)} |\n`
  md += `| Total Return | ${formatNumber(agg.totalReturn.mean * 100)}% | ${formatNumber(agg.totalReturn.median * 100)}% | ${formatNumber(agg.totalReturn.stdDev * 100)}% |\n`
  md += `| CAGR | ${formatNumber(agg.cagr.mean)}% | ${formatNumber(agg.cagr.median)}% | ${formatNumber(agg.cagr.stdDev)}% |\n`
  md += `| Expectancy | ${formatNumber(agg.expectancy.mean * 100)}% | ${formatNumber(agg.expectancy.median * 100)}% | ${formatNumber(agg.expectancy.stdDev * 100)}% |\n\n`

  md += `### Risk Metrics\n\n`
  md += `| Metric | Mean | Median | Worst |\n`
  md += `|--------|------|--------|-------|\n`
  md += `| Max Drawdown | ${formatNumber(agg.maxDrawdown.mean)}% | ${formatNumber(agg.maxDrawdown.median)}% | ${formatNumber(agg.maxDrawdown.worst)}% |\n`
  md += `| Avg Drawdown | ${formatNumber(agg.avgDrawdown.mean)}% | ${formatNumber(agg.avgDrawdown.median)}% | - |\n`
  md += `| Ulcer Index | ${formatNumber(agg.ulcerIndex.mean)} | ${formatNumber(agg.ulcerIndex.median)} | - |\n`
  md += `| Risk of Ruin | ${formatNumber(agg.riskOfRuin)}% | - | - |\n\n`

  md += `### Risk-Adjusted Performance\n\n`
  md += `| Metric | Mean | Median |\n`
  md += `|--------|------|--------|\n`
  md += `| Sharpe Ratio | ${formatNumber(agg.sharpeRatio.mean)} | ${formatNumber(agg.sharpeRatio.median)} |\n`
  md += `| Sortino Ratio | ${formatNumber(agg.sortinoRatio.mean)} | ${formatNumber(agg.sortinoRatio.median)} |\n`
  md += `| Calmar Ratio | ${formatNumber(agg.calmarRatio.mean)} | ${formatNumber(agg.calmarRatio.median)} |\n\n`

  md += `### Percentiles\n\n`
  md += `#### Final Equity\n\n`
  md += `| Percentile | Value |\n`
  md += `|------------|-------|\n`
  for (const p of [1, 5, 25, 50, 75, 95, 99]) {
    md += `| ${p}% | ${formatCurrency(agg.finalEquity.percentiles[p])} |\n`
  }
  md += `\n#### Max Drawdown\n\n`
  md += `| Percentile | Value |\n`
  md += `|------------|-------|\n`
  for (const p of [1, 5, 25, 50, 75, 95, 99]) {
    md += `| ${p}% | ${formatNumber(agg.maxDrawdown.percentiles[p])}% |\n`
  }

  md += `\n### Worst-Case Scenarios\n\n`
  md += `- Worst 1% Outcome: ${formatCurrency(agg.tailRisk.worst1Percent)}\n`
  md += `- Worst 5% Outcome: ${formatCurrency(agg.tailRisk.worst5Percent)}\n`
  md += `- Max Drawdown at Worst 1%: ${formatNumber(agg.tailRisk.maxDrawdownAtWorst1Percent)}%\n`
  md += `- Max Drawdown at Worst 5%: ${formatNumber(agg.tailRisk.maxDrawdownAtWorst5Percent)}%\n`
  md += `- Probability Below Starting Capital: ${formatNumber(agg.probabilityBelowStartingCapital)}%\n\n`

  md += `### Distribution Properties\n\n`
  md += `- Skewness: ${formatNumber(agg.skewness, 3)}\n`
  md += `- Kurtosis: ${formatNumber(agg.kurtosis, 3)}\n\n`

  if (agg.riskOfRuin > 10 || agg.probabilityBelowStartingCapital > 20) {
    md += `## ⚠️ Risk Warnings\n\n`
    if (agg.riskOfRuin > 10) {
      md += `- **High Risk of Ruin:** ${formatNumber(agg.riskOfRuin)}% of simulations resulted in account ruin.\n`
    }
    if (agg.probabilityBelowStartingCapital > 20) {
      md += `- **High Probability of Loss:** ${formatNumber(agg.probabilityBelowStartingCapital)}% of simulations ended below starting capital.\n`
    }
    md += `\n`
  }

  return md
}
