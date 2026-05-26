/**
 * Load and parse Earnings data from priceData/Earnings/
 * Format: TBD (data will be provided later)
 * Expected columns: Datum, Ticker, Actual EPS, Forecast EPS, Previous EPS (or similar)
 */

export interface EarningsRow {
  date: Date
  ticker: string
  actualEps?: number
  forecastEps?: number
  previousEps?: number
  // Další pole podle formátu dat
}

/**
 * Load earnings data for specific tickers.
 * Returns empty array until data files are provided.
 */
export async function loadEarningsData(tickers: string[]): Promise<EarningsRow[]> {
  if (tickers.length === 0) return []
  
  // TODO: Implementovat načítání z souborů až budou data k dispozici
  // Prozatím vracíme prázdné pole
  return []
}
