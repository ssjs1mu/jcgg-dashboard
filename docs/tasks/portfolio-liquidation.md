# Portfolio - Today's Liquidation List (slate)

Code: `portfolio.html` → `lqDay()` / `lqDraw()` (Today's List popup), `pf-core.js` → `liquidateNew()` (sell plan; order via `opt.sig` = `lqSig()` in portfolio.html).

Rules (Joshi): the list is a slate for live positioning only - not trade-book entries, kept in this browser (`jc_lq_slate`), erased 16:00 IST, logged nowhere.

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-14 | Slate columns: Purchase Price, CMP, Live P&L, Qty Sold @ Rate, Sold Value, P&L On Sold | Done |
| 2026-12-15 | ✕ drop a plan share / ➕ Add / Swap Share (any share the client holds) per client; slate keys `x` (added), `ex` (dropped) | Done (build 2026-12-15m) |
| 2026-12-15 | Live re-plan: on any sale typed, balance (net of charges) re-planned LIFO at market value over unsold shares; Qty To Sell updates live (red new / struck first plan); Next Plan Qty column merged into it | Done (build 2026-12-15m) |
| 2026-12-15 | Compact columns; covered client locks (🔒, 🔓 Edit / 🔒 Lock, slate key `uf`); Add / Swap picker table with qty, buy price, CMP, value, P&L, P&L %, last buy | Done (build 2026-12-15n) |
| 2026-12-15 | Sell order: signal-weak (daily SELL / STBT / next-day SELL / Wk ↓ below 10-week avg) first → max profit → min loss → BUY / BTST last; LIFO tie-break; tags shown; sold shares kept on list | Done (build 2026-12-15o) |
| 2026-12-15 | ◀ Back between pop-ups (Today's List ↔ Clients Holding It ↔ live chart & call); signal tags / 📈 open the live chart and call | Done (build 2026-12-15p) |
| 2026-12-21 | ⚠ Liquidation - Clients list (`lqMini`): only oldest unpaid debit T+5 and older by default, sorted T+5 first then older; header filter T+5 & Older / T+4 & Older (`LQMIN`, not saved - opens on T+5); ☑ Overdue ticks only the clients shown | Done (build 2026-12-21a) |
| 2026-12-21 | Overdue = back-office rule: oldest unpaid debit T+4+ → due = all unpaid debit T+3 and older (T+1, T+2 left out); checked S1MU045 T+4 200615.09, S1MU058 T+5 3481880.84, S1MU055 T+6 18588.60 (21 Dec ledgers); also client links t4/t5/t6 | Done (build 2026-12-21b) |
| 2026-12-24 | 📋 Scrip-Wise Advice (`lqScrip`, `lqScripCl`, `lqScripData`, `lqLv`): per-scrip sells from each overdue client's liquidateNew plan (overdue + 2%), rates on live CMP (Sell Today = CMP or pivot within 0.5%; Next Session = R1 within CMP +0.8% to +2%; floor CMP −1%; re-buy weak min(S2, −3%) else min(S1, −2%)); Sell Today for clients whose sellable holdings cover < 1.5× the target; click a scrip for the client breakup | Done (build 2026-12-24b: cover leaves out Investment and BUY / BTST stocks) |
| 2026-12-24 | 🧠 Advisory (`lqAdvisory`, `lqAdvProg`, `lqAdvBuild`, `lqAdvShow`): live read with progress pop-up of CMP, indices, VIX, global, commodities, FX, bonds, F&O EOD + live OI, settlement cycle (LQHOL holidays, `lqExpiries`), news; outlook score from the factors read (not-read factors left out); verdict + scrip advice + client swap reserve | Done (build 2026-12-24c) |
| 2026-12-24 | Layout: Liquidation card (`.lqbox`, `.lqhd`, `.lqbar`) holds title, buttons and table; Advisory / Scrip-Wise pop-ups (`.lqw`) wrap text and show every column; news as a table; India VIX row in Factors Read | Done (build 2026-12-24e) |
| 2026-12-24 | Advisory / Scrip-Wise wait for CMP, history and signals of all shares held by the overdue clients (`lqHeld`, `lqCmp`, `lqHist`) - early press gave cover 0 = wrong Sell Today | Done (build 2026-12-24f) |
| 2026-12-24 | Age-band filter (`LQBAND`, `LQB`, `lqIn`; replaces `LQMIN`): T+5 & Older (All) default / T+4 / T+5 / T+6 To T+14 / T+15 & More, with counts; Scrip-Wise and Advisory follow it | Done (build 2026-12-24h) |
| 2026-12-24 | Filter default T+5 only (`LQB='5'`); progress box wraps, ◀ Back / ✕ Close stop the reading; ◀ Back on every pop-up; `redraw()` holds background redraws while a pop-up is open; `.sx.hvy` long tables skip layout off screen | Done (build 2026-12-24i) |
| 2026-12-28 | 🏦 Back Office match: Outstanding AgeWise read by the 08:30 robot (`jcgg_sync/agewise.py`, by hand `Run_AgeWise_Now.bat`), `boCuts` / `boSet` / `boCheck` in pf-core.js, `boChip` / `boPop` in portfolio.html; NSE holidays left out of T+ (`HOL`; add 2028 there and in C:\JCGG-Sync\holidays.json) | Done (build 2026-12-28e) |

Checked 28 Dec 2026 against the back office: every client of the app agrees in balance and age amounts.
Open: first scheduled run with the match is 29 Dec 08:30 - read the AGEWISE lines in the log.
