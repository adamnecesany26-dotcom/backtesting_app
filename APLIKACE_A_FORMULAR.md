# Aplikace – fungování a struktura formuláře

## 1. Stručné fungování aplikace

- **Účel:** Backtestingová / tradingová aplikace pro evidenci obchodů (day / swing), analýzu výkonnosti a journal.
- **Navigace:** Hlavní obsah se přepíná mezi **Dashboard**, **Journal** a **Analytics**. Vlevo je boční menu (např. Testing). Nahoře je **Toolbar**: výběr backtesting session, tlačítko Add session a **Add trade** (otevře formulář na přidání/úpravu obchodu).
- **Session:** Data jsou vázaná na „Backtesting Session“. Ukládají se do localStorage (sessions, trades, initial capital).
- **Obchody:** Každý obchod má entry/exit čas a cenu, symbol (ticker), stranu (long/short), množství (contracts), P/L a **details** – strukturovaná data z formuláře (TradeFormData).
- **Dashboard:** Zobrazuje grafy (equity curve, R-distribuce, expectancy podle podmínek), trading log a možnosti (manage options). Používá `getRealizedRFromDetails` a pole z details pro R/PnL.
- **Journal:** Zobrazuje obchody jako galerii karet (day / swing záložky). Levý panel je prázdný. Klik na kartu otevře drawer s detailem obchodu (včetně grafu a všech polí z details).
- **Analytics:** Sekce Fundamentals (makro data atd.).
- **Formulář na obchod:** Jediné místo pro přidání/úpravu obchodu. Horní lišta (Tabs day/swing, Ticker, Value per tick) + tři sekce: **1) Trade**, **2) Zone**, **3) Entry**. Při uložení se z formuláře spočítá P/L a R-multiple a celý objekt details se uloží do `trade.details`.

---

## 2. Struktura formuláře na obchod (velmi detailně)

### Horní lišta (mimo sekce)

| Pole | Typ | Popis | Možnosti / hodnoty |
|------|-----|-------|---------------------|
| **Trade type (Tabs)** | `'day' \| 'swing'` | Typ obchodu | Tab „Day trade“ (disabled), Tab „Swing trade“. Ukládá se do `tradeType`. |
| **Ticker** | `string` | Symbol | Select s možností přidat vlastní (stored options). Výchozí možnosti: `MNQ`, `NQ`, `MES`, `ES`. |
| **Value per tick** | `number` | Hodnota za tick v USD | Select: `0.5`, `1`, `1.25`, `2` USD. |

---

### Sekce 1) Trade

| Pole | Typ v datech | UI typ | Popis | Možnosti / validace |
|------|----------------|--------|-------|----------------------|
| **Entry date** | `string` (YYYY-MM-DD) | TextField, type="date" | Datum vstupu | Libovolné datum. Při změně se doplní `dayOfWeek`. |
| **Exit date** | `string` (YYYY-MM-DD) | TextField, type="date" | Datum výstupu | Libovolné datum. |
| **Zone creation session** | `string` | Select | Session vzniku zóny | `Asia`, `London`, `NY`, `NY afternoon`. |
| **Entry price** | `number \| ''` | TextField, type="number" | Cena vstupu | Číslo, step 0.25. |
| **Exit price** | `number \| ''` | TextField, type="number" | Cena výstupu | Číslo, step 0.25. **Layout:** V jednom sloupci společně s checkboxy Same as TP / Same as SL (pod sebou). |
| **Same as TP** | `boolean` | Checkbox | Exit price = TP price | Zaškrtnuto → doplní se `tpPrice` i `mfePrice` z exit price. |
| **Same as SL** | `boolean` | Checkbox | Exit price = SL price | Zaškrtnuto → doplní se `slPrice` i `maePrice` z exit price. |
| **MAE** | `number \| ''` | TextField, type="number" | Maximum Adverse Excursion (cena) | Číslo, step 0.25. |
| **MFE** | `number \| ''` | TextField, type="number" | Maximum Favorable Excursion (cena) | Číslo, step 0.25. |
| **Position** | `'long' \| 'short'` | Select | Pozice | Možnosti ze stored options, výchozí: `long`, `short`. |
| **1D Bias** | `string` | Select | Bias na 1D | Ze stored options, výchozí: `Up`, `Down`, `Range`. |
| **4h Bias** | `string` | Select | Bias na 4h | Stejné možnosti jako 1D Bias. |
| **dayOfWeek** | `string` | (vypočtené) | Den v týdnu | Nastavuje se automaticky z Entry date (nepovinné zobrazení v UI). |

---

### Sekce 2) Zone

**Checkboxy (všechny `'yes' \| 'no'`)** – v levém sloupci pod sebou:

| Pole | Popis |
|------|--------|
| **Against the rules** | Zvýrazněný (větší písmo, červená). Samostatný řádek. |
| **Flip zone?** | Flip zóna. |
| **Zone is fresh?** | Zóna je čerstvá. |
| **Price is well priced (CTF)** | Cena „well priced“ na CTF. |
| **Price is well priced (HTF)** | Cena „well priced“ na HTF. |
| **Another zone nearby?** | Další zóna poblíž. |
| **Trap zone?** | Past / trap zóna. |
| **Zone worked but SL/BE was hit** | Zóna fungovala, ale byl zasažen SL/BE. |

**Selecty a číselné pole** – v pravém sloupci pod sebou:

| Pole | Typ | UI typ | Možnosti (výchozí sady) |
|------|-----|--------|--------------------------|
| **Impulse from zone** | `string` | Select (s možností přidat) | `Massive dip/rally`, `Strong with imb.`, `Strong`, `Moderate`, `Rather weak`. |
| **How much liquidity is there?** | `string` | Select (s možností přidat) | `Shit tone`, `a lot`, `medium`, `low`. |
| **Zone is overlapped with** | `string` | Select (s možností přidat) | `S/R level`, `Major H/L`, `Previous zone`, `Flip zone`, `Consolidation`, `none`. |
| **Zone type** | `string` | Select | `continuation`, `reverse`. |
| **Zone is stacked with this TF** | `string[]` | Select **multiple** | `1D`, `4h` (více výběrů). Zobrazí se jako „1D, 4h“. |
| **Base length H'sTF** | `string` | Select | `1-3`, `4-6`, `7-9`, `10+`. |
| **Base structure CTF** | `string` | Select (s možností přidat) | `Quick reverse`, `Sweep zone`, `Range breakout`, `large consolidation BO`, `Double top/bot`, `Head and Shoulders`, `not clear`. |
| **Price Broke structure** | `string` | Select (s možností přidat) | `Major Swing structure`, `Swing structure`, `Internal structure`. |
| **Retracement** | `string` | Select (s možností přidat) | `Instant`, `Fast`, `Moderate`, `Slow`. |
| **Initial RRR** | `number \| ''` | TextField, type="number" | Číslo, step 0.1. |

---

### Sekce 3) Entry

| Pole | Typ | UI typ | Popis | Možnosti / poznámky |
|------|-----|--------|-------|----------------------|
| **Priced dipped** | `string` | Select | Jak moc cena „dipped“ (rozsah %) | `0-25`, `25-50`, `50-75`, `75-100`, `100+`. **Disabled** u proherního SL obchodu (long: exit ≤ SL, short: exit ≥ SL). Možnosti lze rozšířit (stored options). |
| **SL price** | `number \| ''` | TextField, type="number" | Cena stop loss | Step 0.25. |
| **TP price** | `number \| ''` | TextField, type="number" | Cena take profit | Step 0.25. |
| **BE moved?** | `'yes' \| 'no'` | Select | Byl přesunut na BE? | `yes`, `no`. |
| **BE moved when** | `string` | Select | Kdy byl BE přesunut | Zobrazí se **pouze pokud BE moved = yes**. Možnosti: ze stored options, výchozí `after first BOS`, `after 1R`, `other`. |
| **TP target** | `string` | Select (s možností přidat) | Cíl TP | Výchozí: `Opposing zone`, `HVN`, `POC`, `H/L`. |
| **Price reached better target** | `'yes' \| 'no'` | Checkbox | Cena dosáhla lepšího cíle | ano/ne. |
| **Better target – what** | `string` | Select | Jaký cílový level | Zobrazí se pokud „Price reached better target“ = yes. Možnosti: `Opposing zone`, `HVN`, `H/L`. |
| **Better target – Max R** | `number \| ''` | TextField, type="number" | Max R u lepšího cíle | Zobrazí se pokud „Price reached better target“ = yes. Step 0.1. |

---

### Pole vypočtená / skrytá v UI

| Pole | Typ | Popis |
|------|-----|--------|
| **tradeId** | `string` | ID obchodu (generované při vytvoření). |
| **rMultiple** | `number \| ''` | R-multiple; dopočítá se z entry/exit/SL a pozice při uložení. |
| **contracts** | `number` | Počet kontraktů (výchozí 1; může být vázáno na session/trade quantity). |

---

### Shrnutí typů podle sekcí

- **1) Trade:** datum (string), session (string), ceny (number | ''), boolean checkboxy Same as TP/SL, MAE/MFE (number | ''), position (long | short), bias (string), valuePerTick (number), ticker (string).
- **2) Zone:** Všechny checkboxy `'yes' \| 'no'`; selecty `string`; multiselect `string[]`; Initial RRR `number \| ''`.
- **3) Entry:** Priced dipped, TP target, Better target what = `string`; SL/TP price, Better target Max R = `number \| ''`; BE moved = `'yes' \| 'no'`; BE moved when = `string`; Price reached better target = checkbox (uloženo jako `'yes' \| 'no'`).

Formulář neobsahuje sekci Extra ani galerii; data se ukládají do `trade.details` jako objekt splňující `TradeFormData` a používají se v Dashboardu (grafy, R), Journalu (zobrazení detailu) a Analytics tam, kde se čtou details.
