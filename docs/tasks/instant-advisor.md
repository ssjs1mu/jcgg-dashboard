# 🧭 Instant Advisor (header badge)

Status: built 2026-12-22 (build 2026-12-22k, appbar v41, advisor.js v3); client links + face build 2026-12-22l; cartoon look-alike face build 2026-12-22o, appbar v45, advisor.js v7. Asked by Joshi on 22 Dec 2026: a header badge that asks for a scrip and, on submit, scans
the volume footprint, Call / Put build-up and overall technical levels, says whether the scrip is expected to move up or down, gives support /
resistance, and helps decide to remain in or exit a call. It also checks a pending order: a sell filled in part at the day high and the price came
back down - will it return to fill the rest, or modify and sell the rest? (No real order prices are kept in this public repo.)

| Part | Where | Notes |
| --- | --- | --- |
| Badge | appbar.js (`#jcAdv`, header row 2 after the page tabs) | On every page of the one header; loads advisor.js on first tap |
| Engine + pop-up | advisor.js (`JCADV.open(sym)`) | Form: Scrip, Position (Hold / Short / None), Order Price (optional), Entry (optional); Enter = Scan; last 8 scrips as chips |
| Data (on Scan only) | Apps Script backend: `action=fetch` Yahoo 1y daily + 5d 5-min, `action=liveq`, `action=fno_live` (09:10-16:30 trading days); GitHub: `nextcalls/fno.json` (EOD OI), Stock Analyst `stock_stats.json` (delivery %, symbol list) | ≤ 4 backend calls per scan, no timers |

What it shows
- Verdict card: STAY / HOLD WITH TIGHT STOP / EXIT (or BUY / SELL / WAIT for no position) with price levels; stop moves to cost when 1%+ in profit.
- Pending order: Likely / Possible / Unlikely to fill today (till 15:30, ATR room left scaled by time left) and in 1-2 sessions; where to modify the rest (highest resistance below a sell order, VWAP otherwise).
- Support / Resistance: 3 each side; pivots, CPR, weekly pivots, prev / today H-L, VWAP, 5-day volume POC / value area / high-volume nodes, 20-day H-L, EMA 21 / 50 / 200, swing points, 52-week H-L, Call / Put OI walls - merged within ~0.35% (or 0.15 ATR), stars by how many sources agree.
- Levels: long and short stop (15-min close, never deeper than ~1.2 ATR), T1 (today / 1-2 sessions), T2 (2-5 sessions), likely high / low today and reach in 1-2 sessions.
- Volume footprint: volume vs 20D average and pace for the time of day, buy / sell volume (5-min bars), VWAP, day high / low with selling / buying since, opening range, POC / value area, accumulation / distribution days, delivery %.
- F&O: futures and Call / Put build-up, OI changes, PCR, walls, current-month premium, F&O signal (live office-PC reading over EOD). Non-F&O: says cash segment only.
- Why: each factor's vote and the weighted score (−100 … +100): ≥35 strong up, ≥12 up, ≤−12 down, ≤−35 strong down.
- Caution notes (never blocks): thin or heavy volume, rejection from the day high, call / put wall close by, F&O against, RSI stretched, delivery %, data missing.
- Stamp: symbol, scan date-time IST, live quote time. Link: Full Pivot Report ↗.

Client links (22 Dec 2026, Joshi: "client link replace pivot calculator with this instant advisor and give an intellectual face to the advisor")
- client.html: the 🔍 search now asks the Advisor (was 📊 Pivot); the tapped scrip's 🧮 Pivot Calculator section and 📊 Full Pivot Report button became an "Ask The Advisor" card / button, filled with the client's FIFO average cost and Position = I Hold. Client mode: Position is I Hold / Not Holding only, no Full Pivot Report link, footer "for information and guidance, not an order". The client's order price / entry stay on his device. Checked live 22-12-2026 15:16 IST (client.html search, APOLLO, Not Holding: BUY ON DIP / ABOVE, score 15); build 2026-12-22m removed Joshi's own order price from the Order Price hint. Not checked: a real client link with key + PIN (the holdings card).
- Face: original illustration (silver hair, gold spectacles, trimmed beard, navy bandhgala with gold tree pin) in advisor.js `face()` and icons/advisor.svg; shown in the pop-up title, beside the verdict ("Advisor's View"), on the welcome and while scanning (gentle nod).
- Build 2026-12-22l, appbar v42, advisor.js v4.

Open / next
- Joshi to try it on his live calls and say which readings help or mislead; thresholds (score bands, ATR multiples) are in advisor.js `analyse()`.


Advisor face (22 Dec 2026, Joshi sent his photo: "remove background and make a professional look and use as advisor"; he confirmed the photo is of himself)
- `icons/advisor-photo.jpg` (480 px, head and shoulders) and `icons/advisor-photo-96.jpg` (face, header badge). Background cut out (rembg, u2net_human_seg), light grade (brightness +6%, contrast +8%, colour -10%, mild sharpen), navy radial backdrop with a soft gold glow behind the head, round with a #d4a73c ring in CSS. His face is not altered. The original photo is not in this public repo.
- `face()` in advisor.js returns the photo; `icons/advisor.svg` (drawn mentor) is the fallback on a load error.
- 22 Dec 2026, later: Joshi felt his real photo was too prominent and picked a cartoon look-alike instead. `icons/advisor-toon.svg` (drawn by Claude from his photo: glasses, high swept-back hairline, round face, navy suit, white shirt, gold tie, gold tree pin, gold ring). The photo files were deleted from the repo in build 2026-12-22o; `face()`, the header badge and client.html all use the cartoon. `icons/advisor.svg` (older drawn mentor) is still the load-error fallback.

## Client links: technical levels, not calls (23 Dec 2026)
Joshi: "as i am not sebi registered advisor and i dont believe in giving calls but client queries needs to meet on stock trends as there 1st query is kya lagta hai... so instant advisor should be redesigned such that it meets client queries and doesnt neglect the sebi regulations". He chose "Client links only": his own header badge keeps the full view.
- Basis: SEBI RA FAQs (circular SEBI/HO/MIRSD/MIRSD-PoD/P/CIR/2025/105, 23 Jul 2025) - buy / sell / hold views by any method, technical analysis included, are research; exempt: statistical summaries, general market-trend comments, sector / index demand-supply analysis. SEBI price-data circular of 8 May 2026 (effective 1 Jul 2026): a person engaged solely in education must not use the last 30 days' price data to name a security while indicating future price, advice or recommendation. The FAQs don't address Authorised Persons - Joshi to confirm with SSJ Finance compliance.
- advisor.js `renderClient(a)` (used when `JCADV.open(sym,{client:true})`): title "Stock Snapshot · Joshi's Corner · Chart Facts, Not Advice"; Position / Order Price / Entry hidden (`#jaP.cl label.adv`); boxes: Kya Lagta Hai (fact lines), Price & Volume Facts, Averages & Momentum (Facts), F&O Open Interest (Facts), Prices Traded Before (History, Not Targets), Please Read note (not advice; not SEBI-registered IA / RA; no targets, stops or Hold / Exit).
- Never add to client mode: verdict words, bias / score, stops, targets, likely high / low, reach, order fill check, support / resistance or bullish / bearish wording.
- Not changed (outside this ask): the client holdings table's Trend column and S1 / R1 levels, and the Live Money Flow pivot pop-up, still show pivot-based levels.
- **Correction, build 2026-12-23d (Joshi): "the entire frame was not required to change only the advisor part needs redesign no buy sell or avoid, exit advice instead use technical levels to explain its weak below it and next support levels are these, strong above this and next resistance will be this and a proper disclaimer that levels are technical and should be used for trend prediction not a call to trade or invest. for that contact ur advisor".** So: client page wording restored to Advisor (no "Stock Snapshot" labels); the client Advisor title is "Instant Advisor · Technical Levels, Not A Call"; `renderClient` shows Weak below S1 (made of) + next supports, Strong above R1 + next resistances, where price sits, 50 / 200-day averages and RSI; a levels ladder (R3-R1, Now, S1-S3 with stars and Made Of); Price & Volume; F&O OI; the Disclaimer in his terms. The bullets above saying "no support / resistance wording" are replaced by this. Still never in client mode: verdict words, buy / sell / avoid / exit / hold, bias score, stops, targets, likely high / low, reach, order fill check.

## Desired Exit Price and the new advisor badge (23 Dec 2026, build 2026-12-23e, advisor.js v12)
Joshi: "i just wanted to change the advisor badge nothing else from the popup. on top order price move after entry and change the label as Desired exit price. then in advisor badge with levels explain the desire price is achievable or not and if yes then duration or any special trigger required. explain technically which below which levels stock becomes weak and above which becomes strong according to scrip price and market that time of asking".
- Form: Scrip, Position, Entry, **Desired Exit Price** (same `#jaO` input, now after Entry). Client mode still hides Position / Entry / Desired Exit.
- Advisor badge (`badge(a)` in advisor.js, data from `analyse()` → `DX`, `MK`) is a compact rows table: Desired Exit (price, % and ATR from CMP, Reachable / Stretch / Unlikely Now), Time Frame (today till 15:30 / 1-2 sessions / 2-5 sessions / 1-3 weeks swing / over 3 weeks), Trigger Needed (15-min close beyond the strongest level in the way, bias turning, volume ≥ 1.3×, call / put wall, new 52-week high or low, Nifty against the move), In The Way (up to 3 levels with stars), 🔺 Strong Above R1 (made of, next two), 🔻 Weak Below S1 (made of, next two), Market Now (Nifty %, India VIX, stock bias and score), Your Position / Fresh View (the old verdict line, kept). Footer: technical reading of levels at HH:MM IST, not a guarantee.
- Rules in `analyse()`: Reachable = inside today's likely range or 1-2 session reach with bias not against, or bias with the move, ≤ 4 ATR away, at most one ★★ level in the way and not beyond the 52-week range; Stretch = bias neutral and ≤ 6 ATR, or reachable but Nifty is ≥ 0.5% against the move; Unlikely Now = otherwise or score ≤ −35 against. Sessions ≈ ATR distance ÷ net ATR per session (0.7 strong bias, 0.55 bias, 0.35 flat, 0.2 against).
- The separate pending-order strip under the top row is gone: its reading is in the badge now (one place per feature). Every table (Support / Resistance, Levels · Stops · Targets, Volume Footprint, Call / Put Build-Up, Volume Profile, Why This Bias, Caution Notes) is unchanged.
- Nifty (^NSEI) and India VIX (^INDIAVIX) ride in the same `action=liveq` call: still at most 4 backend calls per scan.
