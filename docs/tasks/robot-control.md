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

- Every schedule list opens with Upcoming, the next run first (Joshi 28 Dec); same rule in JCGG Suite, Schedules Blackboard and Reports.

## When something changes
- QR codes: the list for all apps is `data/qr.json` (shown by qr.html and by JCGG Suite Home > QR Codes). The file is public: no key, phone number, UPI ID or client link in it.
- New job: add it to `JOBS` in `robot_control.py`. New known fault: add a line to `KNOWN` in `faults.py` (reason, what to do, try again by itself).
- Changed Google code: paste it again and make a NEW VERSION of the same deployment (Deploy > Manage deployments > edit), so the URL stays.
- `5_Install_Schedules.bat` / `Reset_To_Auto.bat` put the original timings back.

- GitHub timer: change its line in the TIMETABLE of `.github/workflows/ticker.yml` (of the repo it belongs to), then cancel the running Ticker and start a new one; otherwise the old timetable stays until the clock changes over (up to 6 hours).
- Ringing: ntfy plays one sound per alert, so the laptop sends them in a row (CAPTCHA / sign-in: every 20 s for 2 min, then every 2 min, 14 in all; test: 4). ntfy free limit 250 a day.

## Open
- 29 Dec (later): pledge only for shares bought in the last 15 days and still free (jcgg_sync/pledgeplan.py: trade book buys, `pledge_buys.json`, day-by-day holdings in `pledge_state.json`). Not approved = entered again next day; client with a debit older than T+3 (`PF.ageing`) = on hold until cleared. Open: on 28 and 29 Dec the request page did not offer APOLLO / SAMMAANCAP although the DP shows them free; from now on the log lists what the page offers.
- 29 Dec: margin pledge is the last part of the 08:30 / 14:30 jobs (`_pledge_after` in jcgg_sync/runner.py; log lines `pledge start:` / `pledge done: OK | Check | Failed - words`, joined to the run in `ends()` of robot_control.py). By hand: `pledge` in `EXTRA`. robot_control.py and the runner remove the old 08:40 / 15:35 Windows tasks. Before-copy: `C:\JCGG-Sync\docs\robot-before-2026-12-29-pledge`. Open: first live run 29 Dec 14:30 (is the back-office login still valid after the reports, or is a second CAPTCHA asked?).
- 29 Dec: Petpooja runs inside Bills Check (`job_four_hourly` in jcgg_robot.py: bills, spends, then Petpooja, sign-in wait 2.5 h `wait_for_petpooja_hours`). robot_control.py removes the old 09:45 Windows task when it starts. Before-copy: `C:\JCGG-Sync\docs\robot-before-2026-12-29`.
- Add New Clients job (Run Any Time, laptop `jcgg_sync/addclients.py`): ledgers from FY 2022-23 till date + DP holdings for clients the AgeWise match shows as not in the app. First live run 28 Dec 15:51: 7 clients in, 25 of 25 match the back office. Second run 16:17: the other two hold no shares. Done.
- 28 Dec: a job whose result window stayed open counted as Running in Windows, so the next run was skipped (Bills of 17:00 would have blocked 21:00). Now the window always closes (5 min when all is well, 10 min when something needs Joshi: `close_needs_you_minutes`); `quiet()` / `close_finished()` in robot_control.py free a finished job, judged only from the start time of THIS run (first version without it closed a fresh run after 11 s, 17:52).
- 28 Dec: spends posting is on (`post_spends`: true). Bills Check reads Flipkart Minutes baskets and takes their invoices itself (JS_FK in jcgg_robot.py).
- Google part: the laptop-off alert text has AM/PM in robot_control_google.js, not yet deployed (needs a new version of the same deployment).
- Linked and running since 28 Dec 13:06. Open: test alert, first real CAPTCHA by phone.
- Wake from sleep: `12_Wake_Laptop_For_Jobs.bat` (optional), to be tested.
- Later: cloud PC, only if SSJ allows TradeNET from it.
