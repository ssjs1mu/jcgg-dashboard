# Portfolio - Trading / Investment / CMAK / Suspended marks

Asked (Joshi, 16 Dec 2026): every uploaded trade is Trading by default; if the client holds the same stock as Investment, a pop-up asks whether the new buy is Investment, else it stays Trading. A holding whose scrip name is its ISIN with no CMP is marked Suspended automatically - only after checking the last 7 trading days for any traded price (one day with no CMP can be a glitch); checked daily after the 8:30 AM auto sync. Any trade / DP / ledger change must reach the client link at once.

| Part | Where |
| --- | --- |
| Lot mark `C\|SYM@yyyy-mm-dd` (wins over the client mark `C\|SYM`) | `pf-core.js` `lotMark` / `lotKeys` |
| Holdings rows split by mark (part Investment, part Trading); row select changes only its buy dates, folds back when all lots agree | `portfolio.html` holdings grouping, `setRowMk`, `setMk` (whole stock clears lot marks) |
| New-buy check after a trade upload (buys of the last 10 days only), pop-up, pending list `jc_pf_lotask` (Drive-synced, robot uploads asked in your browser) | `portfolio.html` `lotFlag` / `lotAskPop` / `lotAskSoon` |
| ISIN-named → Suspended (22 Dec, replaces the 16-Dec price check): every holding whose scrip name is an ISIN (trade book or DP, any security type) is marked Suspended per client, once per client + scrip (a later hand change stays); moved list in a pop-up and the DP tab's Suspended tile (📋 Moved List) | `portfolio.html` `suspCheck` / `suspList`; state `jc_pf_autosusp` {CLIENT\|SCRIP:{v:2,d,o}}, `jc_pf_suspmoved`, `jc_pf_suspchk` |
| CMAK mark (22 Dec): fourth mark beside Trading / Investment / Suspended; one list `MKO` / `mkOpt` for every dropdown; liquidation and alerts treat it like Trading (sellable, not last) | `portfolio.html` `MKO`, `MKN`, `mkOpt` |
| Marks per client link (22 Dec): 🏷 Shows button on the Clients tab, tick the marks the link shows; unticked holdings never reach the link's file. A member whose lots carry mixed marks shows in full if any ticked mark is among them. S1MU003 set once to CMAK only (`jc_pf_cvt0`). A new link asks for its marks in the ➕ Create Link window (build 22q) | `portfolio.html` `cvTyp` / `cvTypDlg` / `cvPush`; state `jc_pf_cvtypes` {CODE:['C']}; `client.html` GRP C |
| Client link | push ~3 s after any upload / mark change (unchanged); client page now checks every 1 min on trading days (was 2) and on return after 15 s | `client.html` `snapCheck` |

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-22 | ISIN-named → Suspended, CMAK mark, marks per link, S1MU003 = CMAK (build 2026-12-22p); tested in node with sample marks (hand change after a move stays; S1MU003 family link keeps only CMAK rows) | Done - his browser makes the move on first open (data lives there) |
| 2026-12-16 | Built all three (build 2026-12-16h); tested locally with sample trades: ITC Investment + new buy → pop-up, two rows, Investment answer folds back; ISIN holding with no price → Suspended, restored once a price shows | Done - live check after the next JCGG-Sync run |

Open: liquidation order still reads the client-level mark (a Trading lot of an Investment stock sells with the Investment tier).
