# Back-office uploads - catch-up and missing-file check

Code: `pf-core.js` → `catchUp()`, `ledCheck()`, `atMs` / `upAt`; `portfolio.html` → notices (⛔ Back-office files missing today), ⚠ Liquidation - Clients header chip, `pf-catchup` listener, 15-min timer.

Why (21 Dec 2026): S1MU055's 21-12 ledger was downloaded by the JCGG-Sync robot and saved to Drive at 08:38 (its Drive CSV exists) but never reached Joshi's app - the 21-12 credit of 28,408.64 was missing, so the liquidation list showed 46,997.24 instead of 18,588.60. The whole-app Drive copy (`pf_state_save`) is last-writer-wins: a page holding unsaved changes saves over a newer copy without asking when trade / client / ledger counts match (or the page is hidden), dropping uploads made meanwhile. Most likely cause - not proven (the 4 MB state copies were not compared).

Rules (Joshi): no single account may slip the upload; flag any account missing or older than today, visibly.

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-21 | `catchUp()`: loads every newest ledger / DP Drive file that is newer than this device's own upload of that client (2-min margin); ledger replaces its own period, DP replaces the client's holdings, so a reload changes nothing. Runs on Portfolio open, every 15 min on weekdays 08:30-18:00 IST, and right after this browser saves over a newer Drive copy. Result in `jc_pf_cu`. | Done (build 2026-12-21c) |
| 2026-12-21 | `ledCheck()`: after 08:50 IST on weekdays, every client that traded on the previous trading day or has a Drive ledger / DP file of today must have a ledger and DP uploaded in the app today; else a red ⛔ notice (client, type, last upload in app, reason) and a chip on the liquidation list header. | Done (build 2026-12-21c) |
| 2026-12-21 | 21c catch-up loaded nothing (notice flagged 7 of the 8 clients who traded 18-12; all 8 had 08:35-08:38 Drive copies). Upload time now read from the Drive file name (`fT`), backend t only as fallback (ms / s / ISO); ⟳ Load Missing Now button + last-check line in the notice; `jc_pf_cu` in SKIP. | Done (build 2026-12-21d) |

| 2026-12-22 | 22a: S1MU055 shown T+6 though the 08:32 ledger is Cr 2,944.10. Whole-app copies of 08:36 / 08:40 (≈4.305 MB) replaced the robot's 08:34 copy (4.329 MB) - a device holding yesterday's data. Fix: catchUp before every automatic save and before saving over a newer Drive copy; older build never saves; catch-up 2 min till 09:30; "old ledger" mark on liquidation rows; no empty client-link pushes (08:40 push had empty S1MU001 / S1MU058). |
| 2026-12-22 | 22b: `ft` / `entT` true upload times, `stateMerge` / `joinPart` (base hashes `jc_pf_state_kh`), `PF.synced()` gate on client links, `UPBUSY`. Tested on the real 21-12 / 22-12 Drive copies. | Built |
| 2026-12-22 | 22c: `pf_load` took 100 s (limit was 60 s) - timer uses `stateSync`, catch-up only when a client is missing, limit 4 min. | Done |
| 2026-12-22 | 22d: compare-and-save in the backend (`pf_state_head`, `pf_state_save` with `base`), three-way join in the page (`joinPart`, `join3`, `jc_pf_state_b3`), `pf_load` with `types` / `have`. 8 random runs of 5 pages x 20 rounds: no trade, mark or ledger lost. | Done |

**Backend:** Apps Script "Claude · JC_STOCK_URL" version 42 (22 Dec 2026, 11:07). Build 22e relies on its conflict check - never roll the backend back below version 41.

Open:
- First live robot runs with the Drive check (22 Dec 14:30) and the quiet pledge run (15:35): read logs/2026-12-22.log.
- Done 22 Dec: robot reads Drive back at the end of each 08:30 / 14:30 run and repairs; the pledge run never touches the Portfolio (quietpage.py) (C:\JCGG-Sync, jcgg_sync/drivecheck.py).
- Done 22 Dec (22d): the 2-5 s window between a page's read and its save is closed by the backend (`base` / `conflict`).
- Joshi to confirm on 22a that S1MU055 leaves the liquidation list and the robot's 22-12 uploads stay.
- Done 21 Dec: Joshi confirmed S1MU055 shows 18,588.60 at T+6 on build 2026-12-21c (catch-up loaded the 21-12 ledger).
