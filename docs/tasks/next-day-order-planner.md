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

## Status
- 23 Dec 2026: sample shown (Excel + picture). Waiting for Joshi's ODIN bulk-order format and his word on the rules.
