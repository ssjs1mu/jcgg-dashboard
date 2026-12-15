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

## Step 4 — done 2026-12-15: one Stock Research Report (Pivot Calculator + Stock Analyst)
Joshi, 15 Dec 2026: merge the Pivot Calculator and the Analyst's intraday / short-term / long-term reports; F&O (OI, PCR, current and next month futures, premium / discount to cash); table order intraday → company → short term → long term; keep the best strategies, filter noise; multicoloured 3D infographic look.
- New `research.js` (v1, loaded by calculator.html after call-std.js). `rrHTML()` hands every stock (not indices) to `JRR.html()`; the index market report is unchanged. Pivot Calculator workings stay below the report.
- ① Intraday: 11 strategies vote (pivot/CPR, VWAP, 15-min opening range, O=L / O=H, 5-min EMA 9/21, 5-min RSI, volume pace, prev-day H/L, NIFTY, Buzzer first call, F&O). Call with entry / stop (capped near ½ ATR) / T1-T3 with %, exit by 15:15. F&O block: in F&O or not, lot, build-up, options reading, PCR, call / put walls, current + next month futures, premium / discount, OI and change, rollover.
- ② Company: business, management (Yahoo officers), key fundamentals, last 4 quarters revenue / profit bars, shareholding donut with QoQ, pledge, peers (most specific Nifty sector index by size, else Yahoo similar names; P/E and mcap from one cached `qstat` call).
- ③ Short term / ④ Long term: 11 strategies each; calls from the Trading Call Standard (daily / weekly); a call stands only when the weighted consensus and the price structure agree, and F&O does not stand against it; otherwise WAIT with the trigger. Long term leans on the last quarters' results (Joshi's earlier ask).
- Noise filter: agreeing strategies listed (heaviest first), strong dissent flagged ⚠, weak / silent ones counted as noise. Accumulation signals count only when accum.json shows a measured edge.
- `pipeline/fno.py` now also writes `futs` (per expiry: close, prev close, OI, OI change), `u` (cash close), `lot`, `roll` into fno.json (branch nextcalls). The futures rows appear after the next evening `final` run (19:35 IST); until then the table says so. If the office-PC robot's `fno_live` carries the same keys, the live reading is used.
- Apps Script use per stock opened: 5-min bars every 3 min while the market is open, peers' quote every 10 min, one `qstat` per stock, one recommendations call.
- 2026-12-15 follow-up: pivot tables four in a row, centred table headings, 🖨 Print / PDF on the top bar with an A4 layout (`rrPrintA4`, `A4_CSS` in calculator.html).
- Still open: Analyst's own report page stays as is; retire it from the Analyst menu once Joshi has used this one.

## Step 5 — done 2026-12-15: Pivot Calculator = the single place for stock reports (items 1–9)
Joshi, 15 Dec 2026: "single place for reporting… pivot calculator should be the single point"; build items 1–9; print / WhatsApp share as a trader or investor report; tree-logo progress page with a heart-beat background.
- `research.js` v3: **🗣 Kya Lagta Hai?** house view on top — four cards (Day Trader · Swing Trader 1–4 wk · Short-Term Investor 1–3 m · Long-Term Investor 1–3 yr): view, buy zone / trigger, stop with close type, two targets with %, time, confidence, "view changes if".
- Sections: ① Day Trader (+F&O, news) · ② Swing Trader · ③ Company · ④ Short-Term Investor (new: 50-DMA / weekly-pivot plan, RS vs NIFTY) · ⑤ Long-Term Investor (3-part accumulation, weekly-close floor, 1-yr base / bull scenario, position size by client type, key risks, returns vs NIFTY).
- Rules: no chasing (≥2.5% move with price in the top / bottom 15% of the day range → dip zone or breakout trigger); no intraday call while 5-min data is missing (retry 30 s); intraday targets ≤ 0.5 / 0.85 / 1.2 ATR; cash-only stock with a swing SELL → "avoid / exit longs", not a short.
- Data: NSE-filed quarterly results first (backend `action=nse`, once per stock), Yahoo only if its quarters are recent; next results from the NSE board-meeting list; promoter only from the NSE filing; peer median P/E from the cached `qstat` call; NIFTY history once an hour.
- Share: 🖨 Print / PDF ▾ (top bar and report) → Trader / Investor / Full A4; the PDF waits until all data has loaded. WhatsApp · Trader / Investor and Copy text in English / हिंदी / বাংলা.
- `tree.js` (copy of the Analyst's treegrow.js, logo in icons/jc-logo-3d.png) with a heart-beat glow and ECG line; shown while a stock loads, closes when the report is complete (30 s cap).
- Stock Analyst (ceee516): Generate → Stock Research Report and board clicks open calculator.html#SYM; Master (still built by client-page flows) fixed: no option structures outside F&O, risk line below the lowest zone, no unconfirmed peers.
- 2026-12-15 fix (APOLLO): validated plan builder `mkPlan` / `okPlan` for swing, short-term and long-term cards; long-term parts by weekly ATR (max 12% / 15% deep); tree screen shows rising / falling chart lines instead of the ECG line.
- 2026-12-15: `sendMenu(aud)` in calculator.html — WhatsApp / Telegram / Print chooser; `rrPrintA4(src,aud,via)` returns {blob,name} for via wa / tg (`pdfFrom`: html2canvas + jsPDF from lib/); share via navigator.share(files) or download + wa.me / t.me/share.
- Not checked live: Chrome tools were unavailable this session; tested with Playwright against mocked feeds (page, trader / investor PDFs, Hindi message).

## Next
- Choice 3 (market tiles split): asked Joshi first, since it takes tables off the Macro Dashboard.
- Waiting for Joshi's own yes: retire trading-lab / calls / market-lab; old booklets to Drive; one shared top menu.
