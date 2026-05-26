import { useState } from 'react'
import {
  Box,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
} from '@mui/material'
import { Add, Settings as SessionsIcon } from '@mui/icons-material'
import { useSession } from '../../context/SessionContext'
import { motion } from 'framer-motion'
import { AddTradeModal } from '../add-trade-modal/AddTradeModal'
import { ManageSessionsModal } from './ManageSessionsModal'

export const CATEGORIES = ['Dashboard', 'Journal', 'Analytics'] as const
export type Category = (typeof CATEGORIES)[number]

interface ToolbarProps {
  activeCategory: Category
  onCategoryChange: (category: Category) => void
}

export const Toolbar = ({ activeCategory, onCategoryChange }: ToolbarProps) => {
  const { sessions, currentSession, setCurrentSession } = useSession()
  const [addTradeModalOpen, setAddTradeModalOpen] = useState(false)
  const [manageSessionsOpen, setManageSessionsOpen] = useState(false)

  const handleSessionChange = (sessionId: string) => {
    setCurrentSession(sessionId)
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

        <Button
          variant="outlined"
          size="small"
          startIcon={<SessionsIcon />}
          onClick={() => setManageSessionsOpen(true)}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}
        >
          Add session
        </Button>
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
      <ManageSessionsModal
        open={manageSessionsOpen}
        onClose={() => setManageSessionsOpen(false)}
      />
    </Box>
  )
}
