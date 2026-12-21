# F&O build-up ticker + office-PC ticker window

Status: built 2026-12-21. Asked by Joshi: build-up ticker both on the Buzzer page and on the office PC.

| Part | Where | State |
| --- | --- | --- |
| Live OI robot | C:\JCGG-Sync\jcgg_sync\fnolive.py (task "JCGG FnO Live", 09:10) | NSE 403 fixed 21-12 (curl_cffi -> hidden Chrome -> urllib); all F&O stocks via OI-spurts + EOD close; posts backend `fno_live_set` |
| Office-PC window | C:\JCGG-Sync\jcgg_sync\fnoticker.py, FnO_Ticker.bat | Chrome app window (own profile ticker_profile) on buzzer.html?strip=1, pinned always-on-top across the screen top; auto-opened by the 09:10 task (21-12: replaced the first tkinter F&O-only window) |
| Strip view | buzzer.html?strip=1 | Market Alerts, Stock Alerts, Live Calls, F&O Build-Up; clicks open buzzer.html?open=SYM / Pivot in a normal window; no signals.js |
| Buzzer strip | buzzer.html (`foTk`) | Reads backend `?action=fno_live` every 2.5 min, trading days 09:10-15:45 |

Open / next
- Confirm on the live log that `futures` count is ~200 after the OI-spurts change (was 17-18 from the most-active list only).
- OI-spurts OI for non-most-active stocks may include options (futures-equivalent); fine for go / no-go, not identical to futures OI.

21-12 later
- Fixed: Buzzer Market / Stock Alerts dead (niftyChg / contraRows missing) - restored + guarded.
- Fixed: OI change -99.9% on the 17 most-active stocks (contracts vs shares) - OI-spurts used for all.
- Fixed: ticker window narrow on scaled screens (DPI-aware fit); pop-ups now fill the screen below the ticker.
- Pivot report F&O block: live over EOD merge (PCR / walls keep EOD values when live is empty).
- Robot task switched to pythonw (Fix_FnO_Live.bat runs fnolive_background.ps1) so no console window can be closed by mistake.
- App window (Joshi will no longer open the browser): FnO_Ticker.bat / desktop shortcut "Joshi's Corner" = ticker view on top; menu page or Full Buzzer = maximised; launcher watches the title ("JC Ticker · <css px>"). Buzzer toggle ⤢ Full Buzzer / ▭ Ticker Only in the header menu row.
