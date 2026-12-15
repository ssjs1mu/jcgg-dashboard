# Portfolio - Today's Liquidation List (slate)

Code: `portfolio.html` → `lqDay()` / `lqDraw()` (Today's List popup), `pf-core.js` → `liquidateNew()` (LIFO plan).

Rules (Joshi): the list is a slate for live positioning only - not trade-book entries, kept in this browser (`jc_lq_slate`), erased 16:00 IST, logged nowhere.

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-14 | Slate columns: Purchase Price, CMP, Live P&L, Qty Sold @ Rate, Sold Value, P&L On Sold | Done |
| 2026-12-15 | ✕ drop a plan share / ➕ Add / Swap Share (any share the client holds) per client; slate keys `x` (added), `ex` (dropped) | Done (build 2026-12-15m) |
| 2026-12-15 | Live re-plan: on any sale typed, balance (net of charges) re-planned LIFO at market value over unsold shares; Qty To Sell updates live (red new / struck first plan); Next Plan Qty column merged into it | Done (build 2026-12-15m) |
| 2026-12-15 | Compact columns; covered client locks (🔒, 🔓 Edit / 🔒 Lock, slate key `uf`); Add / Swap picker table with qty, buy price, CMP, value, P&L, P&L %, last buy | Done (build 2026-12-15n) |

Open: none.
