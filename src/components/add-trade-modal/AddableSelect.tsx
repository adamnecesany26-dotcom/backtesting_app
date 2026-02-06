import { useState, useEffect } from 'react'
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  InputAdornment,
} from '@mui/material'
import { Add as AddIcon } from '@mui/icons-material'
import {
  getStoredOptions,
  addStoredOption,
  DEFAULT_OPTIONS,
  STORED_OPTION_KEYS,
} from '../../utils/storedOptions'

interface AddableSelectProps {
  optionsKey: keyof typeof STORED_OPTION_KEYS
  value: string
  onChange: (value: string) => void
  label: string
  size?: 'small' | 'medium'
  sx?: object
  fullWidth?: boolean
}

export function AddableSelect({
  optionsKey,
  value,
  onChange,
  label,
  size = 'small',
  sx,
  fullWidth,
}: AddableSelectProps) {
  const key = STORED_OPTION_KEYS[optionsKey]
  const defaults = DEFAULT_OPTIONS[key] ?? []
  const [options, setOptions] = useState<string[]>(() =>
    getStoredOptions(key, defaults)
  )
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [newOptionValue, setNewOptionValue] = useState('')

  useEffect(() => {
    setOptions(getStoredOptions(key, defaults))
  }, [key, addDialogOpen])

  const handleAddOption = () => {
    const trimmed = newOptionValue.trim()
    if (!trimmed) return
    addStoredOption(key, trimmed)
    setOptions(getStoredOptions(key, defaults))
    onChange(trimmed)
    setNewOptionValue('')
    setAddDialogOpen(false)
  }

  return (
    <>
      <FormControl size={size} sx={{ minWidth: 180, ...sx }} fullWidth={fullWidth}>
        <InputLabel id={`${optionsKey}-label`}>{label}</InputLabel>
        <Select
          labelId={`${optionsKey}-label`}
          value={value}
          label={label}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((opt) => (
            <MenuItem key={opt} value={opt}>
              {opt}
            </MenuItem>
          ))}
          <MenuItem
            onClick={() => setAddDialogOpen(true)}
            sx={{ borderTop: 1, borderColor: 'divider', mt: 0.5 }}
          >
            <AddIcon sx={{ mr: 0.5, fontSize: 18 }} />
            Add option
          </MenuItem>
        </Select>
      </FormControl>

      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)}>
        <DialogTitle>Add option</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label={`New ${label}`}
            value={newOptionValue}
            onChange={(e) => setNewOptionValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddOption()
              }
            }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <Button
                    size="small"
                    onClick={handleAddOption}
                    disabled={!newOptionValue.trim()}
                  >
                    Add
                  </Button>
                </InputAdornment>
              ),
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleAddOption}
            disabled={!newOptionValue.trim()}
          >
            Add & select
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
