import { useState } from 'react'
import {
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from '@mui/material'
import { motion } from 'framer-motion'
import { UserAvatar } from './UserAvatar'

interface SidebarProps {}

export const Sidebar = ({}: SidebarProps) => {
  const [activeItem, setActiveItem] = useState<string>('Testing')

  const menuItems = ['Testing', 'Battles']

  return (
    <Box
      component={motion.div}
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      sx={{
        width: 280,
        minHeight: '100%',
        backgroundColor: 'background.paper',
        borderRight: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        p: 3,
      }}
    >
      <UserAvatar />
      
      <Box sx={{ mt: 4, flex: 1 }}>
        <List sx={{ p: 0 }}>
          {menuItems.map((item, index) => (
            <ListItem
              key={item}
              disablePadding
              sx={{ mb: 1 }}
              component={motion.li}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <ListItemButton
                onClick={() => setActiveItem(item)}
                sx={{
                  borderRadius: 1.5,
                  py: 1.5,
                  px: 2,
                  transition: 'all 0.2s ease-in-out',
                  backgroundColor:
                    activeItem === item
                      ? 'primary.main'
                      : 'transparent',
                  color:
                    activeItem === item
                      ? 'primary.contrastText'
                      : 'text.primary',
                  '&:hover': {
                    backgroundColor:
                      activeItem === item
                        ? 'primary.dark'
                        : 'action.hover',
                    transform: 'translateX(4px)',
                  },
                }}
              >
                <ListItemText
                  primary={item}
                  primaryTypographyProps={{
                    fontWeight: activeItem === item ? 600 : 400,
                    fontSize: '1rem',
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Box>
    </Box>
  )
}
