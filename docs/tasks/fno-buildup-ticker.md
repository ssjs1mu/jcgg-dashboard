# F&O build-up ticker (Buzzer + office PC)

Status: built 2026-12-21. Asked by Joshi: build-up ticker both on the Buzzer page and on the office PC.

| Part | Where | State |
| --- | --- | --- |
| Live OI robot | C:\JCGG-Sync\jcgg_sync\fnolive.py (task "JCGG FnO Live", 09:10) | NSE 403 fixed 21-12 (curl_cffi -> hidden Chrome -> urllib); all F&O stocks via OI-spurts + EOD close; posts backend `fno_live_set` |
| Office-PC window | C:\JCGG-Sync\jcgg_sync\fnoticker.py, FnO_Ticker.bat | Always-on-top scrolling strip; reads logs\fno_ticker.json; auto-opened by the 09:10 task; header red when data > 7 min old |
| Buzzer strip | buzzer.html (`foTk`) | Reads backend `?action=fno_live` every 2.5 min, trading days 09:10-15:45 |

Open / next
- Confirm on the live log that `futures` count is ~200 after the OI-spurts change (was 17-18 from the most-active list only).
- OI-spurts OI for non-most-active stocks may include options (futures-equivalent); fine for go / no-go, not identical to futures OI.
