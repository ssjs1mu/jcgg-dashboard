# Pivot Calculator - Client scan (Holdings Quick Report)

Code: `client-scan.js` (loaded by `calculator.html`), holdings via `pf-core.js` (`PF.loadTrades` → `PF.compute`), signals `PF.wlSig`, PDF via `pdfFrom()` in calculator.html.

Asked (Joshi, 15 Dec 2026): two searches on the Pivot Calculator - client (dropdown) and single script; a client's holdings scanned into a live quick summary report to share as PDF.

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-15 | 👥 Client dropdown, live Holdings Quick Report (tiles, best / weakest, per-stock trend / S1 / R1 / RSI / trading call / investment view / action), 1-min refresh, WhatsApp / Telegram / PDF, row → full report with ◀ Back | Done (build 2026-12-15q) |
| 2026-12-15 | 8-column two-line table (fits A4 portrait), Investment View with 50 / 200-DMA levels, Action with price to act at; scan 8 stocks at a time | Done (client-scan.js v3) |
| 2026-12-15 | Rows in alphabetical order | Done (client-scan.js v5) |

Open: none.
