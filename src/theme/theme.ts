import { createTheme, Theme } from '@mui/material/styles'

export const theme = (mode: 'light' | 'dark'): Theme => {
  const isDark = mode === 'dark'

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? '#FF8C42' : '#D2691E',
        light: isDark ? '#FFA366' : '#E67E22',
        dark: isDark ? '#E67E22' : '#B85C1A',
        contrastText: isDark ? '#000000' : '#FFFFFF',
      },
      secondary: {
        main: isDark ? '#66BB6A' : '#2E7D32',
        light: isDark ? '#81C784' : '#4CAF50',
        dark: isDark ? '#4CAF50' : '#1B5E20',
      },
      background: {
        default: isDark
          ? 'linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%)'
          : 'linear-gradient(135deg, #f5f7fa 0%, #e8ecf1 100%)',
        paper: isDark
          ? 'rgba(26, 31, 58, 0.8)'
          : 'rgba(255, 255, 255, 0.9)',
      },
      text: {
        primary: isDark ? '#E0E0E0' : '#1A1A1A',
        secondary: isDark ? '#B0B0B0' : '#666666',
      },
      divider: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
    },
    shape: {
      borderRadius: 6,
    },
    typography: {
      fontFamily: [
        '-apple-system',
        'BlinkMacSystemFont',
        '"Segoe UI"',
        'Roboto',
        '"Helvetica Neue"',
        'Arial',
        'sans-serif',
      ].join(','),
      h1: {
        fontSize: '2.5rem',
        fontWeight: 700,
        letterSpacing: '-0.02em',
      },
      h2: {
        fontSize: '2rem',
        fontWeight: 600,
        letterSpacing: '-0.01em',
      },
      h3: {
        fontSize: '1.5rem',
        fontWeight: 600,
      },
      body1: {
        fontSize: '1rem',
        lineHeight: 1.6,
      },
      body2: {
        fontSize: '0.875rem',
        lineHeight: 1.5,
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            background: isDark
              ? 'linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%)'
              : 'linear-gradient(135deg, #f5f7fa 0%, #e8ecf1 100%)',
            backgroundAttachment: 'fixed',
            minHeight: '100vh',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'}`,
            boxShadow: isDark
              ? '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
              : '0 8px 32px 0 rgba(0, 0, 0, 0.1)',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            borderRadius: 6,
            fontWeight: 500,
            transition: 'all 0.2s ease-in-out',
            '&:hover': {
              transform: 'translateY(-1px)',
              boxShadow: isDark
                ? '0 4px 12px rgba(255, 140, 66, 0.3)'
                : '0 4px 12px rgba(210, 105, 30, 0.2)',
            },
          },
        },
      },
    },
  })
}
