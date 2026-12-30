# 🚨 Fall Watch: sudden-fall alerts with a big pop-up

Status: live 2026-12-30 (build 2026-12-30a). Asked by Joshi after TFCILTD froze at -20% (30 Dec 2026, 10:01) with no alert: the Buzzer scans the Nifty 500, TFCILTD is not in it.

| Part | Where |
| --- | --- |
| Detector | `pipeline/fallwatch.py`, `.github/workflows/fallwatch.yml`, started every 30 min 09:13-15:13 by ticker.yml, one sweep a minute, publishes branch `fall/fall.json` |
| Pop-up, advice, sound | `fallwatch.js`, loaded by `appbar.js` on every page with the header (his app only, never client links) |
| Buzzer | Stock Alerts line: `JCFALL.spans()` first; office-PC ticker window goes full size while a pop-up is open |
| Linked stocks | `data/fall_links.json` |
| Who holds what | `jc_held` in the browser only (Portfolio, Client Call or any page with pf-core.js writes it). Never sent anywhere |

Test, 1,012 stocks, 23-30 Dec 2026: 3% / 5 min on 2x volume = 22 a day; 46% fell 2%+ more in the next hour, 34% rose 2%+, median end -0.3%. TFCILTD first ring 09:39, freeze 10:01. Early warning before a circuit lock: 8 of 26 (3x rule). Near-circuit and linked rules were not back-tested.

Open
- Telegram: needs one Apps Script file that reads fall.json (like tools/backend-nextcalls-telegram.gs) and Joshi's install.
- A minute-by-minute GitHub sweep can miss a 4-minute crash; an office-PC feed would be faster.
- More linked pairs from Joshi.
