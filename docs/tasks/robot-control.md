# Robot Control (phone page for the office-laptop robots)

| Part | Where | What it does |
|---|---|---|
| Phone page | `robot.html`, `robot.webmanifest` (this repo) | List of jobs, Run / Pause / Change Time / Log, CAPTCHA and sign-in cards. Holds no key and no data |
| Google part | Apps Script project in the robot's Google account; source `JCGG-Robot\robot_control_google.js` | Passes locked messages; every 5 min checks that the laptop was there when a job was due |
| Laptop part | `C:\JCGG-Sync\JCGG-Robot\robot_control.py` (Windows task `\JCGG Robot\Phone Control`) | Reads Windows Task Scheduler and the logs, sends the list, carries out orders, rings through ntfy |
| Link to a running job | `JCGG-Robot\phone.py` | A waiting job writes `phone\ask-*.json`; answers come back as `phone\ev-*.json`, deleted when read |
| Schedules and run record | `JCGG-Robot\robot_runs.py` | Feed files of this repo + GitHub's public run list + laptop logs; record in `phone\run_record.json`, 35 days |

## Rules
- Messages are AES-256-GCM locked. Keys are made on the laptop (Windows Credential Manager) and reach the phone only through the QR code (part after `#`). Google holds only the SHA-256 of the access key.
- Alerts (ntfy) carry a job name only: never a client, code or figure.
- The laptop only does what is in `JOBS` / `EXTRA`; orders older than 10 minutes or repeated are ignored.
- The CAPTCHA is always read and typed by Joshi. TradeNET: a refused password is never tried again.
- TradeNET shows only its CAPTCHA picture on the phone. The full page (tap and type) is only for the shops, Petpooja and JCGG Suite when signed out.
- Without the link the robots work at the laptop exactly as before.

## When something changes
- QR codes: the list for all apps is `data/qr.json` (shown by qr.html and by JCGG Suite Home > QR Codes). The file is public: no key, phone number, UPI ID or client link in it.
- New job: add it to `JOBS` in `robot_control.py`. New known fault: add a line to `HINT`.
- Changed Google code: paste it again and make a NEW VERSION of the same deployment (Deploy > Manage deployments > edit), so the URL stays.
- `5_Install_Schedules.bat` / `Reset_To_Auto.bat` put the original timings back.

## Open
- GitHub starts scheduled runs hours late (28 Dec: nextcalls 2:50 PM scan runs about 10 PM; corpact, isin 6 hr 48 min late). Runs started by ticker.yml are on time: move nextcalls stages to the ticker, if Joshi agrees.
- Google part: the laptop-off alert text has AM/PM in robot_control_google.js, not yet deployed (needs a new version of the same deployment).
- Linked and running since 28 Dec 13:06. Open: test alert, first real CAPTCHA by phone.
- Wake from sleep: `12_Wake_Laptop_For_Jobs.bat` (optional), to be tested.
- Later: cloud PC, only if SSJ allows TradeNET from it.
