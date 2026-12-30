# Client view links (client.html)

Asked (Joshi, 15 Dec 2026): an interactive link from which a client can only view his holdings and the pivot report on his scrips, updated automatically whenever the portfolio is updated.
Decided: holdings + levels only (no calls / actions, safer for compliance) · secret link + 4-digit PIN · managed in Portfolio → Clients tab.

| Part | File |
| --- | --- |
| Backend (keys, PIN hashes, snapshots in Drive file JC_ClientView.json) | `tools/backend-client-view.gs` - paste into the JC_STOCK_URL Apps Script project, 2 hook lines in postRoute_, deploy new version |
| Manage links + auto push | `portfolio.html` → `cvCell` / `cvLoad` / `cvPush` / `cvLevels` (Clients tab column) |
| Market panel | `client-mkt.js` (mood, heat map, sectors, draggers, world tables) |
| Events | `pipeline/events.py` + `.github/workflows/events.yml` (hourly → branch events) + hand-kept `data/events.json` |
| Alerts ticker | `client-alerts.js` |
| Client page | `client.html` (no data in the repo; cv_get with key + PIN) |

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-15 | Built: backend add-on, Clients-tab link column, snapshot push, client page | Done (build 2026-12-15r) |
| 2026-12-15 | Backend installed in Apps Script "Claude · JC_STOCK_URL": new file ClientView.server.gs; hooks in Code.gs postRoute_(b) - `cv_get` public line after `var a`, `/^cv_/` block (admLocked_ + admOk_ check) before the `/^(cl_\|tg_)/` block; deployed Version 40. Live check: cv_get → "link not active", cv_list without passcode → "not authorised" | Done |
| 2026-12-15 | Family links (merged holdings, common scrips once, member split), ledger balance confirmation with T+4 / T+5 / T+6, chart + Daily / Weekly / Monthly pivot calculator on tap | Done (build 2026-12-15s) |
| 2026-12-15 | Tap a scrip: member-wise holding (qty, avg, cost, holding cost, CMP, value, P&L / % on cost and after holding cost) + latest news (7 days) | Done (build 2026-12-15t) |
| 2026-12-15 | Smoky multicolour restyle, tree-logo loader, script search → Pivot Calculator pop-up (calculator.html?embed=1), Full Pivot Report on a tapped holding | Done (build 2026-12-15u) |
| 2026-12-15 | Full width + phone friendly; right 1/4 Market Pulse panel (mood, India heat map, indices, top / bottom 5 sectors with movers, index draggers, global, commodities, currency, bonds) as folding tabs | Done |
| 2026-12-15 | Link window: link client = family head, tick members (any clients), PIN in the same window; Family (n) button to edit | Done (build 2026-12-15v) |
| 2026-12-15 | Greeting (Greet As), festival wish, holiday blink 3 trading days ahead, live clock, ledger fold, Family tag, Buzzer chart (jc-chart.js), 30 s prices | Done (build 2026-12-15w) |
| 2026-12-15 | 5 m chart, after-close price updates 15:35 / 15:50, Upcoming Market Events table (IST) | Done |
| 2026-12-15 | Trading / Investment / Non-Trading folding tables, Live Alerts ticker, futures + open/closed dots + price times, snapshot every 15 min off-hours | Done (build 2026-12-15x) |
| 2026-12-16 | Link holdings from the DP statement + previous-day buys marked ⏳ Not In DP (buy date, qty, rate on tap); push after every upload and fetches the link list itself (JCGG-Sync browser); client page re-fetches every 5 min on trading days 8:35 AM-6:30 PM and on return to the page | Done (build 2026-12-16a) - live check below |
| 2026-12-16 | Not In DP on its own row (holdings and member table, buy date, qty, rate); Live Refresh fetches holdings too; page reloads itself on a newer build (version.json, build in script addresses via bump.sh); older Portfolio pages stop pushing links (build 2026-12-16b) | Done, live check pending the Portfolio app's next push |
| 2026-12-16 | Not In DP rate = delivery buy only (same-day sells close the earliest same-day buys); Avg Rate on the in-DP row and member table = FIFO over DP + Not In DP together (Joshi; build 2026-12-16c) | Done, checked locally with the 16-Dec S1MU058 snapshot |
| 2026-12-16 | Unmarked = Trading in link sections; header Pivot left + "Joshi's Corner presents Guest / Personalized Dashboard" centre; PIN logo; Greet As saved with the portfolio (jc_pf_cvsal) so the name shows from every push (Joshi; build 2026-12-16d) | Done, checked locally with the S1MU058 snapshot (desktop + phone) |
| 2026-12-16 | Link update timing assured (push ~3 s after any portfolio change incl. marks / hand edits; page checks every 2 min); feeds ~1-1.5 min; last-refresh stamp on every table; 📖 Guide pop-up (Joshi; build 2026-12-16e) | Done, checked locally (desktop + phone, no errors) |

| 2026-12-16 | 🙈 Hide Amounts / 👁 Show Amounts button: masks rupee amounts and quantities (tiles, ledger, holdings, member table); prices, %, levels stay; remembered per device (Joshi) | Done (build 2026-12-16l, live 16 Dec) |
| 2026-12-22 | 🏷 Shows per link: tick Trading / Investment / CMAK / Suspended, rest hidden before the push; CMAK Holdings group on the client page; S1MU003 = CMAK only (Joshi; build 2026-12-22p) | Done |
| 2026-12-22 | ➕ Create Link asks which marks the new link shows (same tick boxes as 🏷 Shows) (Joshi; build 2026-12-22q) | Done |
| 2026-12-23 | Header: scrip search box removed (the Advisor has its own Scrip box); 🌊 Live Money Flow beside the Advisor button (Joshi; build 2026-12-23h) | Done |
| 2026-12-24 | 🎂 Birthday / anniversary wishes: columns + entry box in Clients (`wsDlg`, `wsCells`, `wsPush`, key jc_pf_wish), gift pack → greeting on the link (`wishes.js`, `wishAuto` in client.html), backend `cvWish_` gives only today's wish; `cv_list` answers ws:1, without it no wish is pushed (Joshi; build 2026-12-24m) | Done, live (backend Version 45, 24 Dec 14:08; round trip checked with a dummy link: only today's wish comes back) |
| 2026-12-24 | Birth dates of all clients from the back office Client Master: `wsImport` (app side) live; robot side C:\\JCGG-Sync jcgg_sync/clientmaster.py + Fetch_Birthdays_Now.bat (Joshi types the CAPTCHA). Joshi's rule: client data only in Drive, never GitHub, never a date on the client link | App side done; first robot run pending |
| 2026-12-24 | RECODEMO dummy link never got its Recommendations list: the blank-view guard in cv_push skipped a view with no holdings; views with a `reco` list now pass (backend Version 46) | Done |
| 2026-12-28 | 📚 Booklet badges (newest blinks) + ⭐ recommendation status badges, one pop-up with Back / Close (`client-desk.js`); ⭐ only on links ticked in 🏷 Shows (`cvRcOn`, key jc_pf_cvreco) (Joshi; build 2026-12-28a) | Done |
| 2026-12-28 | 🎊 Season's Greetings: strip + full card on festivals and holidays (`festwish.js`, `data/greetings.json`); same rule as the booklets: Muslim holidays are market notices only. **Each December: add next year's moving dates to `data/greetings.json`** | Done to 14-11-2027 + fixed days every year |
| 2026-12-28 | Greetings only on festival days: the 26-31 December Season's Greetings entry removed (Joshi; build 2026-12-28b) | Done |
| 2026-12-28 | Bengali festivals added (West Bengal Government list 2027, Bengali line), pictures dhak / veena / rath; Chhath 2027 added; two festivals on a day open one after the other (Joshi; build 2026-12-28c). Jagaddhatri Puja: next row | Done |
| 2026-12-28 | 📷 Festival photographs on the greeting cards (`PIC` in festwish.js, Wikimedia Commons, credit shown; drawing = fallback) (Joshi; build 2026-12-28d) | Done |
| 2026-12-28 | 📖 About This Day on every greeting card: significance + history (`ABOUT` in festwish.js); Jagaddhatri Puja 7-11-2027 added (18 Nov was 2026) (Joshi; build 2026-12-28d) | Done |
| 2026-12-28 | ✨ What's New on the login screen, once per entry in `client-updates.js` (per link, per device). **Add an entry only for a release clients can see** | Done |
| 2026-12-28 | 💳 Payment Reminder above the ledger (`payHTML` in client.html; `mt` / `od` / `sd` from `cvLed` in portfolio.html): codes with a debit older than T+1 (`PAYF`) see amount, age and bank details (same as client-report.html - change both together); from T+4 (`PAYS`) red liquidation notice, figures change colour slowly (Joshi; build 2026-12-28g) | Done |

Open: first run of the birthday fetch on the office PC. Otherwise none (create the first link from Portfolio → Clients → 🔗 Client Link).
- [x] Live rows inside each market tab; index PCR (EOD) in Indian Indices; GIFT Nifty / India VIX / India bonds: no free real-time source (tested 15 Dec 2026).

| 2026-12-29 | Light redesign (`client-light.css`, build 2026-12-29o): figures and holdings first, no moving backgrounds, 8-column holdings table, own-scrip alerts only, Where Money Is Moving (hub) | Done |
| --- | --- | --- |
| 2026-12-29 | Dark login screen and dark header so the gold logo, brand and PIN are visible (build 2026-12-29p) | Done |
| 2026-12-29 | Ledger Balance Confirmation on top, payment / liquidation notice right below it, so the alert is seen at login; overdue always opens unfolded (build 2026-12-29q) | Done |
| 2026-12-30 | Build 2026-12-30d: prices of all scrips every 15 s (backend, then minute feed, then Nifty 500 file); fact tables from Client Call (`client-more.js`, snapshot fields fy, tr, sec, old from `cvMore()`); big sudden-move alert for scrips held or traded before (`client-fall.js`). Facts only: no signal, advice, recovery plan, what-to-sell or forecast. Marks not ticked for the link stay out of all of it | Done; Joshi to check on a real link |
