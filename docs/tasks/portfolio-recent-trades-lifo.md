# Portfolio - Recent Trades (LIFO): what to exit first, what to buy back

**Asked by Joshi, 21 Dec 2026:** "provide an option on LIFO basis to check what was traded last to exit" - then: trades of yesterday and the days before should show first, as a list of open trades; a sale of yesterday (e.g. for liquidation) that needs covering today should show too, so he can decide where to buy. Per row: for a previous-day buy, a suggested sell price / exit advice with targets and stop-loss; for a sale, a suggested buy-back price with targets and stop-loss.

## Where
Portfolio → Holdings → view picker → **View: Recent Trades (LIFO)** (third option beside Script-Wise / Client-Wise; no new tab).
Header filters: **Last 1 / 3 / 5 / 10 Trading Days** (default 5, kept in `jc_pf_lfn`), **Buys + Sells / Buys To Exit / Sells To Buy Back** (`jc_pf_lfs`), and the usual All Holdings / Trading / Investment / Suspended filter (applies to buys). Follows the Client, Family, Referral and script pickers.

## Rules (portfolio.html `lifoData`)
- Delivery parts only (intraday offsets are already closed); transfers in/out and DP-only opening positions left out. Per client + script, in trade order.
- A sell takes the **newest** buy first (LIFO). A buy left open inside the window = **Bought → Exit**.
- The part of a recent sell that came out of holdings older than the window (or had no holding) = **Sold → Buy Back**. A sell that only closed a recent buy is a finished trade and does not show.
- A later buy covers the newest open sell first (the bought-back qty drops off the sell row); that buy also shows as a recent buy to exit.
- Rows group the same date + script + side + price across clients (equal qty per client); the blue client count opens each client's traded / open qty, price, net price and P&L.
- P&L Now: bought = (CMP − net buy) × open qty; sold = (net sale − CMP) × open qty (plus = buying back now is cheaper than the sale).
- T+ = trading days after the trade date (Mon-Fri, holidays not known). The latest two trade dates are highlighted.

## Advice levels (`lifoAdv`) - advisory, not orders
Inputs: Watchlist daily call (`PF.wlSig`: EMA 9/21 trend, score, call entry / SL / T1 / T2), EMA 21, ATR 14, RSI 14, 10-day low / high. Risk unit R = 1.5 × ATR. Hover the advice for the inputs.
- Bought, in profit, RSI ≥ 75: **Book Profit Now** - at CMP, SL CMP − 1 ATR.
- Bought, trend up (EMA 9 > 21, call not SELL): **Hold · Trail SL** (in profit) / **Hold For Recovery** - sell at T1; T1/T2/SL = call levels on a BUY call, else max(CMP + R, 10-day high) / CMP + 2R / max(EMA 21 − 0.25 ATR, CMP − R).
- Bought, trend down, in profit: **Exit Now · Book Profit** - at CMP, SL CMP − 0.5 ATR.
- Bought, trend down, in loss: **Exit On Rise** - sell at EMA 21 (capped at CMP + 1 ATR); T2 = net cost if above; SL = 10-day low.
- Sold, RSI ≤ 30: **Buy Back Now · Oversold** at CMP. Trend down: **Buy Back Lower** at max(10-day low, CMP − 1 ATR). Trend up: **Buy Back Now** at the call entry / CMP. SL / T1 / T2 = call levels on a BUY call in an up trend, else buy − R / buy + R / buy + 2R. "Below <net sale> gains vs the sale" shown under the advice.
- Charts for scripts traded in the last 3 weeks now load too (history()), so sold-out scripts get levels.

Books, contract notes, capital gains and every other view stay FIFO.

## Status
- 21 Dec 2026: built (build 2026-12-21e). Tested with sample trades in node (LIFO matching, buy-back cover, grouping, advice). Live page checked on the new build without client data (needs the Drive passcode).
- Open: Joshi to look at it with his data and say if the advice rules need tuning.
