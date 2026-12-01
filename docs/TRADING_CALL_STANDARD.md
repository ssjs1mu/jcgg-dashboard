# Trading Call Standard (call-std.js · pipeline/call_std.py)

One format for every call: Watchlist, Portfolio (stock pop-up, holdings call cell, alerts order), Pivot Calculator, Tomorrow's Calls.

| Part | Rule |
|---|---|
| Structure | HH-HL run (≥2) = fresh up-leg · LH-LL run (≥2) = pullback / down-leg · an inside bar pauses the run · run up to the previous bar is kept while today's bar forms |
| O=H / O=L | Read in context (last 5 bars): O=H after a rally / at a 5-bar high = **TOP** (bearish) · O=H after a pullback into support = **BASE** (turn up follows) · O=L at a base = bullish |
| Volume | Breakout bar = ≥2x 20-day volume with a 3%+ move (last 10 bars) · move on <0.8x volume = weak · ≥1.3x = flow |
| Trend | EMA 9 > 21 > 50 stacked · RSI 45-65 room (BUY), >75 hot, <25 cold |
| Plan A | BREAKOUT: entry R1 (3-bar high) +0.1% · SL below last low / EMA 9 · trigger close above R1 on ≥1.3x volume |
| Plan B | DIP: entry S1 (3-bar low) +0.5% · SL below S2 (10-bar swing low) · trigger holds S1 with a green / O=L candle |
| NOW | entry at live price · SL just beyond S1 (cancel level), 0.6-3 ATR · used by the call books |
| Cancel | close below S1 (BUY) / above R1 (SELL) |
| Targets | 1R / 2R / 3R, each snapped to a swing high, R1, 20- or 60-bar high within 0.35R |
| Points | HH-HL +8 per extra bar (max 24) · O=H top −10 · confirmed base +8 · O=L +8 · volume breakout ±10 · weak move ∓6 · EMA stack ±8 |
| Rank (sort) | conviction × 0.5 + money-flow speed (volume x ATR %, max 8 → 30) + closeness to entry (≤3% → up to 20) · AVOID sinks |
| Badges | HH-HL ×n · LH-LL ×n · O=H top / base · O=L · Vol breakout / breakdown · Low-vol rise / fall · Vol n.nx · 9>21>50 · RSI room / hot / cold · Inside bar · Near 60D high / low · ≤1% to entry · Fast money |

Thresholds can be overridden from the master sheet (jc-params.js keys STD_*: STD_VOL_BO, STD_VOL_WEAK, STD_VOL_HI, STD_W_HHHL, STD_W_OH, STD_W_REV, STD_W_OL, STD_W_VOLBO, STD_W_WEAK, STD_W_STACK, STD_SL_MIN_ATR, STD_NEAR_PCT, STD_EXEC_PCT, STD_FLOW_FAST).
Source study: APOLLO, 06-Nov to 01-Dec-2026.
