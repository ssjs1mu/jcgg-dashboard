# Portfolio - Trading / Investment / Suspended marks

Asked (Joshi, 16 Dec 2026): every uploaded trade is Trading by default; if the client holds the same stock as Investment, a pop-up asks whether the new buy is Investment, else it stays Trading. A holding whose scrip name is its ISIN with no CMP is marked Suspended automatically - only after checking the last 7 trading days for any traded price (one day with no CMP can be a glitch); checked daily after the 8:30 AM auto sync. Any trade / DP / ledger change must reach the client link at once.

| Part | Where |
| --- | --- |
| Lot mark `C\|SYM@yyyy-mm-dd` (wins over the client mark `C\|SYM`) | `pf-core.js` `lotMark` / `lotKeys` |
| Holdings rows split by mark (part Investment, part Trading); row select changes only its buy dates, folds back when all lots agree | `portfolio.html` holdings grouping, `setRowMk`, `setMk` (whole stock clears lot marks) |
| New-buy check after a trade upload (buys of the last 10 days only), pop-up, pending list `jc_pf_lotask` (Drive-synced, robot uploads asked in your browser) | `portfolio.html` `lotFlag` / `lotAskPop` / `lotAskSoon` |
| Auto Suspended: ISIN-named equity holding (security code 01 - bonds / NCDs and MF units left alone), no CMP → Yahoo lookup by ISIN, any NSE / BSE close in the last 7 sessions = glitch, not marked; marked ones restored to the old mark when priced again; hand marks untouched | `portfolio.html` `suspCheck` / `pxSeen` / `last7`; state `jc_pf_suspchk`, `jc_pf_autosusp` |
| Client link | push ~3 s after any upload / mark change (unchanged); client page now checks every 1 min on trading days (was 2) and on return after 15 s | `client.html` `snapCheck` |

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-16 | Built all three (build 2026-12-16h); tested locally with sample trades: ITC Investment + new buy → pop-up, two rows, Investment answer folds back; ISIN holding with no price → Suspended, restored once a price shows | Done - live check after the next JCGG-Sync run |

Open: liquidation order still reads the client-level mark (a Trading lot of an Investment stock sells with the Investment tier).
