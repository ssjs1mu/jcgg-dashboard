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

## Next
- Step 2: Stock Analyst Schedule Board as a "Today's Schedule" tab on Dashboard Reports.
- Choice 1: Today's Calls / Our Recommendations / Radar P&L as Buzzer tabs.
- Choices 2-3 (TV only in the Dashboard header; market tiles split) after 1.
- Waiting for Joshi's own yes: retire trading-lab / calls / market-lab; old booklets to Drive; one shared top menu.
