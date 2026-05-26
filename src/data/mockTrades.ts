import type { Trade } from '../types'
import type { LegacyDetails } from '../types/tradeForm'

const SESSION_ID = 'session-1'
const CAPITAL = 50000

function trade(
  id: string,
  date: string,
  entryTime: string,
  exitTime: string,
  side: 'long' | 'short',
  ticker: string,
  _valuePerPoint: number,
  totalContracts: number,
  entryPrice: number,
  exitPrice: number,
  pnl: number,
  details: LegacyDetails
): Trade {
  return {
    id,
    sessionId: SESSION_ID,
    symbol: ticker,
    entryPrice,
    exitPrice,
    quantity: totalContracts,
    side,
    entryTime: new Date(`${date}T${entryTime}`),
    exitTime: new Date(`${date}T${exitTime}`),
    pnl,
    pnlPercent: (pnl / CAPITAL) * 100,
    notes: details.notes as string | undefined,
    details,
  }
}

type LegacyTpRow = NonNullable<LegacyDetails['takeProfits']>[number]
function tpRow(targetOption: string, contracts: number, targetInPoints: number, realizedPoints: number): LegacyTpRow {
  return { targetOption, contracts, targetInPoints, realizedPoints }
}

/** Jediný výchozí obchod (2. 2. 2026) – použit při prvním načtení, když v localStorage nic není. */
export const mockTradesSession1: Trade[] = [
  trade(
    'trade-default-1',
    '2026-02-02',
    '15:30',
    '16:00',
    'long',
    'MNQ',
    2,
    2,
    25865,
    25905,
    160,
    {
      date: '2026-02-02',
      entryTime: '15:30',
      exitTime: '16:00',
      position: 'long',
      ticker: 'MNQ',
      entryPrice: 25865,
      exitPrice: 25905,
      valuePerPoint: 2,
      totalContracts: 2,
      redFolderNews: [],
      earnings: [],
      marketSentiment: '',
      mmm: '',
      candle1W: '',
      trend1D: '',
      trend4h: '',
      trend1h: '',
      trend15m: '',
      htfSmt: '',
      setupStrategy: '',
      setupConfirmation: '',
      entryStrategy: '',
      extraConfluences: '',
      stopLossPoints: 20,
      stopLossFinalPoints: 20,
      slStrategy: 'Static SL',
      takeProfits: [
        tpRow('TP1', 1, 40, 40),
        tpRow('TP2', 1, 60, 40),
      ],
      notes: '',
      rating: 0,
      feelings: '',
      screenshots: [],
    }
  ),
]
