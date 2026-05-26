import { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Paper,
  Chip,
  TextField,
  Grid,
  IconButton,
  InputAdornment,
  Button,
} from '@mui/material'
import { Add as AddIcon, Delete as DeleteIcon, Refresh as RefreshIcon, ExpandMore as ExpandMoreIcon, ExpandLess as ExpandLessIcon } from '@mui/icons-material'
import {
  getStoredOptions,
  addStoredOption,
  setStoredOptions,
  STORED_OPTION_KEYS,
  DEFAULT_OPTIONS,
} from '../../utils/storedOptions'
import { HTF_BIAS_OPTIONS, YES_NO_OPTIONS } from '../../types/tradeForm'

/** Všechny select elementy z aktuálního trade formuláře */
interface SelectConfig {
  key: string
  label: string
  isAddable: boolean
  defaultOptions: string[]
}

const ALL_SELECT_CONFIGS: SelectConfig[] = [
  // AddableSelect (lze přidávat možnosti)
  {
    key: STORED_OPTION_KEYS.tickers,
    label: 'Ticker',
    isAddable: true,
    defaultOptions: DEFAULT_OPTIONS[STORED_OPTION_KEYS.tickers] ?? ['MNQ', 'MES', 'ES', 'NQ'],
  },
  {
    key: STORED_OPTION_KEYS.zoneTf,
    label: 'Time Frame of the zone',
    isAddable: true,
    defaultOptions: ['15m', '30m', '1h', '2h', '4h', '1D'],
  },
  // Trade
  {
    key: 'position',
    label: 'Position',
    isAddable: false,
    defaultOptions: ['long', 'short'],
  },
  {
    key: 'htfBias',
    label: 'HTF Bias',
    isAddable: false,
    defaultOptions: [...HTF_BIAS_OPTIONS],
  },
  // Zone
  {
    key: 'baseLength',
    label: 'Base length',
    isAddable: false,
    defaultOptions: ['1-3', '4-6', '7-9', '10+'],
  },
  {
    key: 'impulseFromZone',
    label: 'Impulse from the zone',
    isAddable: false,
    defaultOptions: ['Very strong', 'medium', 'low'],
  },
  {
    key: 'clearBos',
    label: 'Clear break of structure?',
    isAddable: false,
    defaultOptions: ['swing structure', 'internal structure', 'no BOS'],
  },
  {
    key: 'freshness',
    label: 'Is the zone fresh?',
    isAddable: false,
    defaultOptions: ['yes', '+1', '+2'],
  },
  {
    key: 'retracementToZone',
    label: 'Retracement to the zone',
    isAddable: false,
    defaultOptions: ['Fast & clean', 'medium', 'slow'],
  },
  {
    key: 'zoneAlignedHTF',
    label: 'Zone is aligned with HTF',
    isAddable: false,
    defaultOptions: ['yes', 'counter trend'],
  },
  {
    key: 'priceWellPriced',
    label: 'Price is well priced',
    isAddable: false,
    defaultOptions: ['Discount/Premium', 'Mid range'],
  },
  {
    key: 'zoneWidth',
    label: 'Zone width',
    isAddable: false,
    defaultOptions: ['narrow', 'wide'],
  },
  {
    key: 'availableLiquidity',
    label: 'Available liquidity?',
    isAddable: false,
    defaultOptions: ['a lot', 'some', 'none'],
  },
  {
    key: 'beMoved',
    label: 'Yes / No (sweep zone, overlapping, flipped zone, stacked HTF, trap zone, BE moved)',
    isAddable: false,
    defaultOptions: [...YES_NO_OPTIONS],
  },
  {
    key: 'startOfZone',
    label: 'Start of the zone',
    isAddable: false,
    defaultOptions: [
      'Range breakout',
      'sweep zone',
      'quick reverse',
      'double top/bottom',
      'head & shoulders',
      'not clear',
    ],
  },
  // Entry
  {
    key: 'entry',
    label: 'Entry',
    isAddable: false,
    defaultOptions: ['H/L of the zone', 'middle part of the zone', 'outer H/L of the zone'],
  },
  {
    key: 'signal',
    label: 'Signal',
    isAddable: false,
    defaultOptions: [
      'quick displacement',
      'liquidity sweep',
      'engulfing',
      'Rejection wick',
      'Multiple rejections',
      'unclear',
    ],
  },
  {
    key: 'closeFirstCandle',
    label: 'Close of the first candle',
    isAddable: false,
    defaultOptions: ['inside zone', 'outside zone', 'engulfed the zone'],
  },
  // Risk
  {
    key: 'beMovedWhen',
    label: 'BE moved when?',
    isAddable: false,
    defaultOptions: ['after first BOS', 'after 1R', 'other'],
  },
]

const VISIBLE_ITEMS_COLLAPSED = 3

export function OptionsManager() {
  const [optionsByKey, setOptionsByKey] = useState<Record<string, string[]>>({})
  const [newOptionValues, setNewOptionValues] = useState<Record<string, string>>({})
  const [expanded, setExpanded] = useState(false)

  const loadAllOptions = () => {
    const loaded: Record<string, string[]> = {}
    for (const config of ALL_SELECT_CONFIGS) {
      if (config.isAddable) {
        // Pro AddableSelect načteme z localStorage
        loaded[config.key] = getStoredOptions(config.key, config.defaultOptions)
      } else {
        // Pro normální Select použijeme defaultní možnosti, ale můžeme je rozšířit z localStorage pokud existují
        const stored = getStoredOptions(config.key, config.defaultOptions)
        loaded[config.key] = stored.length > 0 ? stored : config.defaultOptions
      }
    }
    setOptionsByKey(loaded)
  }

  useEffect(() => {
    loadAllOptions()
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('trading-app-options-')) {
        loadAllOptions()
      }
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const handleAddOption = (config: SelectConfig) => {
    const newValue = newOptionValues[config.key]?.trim()
    if (!newValue) return

    if (config.isAddable) {
      // Pro AddableSelect použijeme standardní logiku
      const current = getStoredOptions(config.key, config.defaultOptions)
      if (current.includes(newValue)) {
        setNewOptionValues((prev) => ({ ...prev, [config.key]: '' }))
        return
      }
      addStoredOption(config.key, newValue)
    } else {
      // Pro normální Select přidáme možnost do localStorage
      const current = optionsByKey[config.key] || config.defaultOptions
      if (current.includes(newValue)) {
        setNewOptionValues((prev) => ({ ...prev, [config.key]: '' }))
        return
      }
      const updated = [...current, newValue]
      setStoredOptions(config.key, updated)
    }

    loadAllOptions()
    setNewOptionValues((prev) => ({ ...prev, [config.key]: '' }))
  }

  const handleDeleteOption = (config: SelectConfig, option: string) => {
    if (config.isAddable) {
      // Pro AddableSelect použijeme standardní logiku
      const defaults = DEFAULT_OPTIONS[config.key] ?? []
      const current = getStoredOptions(config.key, defaults)
      const updated = current.filter((opt) => opt !== option)
      setStoredOptions(config.key, updated)
    } else {
      // Pro normální Select odstraníme možnost z localStorage
      const current = optionsByKey[config.key] || config.defaultOptions
      const updated = current.filter((opt) => opt !== option)
      setStoredOptions(config.key, updated)
    }
    loadAllOptions()
  }

  return (
    <Paper
      variant="outlined"
      sx={{
        mt: 3,
        p: 3,
        borderRadius: 1.5,
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 2 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Manage options
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Všechny select elementy z formuláře. Přidejte nebo smažte možnosti.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={loadAllOptions}
          >
            Obnovit
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            onClick={() => setExpanded((e) => !e)}
          >
            {expanded ? 'Skrýt' : 'Zobrazit vše'}
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {(expanded ? ALL_SELECT_CONFIGS : ALL_SELECT_CONFIGS.slice(0, VISIBLE_ITEMS_COLLAPSED)).map((config) => {
          const options = optionsByKey[config.key] || []
          const newValue = newOptionValues[config.key] || ''

          return (
            <Grid item xs={12} md={6} lg={4} key={config.key}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 1.5,
                  backgroundColor: 'action.hover',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {config.label}
                  </Typography>
                  {config.isAddable && (
                    <Chip
                      label="Addable"
                      size="small"
                      color="primary"
                      sx={{ height: 20, fontSize: '0.65rem' }}
                    />
                  )}
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2, minHeight: 40 }}>
                  {options.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                      Žádné možnosti
                    </Typography>
                  ) : (
                    options.map((option) => (
                      <Chip
                        key={option}
                        label={option}
                        onDelete={() => handleDeleteOption(config, option)}
                        deleteIcon={<DeleteIcon />}
                        color={config.isAddable ? 'primary' : 'default'}
                        variant="outlined"
                        size="small"
                        sx={{ '& .MuiChip-deleteIcon': { fontSize: 18 } }}
                      />
                    ))
                  )}
                </Box>

                <TextField
                  fullWidth
                  size="small"
                  placeholder="Přidat novou možnost..."
                  value={newValue}
                  onChange={(e) => setNewOptionValues((prev) => ({ ...prev, [config.key]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddOption(config)
                    }
                  }}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() => handleAddOption(config)}
                          disabled={!newValue.trim()}
                          color="primary"
                        >
                          <AddIcon />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Paper>
            </Grid>
          )
        })}
      </Grid>
    </Paper>
  )
}
