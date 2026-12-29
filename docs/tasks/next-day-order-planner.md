# Next-Day Sell & Re-Buy Order Planner (ODIN bulk upload)

**Asked by Joshi, 23 Dec 2026 14:16 IST:** for every share net bought today: check the buy price, closing technical levels, next-morning pre-market technicals and stock news, then make a sell-side order file for ODIN bulk order upload, aiming to book more than 3% in each stock. If sold, work out how low it can be bought back next day (technical parameters + opening market mood) and make a buy file for ODIN if needed. "Show sample" first; ODIN bulk order format to be shared by Joshi.

## Sample (23 Dec 2026, 14:30 IST)
- Files: Drive folder "Joshi's Corner - Next-Day Order Planner" → Order_Plan_SAMPLE_23-12-2026.xlsx (sheets Plan, Levels, ODIN Sell, ODIN Re-Buy, Rules) + .png picture.
- Today's trades were not reachable from the build session (robot data lands after day end; data/trades.json is from 20-11). Sample uses 3 trading-marked scrips with illustrative buys on 22-12 (APOLLO 418, HAL 5,745, VEDL 223.50; 5 accounts equal qty) and real EOD 22-12 levels from JC_ClientView.json, real 23-12 opening mood and news.
- Result: APOLLO sell 432.75 (R2, +3.53%), HAL 25 @ 5,947.50 (R3) + 25 @ 6,036.75, VEDL 230.25 (3% floor, weak stock). Re-buy APOLLO 416.65, HAL 5,741.50 (dip only), VEDL WAIT (downtrend).

## Rules (draft, for Joshi to tune)
1. Net bought = buys today − sells today per client (delivery); buy rate = today's average.
2. 3% floor = buy × 1.03 (~2.8% after charges). No sell order below the floor.
3. Closing levels: classic pivots from today's H/L/C (P, R1-R3, S1-S3), 50/200 DMA, previous week high/low, RSI 14.
4. Hurdles = resistances between buy and floor (listed, no order there).
5. T1 = first resistance ≥ floor, 0.1% under it; if that is > 1.5% above the floor, T1 = floor.
6. T2 = next resistance (0.1% under). Positive news → 50/50 T1/T2; neutral/negative → 100% T1, T2 standby.
7. Pre-market 8:45-9:10: GIFT Nifty gap, US futures, crude, INR, stock news. Gap-up > 1% + positive news → move T1 to T2; gap-down > 1% / bad news → keep T1, show SL flag.
8. Protective SL = 0.3% under min(S2, day low) — caution flag only, never auto-placed.
9. Re-buy (after the sell fills): supports ≥ 2% under T1 (P, S1, S2, DMAs, week low, known issue price); limit at the upper support.
10. Arm re-buy only if the next open is flat/up and the lower support holds for 15 min. RSI < 40 + below DMAs → WAIT; RSI > 70 → dip only.
11. Self-check from the call book: T1 hit / missed per scrip; shift the rule that misses (e.g. buffer 0.1% → 0.3%).

## Plan for the app build (after Joshi's yes + ODIN format)
- Home: Portfolio → Holdings → Recent Trades (LIFO) view already has Bought → Exit / Sold → Buy Back rows (see portfolio-recent-trades-lifo.md). Add a "Next-Day Orders" button there that applies the rules above to today's net buys and downloads the ODIN bulk file (one row per client, equal qty), plus the re-buy file.
- Keep all existing LIFO view features; nothing removed.

## Run on real data (24 Dec 2026, Joshi: "run the same advisory ... T+5 list ... sell today at what rate, bought back tomorrow at what rates ... sell today or wait ... weekly / monthly settlements"; plus swap stocks if some are kept)
- Data: Drive "portfolio state" save 24-12 09:45 (trade book to 23-12, ledgers) + JC_ClientView.json (holdings + EOD 23-12 levels). Ageing re-done the app's way (pf-core ageing): 8 clients T+5 (S1MU001 family), S1MU058 T+4 (42.0 L).
- Rules: Weak (close < 50 DMA & RSI < 45, or < 200 DMA) sold first, then Normal; Strong (> 50 DMA, RSI >= 55) and oversold (RSI <= 32) = Wait; target = overdue x 1.02; shortfall -> swap Investment weak/normal holdings (sell today, buy back 28-12). Sell limit: weak = pivot, normal = R1 x 0.999 capped +0.8%, strong = R1; fallback market at 2:30 PM. Re-buy 28-12: weak min(S2, sell -3%), normal min(S1, -2%), strong min(P, -1.5%).
- Calendar: 24-12 BSE weekly expiry; 25-12 trading + settlement holiday (today's sells settle 28-12); 29-12 NSE monthly expiry; 31-12 BSE monthly expiry.
- Result: all 8 T+5 targets covered by weak Trading stocks; no swap needed; HAL kept (strong) with 3% sell day orders. Files: Liquidation_Plan_24-12-2026.xlsx/.png in the Drive folder.

## CMP rule + Monday plan (24 Dec 2026 10:20 IST; Joshi: sell Monday likely better after a weak pre-holiday day; "always advise should be on cmp not previous day")
- Every rate from live CMP (app's Q / Live Money Flow / Advisor), never the previous close. Plan B: sell next session (Mon 28-12) at R1 within CMP +0.8%..+2% if 3 of 5 open checks pass (GIFT Nifty +0.3%, S&P not -0.5%, Brent < $82, DXY <= 106.5, USDINR <= 93); weak open -> floor CMP -1% / market by 9:45. Plan A (sell today) only for clients whose sellable holdings cover the target < 1.5x (S1MU033, S1MU034, S1MU056 in the Excel run). Re-buy the day after the sale.
- App: 📋 Scrip-Wise Advice in the Liquidation list (build 2026-12-24a), see portfolio-liquidation.md.

## Status
- 23 Dec 2026: sample shown (Excel + picture).
- 24 Dec 2026: run on real data (T+5 liquidation + HAL 3% + APOLLO buy-back). ODIN format still to come; app button not built yet.

## ODIN format received + app export (28 Dec 2026, build 2026-12-28f)
- Joshi sent SSJ's BULK UPLOAD.csv (Rakesh Saini via Durgesh, 28 Dec). Copy: Drive "Joshi's Corner - Next-Day Order Planner" / ODIN BULK UPLOAD format (SSJ, 28-12-2026).csv.
- NSE section, 21 columns: Reference No. (serial), Book Type (1 RL, 3 SL, 4 RETDEBT, Mkt), Buy / Sell (1 buy, 2 sell), Symbol, Series (EQ), Instructions (1 Day, 2 GTC, 3 GTDays, 4 GTDate, 5 IOC), GTDays / Date, Special Terms, MF Qty, Price, Trg Price (SL only), Quantity, Disclosed Qty (min 10%), Participant, Pro/Client (2 client), a/c No. (client id), Remarks (13 chars), Order Number, Product Type (1 Margin, 2 Delivery, 3 MTF, 4 PTST), Group ID, Filler.
- BSE section has its own 14 columns (B/S, Quantity, Disclosed, Symbol, Price, Client Id, Retention EOTODY/EOSTLM/EOSESS, Institution CLIENT, Order Type L/M/S, Product, Remarks, Group ID, Trigger, Filler) - not exported yet.
- SSJ's sheet has headers but no order rows, so it is not known whether ODIN wants the NSE + header lines: the export makes data rows only, with a tick for the header lines.
- App: one function `odinPop(orders, title, tag)` / `odinCsv` in portfolio.html (one place). Opened from:
  1. Holdings → View: Recent Trades (LIFO) → tick rows (box at the left, header box = all) → 🧾 ODIN File (n). One line per client at its open qty; Bought → Exit rows sell, Sold → Buy Back rows buy; price = Exit / Buy At (CMP if no advice).
  2. ⚠ Liquidation - Clients → 📋 Scrip-Wise → 🧾 ODIN Sell File. One line per client and scrip of the plan; Sell Today clients at the Sell Today limit, others at Next Session Sell (CMP if no pivots).
- Pop-up: tick / untick each order, edit Buy / Sell, Qty, Price, Product, Remarks; shows price vs CMP; ⬇ Download ODIN File → ODIN_<tag>_<dd-mm-yyyy_hhmm>.csv. Limit, Day, NSE only. Placing the orders stays Joshi's in ODIN.
- First real file (by hand, same format): ODIN_Liquidation_Sell_29-12-2026_NSE.csv - 37 sells for S1MU001, 003, 027, 033, 034, 050, 056, S1MY003; rate = 28-12 pivot R1 capped at close + ½ ATR 14; S1MU003 HINDCOPPER 540 → 640 for cover.

## Status
- 28 Dec 2026: ODIN format in; export built (build 2026-12-28f). Open: Joshi to import the first file in ODIN and say whether the header lines are needed; BSE section if ever needed.
- 29 Dec 2026 (build 2026-12-29a): ODIN's bulk upload takes .upl, not .csv (Joshi). Export saves ODIN_<tag>_<date_time>.upl (same comma lines). .upl copies of the 29-12 file put in the Drive folder.
- 29 Dec 2026 (build 2026-12-29b): Joshi checked the .upl ODIN called corrupt: Remarks must be 13 characters (file had 12 with spaces), Product Type blank or 1 (file had 2). Export now writes Remarks as 13 letters / digits, no space: tag (LQ liquidation, EX exit, BB buy-back) + ddmmyy + 5-digit order number, e.g. LQ29122600001; Product Type blank by default (dropdown Blank / 1-4). Other 19 columns checked against the sheet, unchanged. v2 .upl files for 29-12 in the Drive folder (limits CMP 12:45 IST + 0.3% capped at day high; S1MU034 ASHOKLEY 869 -> 900).
