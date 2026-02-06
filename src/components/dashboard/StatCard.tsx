import { Box, Typography, useTheme } from '@mui/material'
import { motion } from 'framer-motion'

interface StatCardProps {
  title: string
  children: React.ReactNode
  onClick?: () => void
  /** If true, no modal on click (e.g. Total trades) */
  noChart?: boolean
}

export function StatCard({ title, children, onClick, noChart }: StatCardProps) {
  const theme = useTheme()
  const clickable = !noChart && onClick != null
  const isDark = theme.palette.mode === 'dark'
  const cardBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.95)'

  return (
    <Box
      component={motion.div}
      whileHover={
        clickable
          ? { y: -4, transition: { duration: 0.2 } }
          : undefined
      }
      onClick={clickable ? onClick : undefined}
      sx={{
        minHeight: 100,
        py: 1.25,
        px: 1.5,
        borderRadius: 1.5,
        backgroundColor: cardBg,
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 2px 12px rgba(0, 0, 0, 0.06)',
        transition: 'box-shadow 0.2s ease, border-color 0.2s ease, background-color 0.2s ease',
        ...(clickable && {
          cursor: 'pointer',
          '&:hover': {
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.1)',
            borderColor: 'primary.main',
            backgroundColor: 'action.hover',
          },
        }),
      }}
    >
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ fontWeight: 600, letterSpacing: 0.8, fontSize: '0.7rem' }}
      >
        {title}
      </Typography>
      <Box
        sx={{
          mt: 0.75,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        {children}
      </Box>
    </Box>
  )
}
