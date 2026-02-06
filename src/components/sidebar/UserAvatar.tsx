import { useState, MouseEvent } from 'react'
import {
  Box,
  Avatar,
  Typography,
  Menu,
  MenuItem,
  IconButton,
  Fade,
} from '@mui/material'
import { AccountCircle } from '@mui/icons-material'
import { useSession } from '../../context/SessionContext'

export const UserAvatar = () => {
  const { user } = useSession()
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const open = Boolean(anchorEl)

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          mb: 2,
          cursor: 'pointer',
        }}
        onClick={handleClick}
      >
        <IconButton
          sx={{
            p: 0,
            '&:hover': {
              transform: 'scale(1.05)',
            },
            transition: 'transform 0.2s ease-in-out',
          }}
        >
          <Avatar
            sx={{
              width: 56,
              height: 56,
              bgcolor: 'primary.main',
              border: '2px solid',
              borderColor: 'primary.light',
            }}
          >
            <AccountCircle sx={{ fontSize: 40 }} />
          </Avatar>
        </IconButton>
        <Typography
          variant="body1"
          sx={{
            fontWeight: 600,
            color: 'text.primary',
          }}
        >
          {user?.name ?? 'Adam Nečesaný'}
        </Typography>
      </Box>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        TransitionComponent={Fade}
        TransitionProps={{
          timeout: 200,
        }}
        PaperProps={{
          sx: {
            mt: 1,
            minWidth: 200,
            borderRadius: 1.5,
            backdropFilter: 'blur(20px)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
            transition: 'all 0.2s ease-in-out',
          },
        }}
      >
        <MenuItem
          onClick={handleClose}
          sx={{
            py: 1.5,
            px: 2,
            '&:hover': {
              backgroundColor: 'action.hover',
            },
          }}
        >
          Zobrazit účet
        </MenuItem>
      </Menu>
    </Box>
  )
}
