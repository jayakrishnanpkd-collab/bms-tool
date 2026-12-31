# Battery BMS Tool — Daly Smart BMS settings by Bluetooth

A free Android app that connects your phone **straight to a Daly Smart BMS by Bluetooth** and lets you read and
**edit every protection level** — Level 1, Level 2, Level 3, "comes back at" and the delays — the settings that
normally need Daly's PC software, a laptop and a USB/RS485 or UART adapter.

No laptop. No cable. No internet. No account.

**[⬇ Download the latest APK](../../releases/latest)** — open the file on your phone and allow "Install unknown apps".

---

## Contents

- [Use it instead of the Daly PC tool](#use-it-instead-of-the-daly-pc-tool)
- [What it can and cannot change](#what-it-can-and-cannot-change)
- [Install](#install)
- [First connection](#first-connection)
- [The Home screen](#the-home-screen)
- [The Settings screen](#the-settings-screen)
- [All settings and suggested values](#all-settings-and-suggested-values)
- [How the safety checks work](#how-the-safety-checks-work)
- [Changing a value](#changing-a-value)
- [Fix to recommended (one tap)](#fix-to-recommended-one-tap)
- [Backups, restore and service report](#backups-restore-and-service-report)
- [BMS password](#bms-password)
- [Alarm and status messages](#alarm-and-status-messages)
- [Troubleshooting](#troubleshooting)
- [Technical details (registers)](#technical-details-registers)
- [Build it yourself](#build-it-yourself)
- [Disclaimer](#disclaimer)

---

## Use it instead of the Daly PC tool

| | Daly PC tool | **Battery BMS Tool** |
|---|---|---|
| Connection | Laptop + USB/RS485/UART adapter, wired to the BMS | **Phone, Bluetooth** |
| Level 1 / Level 2 voltage and temperature limits | Yes | **Yes** |
| **Level 3** (hard limit) for every protection | Yes | **Yes** |
| "Comes back at" (recovery) values | Yes | **Yes** |
| Charge / discharge current **Level 1, 2, 3** | Yes | **Yes** |
| Protection **delays** for every level | Yes | **Yes** |
| Balancing start, difference, current, **cut-off** | Yes | **Yes** |
| SOC calibration voltages (0 % / 100 %) | Yes | **Yes** |
| Suggested long-life values for *your* pack | No | **Yes** (cell count and capacity read from the BMS) |
| Blocks dangerous values | No | **Yes** |
| Keeps the levels in a valid order | No | **Yes** |
| Automatic backup before changing anything | No | **Yes** (last 5) |
| Works in the field, next to the battery | Needs laptop and cable | **Yes** |

The official Daly phone app shows only some of these settings. This app gives you all the protection levels on the
phone, for everyday service work: checking a battery, correcting wrong levels, and setting a new pack up for long life.

## What it can and cannot change

**Can change**, all over Bluetooth:

- Cell over/under-voltage and pack over/under-voltage: Level 1, 2, 3, comes back at, delays
- Charge and discharge over-current: Level 1, 2, 3, delays
- Charge high/low temperature, discharge high/low temperature: Level 1, 2, 3, comes back at, delays
- Cell voltage difference, temperature difference: Level 1, 2, 3, comes back at, delays
- Low charge level (SOC) alarms: Level 1, 2, 3, comes back at, delays
- Balancing on/off, start voltage, start difference, balance current, cut-off voltage
- SOC calibration: 0 % and 100 % voltages and delays
- Current-sampling resistor and manual SOC override (both marked "use with care")

**Not included yet** — use the Daly PC tool for these: BMS firmware update, cell count / battery type configuration,
rated-capacity setting, inverter / CAN / RS485 protocol selection, MOSFET temperature protection limits, factory
calibration.

## Install

1. Download the newest **`Battery-BMS-Tool-N.apk`** from [Releases](../../releases/latest).
2. Open it. If Android asks, allow your browser or file manager to **install unknown apps**.
3. Allow **Bluetooth** (on Android 11 or older also **Location**, which Android needs for Bluetooth scanning).

New versions install over the previous one and keep your backups. Needs Android 8 or newer with Bluetooth Low Energy.

## First connection

1. **Close the official Daly app** and **unplug any ESP32 or other Bluetooth module** using the BMS.
   A Daly BMS accepts only **one Bluetooth connection at a time**.
2. Stand within a few metres of the battery.
3. Open the app → **Connect** → pick your battery in the list (Daly batteries usually appear as `DL-…`).
4. The app reads all the settings automatically (about 20 seconds). Keep the phone close until it finishes.

## The Home screen

A live overview in the style of the official Daly app:

- Charge level (SOC), pack voltage, current (charging / discharging / idle)
- Every **cell voltage**, with the highest, lowest and the difference between them
- Temperatures
- Charge / discharge MOSFET switches and balancing status
- Remaining capacity and cycle count
- A summary of the settings (good / to check / unsafe)
- **Battery status**: the BMS's own alarm messages with Daly's names (see [Alarm and status messages](#alarm-and-status-messages))

## The Settings screen

Settings are grouped in collapsible sections, each with a status chip (**Good**, **N to check**, **N unsafe**,
**N critical**):

1. Cell voltage
2. Pack voltage
3. Current limits
4. Temperature
5. Cell and temperature balance
6. Charge level
7. Balancing
8. SOC calibration
9. Protection delays
10. Current sampling
11. Battery state (use with care)

Each value shows what is set in the BMS now, the **suggested range** for long life, and its colour. Tap a value to
change it.

### The levels

| Level | What the BMS does |
|---|---|
| **Level 1 · Warning** | Shows an alarm. Charging and discharging continue. |
| **Level 2 · Protection** | Switches charging (or discharging) off. |
| **Level 3 · Hard limit** | Last-resort cut-off beyond Level 2. |
| **Comes back at** | The value at which the BMS switches back on after a Level 2 stop. |
| **Delay** | How long the condition must last before the BMS acts, in milliseconds. |

The order matters. For a "high" protection: comes back at < Level 1 < Level 2 < Level 3. For a "low" protection the
other way round. The app will not save a value that breaks this order.

## All settings and suggested values

Suggested ranges aim for **long cycle life** of LiFePO4 cells. They are based on LiFePO4 cell datasheets (EVE LF105 /
LF280K class) and published ageing studies. **Pack values are the cell values × the number of cells**, using the cell
count the app reads from your BMS (16S shown in brackets). Current limits scale with the **rated capacity** read from
the BMS (100 Ah shown in brackets).

### Voltage (per cell; 16S pack in brackets)

| Setting | Level 1 · Warning | Level 2 · Protection | Level 3 · Hard limit | Comes back at |
|---|---|---|---|---|
| Cell over-voltage | 3.500–3.550 V (56.0–56.8) | 3.550–3.600 V (56.8–57.6) | 3.600–3.650 V (57.6–58.4) | 3.350–3.420 V (53.6–54.7) |
| Cell under-voltage | 2.900–3.000 V (46.4–48.0) | 2.700–2.850 V (43.2–45.6) | 2.500–2.700 V (40.0–43.2) | 3.000–3.100 V (48.0–49.6) |

### Best single values (v104)

**Use recommended**, **Fix to recommended** and **Set all best values** write these exact values. Pack values are worked
out from the cell count, current limits from the rated capacity (16S 100 Ah shown).

| Setting | Level 1 | Level 2 | Level 3 | Comes back at |
|---|---|---|---|---|
| Cell over-voltage | 3.550 V | 3.600 V | 3.650 V | 3.400 V |
| Pack over-voltage | 56.0 V | 57.6 V | 58.4 V | 54.4 V |
| Cell under-voltage | 3.000 V | 2.800 V | 2.600 V | 3.100 V |
| Pack under-voltage | 48.0 V | 44.8 V | 41.6 V | 49.6 V |
| Charge over-current | 70 A | 80 A | 90 A | – |
| Discharge over-current | 100 A | 110 A | 120 A | – |
| Charge high temperature | 45 °C | 50 °C | 55 °C | 40 °C |
| Charge low temperature | 5 °C | 2 °C | 0 °C | 10 °C |
| Discharge high temperature | 50 °C | 55 °C | 58 °C | 45 °C |
| Discharge low temperature | −10 °C | −15 °C | −20 °C | −5 °C |
| Cell voltage difference | 200 mV | 500 mV | 800 mV | 100 mV |
| Temperature difference | 10 °C | 15 °C | 25 °C | 7 °C |
| Low charge level | 20 % | 10 % | 5 % | 25 % |

Balancing: start 3.40 V, start difference 0.02 V, current 1.0 A, cut-off 3.60 V. Never set a current limit above the
rating printed on the BMS label.

### Current (C-rate × rated capacity; 100 Ah in brackets)

| Setting | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| Charge over-current | 0.5–0.8 C (50–80 A) | 0.6–0.9 C (60–90 A) | 0.7–1.0 C (70–100 A) |
| Discharge over-current | 1.0–1.2 C (100–120 A) | 1.1–1.3 C (110–130 A) | 1.2–1.5 C (120–150 A) |

Set your **inverter's charge current limit below the BMS charge Level 1**, so the inverter, not the BMS, limits
charging.

### Temperature (°C)

| Setting | Level 1 | Level 2 | Level 3 | Comes back at |
|---|---|---|---|---|
| Charge high temperature | 40–45 | 45–50 | 50–55 | 35–40 |
| Charge low temperature | 5–10 | 2–5 | 0–2 | 10–15 |
| Discharge high temperature | 45–50 | 50–55 | 55–58 | 40–45 |
| Discharge low temperature | −10 to −5 | −18 to −15 | −20 to −18 | −5 to 0 |

Never charge LiFePO4 below 0 °C.

### Difference between cells

| Setting | Level 1 | Level 2 | Level 3 | Comes back at |
|---|---|---|---|---|
| Cell voltage difference | 150–300 mV | 400–600 mV | 600–1000 mV | 80–150 mV |
| Temperature difference | 8–12 °C | 15–20 °C | 20–30 °C | 5–8 °C |

### Charge level (SOC)

| Setting | Alarm 1 | Alarm 2 | Level 3 | Comes back at |
|---|---|---|---|---|
| Low charge level | 20–25 % | 10–15 % | 5–10 % | 25–30 % |

### Balancing

| Setting | Suggested |
|---|---|
| Start voltage | 3.40–3.45 V |
| Start difference | 0.02–0.05 V |
| Balance current | 0.5–2.0 A (as the board allows) |
| Cut-off voltage | 3.55–3.60 V, at least 0.03 V above the start voltage |

Balancing runs only between the start voltage and the cut-off, so the cut-off must reach the top-of-charge cell
voltage. Below about 3.4 V the LiFePO4 voltage curve is flat and says little about charge, so balancing there is not
useful.

### Protection delays (milliseconds)

| Protection | Level 2 delay | Level 3 delay |
|---|---|---|
| Cell / pack over-voltage | 1000–2000 | 500–1000 |
| Cell / pack under-voltage | 2000–4000 | 1000–2000 |
| Charge over-current | 1000–3000 | 200–1000 |
| Discharge over-current | 2000–5000 | 500–1000 |
| Temperatures | 2000–5000 | 1000–3000 |
| Cell / temperature difference | 5000–10000 | 3000–5000 |
| Low charge level | 2000–5000 | 1000–3000 |

Too short causes nuisance cut-offs on inverter start-up surges; too long lets a fault go on too long.

## How the safety checks work

Every value gets one of these states:

| Colour | Meaning | Can it be saved? |
|---|---|---|
| 🟢 **Good** | Inside the suggested range | Yes |
| 🟡 **Check** | Outside the suggested range, within the cell's safe limits | Yes, after ticking a confirmation |
| 🔴 **Unsafe** | Beyond the cell datasheet's safe limit | Yes, only after a clear warning and confirmation |
| ⛔ **Critical** | Would allow real damage or a fire risk | **No: blocked, never sent to the BMS** |
| 🔒 **Locked** | Breaks the level order, or a related value could not be read | No |

**Critical limits** (always blocked): cell over-voltage above **3.70 V**, comes back at above 3.60 V, cell
under-voltage below **2.40 V**, charging allowed below **0 °C** or above **60 °C**, discharging above **65 °C** or below
**−30 °C**, charge current above **1.5 C**, discharge current above **3 C**, balancing cut-off above 3.70 V, balance
current above 5 A. The block is checked twice, on the screen and again in the final write step, so no path can send a
critical value.

Pack values stay locked until the app has read the real cell count, and current limits warn when the rated capacity is
not set in the BMS, so nothing is judged against a guessed battery size.

## Changing a value

1. Open a section and tap the value.
2. Type the new value, or tap **Use recommended**. The sheet shows the change (from → to), its colour and why it
   matters.
3. Tap **Save**. The app writes the value, **reads it back from the BMS**, and shows the result:
   - ✅ **Saved**: the BMS now reports the new value.
   - ❌ **Not saved**, with the reason (refused by the BMS, password needed, connection lost, level order, …).
     Nothing changes in the BMS in that case.

If you tap Save while the app is still reading the settings, it waits for the read to finish and then saves.

## Fix to recommended (one tap)

When some values are outside the suggested range, the summary at the top shows **Fix N to recommended**:

- Every proposed change is listed with a tick box, so you can leave any out, or tap **Skip protection delays**.
- The app works out a **safe order** (for example lowering Level 2 before Level 1, so the levels never cross).
- It writes one value at a time, reads each one back, and **stops at the first problem**; anything not attempted is
  listed.
- Each value moves to the best value in its suggested range (protection delays: the middle of the range).
- **Set all best values** also moves values that are inside the range but not at the best value.

## Backups, restore and service report

- **Automatic backup**: all settings are saved on the phone before the first change of each visit (the last 5 are
  kept). **Backups** also lets you save one by hand, and view or **restore** any of them. A restore refuses a backup
  from a pack with a different cell count, and never restores a critical value.
- **Report**: a plain-text service report (pack, cells, temperatures, alarms, every setting with its status) to share
  by WhatsApp or email, or print.

## BMS password

Daly boards may ask for a password before accepting changes (often `123456` from the factory).

- If a save is refused for a password, open the value again, tap **BMS asks for a password?**, type the BMS's
  **current** password and save.
- The app sends **only the password you type**. It never tries default or guessed passwords, because on Daly boards
  a wrong unlock attempt can change the stored password.

## Alarm and status messages

The app shows the BMS's own messages with **Daly's names**, for example:

- `Level 1 Alarm: Cell Overvoltage`, `Level 2 Alarm: Pack Undervoltage`
- `Level 1 Alarm: Charging Over-Temperature`, `Level 2 Alarm: Discharging Overcurrent`
- `Charging MOS Stuck-On Fault`, `Cell Sampling Wire Disconnected`, `EEPROM Fault`, `Short-Circuit Protection Fault`, …

Two messages are **status, not faults**, and are shown in grey:

- **Battery Fully Charged**: the BMS considers the battery full.
- **Balancing Activation Conditions Not Met**: balancing is not running because it is not needed right now (cells
  below the start voltage, or close enough together). This is normal most of the time.

Level 1 alarms are warnings only (yellow). Level 2 and higher alarms and all faults are shown in red.

## Troubleshooting

| Problem | What to do |
|---|---|
| Battery not in the list | Close the Daly app, unplug any ESP32 / Bluetooth module, switch Bluetooth off and on, move closer. On Android 11 or older switch on Location. |
| "Reading the settings…" never finishes | Stay close to the battery and tap **Read again**. Weak Bluetooth makes reads time out. |
| "Not saved" because of a password | See [BMS password](#bms-password). |
| "Would put … in the wrong order" | Change the neighbouring level first, or use **Fix to recommended**, which orders the changes for you. |
| A value is locked | The app could not read a related value (for example Level 3 or the cell count). Tap **Read again**. |
| "App not installed" when installing | A copy signed differently is installed (an old test build). Uninstall it once, then install. |

## Technical details (registers)

The app speaks Daly's Modbus-style protocol over the BMS's Bluetooth module (service `FFF0`, notify `FFF1`, write
`FFF2`) with CRC-16/Modbus. Reads use function `03`; writes use function `06` (single register), with `10` as a
fallback. Voltage, temperature and difference levels are written through slave address `0xD2`; current limits,
delays, balancing and the other settings use slave `0x81` first (the BMS replies from `0x51`), then `0xD2`. Every write
is read back to confirm it.

| Setting | Level 1 | Level 2 | Level 3 | Comes back at | Delays (L2 / L3) | Encoding |
|---|---|---|---|---|---|---|
| Cell over-voltage | 0x130 | 0x131 | 0x1C3 | 0x132 | 0x133 / 0x1C5 | mV |
| Cell under-voltage | 0x134 | 0x135 | 0x1C6 | 0x136 | 0x137 / 0x1C8 | mV |
| Pack over-voltage | 0x138 | 0x139 | 0x1C9 | 0x13A | 0x13B / 0x1CB | 0.1 V |
| Pack under-voltage | 0x13C | 0x13D | 0x1CC | 0x13E | 0x13F / 0x1CE | 0.1 V |
| Charge over-current | 0x140 | 0x141 | 0x143 | — | 0x142 / 0x144 | 30000 − A × 10 |
| Discharge over-current | 0x145 | 0x146 | 0x148 | — | 0x147 / 0x149 | 30000 + A × 10 |
| Charge high temperature | 0x14A | 0x14B | 0x1CF | 0x14C | 0x14D / 0x1D1 | °C + 40 |
| Charge low temperature | 0x14E | 0x14F | 0x1D2 | 0x150 | 0x151 / 0x1D4 | °C + 40 |
| Discharge high temperature | 0x152 | 0x153 | 0x1D5 | 0x154 | 0x155 / 0x1D7 | °C + 40 |
| Discharge low temperature | 0x156 | 0x157 | 0x1D8 | 0x158 | 0x159 / 0x1DA | °C + 40 |
| Cell voltage difference | 0x15A | 0x15B | 0x1DB | 0x15C | 0x15D / 0x1DD | mV |
| Temperature difference | 0x15E | 0x15F | 0x1DE | 0x160 | 0x161 / 0x1E0 | °C |
| Low charge level | 0x162 | 0x163 | 0x1E1 | 0x164 | 0x165 / 0x1E3 | 0.1 % |

Other registers: balancing on/off `0x119`, start voltage `0x11A` (mV), start difference `0x11B` (mV), balance current
`0x11C` (0.1 A), balance cut-off `0x1FB` (mV), SOC calibration `0x227`–`0x22A`, sampling resistor `0x11E`, SOC
`0x116`, rated capacity `0x109`–`0x10A` (mAh), total charged / discharged `0x10D` / `0x10F`, alarm and fault flags in
live registers 58–61.

## Build it yourself

Every push to `main` builds the APK with GitHub Actions and publishes it under **Releases**. The workflow signs with a
key stored in the repository secret `KEYSTORE_B64` (base64 of an Android keystore, alias `androiddebugkey`, passwords
`android`), so updates install over the previous version. **Never commit a keystore.**

Local build needs Node.js 20, JDK 17, the Android SDK and Python 3:

    npm install
    npx cap add android
    python3 add_permissions.py
    npx cap sync android
    cd android && ./gradlew assembleDebug

## Disclaimer

This is an independent project, **not made or endorsed by Daly**. Changing BMS protection settings wrongly can damage a
battery, cut power to your home, or create a safety risk. The suggested ranges are general LiFePO4 guidance for long
cycle life; always check your cell datasheet and your battery supplier's instructions. Use at your own risk (see
[LICENSE](LICENSE)).
