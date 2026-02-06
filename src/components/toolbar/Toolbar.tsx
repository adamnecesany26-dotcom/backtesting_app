import { useState } from 'react'
import {
  Box,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  TextField,
} from '@mui/material'
import { Add } from '@mui/icons-material'
import { useSession } from '../../context/SessionContext'
import { motion } from 'framer-motion'
import { AddTradeModal } from '../add-trade-modal/AddTradeModal'

export const CATEGORIES = ['Dashboard', 'Journal', 'Analytics', 'Simulations'] as const
export type Category = (typeof CATEGORIES)[number]

function formatCapital(v: number) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(v)
}

interface ToolbarProps {
  activeCategory: Category
  onCategoryChange: (category: Category) => void
}

export const Toolbar = ({ activeCategory, onCategoryChange }: ToolbarProps) => {
  const { sessions, currentSession, setCurrentSession, initialCapital, setInitialCapital } =
    useSession()
  const [addTradeModalOpen, setAddTradeModalOpen] = useState(false)
  const [capitalInput, setCapitalInput] = useState(() => formatCapital(initialCapital))

  const handleSessionChange = (sessionId: string) => {
    setCurrentSession(sessionId)
  }

  const handleCapitalBlur = () => {
    const n = Number(capitalInput.replace(/\s/g, ''))
    if (!Number.isNaN(n) && n > 0) {
      setInitialCapital(n)
      setCapitalInput(formatCapital(n))
    } else {
      setCapitalInput(formatCapital(initialCapital))
    }
  }

  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 2,
        mb: 3,
        pb: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <FormControl
          size="small"
          sx={{
            minWidth: 200,
            '& .MuiOutlinedInput-root': {
              borderRadius: 1.5,
            },
          }}
        >
          <InputLabel id="session-select-label">Backtesting Session</InputLabel>
          <Select
            labelId="session-select-label"
            id="session-select"
            value={currentSession?.id || ''}
            label="Backtesting Session"
            onChange={(e) => handleSessionChange(e.target.value)}
            disabled={sessions.length === 0}
            sx={{
              borderRadius: 1.5,
            }}
          >
            {sessions.map((session) => (
              <MenuItem key={session.id} value={session.id}>
                {session.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField
          size="small"
          label="Initial capital size"
          value={capitalInput}
          onChange={(e) => setCapitalInput(e.target.value)}
          onBlur={handleCapitalBlur}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          sx={{
            width: 160,
            '& .MuiOutlinedInput-root': { borderRadius: 1.5 },
          }}
          inputProps={{ inputMode: 'numeric' }}
          InputProps={{
            endAdornment: <Box component="span" sx={{ ml: 0.5, fontSize: '0.875rem', color: 'text.secondary' }}>USD</Box>,
          }}
        />
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          pr: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 3,
          }}
        >
          {CATEGORIES.map((category) => (
            <Button
              key={category}
              variant="text"
              onClick={() => onCategoryChange(category)}
              sx={{
                textTransform: 'none',
                borderRadius: 1.5,
                color: activeCategory === category ? 'primary.main' : 'text.secondary',
                fontWeight: activeCategory === category ? 600 : 400,
                minWidth: 0,
                px: 1.5,
                '&:hover': {
                  color: 'text.primary',
                  backgroundColor: 'action.hover',
                },
              }}
            >
              {category}
            </Button>
          ))}
        </Box>

        <Button
          variant="contained"
          color="primary"
          startIcon={<Add />}
          onClick={() => setAddTradeModalOpen(true)}
          sx={{
            borderRadius: 1.5,
            textTransform: 'none',
            fontWeight: 600,
            boxShadow: 2,
            px: 2.5,
            py: 1.25,
            '&:hover': {
              boxShadow: 4,
            },
          }}
        >
          Add trade
        </Button>
      </Box>

      <AddTradeModal
        open={addTradeModalOpen}
        onClose={() => setAddTradeModalOpen(false)}
      />
    </Box>
  )
}
