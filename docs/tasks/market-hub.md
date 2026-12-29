# Market hub (hub/hub.json)

Asked (Joshi, 29 Dec 2026): one place on GitHub that collects news, global, commodity and currency moves, where money is flowing and at least 3 months of coming events; reports read it and show only what is relevant.

| Part | File |
| --- | --- |
| Builder | `pipeline/hub.py` (uses the readers of `pipeline/macro.py`) |
| Timer | `.github/workflows/hub.yml`, started by ticker.yml: trading days 07:02-23:47 every 15 min, otherwise hourly |
| Output | branch `hub`, file hub.json (about 50 KB): mkt, flow, hist, news, events (120 days), macro, chk |
| Readers | advisor.js `macroData()`, client-mkt.js `hubLoad()` |

- A part that cannot be read keeps its last copy; `chk` gives each part's last good read.
- "Stronger / weaker" sectors = price move minus the Nifty's, not measured money; FII / DII are the exchange's daily net figures.
- Calendar: policy dates from macro.py, data weeks from ForexFactory, results from NSE, holidays from the NSE list in pf-core.js, monthly expiry = last Tuesday, India CPI on the 12th marked expected.

## Decision, 29 Dec 2026: booklets and 7-Point Report stay separate
Joshi: merge only if needed for best performance, else avoid. Not merged:
- No failed run in their published history (morning 70, evening 52, 7-Point 25 entries).
- They read prices at the minute they run; the hub copy can be up to 15 minutes old.
- The 7-Point Report uses the exchange's end-of-day files (delivery, bands, F&O OI), which the hub does not carry.
- Separate sources mean a hub fault cannot stop a report.
