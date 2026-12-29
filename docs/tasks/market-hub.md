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
