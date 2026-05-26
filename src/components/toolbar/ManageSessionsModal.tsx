import { useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  TextField,
  IconButton,
  List,
  ListItem,
  ListItemText,
} from '@mui/material'
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material'
import { useSession } from '../../context/SessionContext'
import type { Session } from '../../types'

function generateSessionId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

interface ManageSessionsModalProps {
  open: boolean
  onClose: () => void
}

export function ManageSessionsModal({ open, onClose }: ManageSessionsModalProps) {
  const { sessions, currentSession, addSession, updateSession, deleteSession, setCurrentSession, user } =
    useSession()
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')

  const handleAddSession = () => {
    const name = newName.trim() || `Session ${new Date().toLocaleDateString()}`
    const now = new Date()
    const session: Session = {
      id: generateSessionId(),
      userId: user?.id ?? 'user-1',
      name,
      startDate: now,
      trades: [],
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      totalPnl: 0,
      totalPnlPercent: 0,
      createdAt: now,
      updatedAt: now,
    }
    addSession(session)
    setCurrentSession(session.id)
    setNewName('')
  }

  const startEdit = (session: Session) => {
    setEditingId(session.id)
    setEditingName(session.name)
  }

  const saveEdit = () => {
    if (editingId && editingName.trim()) {
      updateSession(editingId, { name: editingName.trim() })
      setEditingId(null)
      setEditingName('')
    } else {
      setEditingId(null)
    }
  }

  const handleDelete = (sessionId: string) => {
    deleteSession(sessionId)
    if (editingId === sessionId) {
      setEditingId(null)
      setEditingName('')
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Správa sessions</DialogTitle>
      <DialogContent dividers>
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <TextField
            size="small"
            fullWidth
            placeholder="Název nové session"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddSession()}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddSession}
            sx={{ minWidth: 120 }}
          >
            Přidat
          </Button>
        </Box>

        <List disablePadding>
          {sessions.length === 0 ? (
            <ListItem>
              <ListItemText secondary="Žádné session. Přidejte první výše." />
            </ListItem>
          ) : (
            sessions.map((session) => (
              <ListItem
                key={session.id}
                secondaryAction={
                  <IconButton
                    edge="end"
                    aria-label="Smazat"
                    onClick={() => handleDelete(session.id)}
                    color="error"
                    size="small"
                  >
                    <DeleteIcon />
                  </IconButton>
                }
                sx={{ alignItems: 'flex-start', flexWrap: 'wrap' }}
              >
                {editingId === session.id ? (
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', width: '100%', flex: 1 }}>
                    <TextField
                      size="small"
                      fullWidth
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit()
                        if (e.key === 'Escape') {
                          setEditingId(null)
                          setEditingName('')
                        }
                      }}
                      autoFocus
                    />
                    <Button size="small" onClick={saveEdit}>
                      Uložit
                    </Button>
                    <Button size="small" onClick={() => { setEditingId(null); setEditingName('') }}>
                      Zrušit
                    </Button>
                  </Box>
                ) : (
                  <ListItemText
                    primary={session.name}
                    secondary={
                      currentSession?.id === session.id ? 'Aktivní' : `${session.trades.length} obchodů`
                    }
                    primaryTypographyProps={{
                      sx: { fontWeight: currentSession?.id === session.id ? 600 : 400 },
                    }}
                    onClick={() => startEdit(session)}
                    sx={{ cursor: 'pointer', flex: 1 }}
                  />
                )}
              </ListItem>
            ))
          )}
        </List>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Zavřít</Button>
      </DialogActions>
    </Dialog>
  )
}
