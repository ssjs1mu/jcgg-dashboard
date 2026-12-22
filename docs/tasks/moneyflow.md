# Live Money Flow (moneyflow.html)

Asked 22 Dec 2026 (Joshi): a live money-flow board like a reel he saw; then "go ahead and build the plan dashboard page and client link button should be on top somewhere and should look attractive eye catching".

| Part | Where |
| --- | --- |
| Page | `moneyflow.html` (Markets group in the ☰ menu, beside Index Movers). `?embed=1` = no header, used by the client pop-up |
| Client button | `client.html` header right, first item: 🌊 Live Money Flow (animated) → pop-up `mfPop()` (id `mfm`); its pivot "Full Pivot Report" opens the client page's own `pivotPop` on top |
| Lists | `jc-stock-analyst/data/caps.json` (Nifty 500 + industry, Midcap 150, Smallcap 250) built by `jc-stock-analyst/pipeline/constituents.py caps()`; Large Cap = Nifty 100 from `constituents.json` |
| Quotes | backend `liveq&ttl=60` in two halves (~250 each); `ttl=60` keeps the shared script cache 60 s (backend edit in Code.base.gs / Code.gs, needs a New version deploy) |
| First version / preview | `jc-stock-analyst/flow/index.html`, `flow/preview.html` |

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-22 | Page, menu entry, client button + pop-up, cap filters, Lines By (Traded Value / Volume Vs 10D / Est. Buy-Sell Pressure), pivot pop-up with major S/R (build 2026-12-22f) | Done, checked live |
| 2026-12-22 | Backend `ttl` (60 s cache for this page): 3 edits made in Apps Script "Claude · JC_STOCK_URL" Code.gs (Joshi asked), deployed Version 43 at 12:18 IST, same URL; Money Flow 499 stocks and Index Movers 504 stocks live after it | Done |

Notes: Est. Buy / Sell Pressure is a price-based estimate (close location in the day's range × traded value), not the exchange order book. Real buy / sell quantities would need ODIN market depth from the office PC (like F&O OI).
| 2026-12-22 | Pivot pop-up opens beside the tapped stock (bottom sheet on phones); 📰 news for the tapped stock (Google News via backend fetch, last 3 days, source + time); phone layout of the page and the client pop-up (build 2026-12-22h) | Done, checked live |
