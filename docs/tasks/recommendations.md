# ⭐ Recommendations (Portfolio → Reports → ⭐ Recommendations)

Asked (Joshi, 23 Dec 2026): "a recommendation page where stocks i recommended will be added with date, script, rate and the app should automatically feed CMP, P&L %, tenure, all corporate actions after buy date and with all combined the return % and XIRR value ... this data should be shared as link for dummy as client link ... for client views".

| Part | File |
| --- | --- |
| Maths, feeds, table, tiles, 🎁 pop-up (shared by both pages) | `reco.js` (`JCReco.mount / refresh / calc / quote / xirr`) |
| Entry (Date, Scrip, Rate, optional Exit Date / Exit Rate), edit, remove, dummy link box, 👁 Preview | `portfolio.html` → `rcTab` / `rcBind`; list `jc_pf_reco`, title `jc_pf_recot` (both travel with the Drive copy) |
| Dummy link push | `portfolio.html` → `cvPush`: link code `RECODEMO` gets `{demo:1, reco:{t,l}}` only (no holdings, no ledger) |
| Client view | `client.html` → `paintReco` (list-only link / `?preview=reco`), `recoSec` / `recoMount` (a link that has holdings and a list) |

| Rule | Detail |
| --- | --- |
| CMP | Free GitHub price file (heat branch, Nifty 500); backend `liveq` only for scrips missing there (max once a minute); exit rate for a closed pick |
| Corporate actions | `data/corpact.json` (NSE, ex-dates from 01-04-2022); counted when ex-date is after the buy date and on or before exit / today; upcoming ones listed, not counted; picks dated before the file also get Yahoo split / dividend events (cached a day) |
| Bonus a:b / split FV x→y | shares × (a+b)/b / × x/y; Adj Rate = rate ÷ shares |
| Dividend | Rs per share × shares held on the ex-date |
| Return % | (CMP or exit × shares + dividends) ÷ rate − 1 |
| XIRR | cash flows: buy, each dividend on its ex-date, value today / at exit; not shown under 30 days |
| Combined | equal Rs 1,00,000 notional per pick; Return % and XIRR on all cash flows together; Winners, average tenure |
| High / Low After Buy | Yahoo daily highs / lows (split and bonus adjusted) from the day after the buy date to the exit date / today, with date and % against the Adj Rate; today's live CMP laid over it; cached on the device (open 3 h, closed 30 days) |
| Rights / buy-back / other | listed in the 🎁 pop-up, not counted |

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-23 | Client view: Upcoming Market Events first, Recommendations (past picks) below (Joshi; build 2026-12-23h) | Done |
| 2026-12-23 | High After Buy / Low After Buy columns (Joshi). The list is kept apart from portfolio holdings; the dummy link is only to show anyone who asks how a client view looks, not for real clients (Joshi) | Done (reco.js v6) |
| 2026-12-23 | Built: tab, maths, dummy link RECODEMO, preview, client view (build 2026-12-23g, reco.js v4) | Done; dummy link to be created by Joshi (needs his passcode) |

Open:
- Create the dummy link (🔗 Create Dummy Link) and check it on a phone.
- Joshi (23 Dec): the dummy link is only for showing what a client view looks like; it will not be shared with clients.
- Compliance: a client-visible list of recommended stocks with returns may count as research / advice; confirm with SSJ Finance compliance before real clients get it. Title is editable (e.g. "Watchlist").
- Built 28 Dec 2026: per-link tick in Clients → 🏷 Shows; the client sees status badges (Open / Closed, Return %), the full table opens from them. Off until ticked.
- Not built (offer): quantity / amount per pick instead of equal weight.
| 23-12-2026 | reco v7 / build 23i | Closed picks: High/Low After Buy put back in exit-day rupees when a bonus or split came after the exit (e.g. HDFCBANK 1:1 bonus Aug 2025). |
| 23-12-2026 | reco v8 / build 23j | High/Low After Buy wait for the corporate-action file, so no first-second flash of % against an unadjusted rate. |
