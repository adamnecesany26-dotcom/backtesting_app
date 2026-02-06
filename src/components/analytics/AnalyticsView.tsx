import { useState } from 'react'
import { Box, Typography, Paper, List, ListItemButton, ListItemText } from '@mui/material'
import { Category as CategoryIcon } from '@mui/icons-material'
import { AnalyticsFundamentals } from './AnalyticsFundamentals'
import { AnalyticsTechnicals } from './AnalyticsTechnicals'
import { AnalyticsFinancials } from './AnalyticsFinancials'
import { AnalyticsStrategy } from './AnalyticsStrategy'
import { AnalyticsOther } from './AnalyticsOther'

export const ANALYTICS_CATEGORIES = [
  'Fundamentals',
  'Technicals',
  'Financials',
  'Strategy',
  'Other',
] as const

export type AnalyticsCategory = (typeof ANALYTICS_CATEGORIES)[number]

const SIDEBAR_WIDTH = 280

export function AnalyticsView() {
  const [activeCategory, setActiveCategory] = useState<AnalyticsCategory>('Fundamentals')

  const renderContent = () => {
    switch (activeCategory) {
      case 'Fundamentals':
        return <AnalyticsFundamentals />
      case 'Technicals':
        return <AnalyticsTechnicals />
      case 'Financials':
        return <AnalyticsFinancials />
      case 'Strategy':
        return <AnalyticsStrategy />
      case 'Other':
        return <AnalyticsOther />
      default:
        return <AnalyticsFundamentals />
    }
  }

  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
      {/* Left sidebar – same style as Journal */}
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
          <CategoryIcon sx={{ fontSize: 20 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Kategorie
          </Typography>
        </Box>

        <List dense disablePadding sx={{ py: 0 }}>
          {ANALYTICS_CATEGORIES.map((cat) => (
            <ListItemButton
              key={cat}
              selected={activeCategory === cat}
              onClick={() => setActiveCategory(cat)}
              sx={{
                borderRadius: 0,
                borderLeft: '3px solid',
                borderColor: activeCategory === cat ? 'primary.main' : 'transparent',
                bgcolor: activeCategory === cat ? 'action.selected' : 'transparent',
                '&:hover': {
                  bgcolor: 'action.hover',
                },
              }}
            >
              <ListItemText primary={cat} primaryTypographyProps={{ fontSize: '0.9rem' }} />
            </ListItemButton>
          ))}
        </List>
      </Paper>

      {/* Main content */}
      <Paper
        variant="outlined"
        sx={{
          flex: 1,
          minWidth: 0,
          p: 3,
          borderRadius: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          {activeCategory}
        </Typography>
        {renderContent()}
      </Paper>
    </Box>
  )
}
