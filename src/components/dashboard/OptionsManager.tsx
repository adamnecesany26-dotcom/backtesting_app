import { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Paper,
  Chip,
  TextField,
  Button,
  Grid,
  IconButton,
  InputAdornment,
} from '@mui/material'
import { Add as AddIcon, Delete as DeleteIcon, Refresh as RefreshIcon } from '@mui/icons-material'
import {
  getStoredOptions,
  addStoredOption,
  setStoredOptions,
  STORED_OPTION_KEYS,
  DEFAULT_OPTIONS,
} from '../../utils/storedOptions'

interface OptionCategory {
  key: keyof typeof STORED_OPTION_KEYS
  label: string
}

const CATEGORIES: OptionCategory[] = [
  { key: 'setupStrategy', label: 'Setup Strategy' },
  { key: 'setupConfirmation', label: 'Setup Confirmation' },
  { key: 'entryStrategy', label: 'Entry Strategy' },
  { key: 'extraConfluences', label: 'Extra Confluences' },
  { key: 'takeProfitTargets', label: 'Take Profit Targets' },
  { key: 'slStrategy', label: 'SL Strategy' },
]

export function OptionsManager() {
  const [optionsByCategory, setOptionsByCategory] = useState<Record<string, string[]>>({})
  const [newOptionValues, setNewOptionValues] = useState<Record<string, string>>({})

  // Load all options on mount and when storage changes
  const loadAllOptions = () => {
    const loaded: Record<string, string[]> = {}
    for (const category of CATEGORIES) {
      const storageKey = STORED_OPTION_KEYS[category.key]
      const defaults = DEFAULT_OPTIONS[storageKey] ?? []
      loaded[category.key] = getStoredOptions(storageKey, defaults)
    }
    setOptionsByCategory(loaded)
  }

  useEffect(() => {
    loadAllOptions()

    // Listen for storage changes (e.g., when options are added from AddTradeModal)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('trading-app-options-')) {
        loadAllOptions()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  const handleAddOption = (categoryKey: string) => {
    const newValue = newOptionValues[categoryKey]?.trim()
    if (!newValue) return

    const storageKey = STORED_OPTION_KEYS[categoryKey as keyof typeof STORED_OPTION_KEYS]
    const defaults = DEFAULT_OPTIONS[storageKey] ?? []
    const current = getStoredOptions(storageKey, defaults)

    if (current.includes(newValue)) {
      // Option already exists
      setNewOptionValues((prev) => ({ ...prev, [categoryKey]: '' }))
      return
    }

    addStoredOption(storageKey, newValue)
    setOptionsByCategory((prev) => ({
      ...prev,
      [categoryKey]: [...(prev[categoryKey] || []), newValue],
    }))
    setNewOptionValues((prev) => ({ ...prev, [categoryKey]: '' }))
  }

  const handleDeleteOption = (categoryKey: string, option: string) => {
    const storageKey = STORED_OPTION_KEYS[categoryKey as keyof typeof STORED_OPTION_KEYS]
    const defaults = DEFAULT_OPTIONS[storageKey] ?? []
    const current = getStoredOptions(storageKey, defaults)
    const updated = current.filter((opt) => opt !== option)
    setStoredOptions(storageKey, updated)
    setOptionsByCategory((prev) => ({
      ...prev,
      [categoryKey]: updated,
    }))
  }

  const handleNewOptionChange = (categoryKey: string, value: string) => {
    setNewOptionValues((prev) => ({ ...prev, [categoryKey]: value }))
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
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Manage Options
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Přidejte nebo odstraňte možnosti, které jsou dostupné ve formuláři pro přidávání obchodů.
          </Typography>
        </Box>
        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshIcon />}
          onClick={loadAllOptions}
        >
          Obnovit
        </Button>
      </Box>

      <Grid container spacing={3}>
        {CATEGORIES.map((category) => {
          const options = optionsByCategory[category.key] || []
          const newValue = newOptionValues[category.key] || ''

          return (
            <Grid item xs={12} md={6} key={category.key}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 1.5,
                  backgroundColor: 'action.hover',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
                  {category.label}
                </Typography>

                {/* Chips for existing options */}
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
                        onDelete={() => handleDeleteOption(category.key, option)}
                        deleteIcon={<DeleteIcon />}
                        color="primary"
                        variant="outlined"
                        sx={{
                          '& .MuiChip-deleteIcon': {
                            fontSize: 18,
                          },
                        }}
                      />
                    ))
                  )}
                </Box>

                {/* Add new option input */}
                <TextField
                  fullWidth
                  size="small"
                  placeholder={`Přidat novou možnost...`}
                  value={newValue}
                  onChange={(e) => handleNewOptionChange(category.key, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddOption(category.key)
                    }
                  }}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() => handleAddOption(category.key)}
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
