import { useState } from 'react'
import { Box } from '@mui/material'
import { motion } from 'framer-motion'
import { Toolbar, CATEGORIES, type Category } from '../toolbar/Toolbar'
import { Dashboard } from '../dashboard/Dashboard'
import { JournalView } from '../journal/JournalView'
import { AnalyticsView } from '../analytics/AnalyticsView'
import { SimulationsView } from '../simulations/SimulationsView'

export const MainContent = () => {
  const [activeCategory, setActiveCategory] = useState<Category>(CATEGORIES[0])

  const renderContent = () => {
    switch (activeCategory) {
      case 'Dashboard':
        return <Dashboard />
      case 'Journal':
        return <JournalView />
      case 'Analytics':
        return <AnalyticsView />
      case 'Simulations':
        return <SimulationsView />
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
      <Toolbar
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
      />
      <Box sx={{ mt: 2 }}>{renderContent()}</Box>
    </Box>
  )
}
