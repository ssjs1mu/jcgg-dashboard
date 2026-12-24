# Drive clean-up and load speed

Asked (Joshi, 24 Dec 2026): a scheduled clean-up of Drive that keeps the database safe and Drive from filling up; faster loading; slower refresh on Clients and Recommendations.

| Item | Rule | Where |
| --- | --- | --- |
| Whole-app copies ("App state") | Newest always; newest 10; last of each day for 14 days; last of each month for 12 months; last of each year for good | `pfKeep_`, `pfStatePrune_` in `tools/backend-portfolio-state.gs` |
| Client Uploads (trade, ledger, DP) | As before: nothing goes unless newer kept files cover its data | `tools/backend-dp-retention.gs` |
| Every night, about 02:00 IST | Both of the above; old files go to Drive trash (30 days), never deleted for good; personal files and other folders are never touched | `driveClean`, one-time `installDriveClean` |
| Zipped copies | `portfolio state <time> n<text length>.json.gz`; plain pages still get text | `pfText_`, `gz:1` / `gzs` |
| What does not count as a change | `SKIP` in `pf-core.js` (view settings, suspended-check stamp) | `pf-core.js` |

| Date | Change | Status |
| --- | --- | --- |
| 2026-12-24 | Client side (build 2026-12-24j) | Done |
| 2026-12-24 | Backend in JC_STOCK_URL and the nightly timer | Code saved in the project, preview run OK (would trash 33 of 43 app copies and 14 upload files; Drive 6.9 of 15 GB). PENDING: Deploy > Manage deployments > Edit > New version, then run `installDriveClean` once |
