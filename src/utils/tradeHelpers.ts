import type { Trade } from '../types'
import {
  getIdealRFromDetails,
  getRealizedRFromDetails,
  getSessionOfZone,
  isTradeFormData,
  type TradeFormData,
} from '../types/tradeForm'

export function getDuration(t: Trade): string {
  const entry = new Date(t.entryTime).getTime()
  const exit = new Date(t.exitTime).getTime()
  const min = Math.floor((exit - entry) / 60000)
  if (min < 60) return `${min}m`
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${h}h ${m}m`
}

/** Realized R: from details.realizedR (new form) or legacy computation. */
export function getRealizedR(t: Trade): number | null {
  if (!t.details) return null
  return getRealizedRFromDetails(t.details, t.pnl)
}

/** Ideal R: planned target points (weighted by contracts) / SL points. */
export function getIdealR(t: Trade): number | null {
  if (!t.details) return null
  const r = getIdealRFromDetails(t.details)
  return r > 0 ? r : null
}

/** MFE v R: z details.mfeR (nový form) nebo —. */
export function getMfeR(t: Trade): number | null {
  if (!t.details || !isTradeFormData(t.details)) return null
  const d = t.details as TradeFormData
  const r = Number(d.mfeR)
  return d.mfeR !== '' && Number.isFinite(r) ? r : null
}

/** MAE v R: z details.maeR (nový form) nebo —. */
export function getMaeR(t: Trade): number | null {
  if (!t.details || !isTradeFormData(t.details)) return null
  const d = t.details as TradeFormData
  const r = Number(d.maeR)
  return d.maeR !== '' && Number.isFinite(r) ? r : null
}

/** Session z času vstupu (Asia / London / New York / NY afternoon). */
export function getSessionFromTrade(t: Trade): string {
  const date = getTradeDate(t)
  const h = date.getHours()
  const m = date.getMinutes()
  const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  return getSessionOfZone(timeStr) || '—'
}

/** Pro zpětnou kompatibilitu: vrací Realized R (stejná čísla jako R). */
export function getRRR(t: Trade): number | null {
  return getRealizedR(t)
}

/** Formát Realized R pro zobrazení: -1R, 0R, 2.5R, nebo — */
export function formatR(r: number | null): string {
  if (r === null) return '—'
  if (r === -1) return '-1R'
  if (r === 0) return '0R'
  return `${r.toFixed(2)}R`
}

export function getTradeDate(t: Trade): Date {
  const d = t.entryTime
  return typeof d === 'string' ? new Date(d) : d
}

export function formatTradeDate(t: Trade): string {
  return getTradeDate(t).toLocaleDateString(undefined, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export function formatTradeDateTime(t: Trade): string {
  return getTradeDate(t).toLocaleString(undefined, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
