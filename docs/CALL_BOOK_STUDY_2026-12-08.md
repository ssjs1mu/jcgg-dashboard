# Call-book study - 12 Nov to 8 Dec 2026 (1,052 closed calls)

| Source | Closed | Stopped | Net (sum of % returns) |
|---|---|---|---|
| High Net-worth Trade (HNT) | 638 | 60% | -136 |
| Index-movers day trade (IM) | 295 | 30% | +51 |
| Next-day plan | 107 | 17% | -37 |

* HNT rank 1-3 (the old score's favourites) were the worst: 124 calls, 65% stopped, -51 pts. The score paid for high volume pace, big room and R:R > 3 - i.e. moves already spent.
* HNT at volume pace >= 3x: 60-63% stopped, negative in both halves. Pace 1.5-3x: +14 and +10 pts in the two halves (only band profitable in both).
* IM + HNT(pace < 3): 560 calls, 41% stopped, +75 pts. Sector leader / index heavyweight calls stop only 20-32%.
* 1-month-high and Vol-up-breakout tags: 62-63% stopped. Tight stops (< 1% risk): 60% stopped.
* 40% of all stops had first run +0.5R, 13% +1R: a break-even stop after +1R would have saved about 66 stops.
* Weak days (25 Nov, 27 Nov, 1/3/4 Dec, 8 Dec) were broad-market reversals - no single filter fixed them.

Follow-up (booking study): booking at +1R: HNT all -136 -> -69, pace>=3 -161 -> -104, pace<3 +25 -> +35 (better in both halves). Pace 1.5x-only cap NOT supported: band 2.5-3x was best (+36, positive in both halves). Applied: signals.js book-profit alert (+1R, +0.75R when pace>=2.5).

Applied: HNT pace gate (< 3x) and a new score in pipeline/hn_tracker.py and signals.js. Not applied (needs paper-testing first): break-even stop at +1R, a Friday / gap-day size-down, requiring sector confirmation for breakouts.
