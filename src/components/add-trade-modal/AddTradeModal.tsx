import { useState, useEffect } from 'react'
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
  Grid,
  FormControlLabel,
  Checkbox,
  Radio,
  RadioGroup,
} from '@mui/material'
import {
  TradeFormData,
  getDefaultTradeFormData,
  tradeToFormData,
  positionFromZoneType,
  HTF_BIAS_OPTIONS,
  ZONE_TF_OPTIONS,
  ZONE_TYPE_OPTIONS,
  ZONE_VARIATION_OPTIONS,
  BOS_OPTIONS,
  ZONE_STRUCTURE_CTF_OPTIONS,
  ORDERFLOW_OPTIONS,
  HL_RANGE_OPTIONS,
  RETRACEMENT_SPEED_OPTIONS,
  ZONE_OVERLAPS_WITH_OPTIONS,
  LIQUIDITY_OPTIONS,
  BE_AFTER_BOS_OPTIONS,
} from '../../types/tradeForm'
import { useSession } from '../../context/SessionContext'
import { Trade } from '../../types'

interface AddTradeModalProps {
  open: boolean
  onClose: () => void
  editTrade?: Trade | null
}

export function AddTradeModal({ open, onClose, editTrade = null }: AddTradeModalProps) {
  const { currentSession, addTrade, updateTrade } = useSession()
  const [formData, setFormData] = useState<TradeFormData>(() => getDefaultTradeFormData())

  const update = (updates: Partial<TradeFormData>) =>
    setFormData((prev) => ({ ...prev, ...updates }))

  useEffect(() => {
    if (open) {
      if (editTrade) {
        setFormData(tradeToFormData(editTrade))
      } else {
        const trades = currentSession?.trades ?? []
        let lastDate: string | undefined
        if (trades.length > 0) {
          const sorted = [...trades].sort(
            (a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime()
          )
          const et = sorted[0].entryTime
          lastDate = (et instanceof Date ? et : new Date(et)).toISOString().slice(0, 10)
        }
        setFormData(getDefaultTradeFormData(lastDate))
      }
    }
  }, [open, currentSession?.trades, editTrade])

  const handleClose = () => {
    setFormData(getDefaultTradeFormData())
    onClose()
  }

  const handleSubmit = () => {
    if (!currentSession) return

    const entryDateStr = formData.entryDate || new Date().toISOString().slice(0, 10)
    const entryTime = new Date(entryDateStr + 'T00:00:00')
    const exitTime = new Date(entryDateStr + 'T23:59:00')

    const position = positionFromZoneType(formData.zoneType)

    const trade: Trade = {
      id: formData.tradeId || `trade-${Date.now()}`,
      sessionId: currentSession.id,
      symbol: formData.ticker,
      entryPrice: 0,
      exitPrice: 0,
      quantity: 1,
      side: position,
      entryTime,
      exitTime,
      pnl: 0,
      pnlPercent: 0,
      details: { ...formData },
    }

    try {
      if (editTrade) {
        updateTrade(currentSession.id, editTrade.id, trade)
      } else {
        addTrade(currentSession.id, trade)
      }
      handleClose()
    } catch (err) {
      console.error('Failed to save trade:', err)
    }
  }

  const num = (v: number | '') => (v === '' ? '' : v)

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>{editTrade ? 'Upravit obchod' : 'Přidat obchod'}</DialogTitle>
      <DialogContent dividers>
        {/* Top area: core numeric inputs, separated by light line */}
        <Box
          sx={{
            pb: 2,
            mb: 2,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Date of entry"
                type="date"
                value={formData.entryDate}
                onChange={(e) => update({ entryDate: e.target.value })}
                size="small"
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl size="small" fullWidth>
                <InputLabel>Ticker</InputLabel>
                <Select
                  value={formData.ticker}
                  label="Ticker"
                  onChange={(e) => update({ ticker: e.target.value })}
                >
                  <MenuItem value="MNQ">MNQ</MenuItem>
                  <MenuItem value="NQ">NQ</MenuItem>
                  <MenuItem value="MES">MES</MenuItem>
                  <MenuItem value="ES">ES</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                label="MAE (R)"
                type="number"
                value={num(formData.maeR)}
                onChange={(e) =>
                  update({ maeR: e.target.value === '' ? '' : Number(e.target.value) })
                }
                size="small"
                fullWidth
                inputProps={{ step: 0.1 }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                label="MFE (R)"
                type="number"
                value={num(formData.mfeR)}
                onChange={(e) =>
                  update({ mfeR: e.target.value === '' ? '' : Number(e.target.value) })
                }
                size="small"
                fullWidth
                inputProps={{ step: 0.1 }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                label="Realized R"
                type="number"
                value={num(formData.realizedR)}
                onChange={(e) =>
                  update({
                    realizedR: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                size="small"
                fullWidth
                inputProps={{ step: 0.1 }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Price achieved before return (R)"
                type="number"
                value={num(formData.whatPricedAchievedBeforeReturningR)}
                onChange={(e) =>
                  update({
                    whatPricedAchievedBeforeReturningR:
                      e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                size="small"
                fullWidth
                inputProps={{ step: 0.1 }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                label="Zone age (bars)"
                type="number"
                value={num(formData.howOldZoneIsInBars)}
                onChange={(e) =>
                  update({
                    howOldZoneIsInBars:
                      e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                size="small"
                fullWidth
                inputProps={{ min: 0 }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                label="Zones nearby"
                type="number"
                value={num(formData.howManyZonesNearby)}
                onChange={(e) =>
                  update({
                    howManyZonesNearby:
                      e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                size="small"
                fullWidth
                inputProps={{ min: 0 }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                label="Max possible return (R)"
                type="number"
                value={num(formData.maxPossibleReturnR)}
                onChange={(e) =>
                  update({
                    maxPossibleReturnR:
                      e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                size="small"
                fullWidth
                inputProps={{ step: 0.1 }}
              />
            </Grid>
          </Grid>
        </Box>

        {/* Two columns: left = checkboxes, right = selects */}
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Checkboxy & radio
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.priceWellPricedMostRecSwing}
                    onChange={(_, c) =>
                      update({ priceWellPricedMostRecSwing: c })
                    }
                    size="small"
                  />
                }
                label="Price is well priced – most rec. swing"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.trapZone}
                    onChange={(_, c) => update({ trapZone: c })}
                    size="small"
                  />
                }
                label="Trap zone?"
              />
              <Box sx={{ mt: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Zone type
                </Typography>
                <RadioGroup
                  row
                  value={formData.zoneType}
                  onChange={(e) =>
                    update({ zoneType: e.target.value as TradeFormData['zoneType'] })
                  }
                >
                  {ZONE_TYPE_OPTIONS.map((o) => (
                    <FormControlLabel
                      key={o}
                      value={o}
                      control={<Radio size="small" />}
                      label={o}
                    />
                  ))}
                </RadioGroup>
              </Box>
              <Box sx={{ mt: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  BOS (swing / fractal)
                </Typography>
                <RadioGroup
                  row
                  value={formData.bos}
                  onChange={(e) =>
                    update({ bos: e.target.value as TradeFormData['bos'] })
                  }
                >
                  {BOS_OPTIONS.map((o) => (
                    <FormControlLabel
                      key={o}
                      value={o}
                      control={<Radio size="small" />}
                      label={o}
                    />
                  ))}
                </RadioGroup>
              </Box>
              <Box sx={{ mt: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  BE after first BOS/CHOCH – result?
                </Typography>
                <RadioGroup
                  row
                  value={formData.beAfterFirstBOSCHOCH}
                  onChange={(e) =>
                    update({
                      beAfterFirstBOSCHOCH: e.target
                        .value as TradeFormData['beAfterFirstBOSCHOCH'],
                    })
                  }
                >
                  {BE_AFTER_BOS_OPTIONS.map((o) => (
                    <FormControlLabel
                      key={o}
                      value={o}
                      control={<Radio size="small" />}
                      label={o}
                    />
                  ))}
                </RadioGroup>
              </Box>
            </Box>
          </Grid>
          <Grid item xs={12} md={6}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Selecty
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <FormControl size="small" fullWidth>
                <InputLabel>HTF Bias</InputLabel>
                <Select
                  value={formData.htfBias}
                  label="HTF Bias"
                  onChange={(e) =>
                    update({ htfBias: e.target.value as TradeFormData['htfBias'] })
                  }
                >
                  {HTF_BIAS_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>TF of the zone</InputLabel>
                <Select
                  value={formData.zoneTf}
                  label="TF of the zone"
                  onChange={(e) =>
                    update({ zoneTf: e.target.value as TradeFormData['zoneTf'] })
                  }
                >
                  {ZONE_TF_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Zone variation</InputLabel>
                <Select
                  value={formData.zoneVariation}
                  label="Zone variation"
                  onChange={(e) =>
                    update({
                      zoneVariation: e.target.value as TradeFormData['zoneVariation'],
                    })
                  }
                >
                  {ZONE_VARIATION_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Zone structure – curr TF</InputLabel>
                <Select
                  value={formData.zoneStructureCurrTf}
                  label="Zone structure – curr TF"
                  onChange={(e) =>
                    update({
                      zoneStructureCurrTf:
                        e.target.value as TradeFormData['zoneStructureCurrTf'],
                    })
                  }
                >
                  {ZONE_STRUCTURE_CTF_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Orderflow before entry</InputLabel>
                <Select
                  value={formData.orderflowBeforeEntry}
                  label="Orderflow before entry"
                  onChange={(e) =>
                    update({
                      orderflowBeforeEntry:
                        e.target.value as TradeFormData['orderflowBeforeEntry'],
                    })
                  }
                >
                  {ORDERFLOW_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Where zone in swing range</InputLabel>
                <Select
                  value={formData.whereZoneInSwingRange}
                  label="Where zone in swing range"
                  onChange={(e) =>
                    update({
                      whereZoneInSwingRange:
                        e.target.value as TradeFormData['whereZoneInSwingRange'],
                    })
                  }
                >
                  {HL_RANGE_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Where zone in trend range</InputLabel>
                <Select
                  value={formData.whereZoneInTrendRange}
                  label="Where zone in trend range"
                  onChange={(e) =>
                    update({
                      whereZoneInTrendRange:
                        e.target.value as TradeFormData['whereZoneInTrendRange'],
                    })
                  }
                >
                  {HL_RANGE_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Retracement speed</InputLabel>
                <Select
                  value={formData.retracementSpeed}
                  label="Retracement speed"
                  onChange={(e) =>
                    update({
                      retracementSpeed:
                        e.target.value as TradeFormData['retracementSpeed'],
                    })
                  }
                >
                  {RETRACEMENT_SPEED_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Zone overlaps with</InputLabel>
                <Select
                  value={formData.zoneOverlapsWith}
                  label="Zone overlaps with"
                  onChange={(e) =>
                    update({
                      zoneOverlapsWith:
                        e.target.value as TradeFormData['zoneOverlapsWith'],
                    })
                  }
                >
                  {ZONE_OVERLAPS_WITH_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Is there liquidity?</InputLabel>
                <Select
                  value={formData.isThereLiquidity}
                  label="Is there liquidity?"
                  onChange={(e) =>
                    update({
                      isThereLiquidity:
                        e.target.value as TradeFormData['isThereLiquidity'],
                    })
                  }
                >
                  {LIQUIDITY_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth>
                <InputLabel>Zone overlaps with HTF zone</InputLabel>
                <Select
                  multiple
                  value={formData.zoneOverlapsWithHtfZone}
                  label="Zone overlaps with HTF zone"
                  onChange={(e) =>
                    update({
                      zoneOverlapsWithHtfZone:
                        typeof e.target.value === 'string'
                          ? [e.target.value as TradeFormData['zoneTf']]
                          : (e.target.value as TradeFormData['zoneTf'][]),
                    })
                  }
                  renderValue={(v) => (Array.isArray(v) ? v.join(', ') : v)}
                >
                  {ZONE_TF_OPTIONS.map((o) => (
                    <MenuItem key={o} value={o}>{o}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose}>Zrušit</Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={!currentSession}
        >
          {editTrade ? 'Uložit změny' : 'Přidat obchod'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
