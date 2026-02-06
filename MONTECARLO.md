# Monte Carlo Simulation System - Design Specification

## PHASE 1 – ANALYSIS & DESIGN

### Available Data from Stored Trades

**Core Trade Data:**
- PnL (USD) per trade
- Entry/exit times (for sequencing)
- Position size (contracts)
- Side (long/short)
- Symbol/ticker
- Trade date (for day grouping)

**Risk/Reward Data:**
- Stop loss points (from `details.stopLossPoints`)
- Take profit points (from `details.takeProfits`)
- Value per point
- RRR calculations
- Max equity during trade (for trailing stop)

**Metadata:**
- Trade details (fundamentals, technicals, strategy)
- Rating, feelings, notes

### Critical Assumptions & Constraints

**Must Assume:**
1. Path dependency: trade order matters
2. Non-normal distributions: returns are likely fat-tailed
3. Drawdowns are primary risk metrics
4. Sequence risk: bad runs can occur at any time
5. Capital evolution: compounding vs fixed capital
6. Position sizing affects outcomes

**Must NOT Assume:**
1. Normal distribution of returns
2. Independent trades
3. Stationary statistics
4. Unlimited capital
5. No transaction costs (unless specified)
6. Perfect execution

### Monte Carlo Approaches for Trade-Based Backtesting

**Primary Method: Trade Sequence Randomization**
- Full shuffle: randomize all trades
- Block shuffle: randomize days, preserve intra-day order
- Chronological: original order (baseline)

**Why This Works:**
- Preserves empirical return distribution
- Tests sequence risk
- No parametric assumptions
- Path-dependent analysis

**Secondary Considerations:**
- Position sizing variations (if user wants to test different sizing)
- Capital model variations (fixed vs compounding)
- Optional fat-tail modeling (if needed for extreme scenarios)

### Where Retail Tools Fail & Professional Expectations

**Retail Tool Failures:**
- Ignore path dependency
- Assume normal distributions
- Don't show worst-case scenarios
- Lack confidence intervals
- Don't account for sequence risk
- Drawdowns as afterthought

**Professional Requirements:**
- Drawdowns as primary risk metric
- Confidence intervals for all metrics
- Percentile analysis (1%, 5%, 25%, 50%, 75%, 95%, 99%)
- Risk of ruin calculations
- Path-dependent metrics (streaks, recovery time)
- Robustness checks
- Worst-case scenario analysis

---

## PHASE 2 – SYSTEM SPECIFICATION

### 1) Simulation Engine

**Trade Return Sampling:**
- Method: Bootstrap sampling with replacement from historical trades
- Randomization: Fisher-Yates shuffle with optional seed
- Sequence preservation: Option to preserve day-level blocks
- Trade repetition: If more trades needed than available, sample with replacement

**Distributions:**
- Primary: Empirical distribution (non-parametric bootstrap)
- No parametric assumptions (no normal, log-normal, etc.)
- Preserves actual win/loss patterns, streaks, and tail behavior

**Capital Update Logic:**
- Per trade: `equity_new = equity_old + (trade_pnl * position_size_factor)`
- Position sizing: Fixed %, Fixed R-multiple, Fixed USD
- Capital model: Fixed capital vs compounding
- Fees/slippage: Optional per-trade deduction

**Drawdown Tracking:**
- Peak tracking: Maintain running peak equity
- Drawdown calculation: `(peak - current) / peak * 100`
- Max drawdown: Maximum drawdown during simulation
- Drawdown duration: Time spent in drawdown
- Recovery time: Time from drawdown start to new peak

**Randomness Control:**
- Seeded RNG: Linear congruential generator for reproducibility
- Seed per simulation: `base_seed + simulation_index`
- Deterministic when seeded, random otherwise

**Edge Cases:**
- Account ruin: Equity ≤ threshold (e.g., 10% of starting capital)
- Negative equity: Handle gracefully (mark as ruin)
- Zero trades: Return empty result set
- Insufficient data: Warn user, run what's possible

### 2) Inputs & Configuration

**Essential Inputs:**
- Starting capital (USD)
- Number of simulations (1k - 100k)
- Number of trades per simulation
- Capital model (fixed / compounding)
- Position sizing method (fixed % / fixed R / fixed USD)
- Position size value (depends on method)
- Shuffle method (full / block / chronological)

**Advanced/Optional Inputs:**
- Block size (for block shuffle)
- Slippage % (per trade)
- Commission per trade (USD)
- Leverage multiplier
- Risk-free rate (for Sharpe/Sortino)
- Seed (for reproducibility)
- Ruin threshold % (default 10%)

**Auto-Derived Parameters:**
- Win rate (from historical trades)
- Average win/loss (from historical trades)
- Payoff ratio (from historical trades)
- Trade frequency (trades per day/week)
- Return distribution statistics (mean, std dev, skewness, kurtosis)

### 3) Output Metrics

**Performance Metrics:**
- Final equity: mean, median, std dev, min, max, percentiles (1, 5, 10, 25, 50, 75, 90, 95, 99)
- Total return: mean, median, std dev, percentiles
- CAGR: mean, median, std dev, percentiles
- Expectancy: mean, median, std dev
- Win rate: mean, median, std dev
- Payoff ratio: mean, median, std dev

**Risk Metrics (Primary Focus):**
- Max drawdown: mean, median, std dev, worst, percentiles
- Average drawdown: mean, median
- Ulcer Index: mean, median
- Risk of ruin: probability (%)
- Probability of breaching X% drawdown: for X = 10, 20, 30, 40, 50, 60, 70, 80, 90
- Tail risk: 1st and 5th percentile outcomes
- Value at Risk (VaR): 95% and 99% levels
- Conditional VaR (CVaR): Expected loss beyond VaR

**Risk-Adjusted Performance:**
- Sharpe ratio: mean, median, std dev
- Sortino ratio: mean, median, std dev
- Calmar ratio: mean, median, std dev
- Sterling ratio: mean, median
- Omega ratio: mean, median

**Path Behavior Metrics:**
- Longest losing streak: mean, max, percentiles
- Longest winning streak: mean, max, percentiles
- Average losing streak: mean
- Average winning streak: mean
- Time to recovery: mean, median, max (from max drawdown)
- Drawdown duration: mean, median, max
- Volatility of equity curves: std dev of final equity across simulations
- Path variance: Measure of divergence between simulation paths

**Robustness & Confidence:**
- Confidence intervals: 90%, 95%, 99% for key metrics
- Percentile bands: 5-95%, 10-90%, 25-75%
- Skewness: Distribution shape
- Kurtosis: Tail heaviness
- Convergence: Check if results stabilize with more simulations

**Worst-Case Scenarios:**
- Worst 1% outcome: Final equity at 1st percentile
- Worst 5% outcome: Final equity at 5th percentile
- Maximum drawdown in worst scenarios
- Longest recovery time in worst scenarios
- Probability of ending below starting capital

### 4) Visual Outputs

**Required Charts:**

1. **Equity Curve Fan Chart**
   - Percentile bands (5%, 25%, 50%, 75%, 95%)
   - Worst and best paths
   - Median path highlighted
   - Insight: Distribution of possible equity paths over time

2. **Final Equity Distribution Histogram**
   - Frequency distribution of final equity values
   - Overlay percentiles
   - Insight: Likelihood of different ending capital levels

3. **Max Drawdown Distribution Histogram**
   - Frequency distribution of max drawdowns
   - Overlay percentiles
   - Insight: Risk of large drawdowns

4. **Drawdown Over Time (Percentile Bands)**
   - Show drawdown evolution across simulations
   - Percentile bands similar to equity curve
   - Insight: When drawdowns typically occur

5. **Cumulative Return Distribution**
   - Histogram of total returns
   - Insight: Return distribution shape

6. **Risk-Return Scatter Plot**
   - X-axis: Max drawdown, Y-axis: Final equity or CAGR
   - Each point = one simulation
   - Insight: Trade-off between risk and return

7. **Drawdown Duration Distribution**
   - Histogram of time spent in drawdown
   - Insight: How long recoveries typically take

8. **Streak Analysis Chart**
   - Distribution of longest losing/winning streaks
   - Insight: Sequence risk visualization

**Optional Advanced Charts:**
- Probability Cone: Shows confidence intervals widening over time
- Underwater Chart: Shows all drawdown paths
- Rolling Sharpe/Sortino: Risk-adjusted performance over time

### 5) Export & Data Contract

**Export Formats:**

**JSON (Primary - Machine Readable):**
```json
{
  "metadata": {
    "timestamp": "ISO 8601",
    "version": "1.0",
    "simulationConfig": { /* all input parameters */ },
    "dataSummary": {
      "numSimulations": 1000,
      "numTradesPerSimulation": 100,
      "totalTradesProcessed": 100000
    }
  },
  "aggregatedMetrics": {
    "finalEquity": { /* all statistics */ },
    "cagr": { /* all statistics */ },
    "maxDrawdown": { /* all statistics */ },
    /* ... all other metrics */
  },
  "simulationResults": [
    {
      "simulationIndex": 0,
      "finalEquity": 52000,
      "maxDrawdown": 15.2,
      "passed": true,
      /* ... other per-simulation metrics */
    }
  ],
  "equityCurves": [
    {
      "simulationIndex": 0,
      "points": [{ "step": 0, "equity": 50000 }, ...]
    }
  ],
  "percentileData": {
    "finalEquity": { "1": 45000, "5": 47000, ... },
    "maxDrawdown": { "1": 5.2, "5": 8.1, ... }
  }
}
```

**CSV (Tabular - Per Simulation):**
- One row per simulation
- Columns: All key metrics (final equity, CAGR, max drawdown, Sharpe, etc.)
- Suitable for Excel/statistical analysis

**Markdown Report (Human Readable):**
- Summary statistics
- Key findings
- Risk warnings
- Configuration summary

**Data Structure Requirements:**
- All numeric values as numbers (not strings)
- Dates in ISO 8601 format
- Percentages as decimals (0.15 = 15%) or explicit percentage values
- Clear field naming (no abbreviations without context)
- Nested structure for grouped metrics
- Metadata included for reproducibility

**Future-Proofing for AI/LLM:**
- Self-describing structure (field names are clear)
- No ambiguous abbreviations
- Include units in field names where helpful
- Version field for schema evolution
- Complete configuration included

### 6) Architectural Boundaries

**Layer Separation:**

1. **Simulation Engine** (`utils/monteCarloSimulation.ts`)
   - Pure functions, no UI dependencies
   - Input: Trades array, Parameters object
   - Output: Raw simulation results
   - No visualization logic
   - No state management

2. **Statistical Analysis** (`utils/monteCarloStats.ts`)
   - Aggregation functions
   - Percentile calculations
   - Distribution statistics (skewness, kurtosis)
   - Confidence interval calculations
   - Input: Raw simulation results
   - Output: Aggregated metrics object

3. **Visualization** (`components/simulations/MonteCarloCharts.tsx`)
   - Chart data preparation
   - Recharts components
   - Chart-specific transformations
   - Input: Aggregated results
   - Output: React components

4. **UI State** (`components/simulations/SimulationMonteCarlo.tsx`)
   - Form state
   - Phase management (form/running/results)
   - User interactions
   - Orchestrates engine + stats + visualization

5. **Export Logic** (`utils/monteCarloExport.ts`)
   - JSON serialization
   - CSV generation
   - Markdown report generation
   - Input: Aggregated results + config
   - Output: Blob/string for download

**Dependencies Flow:**
```
UI State → Simulation Engine → Statistical Analysis → Visualization/Export
```

**Testing Considerations:**
- Simulation engine: Unit tests with known trade sequences
- Statistical analysis: Verify against known distributions
- Visualization: Snapshot tests for chart rendering
- Export: Verify JSON/CSV structure matches schema

---

## PHASE 3 – IMPLEMENTATION PROMPT

### IMPLEMENTATION PROMPT: Professional Monte Carlo Simulation System

**Context:** You have a trading journal application with historical trade data stored locally. Trades contain PnL, dates, position sizes, and risk/reward data.

**Task:** Implement a Monte Carlo simulation system that meets institutional-quality standards for risk analysis and performance modeling.

**Requirements:**

**1. Simulation Engine (`utils/monteCarloSimulation.ts`)**

Implement a Monte Carlo simulation engine with:

- **Trade Sampling:**
  - Bootstrap sampling from historical trades
  - Support full shuffle, block shuffle (preserve day structure), and chronological
  - Handle trade repetition when `numTradesPerSimulation > availableTrades`
  - Use seeded RNG (Linear Congruential Generator) for reproducibility
  - Seed format: `baseSeed + simulationIndex`

- **Capital Evolution:**
  - Track equity per trade: `equity += (tradePnL * positionSizeFactor)`
  - Support fixed capital vs compounding models
  - Apply optional slippage (% reduction) and commission (USD deduction)
  - Apply optional leverage multiplier
  - Handle position sizing: Fixed % of capital, Fixed R-multiple, Fixed USD size

- **Drawdown Tracking:**
  - Maintain running peak equity
  - Calculate drawdown: `(peak - current) / peak * 100`
  - Track max drawdown per simulation
  - Track drawdown duration and recovery time
  - Handle account ruin (equity ≤ ruin threshold)

- **Per-Simulation Output:**
  - Equity curve: Array of `{ step, equity, drawdown, peak }`
  - Final equity
  - Total return
  - CAGR (calculated from total return and number of trades)
  - Max drawdown
  - Average drawdown
  - Ulcer Index (sqrt of average squared drawdown)
  - Sharpe Ratio (using period returns)
  - Sortino Ratio (downside deviation only)
  - Calmar Ratio (CAGR / Max Drawdown %)
  - Expectancy (mean return per trade)
  - Win rate
  - Payoff ratio (avg win / avg loss)
  - Longest losing streak
  - Longest winning streak
  - Risk of ruin flag
  - Time to recovery (from max drawdown to new peak)

**2. Statistical Analysis (`utils/monteCarloStats.ts`)**

Implement aggregation functions that calculate:

- **For each metric:**
  - Mean, median, std dev
  - Min, max
  - Percentiles: 1, 5, 10, 25, 50, 75, 90, 95, 99

- **Special Calculations:**
  - Risk of ruin: `(simulations with ruin) / total * 100`
  - Probability of breaching X% drawdown: For each X in [10, 20, 30, 40, 50, 60, 70, 80, 90], calculate `(simulations with maxDrawdown >= X) / total * 100`
  - Skewness: Third moment of final equity distribution
  - Kurtosis: Fourth moment (excess kurtosis, subtract 3)
  - Confidence intervals: 90%, 95%, 99% for final equity and CAGR

- **Percentile Bands for Equity Curves:**
  - At each step, calculate percentiles (5, 25, 50, 75, 95) across all simulations
  - Return array of `{ step, p5, p25, p50, p75, p95, worst, best }`

**3. UI Component (`components/simulations/SimulationMonteCarlo.tsx`)**

Create a UI with:

- **Form Section:**
  - Inputs grouped logically: Simulation Parameters, Position Sizing, Randomization, Advanced Options
  - All inputs from specification with proper validation
  - "Run Simulation" button
  - Show available trades count

- **Running State:**
  - Progress indicator
  - "Simulation running..." message
  - Cancel/restart option

- **Results Section:**
  - **Summary Cards:** Final Equity (mean), CAGR (mean), Max Drawdown (mean), Sharpe (mean)
  - **Charts:**
    - Equity Curve Fan Chart (AreaChart with percentile bands)
    - Final Equity Histogram (BarChart, 30 bins)
    - Max Drawdown Histogram (BarChart, 20 bins)
    - Drawdown Over Time (AreaChart with percentile bands)
  - **Advanced Metrics Accordion:**
    - Risk metrics (Risk of Ruin, Sortino, Calmar, Avg Drawdown)
    - Streak metrics (Longest losing/winning streaks)
    - Percentiles display (chips for key percentiles)
    - Distribution properties (Skewness, Kurtosis)
    - Probability of Breach table
  - **Export Buttons:** JSON, CSV

**4. Export Functions (`utils/monteCarloExport.ts`)**

Implement:

- **`exportToJSON(results, config): string`**
  - Structure as specified in Phase 2
  - Include all metadata
  - Properly format dates, numbers
  - Return JSON string

- **`exportToCSV(results): string`**
  - One row per simulation
  - Headers: All key metrics
  - Proper CSV escaping
  - Return CSV string

- **`exportToMarkdown(results, config): string`**
  - Human-readable summary
  - Key findings highlighted
  - Risk warnings if applicable
  - Return Markdown string

**5. Type Definitions**

Create comprehensive TypeScript interfaces:

- `MonteCarloParams` - All input parameters
- `SimulationResult` - Per-simulation output
- `EquityPoint` - Single point in equity curve
- `AggregatedMetrics` - All aggregated statistics
- `MonteCarloResults` - Complete results object

**Implementation Standards:**

- **No shortcuts:** All metrics must be mathematically correct
- **Performance:** Optimize for 1k-100k simulations (use efficient algorithms)
- **Numerical stability:** Handle edge cases (division by zero, negative values)
- **Type safety:** Strict TypeScript, no `any` types
- **Code organization:** Clear separation of concerns
- **Error handling:** Graceful handling of insufficient data, invalid inputs
- **Documentation:** JSDoc comments for all public functions

**Testing Requirements:**

- Unit tests for simulation engine with known sequences
- Unit tests for statistical functions with known distributions
- Verify percentiles are calculated correctly
- Verify drawdown calculations match expected values
- Test edge cases (zero trades, negative equity, etc.)

**Quality Checklist:**

- [ ] All metrics from specification are implemented
- [ ] Charts match specification
- [ ] Export formats match data contract
- [ ] Code is properly separated into layers
- [ ] No UI logic in simulation engine
- [ ] No simulation logic in UI component
- [ ] Proper error handling throughout
- [ ] TypeScript strict mode passes
- [ ] Performance acceptable for 10k+ simulations

**Deliverables:**

1. `utils/monteCarloSimulation.ts` - Core simulation engine
2. `utils/monteCarloStats.ts` - Statistical aggregation
3. `utils/monteCarloExport.ts` - Export functions
4. `components/simulations/SimulationMonteCarlo.tsx` - UI component
5. Type definitions in appropriate files
6. All functions properly typed and documented

**Success Criteria:**

A professional quant or risk engineer should be able to:
- Trust the statistical calculations
- Understand the methodology from code
- Export data for further analysis
- Interpret results with confidence
- Use this for real risk assessment decisions

---

**END OF DESIGN SPECIFICATION**

This specification provides the foundation for implementing a professional-grade Monte Carlo simulation system. The implementation prompt above should be executed to build the actual system.
