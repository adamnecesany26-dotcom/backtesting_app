import { useState } from 'react'

const STORAGE_PREFIX = 'trading-app-options-'

function storageKey(key: string): string {
  return `${STORAGE_PREFIX}${key}`
}

export function getStoredOptions(key: string, defaults: string[]): string[] {
  try {
    const raw = localStorage.getItem(storageKey(key))
    if (!raw) return [...defaults]
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return [...defaults]
    return parsed.every((x) => typeof x === 'string') ? parsed : [...defaults]
  } catch {
    return [...defaults]
  }
}

export function addStoredOption(key: string, option: string): void {
  if (!option.trim()) return
  const defaults = DEFAULT_OPTIONS[key] ?? []
  const current = getStoredOptions(key, defaults)
  if (current.includes(option.trim())) return
  const next = [...current, option.trim()]
  localStorage.setItem(storageKey(key), JSON.stringify(next))
}

export function setStoredOptions(key: string, options: string[]): void {
  localStorage.setItem(storageKey(key), JSON.stringify(options))
}

export function useStoredOptions(key: string): [string[], (option: string) => void] {
  const defaults = DEFAULT_OPTIONS[key] ?? []
  const [options, setOptions] = useState(() => getStoredOptions(key, defaults))

  const addOption = (option: string) => {
    addStoredOption(key, option)
    setOptions(getStoredOptions(key, defaults))
  }

  return [options, addOption]
}

export const STORED_OPTION_KEYS = {
  newsTypes: 'newsTypes',
  setupStrategy: 'setupStrategy',
  setupConfirmation: 'setupConfirmation',
  entryStrategy: 'entryStrategy',
  extraConfluences: 'extraConfluences',
  slStrategy: 'slStrategy',
  takeProfitTargets: 'takeProfitTargets',
  feelings: 'feelings',
} as const

export const DEFAULT_OPTIONS: Record<string, string[]> = {
  [STORED_OPTION_KEYS.newsTypes]: ['CPI', 'PPI', 'FOMC'],
  [STORED_OPTION_KEYS.setupStrategy]: [],
  [STORED_OPTION_KEYS.setupConfirmation]: [],
  [STORED_OPTION_KEYS.entryStrategy]: [],
  [STORED_OPTION_KEYS.extraConfluences]: [],
  [STORED_OPTION_KEYS.slStrategy]: ['Static SL', 'BE SL', 'Trailing SL'],
  [STORED_OPTION_KEYS.takeProfitTargets]: [],
  [STORED_OPTION_KEYS.feelings]: [],
}
