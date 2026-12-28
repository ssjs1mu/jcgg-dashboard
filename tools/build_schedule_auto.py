#!/usr/bin/env python3
"""Build data/schedule-auto.json: every GitHub and Apps Script timer, read from the code itself, in IST.
The Schedule page of JCGG Suite shows data/schedules.json (Claude tasks, office PC, booklets) + this file, so a changed timer shows by itself.
Usage: python3 tools/build_schedule_auto.py <folder holding the repos jcgg-dashboard, jc-stock-analyst, jcgg>"""
import json, re, sys, glob, os
from collections import Counter
ROOT = sys.argv[1]; HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NM = json.load(open(HERE + "/tools/schedule_names.json")); WEEK = 10080
hm = lambda m: "%02d:%02d" % (m // 60, m % 60)

def field(f, lo, hi):
    out = set()
    for part in f.split(","):
        rng, _, step = part.partition("/")
        if rng == "*": a, b = lo, hi
        elif "-" in rng: a, b = map(int, rng.split("-"))
        else: a = int(rng); b = hi if step else a
        out |= set(range(a, b + 1, int(step or 1)))
    return out

def fires(cron):
    """week minutes in IST (0 = Sunday 00:00)"""
    mi, h, dom, mon, dow = cron.split()
    return {(d % 7 * 1440 + H * 60 + M + 330) % WEEK for d in field(dow, 0, 6) for H in field(h, 0, 23) for M in field(mi, 0, 59)}

def slots(line):
    """a TIMETABLE line of ticker.yml -> (week minutes in IST, is it a single start)"""
    when, days = line.split()[:2]; span, _, step = when.partition("/"); a, _, b = span.partition("-"); m = lambda h: int(h[:2]) * 60 + int(h[2:])
    return {int(d) % 7 * 1440 + t for d in days for t in (range(m(a), m(b) + 1, int(step)) if step else [m(a)])}, not step

def step_of(S):
    s = sorted(S); g = [b - a for a, b in zip(s, s[1:])]
    return Counter(g).most_common(1)[0][0] if g else 1440

every = lambda n: "Hourly" if n == 60 else "Every %d hours" % (n // 60) if n % 60 == 0 else "Every %d min" % n

def rows_for(sets, base, at, single):
    if not sets: return []
    if single:
        by = {}
        for f in sets:
            for w in f: by.setdefault(w % 1440, set()).add(w // 1440)
        return [dict(base, time=hm(t), days=sorted(d), name=base["name"] + (" - " + at[hm(t)] if hm(t) in at else "")) for t, d in sorted(by.items())]
    grp = {}
    for f in sets:
        grp.setdefault(step_of(f), set()).update(f)
    if len(grp) > 1: grp = {k: v for k, v in grp.items() if len(v) > 4} or grp   # a line that fires only a few times a week does not set the rhythm
    steps = sorted(grp); S = grp[steps[0]]; mins = sorted({w % 1440 for w in S}); gap = steps[0]
    cut = [i for i in range(1, len(mins)) if mins[i] - mins[i - 1] > max(gap * 2, 120)]
    allday = not cut and mins[0] <= gap and mins[-1] >= 1440 - gap
    if len(cut) == 1 and mins[0] < 60 and mins[-1] > 1380: a, b = mins[cut[0]], mins[cut[0] - 1]
    else: a, b = mins[0], mins[-1]
    txt = every(gap) + ("; " + ", ".join(every(s).lower() for s in steps[1:] if s < 1440) + " otherwise" if any(s < 1440 for s in steps[1:]) else "")
    days = sorted({w // 1440 for s in grp.values() for w in s})
    if len(days) == 6 and 0 not in days: days = days if any(w // 1440 == 6 and w % 1440 > 330 for s in grp.values() for w in s) else [1, 2, 3, 4, 5]   # Friday's late-night runs spill past midnight
    return [dict(base, time="00:00" if allday else hm(a), end="23:59" if allday else hm(b), every=txt, days=days)]

rows = []
for repo in ("jcgg-dashboard", "jc-stock-analyst", "jcgg"):
    clock = {}      # the timetable of that repo's own clock (ticker.yml)
    try: T = re.search(r'TABLE = """\n(.*?)"""', open(f"{ROOT}/{repo}/.github/workflows/ticker.yml", encoding="utf-8").read(), re.S)
    except FileNotFoundError: T = None
    for l in (T[1].strip().split("\n") if T else []): clock.setdefault(l.split()[2], []).append(l.strip())
    for f in sorted(glob.glob(f"{ROOT}/{repo}/.github/workflows/*.yml")):
        src = "\n".join(l for l in open(f, encoding="utf-8").read().split("\n") if not l.lstrip().startswith("#"))
        crons = re.findall(r"cron:\s*['\"]([^'\"]+)['\"]", src); wf = os.path.basename(f); n = NM["github"].get(repo + "/" + wf, {})
        if not (crons or wf in clock) or n.get("hide"): continue
        t = re.search(r"^name:\s*(.+)$", src, re.M)
        base = {"id": repo + "/" + wf, "name": n.get("name") or (t.group(1).strip().strip("'\"") if t else wf), "source": "GitHub Robot", "link": f"https://github.com/ssjs1mu/{repo}/actions/workflows/{wf}"}
        if wf in clock:
            S = [slots(l) for l in clock[wf]]
            rows += rows_for([s for s, one in S if not one], base, {}, False) + rows_for([s for s, one in S if one], base, n.get("at", {}), True)
        else: rows += rows_for([fires(c) for c in crons], base, n.get("at", {}), all(re.fullmatch(r"\d+ \d+", " ".join(c.split()[:2])) for c in crons))
seen = set()
for f in sorted(glob.glob(f"{ROOT}/jc-stock-analyst/apps-script/*.gs")):
    for fn, rest in re.findall(r"newTrigger\('(\w+)'\)\.timeBased\(\)([^;]*?)\.create\(\)", open(f, encoding="utf-8").read()):
        if fn in seen or ".after(" in rest: continue
        seen.add(fn); n = NM["script"].get(fn, {})
        if n.get("hide"): continue
        r = {"id": "script/" + fn, "name": n.get("name", fn), "source": "Apps Script", "link": n.get("link", ""), "days": [0, 1, 2, 3, 4, 5, 6]}
        h = re.search(r"atHour\((\d+)\)", rest); m = re.search(r"nearMinute\((\d+)\)", rest)
        em = re.search(r"everyMinutes\((\d+)\)", rest); eh = re.search(r"everyHours\((\d+)\)", rest)
        if h: r["time"] = hm(int(h[1]) * 60 + int(m[1] if m else 0))
        elif em or eh: r.update(time="00:00", end="23:59", every=every(int(em[1]) if em else int(eh[1]) * 60))
        else: continue
        rows.append(r)
rows.sort(key=lambda r: (r["time"], r["name"]))
hol = sorted(set(re.findall(r"'(20\d\d-\d\d-\d\d)':\s*1", open(f"{ROOT}/jc-stock-analyst/apps-script/Telegram.server.gs", encoding="utf-8").read())))
json.dump({"note": "Generated by tools/build_schedule_auto.py from the timers in the code. Do not edit by hand.", "holidays": hol, "rows": rows}, open(HERE + "/data/schedule-auto.json", "w"), ensure_ascii=False, indent=1)
print(len(rows), "rows")

"""The booklets' last build date in data/schedules.json (28 Dec 2026: a Claude task did this daily; nothing runs on Claude any more). asOf moves once a day."""
import datetime
P = HERE + "/data/schedules.json"; raw = open(P, encoding="utf-8").read(); D = json.loads(raw); ch = False
for t in D["tasks"]:
    f = f"{ROOT}/jc-stock-analyst/reports/{t['id']}/index.json"
    if not os.path.exists(f): continue
    ok = [r["date"] for r in json.load(open(f, encoding="utf-8")).get("runs", []) if r.get("status") == "ok"]
    if ok and max(ok) != t.get("lastBuild"): t["lastBuild"] = max(ok); ch = True
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5, minutes=30)))
if ch or D.get("asOf", "")[:10] != str(now.date()):
    D["asOf"] = now.isoformat(timespec="seconds"); json.dump(D, open(P, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("schedules.json refreshed")
