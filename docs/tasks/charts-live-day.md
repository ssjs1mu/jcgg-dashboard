# Charts - today's candle from the live quote

**Ask (Joshi, 22 Dec 2026):** "the charts in the app and client link don't show the right pictures... Apollo high is 419.15 but chart shows 418.30 max high for today".

## Cause (checked 22 Dec, ~12:25 IST, Apollo Micro Systems = APOLLO.NS)
- Live quote (backend `action=liveq`): open 418.45 · high 419.15 · low 410.65 · LTP 410.85. Yahoo daily bar agrees.
- Yahoo 5-minute bars: first bar opens at 417.75 (the previous close) with high 418.30. Yahoo's 5 / 15 / 60-minute bars leave out the 09:15 opening-auction trade, so the day's high made at the open never shows on intraday charts.
- The daily chart keeps the bar it loaded (client page `BARS`, Portfolio `HIST` load once per page), so today's candle stays at the high / low of the moment the page opened.

## Fix (build 2026-12-22g)
- `jc-chart.js` v12: `JCChart.liveDay(bars, q, daily)` and `JCChart.liveq(backend, 'SYM.NS')`. Option `live` on `JCChart.mount`:
  - Daily: today's bar takes the exchange open / high / low / LTP (added if missing).
  - Intraday: the first bar of today opens at the real open; the last bar closes at the LTP; a day high / low missing from the bars goes on the first bar when it is nearer the open (auction spike), else on the last bar.
  - Re-reads the quote every minute in market hours (09:15-15:35 IST, page visible) and redraws only when O / H / L / LTP changed.
- Used by the client page chart, Buzzer pop-up and Calls pop-up charts (`live:` option), and the Portfolio script pop-up SVG chart (`chartSVG`, from `QF` live quote rows).
- Bars loaded from Yahoo are never changed in place (copies only), so RSI / pivots / other users of the cached history are unaffected.

## Not changed
- Dashboard market chart (index.html, own GitHub data job + snapshot), Trail, Calculator, TradingView pages.
