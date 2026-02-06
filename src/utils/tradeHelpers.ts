import type { Trade } from '../types'

export function getDuration(t: Trade): string {
  const entry = new Date(t.entryTime).getTime()
  const exit = new Date(t.exitTime).getTime()
  const min = Math.floor((exit - entry) / 60000)
  if (min < 60) return `${min}m`
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${h}h ${m}m`
}

export function getRRR(t: Trade): number | null {
  const d = t.details
  if (!d || d.stopLossPoints === '' || d.stopLossPoints === undefined) return null
  const sl = Number(d.stopLossPoints)
  const vpp = d.valuePerPoint
  const contracts = d.totalContracts
  const risk = sl * contracts * vpp
  if (risk <= 0) return null
  let reward = 0
  for (const tp of d.takeProfits ?? []) {
    reward += (Number(tp.realizedPoints) || 0) * (tp.contracts || 0) * vpp
  }
  const rrr = reward / risk
  // RRR 0 (e.g. stopped out) doesn't make sense; minimum meaningful is 1:1
  return rrr === 0 ? 1 : rrr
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
