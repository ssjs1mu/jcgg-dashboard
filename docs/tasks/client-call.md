# 📞 Client Call dashboard (clientdesk.html)

Status: first version live 2026-12-30 (build 2026-12-30a). Asked by Joshi: pick the client who is calling, see the whole summarised portfolio at once with live rates, advice per holding, loss recovery, chart window, X-ray, deep scan, money flow and a family dashboard. "Will further enhance if required."

| Part | Notes |
| --- | --- |
| Data | pf-core.js (same numbers as Portfolio). Read-only: writes no portfolio data; only `jc_cc_rec` (last clients) and `jc_held` in this browser |
| Rates | backend `liveq` every 10 s for the scrips on screen, 30 s after 10 idle minutes, minute feed (jc-feed.js, no quota) for any rate missing or over 90 s old, nothing when off screen; daily bars `dailyb` once a day per scrip (IndexedDB `jc-hist`, shared with Portfolio) |
| Advice, recovery | `hold-advice.js`. `act()` repeats client-scan.js `act()`: change both together. A Fall Watch alert overrides the row |
| Family | Family label (Portfolio, Clients) or the members ticked for a client link (`jc_pf_cvfam`) |
| Deep Scan | jc-stock-analyst deep.js, runs by itself after load; skipped for scrips that moved over 10% that day |
| Money flow | Close location in the range x traded value: estimate, not order book |

Open: Joshi to check with real clients; client names are not in the picker (codes and family only).
