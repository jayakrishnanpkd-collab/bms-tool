# Battery BMS Tool — for Daly Smart BMS

A free Android app that connects your phone **straight to a Daly Smart BMS by Bluetooth** and lets you read and safely
adjust its protection settings. No internet, no account, no cloud.

**[Download the latest APK](../../releases/latest)** — open the file on your phone and allow "install unknown apps".

## What it does

**Home**: a live overview like the official Daly app: pack voltage, current, charge level, every cell voltage,
temperatures, charge/discharge switches, balancing, and the BMS's own alarm messages (with Daly's names).

**Settings**: every protection level in one place, read from the BMS:

- Cell and pack over/under-voltage (Level 1, Level 2, Level 3 and "comes back at")
- Charge and discharge current limits, temperatures, cell and temperature difference
- Balancing (start voltage, start difference, cut-off), charge-level alarms, protection delays

Each value is compared with a **suggested range for LiFePO4 long life** (from cell datasheets and ageing studies),
worked out for *your* pack: its cell count and rated capacity are read from the BMS. Values are marked green (good),
yellow (check) or red (risky).

**Safety built in**

- Values beyond the cell datasheet limits (**critical**) cannot be written at all.
- Risky values need an extra confirmation.
- Level order is enforced (Level 1 → Level 2 → Level 3, and "comes back at" on the right side), so the BMS is never left in a contradictory state.
- **Fix to recommended**: one tap moves the values to the middle of the suggested range, in a safe order, and stops at the first problem.
- An automatic **backup** of all settings (last 5) is kept on the phone before the first change of each visit, with restore.
- **Service report** to share by WhatsApp or email.
- Only the BMS password **you type** is ever sent. The app never tries default passwords: on Daly boards a wrong unlock attempt can change the stored password.

## Use

1. Close the Daly app and unplug any Bluetooth module/ESP32 using the BMS (the BMS accepts one connection at a time).
2. Open the app, tap **Connect**, choose your battery.
3. Settings are read automatically (about 20 s). Open a section, tap a value to change it.

Works with Daly Smart BMS boards that have the Daly Bluetooth module (the ones the official "SMART BMS" / "DALY BMS"
app connects to). Tested on a 16S 100 Ah LiFePO4 pack; ranges scale to 4S–24S and 10–1000 Ah.

## Important

This is an independent project, **not made or endorsed by Daly**. Changing BMS protection settings can damage a battery
or cut power if done wrongly. The suggested ranges are general LiFePO4 guidance: check your cell datasheet and your
battery supplier's instructions. Use at your own risk (see LICENSE).

## Build it yourself

Every push to `main` builds the APK with GitHub Actions and publishes it under **Releases**.
To keep updates installing over the previous version, the workflow signs with a key stored in the repository secret
`KEYSTORE_B64` (base64 of an Android keystore, alias `androiddebugkey`, passwords `android`). Never commit the keystore.

Local build: Node.js 20, JDK 17, Android SDK, Python 3, then

    npm install
    npx cap add android
    python3 add_permissions.py
    npx cap sync android
    cd android && ./gradlew assembleDebug
