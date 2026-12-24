# Schedules feed (Schedules page of JCGG Suite)

Status: built 2026-12-24 (Joshi).

| Part | What it does |
| --- | --- |
| data/schedules.json | Claude tasks, office PC robot, booklets. Fields: time, times (more than one run a day), days, enabled, you (what Joshi must do), link. Claude rows are synced daily at 21:52 by the Schedules Progress Report task |
| data/schedule-auto.json | GitHub and Apps Script timers in IST + market holidays. Generated - never edit by hand |
| tools/build_schedule_auto.py | Reads the cron lines and newTrigger calls of jcgg-dashboard, jc-stock-analyst and jcgg |
| tools/schedule_names.json | Friendly names; hide = not shown. An unlisted timer shows under its own name |
| .github/workflows/schedule-auto.yml | Runs the tool on any workflow change here and every 3 hours |

Rule: when an office-PC timing or a Claude task is changed, edit its row in data/schedules.json in the same job (the page then shows it at once).
Open: office-PC timings are typed rows (the PC's Task Scheduler is not readable from here); Apps Script rows show what the code sets, not whether the trigger is installed.
