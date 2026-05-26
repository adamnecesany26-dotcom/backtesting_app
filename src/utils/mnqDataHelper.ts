/**
 * Helper functions for MNQ data - getting available dates, etc.
 */

// Cache available dates
let availableDatesCache: Date[] | null = null

/**
 * Get all available dates for MNQ data by scanning files.
 * Returns dates sorted ascending.
 */
export async function getAvailableMNQDates(): Promise<Date[]> {
  if (availableDatesCache) return availableDatesCache

  const dates = new Set<string>()
  const glob = import.meta.glob<string>('../priceData/MNQ-Historical-data/*.txt', {
    query: '?raw',
    import: 'default',
  })

  for (const [, loader] of Object.entries(glob)) {
    try {
      const raw = await loader()
      const lines = raw.split(/\r?\n/)
      for (const line of lines) {
        if (!line.trim() || line.length < 8) continue
        const datePart = line.trim().split(';')[0]?.split(' ')[0]
        if (datePart && datePart.length === 8 && /^\d{8}$/.test(datePart)) {
          dates.add(datePart)
        }
      }
    } catch {
      continue
    }
  }

  const dateArray = Array.from(dates)
    .map((d) => {
      const y = parseInt(d.slice(0, 4), 10)
      const m = parseInt(d.slice(4, 6), 10) - 1
      const day = parseInt(d.slice(6, 8), 10)
      return new Date(Date.UTC(y, m, day))
    })
    .filter((d) => !isNaN(d.getTime()))
    .sort((a, b) => a.getTime() - b.getTime())

  availableDatesCache = dateArray
  return dateArray
}
