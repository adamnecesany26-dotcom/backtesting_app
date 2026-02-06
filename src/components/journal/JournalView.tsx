import { useMemo, useState } from 'react'
import {
  Box,
  Typography,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Divider,
  ToggleButtonGroup,
  ToggleButton,
  ListSubheader,
} from '@mui/material'
import { Star as StarIcon, FilterList as FilterListIcon } from '@mui/icons-material'
import { useSession } from '../../context/SessionContext'
import { JournalTradeCard } from './JournalTradeCard'
import { JournalTradeDrawer } from './JournalTradeDrawer'
import { getTradeDate, getRRR } from '../../utils/tradeHelpers'
import type { Trade } from '../../types'

type SortOption =
  | 'newest'
  | 'oldest'
  | 'profit_high'
  | 'profit_low'
  | 'rrr_high'
  | 'rrr_low'
  | 'wins_only'
  | 'losses_only'

type DateRangeOption = 'all' | '7d' | '30d' | 'this_week' | 'this_month' | (string & {})

type PlRangeOption =
  | 'any'
  | 'loss'
  | 'breakeven'
  | 'win'
  | 'win_small'
  | 'win_medium'
  | 'win_large'

const CZECH_MONTHS = [
  'Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen',
  'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec',
]

function formatMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number)
  if (Number.isNaN(y) || Number.isNaN(m) || m < 1 || m > 12) return yearMonth
  return `${CZECH_MONTHS[m - 1]} ${y}`
}

function getRangeBounds(option: DateRangeOption): { start: Date; end: Date } | null {
  const now = new Date()
  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)

  if (typeof option === 'string' && option.startsWith('month_')) {
    const yearMonth = option.replace('month_', '')
    const [y, m] = yearMonth.split('-').map(Number)
    if (Number.isNaN(y) || Number.isNaN(m)) return null
    start.setFullYear(y, m - 1, 1)
    end.setFullYear(y, m, 0) // last day of month
    end.setHours(23, 59, 59, 999)
    return { start, end }
  }

  switch (option) {
    case '7d':
      start.setDate(start.getDate() - 6)
      return { start, end }
    case '30d':
      start.setDate(start.getDate() - 29)
      return { start, end }
    case 'this_week': {
      const day = start.getDay()
      const diff = start.getDate() - day + (day === 0 ? -6 : 1)
      start.setDate(diff)
      return { start, end }
    }
    case 'this_month':
      start.setDate(1)
      return { start, end }
    default:
      return null
  }
}

function filterByPlRange(t: Trade, range: PlRangeOption): boolean {
  switch (range) {
    case 'any':
      return true
    case 'loss':
      return t.pnl < 0
    case 'breakeven':
      return t.pnl === 0
    case 'win':
      return t.pnl > 0
    case 'win_small':
      return t.pnl > 0 && t.pnl < 500
    case 'win_medium':
      return t.pnl >= 500 && t.pnl < 2000
    case 'win_large':
      return t.pnl >= 2000
    default:
      return true
  }
}

const SIDEBAR_WIDTH = 280

export function JournalView() {
  const { currentSession } = useSession()
  const rawTrades = currentSession?.trades ?? []
  const [sort, setSort] = useState<SortOption>('newest')
  const [dateRange, setDateRange] = useState<DateRangeOption>('all')
  const [plRange, setPlRange] = useState<PlRangeOption>('any')
  const [ratingMin, setRatingMin] = useState<number>(0)
  const [positionFilter, setPositionFilter] = useState<'any' | 'long' | 'short'>('any')
  const [resultFilter, setResultFilter] = useState<'any' | 'win' | 'loss' | 'breakeven'>('any')
  const [symbolFilter, setSymbolFilter] = useState<string>('any')
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const uniqueSymbols = useMemo(() => {
    const set = new Set(rawTrades.map((t) => t.symbol).filter(Boolean))
    return Array.from(set).sort()
  }, [rawTrades])

  const availableMonths = useMemo(() => {
    const set = new Set<string>()
    rawTrades.forEach((t) => {
      const d = getTradeDate(t)
      set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    })
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  }, [rawTrades])

  const trades = useMemo(() => {
    let list = [...rawTrades]

    const range = getRangeBounds(dateRange)
    if (range) {
      list = list.filter((t) => {
        const d = getTradeDate(t)
        return d >= range.start && d <= range.end
      })
    }

    list = list.filter((t) => filterByPlRange(t, plRange))

    if (ratingMin > 0) {
      const r = (t: Trade) => t.details?.rating ?? 0
      list = list.filter((t) => r(t) >= ratingMin)
    }

    if (positionFilter !== 'any') {
      list = list.filter((t) => t.side === positionFilter)
    }

    if (resultFilter !== 'any') {
      if (resultFilter === 'win') list = list.filter((t) => t.pnl > 0)
      else if (resultFilter === 'loss') list = list.filter((t) => t.pnl < 0)
      else list = list.filter((t) => t.pnl === 0)
    }

    if (symbolFilter !== 'any') {
      list = list.filter((t) => t.symbol === symbolFilter)
    }

    const rrr = (t: Trade) => getRRR(t) ?? -1
    switch (sort) {
      case 'newest':
        list.sort((a, b) => getTradeDate(b).getTime() - getTradeDate(a).getTime())
        break
      case 'oldest':
        list.sort((a, b) => getTradeDate(a).getTime() - getTradeDate(b).getTime())
        break
      case 'profit_high':
        list.sort((a, b) => b.pnl - a.pnl)
        break
      case 'profit_low':
        list.sort((a, b) => a.pnl - b.pnl)
        break
      case 'rrr_high':
        list.sort((a, b) => rrr(b) - rrr(a))
        break
      case 'rrr_low':
        list.sort((a, b) => rrr(a) - rrr(b))
        break
      case 'wins_only':
        list = list.filter((t) => t.pnl > 0)
        list.sort((a, b) => getTradeDate(b).getTime() - getTradeDate(a).getTime())
        break
      case 'losses_only':
        list = list.filter((t) => t.pnl < 0)
        list.sort((a, b) => getTradeDate(b).getTime() - getTradeDate(a).getTime())
        break
    }
    return list
  }, [
    rawTrades,
    sort,
    dateRange,
    plRange,
    ratingMin,
    positionFilter,
    resultFilter,
    symbolFilter,
  ])

  const handleCardClick = (trade: Trade) => {
    setSelectedTrade(trade)
    setDrawerOpen(true)
  }

  const sectionLabelSx = {
    fontWeight: 600,
    fontSize: '0.75rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.06em',
    color: 'primary.main',
    mb: 1,
    display: 'block',
  }

  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
      {/* Left sidebar – e‑shop style with orange accent */}
      <Paper
        variant="outlined"
        sx={{
          width: { xs: '100%', md: SIDEBAR_WIDTH },
          flexShrink: 0,
          borderRadius: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          borderLeft: '4px solid',
          borderLeftColor: 'primary.main',
          backgroundColor: 'background.paper',
          overflow: 'hidden',
          alignSelf: 'flex-start',
          boxShadow: (theme) =>
            theme.palette.mode === 'dark'
              ? '0 4px 20px rgba(0,0,0,0.2)'
              : '0 2px 12px rgba(0,0,0,0.06)',
        }}
      >
        <Box
          sx={{
            px: 2,
            py: 1.5,
            backgroundColor: 'primary.main',
            color: 'primary.contrastText',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <FilterListIcon sx={{ fontSize: 20 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Filtry
          </Typography>
        </Box>

        <Box sx={{ p: 2 }}>
          {/* Sort by */}
          <Typography component="span" sx={sectionLabelSx}>
            Řazení
          </Typography>
          <FormControl size="small" fullWidth sx={{ mb: 2 }}>
            <InputLabel>Řadit podle</InputLabel>
            <Select
              value={sort}
              label="Řadit podle"
              onChange={(e) => setSort(e.target.value as SortOption)}
            >
              <MenuItem value="newest">Nejnovější</MenuItem>
              <MenuItem value="oldest">Nejstarší</MenuItem>
              <MenuItem value="profit_high">Nejvíce ziskové</MenuItem>
              <MenuItem value="profit_low">Největší ztráty</MenuItem>
              <MenuItem value="rrr_high">Nejvyšší RRR</MenuItem>
              <MenuItem value="rrr_low">Nejnižší RRR</MenuItem>
              <MenuItem value="wins_only">Pouze výhry</MenuItem>
              <MenuItem value="losses_only">Pouze ztráty</MenuItem>
            </Select>
          </FormControl>

          <Divider sx={{ my: 2, borderColor: 'divider' }} />

          {/* Time range */}
          <Typography component="span" sx={sectionLabelSx}>
            Časové období
          </Typography>
          <FormControl size="small" fullWidth sx={{ mb: 2 }}>
            <Select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangeOption)}
              displayEmpty
              renderValue={(v) => {
                if (v.startsWith('month_')) return formatMonthLabel(v.replace('month_', ''))
                const labels: Record<string, string> = {
                  all: 'Vše',
                  '7d': 'Posledních 7 dní',
                  '30d': 'Posledních 30 dní',
                  this_week: 'Tento týden',
                  this_month: 'Tento měsíc',
                }
                return labels[v] ?? v
              }}
            >
              <MenuItem value="all">Vše</MenuItem>
              <MenuItem value="7d">Posledních 7 dní</MenuItem>
              <MenuItem value="30d">Posledních 30 dní</MenuItem>
              <MenuItem value="this_week">Tento týden</MenuItem>
              <MenuItem value="this_month">Tento měsíc</MenuItem>
              {availableMonths.length > 0 && (
                <>
                  <ListSubheader sx={{ backgroundColor: 'action.hover' }}>
                    Podle měsíce
                  </ListSubheader>
                  {availableMonths.map((ym) => (
                    <MenuItem key={ym} value={`month_${ym}`}>
                      {formatMonthLabel(ym)}
                    </MenuItem>
                  ))}
                </>
              )}
            </Select>
          </FormControl>

          <Divider sx={{ my: 2, borderColor: 'divider' }} />

          {/* P/L range */}
          <Typography component="span" sx={sectionLabelSx}>
            P/L rozpětí
          </Typography>
          <FormControl size="small" fullWidth sx={{ mb: 2 }}>
            <Select
              value={plRange}
              onChange={(e) => setPlRange(e.target.value as PlRangeOption)}
              displayEmpty
            >
              <MenuItem value="any">Všechny</MenuItem>
              <MenuItem value="loss">Pouze ztráty (&lt; 0)</MenuItem>
              <MenuItem value="breakeven">Break-even (0)</MenuItem>
              <MenuItem value="win">Jakýkoli zisk (&gt; 0)</MenuItem>
              <MenuItem value="win_small">Malý zisk (0 – 500 $)</MenuItem>
              <MenuItem value="win_medium">Střední zisk (500 – 2000 $)</MenuItem>
              <MenuItem value="win_large">Velký zisk (2000+ $)</MenuItem>
            </Select>
          </FormControl>

          <Divider sx={{ my: 2, borderColor: 'divider' }} />

          {/* Rating */}
          <Typography component="span" sx={sectionLabelSx}>
            Hodnocení (min. hvězdy)
          </Typography>
          <ToggleButtonGroup
            value={ratingMin}
            exclusive
            onChange={(_, v) => v !== null && setRatingMin(v)}
            size="small"
            fullWidth
            sx={{ mb: 2, flexWrap: 'wrap', gap: 0.5 }}
          >
            <ToggleButton value={0} sx={{ flex: '1 1 auto', minWidth: 36 }}>
              Vše
            </ToggleButton>
            {[1, 2, 3, 4, 5].map((n) => (
              <ToggleButton key={n} value={n} sx={{ minWidth: 40 }}>
                {n}
                <StarIcon sx={{ fontSize: 14, ml: 0.25 }} />
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Divider sx={{ my: 2, borderColor: 'divider' }} />

          {/* Position */}
          <Typography component="span" sx={sectionLabelSx}>
            Pozice
          </Typography>
          <ToggleButtonGroup
            value={positionFilter}
            exclusive
            onChange={(_, v) => v !== null && setPositionFilter(v)}
            size="small"
            fullWidth
            sx={{ mb: 2 }}
          >
            <ToggleButton value="any">Vše</ToggleButton>
            <ToggleButton value="long">Long</ToggleButton>
            <ToggleButton value="short">Short</ToggleButton>
          </ToggleButtonGroup>

          <Divider sx={{ my: 2, borderColor: 'divider' }} />

          {/* Result */}
          <Typography component="span" sx={sectionLabelSx}>
            Výsledek
          </Typography>
          <ToggleButtonGroup
            value={resultFilter}
            exclusive
            onChange={(_, v) => v !== null && setResultFilter(v)}
            size="small"
            fullWidth
            sx={{ mb: 2 }}
          >
            <ToggleButton value="any">Vše</ToggleButton>
            <ToggleButton value="win">Výhra</ToggleButton>
            <ToggleButton value="loss">Ztráta</ToggleButton>
            <ToggleButton value="breakeven">BE</ToggleButton>
          </ToggleButtonGroup>

          <Divider sx={{ my: 2, borderColor: 'divider' }} />

          {/* Symbol */}
          {uniqueSymbols.length > 0 && (
            <>
              <Typography component="span" sx={sectionLabelSx}>
                Symbol
              </Typography>
              <FormControl size="small" fullWidth sx={{ mb: 0 }}>
                <Select
                  value={symbolFilter}
                  onChange={(e) => setSymbolFilter(e.target.value)}
                  displayEmpty
                >
                  <MenuItem value="any">Všechny</MenuItem>
                  {uniqueSymbols.map((sym) => (
                    <MenuItem key={sym} value={sym}>
                      {sym}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </>
          )}
        </Box>
      </Paper>

      {/* Main content */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Zobrazeno {trades.length} obchodů
        </Typography>

        {trades.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
            Žádné obchody nevyhovují zvoleným filtrům.
          </Typography>
        ) : (
          <Grid container spacing={2}>
            {trades.map((trade) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={trade.id}>
                <JournalTradeCard
                  trade={trade}
                  onClick={() => handleCardClick(trade)}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      <JournalTradeDrawer
        trade={selectedTrade}
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false)
          setSelectedTrade(null)
        }}
      />
    </Box>
  )
}
