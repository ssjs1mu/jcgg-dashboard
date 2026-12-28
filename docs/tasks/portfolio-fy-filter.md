# Portfolio - Financial Year filter

Asked (Joshi, 28 Dec 2026): FY-wise filter with ALL on the Ledger, Trades and every other Portfolio page, current year by default on every page.

| Page | What the year filters | Always as on today |
| --- | --- | --- |
| Portfolio | Booked, intraday, charges, trade book + Excel, who-placed table, client account flows | Holdings, net worth statement, ledger balance, loss still to recover, return / XIRR |
| Ledger | Entries, totals, charges reconciliation, bills vs trades, client summary (opening b/f + closing) | - |
| Corporate Actions | Actions by ex-date, IPOs by listing date, demergers by ex-date | Upcoming actions show with the current year |
| Taxation & Returns | Booked P&L and tax of the year, where the profit went | Notional P&L and tax if sold today |
| Broker Billing Check | Bill days | - |
| Tally | Sells with no buy | Trade book vs DP |
| Recommendations | Picks by buy date | Client links get the whole list |
| Clients | Trade count | Everything else |
| DP Holdings, Reconciliation | Fixed on ALL (a picture of today / checks on all years) | - |

Code: `FYT`, `FYNA`, `curFY`, `fyV`, `inFY`, `fyTag`, `fyHid`, `fyBar` in portfolio.html. The choice is kept per page until the Portfolio is closed. Status: Done (build 2026-12-28a).
