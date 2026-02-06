import { Box, Typography } from '@mui/material'

export function JournalView() {
  return (
    <Box sx={{ py: 4 }}>
      <Typography variant="h5" color="text.secondary">
        Journal
      </Typography>
      <Typography variant="body2" color="text.disabled" sx={{ mt: 1 }}>
        Content coming soon.
      </Typography>
    </Box>
  )
}
