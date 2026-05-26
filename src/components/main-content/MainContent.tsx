import { useState } from 'react'
import { Box, Typography } from '@mui/material'
import { motion } from 'framer-motion'
import { Toolbar, CATEGORIES, type Category } from '../toolbar/Toolbar'
import { Dashboard } from '../dashboard/Dashboard'
import { JournalView } from '../journal/JournalView'
import { AnalyticsView } from '../analytics/AnalyticsView'
import { DevelopmentView } from '../development/DevelopmentView'

interface MainContentProps {
  activeSection: 'Testing' | 'Development'
}

export const MainContent = ({ activeSection }: MainContentProps) => {
  const [activeCategory, setActiveCategory] = useState<Category>(CATEGORIES[0])

  const renderTestingContent = () => {
    switch (activeCategory) {
      case 'Dashboard':
        return <Dashboard />
      case 'Journal':
        return <JournalView />
      case 'Analytics':
        return <AnalyticsView />
      default:
        return <Dashboard />
    }
  }

  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      sx={{
        flex: 1,
        p: 4,
        pr: 7,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {activeSection === 'Testing' ? (
        <>
          <Toolbar activeCategory={activeCategory} onCategoryChange={setActiveCategory} />
          <Box sx={{ mt: 2 }}>{renderTestingContent()}</Box>
        </>
      ) : (
        <>
          <Box sx={{ mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Development
            </Typography>
          </Box>
          <DevelopmentView />
        </>
      )}
    </Box>
  )
}
