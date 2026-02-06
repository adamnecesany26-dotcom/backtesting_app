import { useState, useMemo, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  IconButton,
  Rating,
  Grid,
  Paper,
} from '@mui/material'
import { Add as AddIcon, Delete as DeleteIcon, CloudUpload as UploadIcon } from '@mui/icons-material'
import {
  TradeFormData,
  getDefaultTradeFormData,
  createEmptyRedFolderNewsRow,
  createEmptyEarningsRow,
  createEmptyTakeProfitRow,
  computeDuration,
  getDayOfWeek,
  computeRiskUsd,
  computeRiskPercent,
  computeSurprisePercent,
  computePlFromTakeProfits,
  MARKET_SENTIMENT_OPTIONS,
  MMM_OPTIONS,
  CANDLE_OPTIONS,
  TREND_OPTIONS,
  HTF_SMT_OPTIONS,
  RedFolderNewsRow,
  EarningsRow,
  TakeProfitRow,
} from '../../types/tradeForm'
import { useSession } from '../../context/SessionContext'
import { Trade } from '../../types'
import { useStoredOptions, STORED_OPTION_KEYS } from '../../utils/storedOptions'
import { AddableSelect } from './AddableSelect'


interface AddTradeModalProps {
  open: boolean
  onClose: () => void
}

function SectionTitle({ title }: { title: string }) {
  return (
    <Typography variant="subtitle1" sx={{ fontWeight: 600, mt: 3, mb: 1.5 }}>
      {title}
    </Typography>
  )
}

export function AddTradeModal({ open, onClose }: AddTradeModalProps) {
  const { currentSession, addTrade, initialCapital } = useSession()
  const [formData, setFormData] = useState<TradeFormData>(() =>
    getDefaultTradeFormData()
  )

  useEffect(() => {
    if (open) setFormData(getDefaultTradeFormData())
  }, [open])

  const dayOfWeek = useMemo(
    () => (formData.date ? getDayOfWeek(formData.date) : ''),
    [formData.date]
  )
  const duration = useMemo(
    () => computeDuration(formData.entryTime, formData.exitTime),
    [formData.entryTime, formData.exitTime]
  )
  const riskUsd = useMemo(() => {
    const sl = Number(formData.stopLossPoints)
    if (!sl || !formData.totalContracts) return 0
    return computeRiskUsd(sl, formData.totalContracts, formData.valuePerPoint)
  }, [formData.stopLossPoints, formData.totalContracts, formData.valuePerPoint])
  const riskPercent = useMemo(() => computeRiskPercent(riskUsd), [riskUsd])
  const pl = useMemo(
    () => computePlFromTakeProfits(formData.takeProfits, formData.valuePerPoint),
    [formData.takeProfits, formData.valuePerPoint]
  )

  const handleClose = () => {
    setFormData(getDefaultTradeFormData())
    onClose()
  }

  const update = (updates: Partial<TradeFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }))
  }

  const updateRedFolderNews = (rows: RedFolderNewsRow[]) =>
    update({ redFolderNews: rows })
  const updateEarnings = (rows: EarningsRow[]) => update({ earnings: rows })
  const updateTakeProfits = (rows: TakeProfitRow[]) =>
    update({ takeProfits: rows })

  const addRedFolderNewsRow = () => {
    const firstType = newsTypes[0] ?? 'CPI'
    updateRedFolderNews([
      ...formData.redFolderNews,
      createEmptyRedFolderNewsRow(firstType),
    ])
  }
  const removeRedFolderNewsRow = (id: string) => {
    updateRedFolderNews(formData.redFolderNews.filter((r) => r.id !== id))
  }
  const updateRedFolderNewsRow = (id: string, row: Partial<RedFolderNewsRow>) => {
    updateRedFolderNews(
      formData.redFolderNews.map((r) => (r.id === id ? { ...r, ...row } : r))
    )
  }

  const addEarningsRow = () => {
    updateEarnings([...formData.earnings, createEmptyEarningsRow()])
  }
  const removeEarningsRow = (id: string) => {
    updateEarnings(formData.earnings.filter((r) => r.id !== id))
  }
  const updateEarningsRow = (id: string, row: Partial<EarningsRow>) => {
    updateEarnings(
      formData.earnings.map((r) => (r.id === id ? { ...r, ...row } : r))
    )
  }

  const addTakeProfitRow = () => {
    const nextIndex = formData.takeProfits.length + 1
    updateTakeProfits([...formData.takeProfits, createEmptyTakeProfitRow(nextIndex)])
  }
  const removeTakeProfitRow = (id: string) => {
    const next = formData.takeProfits.filter((r) => r.id !== id)
    updateTakeProfits(
      next.map((r, i) => ({ ...r, index: i + 1 }))
    )
  }
  const updateTakeProfitRow = (id: string, row: Partial<TakeProfitRow>) => {
    updateTakeProfits(
      formData.takeProfits.map((r) => (r.id === id ? { ...r, ...row } : r))
    )
  }

  const handleSubmit = () => {
    if (!currentSession) return
    const trade: Trade = {
      id: `trade-${Date.now()}`,
      sessionId: currentSession.id,
      symbol: formData.ticker,
      entryPrice: formData.entryPrice || 0,
      exitPrice: formData.exitPrice || 0,
      quantity: formData.totalContracts,
      side: formData.position,
      entryTime: new Date(`${formData.date}T${formData.entryTime}`),
      exitTime: new Date(`${formData.date}T${formData.exitTime}`),
      pnl: pl,
      pnlPercent: initialCapital ? (pl / initialCapital) * 100 : 0,
      notes: formData.notes,
      details: { ...formData },
    }
    addTrade(currentSession.id, trade)
    handleClose()
  }

  const [newsTypes, addNewsType] = useStoredOptions(STORED_OPTION_KEYS.newsTypes)
  const [addNewsTypeOpen, setAddNewsTypeOpen] = useState(false)
  const [newNewsTypeValue, setNewNewsTypeValue] = useState('')

  const handleAddNewsType = () => {
    const v = newNewsTypeValue.trim()
    if (v) {
      addNewsType(v)
      setNewNewsTypeValue('')
      setAddNewsTypeOpen(false)
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
      <DialogTitle>Add trade</DialogTitle>
      <DialogContent dividers>
        {/* 1. Basic info */}
        <SectionTitle title="1. Basic info" />
        <Grid container spacing={2}>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Date"
              type="date"
              value={formData.date}
              onChange={(e) => update({ date: e.target.value })}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Day of week"
              value={dayOfWeek}
              size="small"
              fullWidth
              disabled
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <FormControl size="small" fullWidth>
              <InputLabel>Position</InputLabel>
              <Select
                value={formData.position}
                label="Position"
                onChange={(e) =>
                  update({ position: e.target.value as TradeFormData['position'] })
                }
              >
                <MenuItem value="long">Long</MenuItem>
                <MenuItem value="short">Short</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Entry time"
              type="time"
              value={formData.entryTime}
              onChange={(e) => update({ entryTime: e.target.value })}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Exit time"
              type="time"
              value={formData.exitTime}
              onChange={(e) => update({ exitTime: e.target.value })}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Duration"
              value={duration}
              size="small"
              fullWidth
              disabled
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Ticker"
              value={formData.ticker}
              onChange={(e) => update({ ticker: e.target.value })}
              size="small"
              fullWidth
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Entry price"
              type="number"
              value={formData.entryPrice || ''}
              onChange={(e) =>
                update({ entryPrice: e.target.value === '' ? 0 : Number(e.target.value) })
              }
              size="small"
              fullWidth
              inputProps={{ min: 0, step: 0.25 }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Exit price"
              type="number"
              value={formData.exitPrice || ''}
              onChange={(e) =>
                update({ exitPrice: e.target.value === '' ? 0 : Number(e.target.value) })
              }
              size="small"
              fullWidth
              inputProps={{ min: 0, step: 0.25 }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Value per point (USD)"
              type="number"
              value={formData.valuePerPoint}
              onChange={(e) =>
                update({ valuePerPoint: Number(e.target.value) || 0 })
              }
              size="small"
              fullWidth
              inputProps={{ min: 0 }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Total contracts"
              type="number"
              value={formData.totalContracts}
              onChange={(e) =>
                update({ totalContracts: Number(e.target.value) || 0 })
              }
              size="small"
              fullWidth
              inputProps={{ min: 1 }}
            />
          </Grid>
        </Grid>

        {/* 2. Fundamentals */}
        <SectionTitle title="2. Fundamentals" />
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Red folder news
        </Typography>
        <Table size="small" sx={{ mb: 2 }}>
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>Forecast</TableCell>
              <TableCell>Actual</TableCell>
              <TableCell>Previous</TableCell>
              <TableCell>Bullish/Bearish</TableCell>
              <TableCell width={50} />
            </TableRow>
          </TableHead>
          <TableBody>
            {formData.redFolderNews.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Select
                    size="small"
                    value={row.type}
                    onChange={(e) =>
                      updateRedFolderNewsRow(row.id, {
                        type: e.target.value,
                      })
                    }
                    sx={{ minWidth: 120 }}
                  >
                    {newsTypes.map((t) => (
                      <MenuItem key={t} value={t}>
                        {t}
                      </MenuItem>
                    ))}
                    <MenuItem
                      onClick={() => setAddNewsTypeOpen(true)}
                      sx={{ borderTop: 1, borderColor: 'divider' }}
                    >
                      <AddIcon sx={{ mr: 0.5, fontSize: 18 }} />
                      Add news type
                    </MenuItem>
                  </Select>
                </TableCell>
                <TableCell>
                  <TextField
                    type="number"
                    size="small"
                    value={row.forecast}
                    onChange={(e) =>
                      updateRedFolderNewsRow(row.id, {
                        forecast: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    sx={{ width: 90 }}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    type="number"
                    size="small"
                    value={row.actual}
                    onChange={(e) =>
                      updateRedFolderNewsRow(row.id, {
                        actual: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    sx={{ width: 90 }}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    type="number"
                    size="small"
                    value={row.previous}
                    onChange={(e) =>
                      updateRedFolderNewsRow(row.id, {
                        previous: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    sx={{ width: 90 }}
                  />
                </TableCell>
                <TableCell>{row.bullishBearish ?? '—'}</TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => removeRedFolderNewsRow(row.id)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Button size="small" startIcon={<AddIcon />} onClick={addRedFolderNewsRow}>
          Add news row
        </Button>

        <Dialog open={addNewsTypeOpen} onClose={() => setAddNewsTypeOpen(false)}>
          <DialogTitle>Add news type</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              fullWidth
              label="New news type"
              value={newNewsTypeValue}
              onChange={(e) => setNewNewsTypeValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddNewsType()}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddNewsTypeOpen(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={handleAddNewsType}
              disabled={!newNewsTypeValue.trim()}
            >
              Add
            </Button>
          </DialogActions>
        </Dialog>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 2, mb: 1 }}>
          Earnings
        </Typography>
        <Table size="small" sx={{ mb: 2 }}>
          <TableHead>
            <TableRow>
              <TableCell>Ticker</TableCell>
              <TableCell>Forecast</TableCell>
              <TableCell>Actual</TableCell>
              <TableCell>Surprise %</TableCell>
              <TableCell width={50} />
            </TableRow>
          </TableHead>
          <TableBody>
            {formData.earnings.map((row) => {
              const forecast = Number(row.forecast)
              const actual = Number(row.actual)
              const surprise =
                forecast !== 0 && !Number.isNaN(actual)
                  ? computeSurprisePercent(forecast, actual)
                  : null
              return (
                <TableRow key={row.id}>
                  <TableCell>
                    <TextField
                      size="small"
                      value={row.ticker}
                      onChange={(e) =>
                        updateEarningsRow(row.id, { ticker: e.target.value })
                      }
                      sx={{ width: 100 }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      size="small"
                      value={row.forecast}
                      onChange={(e) =>
                        updateEarningsRow(row.id, {
                          forecast:
                            e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      sx={{ width: 90 }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      size="small"
                      value={row.actual}
                      onChange={(e) =>
                        updateEarningsRow(row.id, {
                          actual:
                            e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      sx={{ width: 90 }}
                    />
                  </TableCell>
                  <TableCell>{surprise != null ? `${surprise.toFixed(2)}%` : '—'}</TableCell>
                  <TableCell>
                    <IconButton size="small" onClick={() => removeEarningsRow(row.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <Button size="small" startIcon={<AddIcon />} onClick={addEarningsRow}>
          Add earnings row
        </Button>

        {/* 3. Technicals */}
        <SectionTitle title="3. Technicals" />
        <Grid container spacing={2}>
          <Grid item xs={6} sm={4} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>Market sentiment</InputLabel>
              <Select
                value={formData.marketSentiment}
                label="Market sentiment"
                onChange={(e) => update({ marketSentiment: e.target.value })}
              >
                {MARKET_SENTIMENT_OPTIONS.map((o) => (
                  <MenuItem key={o} value={o}>
                    {o}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={4} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>MMM</InputLabel>
              <Select
                value={formData.mmm}
                label="MMM"
                onChange={(e) => update({ mmm: e.target.value })}
              >
                {MMM_OPTIONS.map((o) => (
                  <MenuItem key={o} value={o}>
                    {o}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={4} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>1W candle</InputLabel>
              <Select
                value={formData.candle1W}
                label="1W candle"
                onChange={(e) => update({ candle1W: e.target.value })}
              >
                {CANDLE_OPTIONS.map((o) => (
                  <MenuItem key={o} value={o}>
                    {o}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={4} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>1D trend</InputLabel>
              <Select
                value={formData.trend1D}
                label="1D trend"
                onChange={(e) => update({ trend1D: e.target.value })}
              >
                {TREND_OPTIONS.map((o) => (
                  <MenuItem key={o} value={o}>
                    {o}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={4} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>4h trend</InputLabel>
              <Select
                value={formData.trend4h}
                label="4h trend"
                onChange={(e) => update({ trend4h: e.target.value })}
              >
                {TREND_OPTIONS.map((o) => (
                  <MenuItem key={o} value={o}>
                    {o}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={4} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>1h trend</InputLabel>
              <Select
                value={formData.trend1h}
                label="1h trend"
                onChange={(e) => update({ trend1h: e.target.value })}
              >
                {TREND_OPTIONS.map((o) => (
                  <MenuItem key={o} value={o}>
                    {o}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={4} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>15m trend</InputLabel>
              <Select
                value={formData.trend15m}
                label="15m trend"
                onChange={(e) => update({ trend15m: e.target.value })}
              >
                {TREND_OPTIONS.map((o) => (
                  <MenuItem key={o} value={o}>
                    {o}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} sm={4} md={3}>
            <FormControl size="small" fullWidth>
              <InputLabel>HTF SMT</InputLabel>
              <Select
                value={formData.htfSmt}
                label="HTF SMT"
                onChange={(e) => update({ htfSmt: e.target.value })}
              >
                {HTF_SMT_OPTIONS.map((o) => (
                  <MenuItem key={o} value={o}>
                    {o}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        {/* 4. Strategy */}
        <SectionTitle title="4. Strategy" />
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <AddableSelect
              optionsKey="setupStrategy"
              value={formData.setupStrategy}
              onChange={(v) => update({ setupStrategy: v })}
              label="Set up strategy"
              fullWidth
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <AddableSelect
              optionsKey="setupConfirmation"
              value={formData.setupConfirmation}
              onChange={(v) => update({ setupConfirmation: v })}
              label="Set up confirmation"
              fullWidth
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <AddableSelect
              optionsKey="entryStrategy"
              value={formData.entryStrategy}
              onChange={(v) => update({ entryStrategy: v })}
              label="Entry strategy"
              fullWidth
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <AddableSelect
              optionsKey="extraConfluences"
              value={formData.extraConfluences}
              onChange={(v) => update({ extraConfluences: v })}
              label="Extra confluences"
              fullWidth
            />
          </Grid>
        </Grid>

        {/* 5. SL/TP */}
        <SectionTitle title="5. SL/TP" />
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Stop loss in points"
              type="number"
              value={formData.stopLossPoints}
              onChange={(e) =>
                update({
                  stopLossPoints: e.target.value === '' ? '' : Number(e.target.value),
                })
              }
              size="small"
              fullWidth
              inputProps={{ min: 0 }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Stop loss final (points)"
              type="number"
              value={formData.stopLossFinalPoints}
              onChange={(e) =>
                update({
                  stopLossFinalPoints:
                    e.target.value === '' ? '' : Number(e.target.value),
                })
              }
              size="small"
              fullWidth
              inputProps={{ min: 0 }}
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Risk in USD"
              value={riskUsd.toFixed(2)}
              size="small"
              fullWidth
              disabled
            />
          </Grid>
          <Grid item xs={6} sm={4} md={2}>
            <TextField
              label="Risk in % account"
              value={`${riskPercent.toFixed(2)}%`}
              size="small"
              fullWidth
              disabled
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <AddableSelect
              optionsKey="slStrategy"
              value={formData.slStrategy}
              onChange={(v) => update({ slStrategy: v })}
              label="SL Strategy"
              fullWidth
            />
          </Grid>
        </Grid>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Take profits
        </Typography>
        <Table size="small" sx={{ mb: 2 }}>
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>Target</TableCell>
              <TableCell>Contracts</TableCell>
              <TableCell>Target in points</TableCell>
              <TableCell>Realized points</TableCell>
              <TableCell width={50} />
            </TableRow>
          </TableHead>
          <TableBody>
            {formData.takeProfits.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.index}</TableCell>
                <TableCell>
                  <AddableSelect
                    optionsKey="takeProfitTargets"
                    value={row.targetOption}
                    onChange={(v) => updateTakeProfitRow(row.id, { targetOption: v })}
                    label="Target"
                    size="small"
                    sx={{ minWidth: 140 }}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    type="number"
                    size="small"
                    value={row.contracts}
                    onChange={(e) =>
                      updateTakeProfitRow(row.id, {
                        contracts: Number(e.target.value) || 0,
                      })
                    }
                    sx={{ width: 80 }}
                    inputProps={{ min: 1 }}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    type="number"
                    size="small"
                    value={row.targetInPoints}
                    onChange={(e) =>
                      updateTakeProfitRow(row.id, {
                        targetInPoints:
                          e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    sx={{ width: 120 }}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    type="number"
                    size="small"
                    value={row.realizedPoints}
                    onChange={(e) =>
                      updateTakeProfitRow(row.id, {
                        realizedPoints:
                          e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    sx={{ width: 120 }}
                  />
                </TableCell>
                <TableCell>
                  {formData.takeProfits.length > 1 && (
                    <IconButton
                      size="small"
                      onClick={() => removeTakeProfitRow(row.id)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Button size="small" startIcon={<AddIcon />} onClick={addTakeProfitRow}>
          Add take profit
        </Button>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          P/L from take profits: {pl.toFixed(2)} USD
        </Typography>

        {/* 6. Additional */}
        <SectionTitle title="6. Additional" />
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Notes"
            multiline
            rows={3}
            value={formData.notes}
            onChange={(e) => update({ notes: e.target.value })}
            size="small"
            fullWidth
          />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2">Rating</Typography>
            <Rating
              value={formData.rating}
              onChange={(_, v) => update({ rating: v ?? 0 })}
              size="small"
            />
          </Box>
          <Box sx={{ maxWidth: 320 }}>
            <AddableSelect
              optionsKey="feelings"
              value={formData.feelings}
              onChange={(v) => update({ feelings: v })}
              label="Feelings"
              fullWidth
            />
          </Box>
          <TextField
            label="Max equity (during trade)"
            type="number"
            value={formData.maxEquity ?? ''}
            onChange={(e) =>
              update({
                maxEquity: e.target.value === '' ? undefined : Number(e.target.value),
              })
            }
            size="small"
            fullWidth
            sx={{ maxWidth: 200 }}
            inputProps={{ min: 0, step: 100 }}
            helperText="Peak account equity during this trade (for Prop Firm trailing stop)"
          />
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Screenshots
            </Typography>
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 1.5,
                border: '2px dashed',
                borderColor: 'divider',
                bgcolor: 'action.hover',
                textAlign: 'center',
                transition: 'border-color 0.2s, bgcolor 0.2s',
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: 'action.selected',
                },
              }}
            >
              <input
                accept="image/*"
                type="file"
                multiple
                id="screenshots-upload"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const files = e.target.files
                  if (!files?.length) return
                  const reader = (file: File) =>
                    new Promise<string>((res) => {
                      const r = new FileReader()
                      r.onload = () => res(r.result as string)
                      r.readAsDataURL(file)
                    })
                  Promise.all(Array.from(files).map(reader)).then((urls) => {
                    update({ screenshots: [...formData.screenshots, ...urls] })
                  })
                  e.target.value = ''
                }}
              />
              <label htmlFor="screenshots-upload" style={{ cursor: 'pointer' }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                  <UploadIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
                  <Typography variant="body2" color="text.secondary">
                    Click or drag images here
                  </Typography>
                  <Typography variant="caption" color="text.disabled">
                    {formData.screenshots.length} image(s) added
                  </Typography>
                </Box>
              </label>
            </Paper>
            {formData.screenshots.length > 0 && (
              <Grid container spacing={1} sx={{ mt: 1.5 }}>
                {formData.screenshots.map((url, i) => (
                  <Grid item key={i} xs={6} sm={4} md={3}>
                    <Paper
                      variant="outlined"
                      sx={{
                        position: 'relative',
                        borderRadius: 1.5,
                        overflow: 'hidden',
                        aspectRatio: '1',
                      }}
                    >
                      <Box
                        component="img"
                        src={url}
                        alt={`Screenshot ${i + 1}`}
                        sx={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                      <IconButton
                        size="small"
                        onClick={() =>
                          update({
                            screenshots: formData.screenshots.filter((_, idx) => idx !== i),
                          })
                        }
                        sx={{
                          position: 'absolute',
                          top: 4,
                          right: 4,
                          bgcolor: 'background.paper',
                          boxShadow: 1,
                          '&:hover': { bgcolor: 'error.light', color: 'error.contrastText' },
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={!currentSession}>
          Add trade
        </Button>
      </DialogActions>
    </Dialog>
  )
}
