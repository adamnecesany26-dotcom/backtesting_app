import { Box } from '@mui/material'
import { useState } from 'react'
import { Sidebar } from '../sidebar/Sidebar'
import { MainContent } from '../main-content/MainContent'
import { ThemeToggle } from '../theme-toggle/ThemeToggle'

interface LayoutProps {
  mode: 'light' | 'dark'
  onToggleTheme: () => void
}

export const Layout = ({ mode, onToggleTheme }: LayoutProps) => {
  const [activeSection, setActiveSection] = useState<'Testing' | 'Development'>('Testing')

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pt: 4,
        pb: 4,
        px: { xs: 2, sm: 4, md: 6 },
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: '1600px',
          minHeight: 'calc(100vh - 64px)',
          display: 'flex',
          borderRadius: 1.5,
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          backgroundColor: 'background.paper',
          position: 'relative',
        }}
      >
        <Sidebar activeSection={activeSection} onSectionChange={setActiveSection} />
        <MainContent activeSection={activeSection} />
        <ThemeToggle mode={mode} onToggle={onToggleTheme} />
      </Box>
    </Box>
  )
}
