import { IconButton, Tooltip } from '@mui/material'
import { Brightness4, Brightness7 } from '@mui/icons-material'
import { motion } from 'framer-motion'

interface ThemeToggleProps {
  mode: 'light' | 'dark'
  onToggle: () => void
}

export const ThemeToggle = ({ mode, onToggle }: ThemeToggleProps) => {
  return (
    <Tooltip title={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}>
      <IconButton
        component={motion.button}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={onToggle}
        sx={{
          position: 'absolute',
          top: 16,
          right: 16,
          backgroundColor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          '&:hover': {
            backgroundColor: 'action.hover',
          },
          transition: 'all 0.3s ease-in-out',
        }}
      >
        {mode === 'dark' ? (
          <Brightness7 sx={{ color: 'primary.main' }} />
        ) : (
          <Brightness4 sx={{ color: 'primary.main' }} />
        )}
      </IconButton>
    </Tooltip>
  )
}
