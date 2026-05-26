# Struktura formuláře obchodu (Add Trade Modal)

Formulář má **horní lištu** (tabs + 2 selecty) a **4 sekce**: 1) Trade, 2) Zone, 4) Entry, 6) Extra. Aktivní je pouze záložka **Swing trade** (Day trade je disabled).

---

## Horní lišta (top bar)

| Pole           | Typ     | Popis                    | Options / výchozí |
|----------------|--------|---------------------------|-------------------|
| **Tabs**       | Tabs   | Day trade / Swing trade   | `day` (disabled), `swing` (aktivní) |
| **Ticker**     | Select | Instrument                | Z `getStoredOptions('tickers', ['MNQ', 'NQ', 'MES', 'ES'])` – výchozí **MNQ** |
| **Value per tick** | Select | USD za tick            | `[0.5, 1, 1.25, 2]` – výchozí **0.5 USD** |

---

## 1) Trade

| Pole           | Typ        | Label / popis              | Options / typ hodnoty | Výchozí |
|----------------|------------|----------------------------|------------------------|---------|
| date           | TextField  | Date                       | `type="date"` (YYYY-MM-DD) | dnešek / poslední obchod |
| endDate        | TextField  | End date                   | `type="date"`         | ''      |
| entryPrice     | TextField  | Entry price                | `type="number"`, step 0.25 | ''      |
| exitPrice      | TextField  | Exit price                 | `type="number"`, step 0.25 | ''      |
| exitSameAsTP   | Checkbox   | Same as TP                 | boolean               | false   |
| exitSameAsSL   | Checkbox   | Same as SL                 | boolean               | false   |
| maePrice       | TextField  | MAE                        | `type="number"`, step 0.25 | ''      |
| mfePrice       | TextField  | MFE                        | `type="number"`, step 0.25 | ''      |
| position       | Select     | Position                   | `['long', 'short']` (ze stored options) | 'long'  |
| htfBias        | Select     | HTF Bias                   | `getStoredOptions('htfBias', ['Up', 'Down', 'Range'])` | ''      |

**Poznámky:**
- Zaškrtnutí „Same as TP“ / „Same as SL“ přepíše **TP price** resp. **SL price** hodnotou z Exit price.
- `dayOfWeek` se počítá z `date` (ne samostatný input).

---

## 2) Zone

Rozdělení: **vlevo checkboxes**, **vpravo selecty + Initial RRR**.

### Checkboxes (ano/ne → `'yes' | 'no'`)

| Klíč v datech        | Label |
|----------------------|--------|
| clearBos             | Clear BOS? |
| zoneIsFresh          | Zone is fresh? |
| zoneAlignedWithHTF   | Zone is aligned with HTF |
| priceWellPriced      | Price is well priced? |
| availableLiquidity   | Available liquidity? |
| zoneStackedMoreTF    | Zone is stacked in more TF's? |
| anotherZoneBelowAbove| Another zone below/above? |
| trapZone             | Was this trap zone? |
| zoneWorkedHitSL      | Zone worked but we hit SL anyway? |

Výchozí u všech: **'no'**.

### Selects a number

| Pole               | Typ     | Label                      | Options |
|--------------------|--------|----------------------------|---------|
| baseLengthHTF      | Select | Base length H'sTF         | `['1-3', '4-6', '7-9', '10+']` |
| baseStructure      | Select | Base structure             | `['Quick reverse', 'Liq. sweep', 'Range breakout', 'Large consolidation BO', 'Double Top/B', 'Head and Shoulders', 'Not clear']` |
| impulseFromZone    | Select | Impulse from zone         | `['Strong + imbalances', 'Strong', 'Moderate', 'Weak']` |
| retracement        | Select | Retracement               | `['Very quick', 'Moderate', 'Slow']` |
| zoneOverlappingWith| Select | Zone is overlapping with  | `['Previous flip zone', 'Another zone', 'Previous S/R']` |
| initialRRR         | TextField | Initial RRR             | `type="number"`, step 0.1 |

Výchozí u selectů: **''**, u initialRRR: **''**.

---

## 4) Entry

| Pole                     | Typ     | Label                         | Options / typ | Výchozí |
|--------------------------|--------|--------------------------------|---------------|---------|
| pricedDipped             | Select | Priced dipped                  | `['Just tapped', 'Middle', 'Outer', 'Below/above zone', 'Closed below']` | '' |
| slPrice                  | TextField | SL price                    | `type="number"`, step 0.25 | '' |
| tpPrice                  | TextField | TP price                    | `type="number"`, step 0.25 | '' |
| beMoved                  | Select | BE moved?                     | `['yes', 'no']` | 'no' |
| beMovedWhen              | Select | When? (zobrazí se jen pokud BE moved = yes) | `getStoredOptions('beMovedWhen', ['after first BOS', 'after 1R', 'other'])` | '' |
| tpTarget                 | Select | TP target                     | `['Opposing zone', 'HVN', 'POC', 'H/L']` | '' |
| priceReachedBetterTarget | Checkbox | Price reached better target? | ano/ne → 'yes'/'no' | 'no' |
| betterTargetWhat         | Select | What target? (zobrazí se jen pokud price reached better = yes) | `['Opposing zone', 'HVN', 'H/L']` | '' |
| betterTargetMaxR         | TextField | Max R (vedle What target?)  | `type="number"`, step 0.1 | '' |

---

## 6) Extra

| Pole    | Typ    | Label  | Popis |
|---------|--------|--------|--------|
| gallery | Upload + náhledy | Gallery | Více obrázků (file input `accept="image/*"` multiple). Ukládají se jako base64 stringy v poli `gallery: string[]`. |

---

## Typy v `TradeFormData` (TypeScript)

- **string:** date, endDate, dayOfWeek, ticker, htfBias, baseLengthHTF, baseStructure, impulseFromZone, retracement, zoneOverlappingWith, pricedDipped, beMovedWhen, tpTarget, betterTargetWhat
- **number | '':** entryPrice, exitPrice, maePrice, mfePrice, slPrice, tpPrice, initialRRR, betterTargetMaxR, rMultiple
- **boolean:** exitSameAsTP, exitSameAsSL
- **Position:** 'long' | 'short'
- **valuePerTick:** number (0.5, 1, 1.25, 2)
- **'yes' | 'no':** clearBos, zoneIsFresh, zoneAlignedWithHTF, priceWellPriced, availableLiquidity, zoneStackedMoreTF, anotherZoneBelowAbove, trapZone, zoneWorkedHitSL, beMoved, priceReachedBetterTarget
- **gallery:** string[]
- **contracts:** number (výchozí 1)
- **tradeId:** string (UUID)
- **tradeType:** 'day' | 'swing'

---

## Soubory

- **Typ a výchozí hodnoty:** `src/types/tradeForm.ts` – `TradeFormData`, `defaultTradeFormData`, `getDefaultTradeFormData()`
- **UI formuláře:** `src/components/add-trade-modal/AddTradeModal.tsx`
- **Options (Ticker, HTF Bias, BE moved When, …):** načítají se přes `getStoredOptions(key, defaultArray)` z `src/utils/storedOptions.ts`; spravují se v **Manage options** na dashboardu.
