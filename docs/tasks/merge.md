# Merge The Two Market Apps

Goal (Joshi, 14 Dec 2026): one place per feature across jcgg-dashboard and jc-stock-analyst, minimum menu space. Approved: "ok go ahead and merge without loosing my portfolio data and scheduled task".
Before / after pictures: Claude artifact "Two Market Apps Merge: Before And After".

## Rules for this work
- Portfolio data (localStorage / Drive keys of portfolio.html, pf-core.js) is never touched or migrated.
- Schedules, Apps Script triggers, GitHub Actions and Telegram pushes are never touched.
- Every page keeps its file name and address: client Telegram links, booklet paths, compliance.html#s13, tv.html, trading.html redirect, buzzer.html (NextCalls post) must keep working.

## Step 1 — done 2026-12-14: ☰ menu 9 → 6
| Before | After |
| --- | --- |
| Macro Dashboard · Index Movers · Buzzer · Pivot Calculator · Portfolio Audit · Portfolio · Reports · AP Compliance · Schedules | MARKETS ▸ (Macro Dashboard, Index Movers) · Buzzer · Pivot Calculator · PORTFOLIO ▸ (Portfolio, Portfolio Audit) · Reports · DESK ▸ (AP Compliance, Schedules) |

- Only `appbar.js` changed (GR groups, `#jcSub` tab strip beside ☰ for the pages of the group on screen). Groups open on mouse hover or tap; on phones they open below the group name.
- No page file moved or changed; `PG` (the list of pages that share the header / frame) is the same.

## Step 2 — done 2026-12-14: Today's Schedule on Dashboard Reports
- `reports.html` shows a read-only "🗓 Today's Schedule" card above the booklets: time, report, today's state (Published / Due / Generating / Missed / weekend), latest booklet with Open and PDF.
- Read from the Stock Analyst `schedules.json` and `reports/<id>/index.json` (same files the Analyst board reads). Nothing writes to a schedule.
- The Analyst's own Schedule Board stays for now; remove it from the Analyst menu once Joshi has used the Dashboard card.

## Step 3 — done 2026-12-14: call pages as Buzzer tabs (choice 1)
- `buzzer-tabs.js` (v1, loaded by buzzer.html) adds a tab strip: 🔔 Live Calls (default, the Buzzer itself) · 🎯 Today's Calls · 📒 Our Recommendations · 📊 Radar P&L.
- The call tabs load `../jc-stock-analyst/?embed=1` once in a frame and open its pCalls / pRecs / pRpnl panel (`showTab`); the Analyst's own cross-links inside the frame move the Buzzer tab too.
- Deep links: buzzer.html#calls, #recs, #rpnl. buzzer.html with no hash = Live Calls, so the NextCalls post and old links are unchanged.
- The Analyst keeps its own Calls sub-tabs for now; take them out of the Analyst Dashboard group once Joshi has used the Buzzer tabs (menu.js: an id left out of GROUPS reappears as its own View entry, so hide it rather than just dropping it).

## Choice 2 — done 2026-12-14: Live TV only in the Dashboard header
- jc-stock-analyst commit b3e56a9: `dashboard.js` (v41) `SHOW_TV = false` hides the 4-channel Live TV tile on the Analyst board; its market-session lines stay. Set it back to true to restore.
- The Dashboard header player (appbar.js) and tv.html are unchanged, so TV still plays on every Dashboard page.

## Choice 5 — 2026-12-14: old booklets to the archive (Joshi: older than 15 days, by default)
- The Stock Analyst already has the Drive archive (ReportsArchive.standalone.gs + archive.yml / archive_prune.py, 15-day rule) but it was never switched on: data/archive.json has no web-app URL. Sector Digest added (jc-stock-analyst ce2121d). See jc-stock-analyst docs/tasks/archive.md.
- reports.html: 📅 Booklet Calendar with direct downloads (site or Drive).
- Waiting on Joshi: one-time Apps Script setup and the /exec URL.

## Next
- Choice 3 (market tiles split): asked Joshi first, since it takes tables off the Macro Dashboard.
- Waiting for Joshi's own yes: retire trading-lab / calls / market-lab; old booklets to Drive; one shared top menu.
