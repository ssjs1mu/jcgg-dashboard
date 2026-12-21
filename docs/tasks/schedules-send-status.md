# Schedules - today's send status per client

Status: built 2026-12-21 (Joshi). Desk > Schedules > Clients On Telegram.

| Chip | Meaning |
| --- | --- |
| ✔ hh:mm (green) | sent today at that time |
| ✘ (red) | due today, not sent by its time (Morning 09:00, 8:30 slot 10:00, 14:30 slot / Market 15:45, Closing 17:15) |
| ⏳ (grey) | due later today |
| – (faint) | not due: not ticked, frequency not due (next date shown), market closed |

Source: cl_status rows (sub.reports / freq / at / last). Click a chip = Send Log filtered to that client + report.
Open: holidays are not known to the page (only weekends count as closed); 'Default' 8:30 / 14:30 choice is treated as both slots.
