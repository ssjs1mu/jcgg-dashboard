"""Upcoming market-moving events for the client page: the ForexFactory weekly calendars (this + next week; high impact, plus medium
for INR / USD) converted to IST, merged with data/events.json (RBI policy, Union Budget, Fed decisions - kept by hand).
Writes OUT (default /tmp/events.json): {ts, rows:[{date, t, ccy, title, hi, fc, pv}]}, from today (IST) on, sorted."""
import json, os, urllib.request, datetime as dt
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
today = dt.datetime.now(IST).date()
rows, seen = [], set()
for u in ("https://nfs.faireconomy.media/ff_calendar_thisweek.json", "https://nfs.faireconomy.media/ff_calendar_nextweek.json"):
    try:
        rq = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
        data = json.loads(urllib.request.urlopen(rq, timeout=25).read().decode())
    except Exception as ex:
        print("calendar:", u[-24:], ex); continue
    for r in data:
        try:
            t = dt.datetime.fromisoformat(r["date"]).astimezone(IST)
        except Exception:
            continue
        imp, cc = r.get("impact"), r.get("country")
        if cc not in ("USD", "INR", "CNY", "EUR", "GBP", "JPY"): continue
        if not (imp == "High" or (imp == "Medium" and cc in ("USD", "INR"))): continue
        if t.date() < today: continue
        k = (t.strftime("%Y-%m-%d %H:%M"), r.get("title"))
        if k in seen: continue
        seen.add(k)
        rows.append({"date": t.strftime("%Y-%m-%d"), "t": t.strftime("%H:%M"), "ccy": cc, "title": (r.get("title") or "")[:70],
                     "hi": imp == "High", "fc": r.get("forecast") or "", "pv": r.get("previous") or ""})
try:
    for e in json.load(open("data/events.json")).get("events", []):
        if e.get("date", "") >= today.isoformat():
            rows.append({"date": e["date"], "t": e.get("t", ""), "ccy": e.get("ccy", ""), "title": e.get("title", ""), "hi": bool(e.get("hi")), "fc": "", "pv": "", "src": e.get("src", "")})
except Exception as ex:
    print("events.json:", ex)
rows.sort(key=lambda x: (x["date"], x["t"] or "99"))
out = {"ts": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "rows": rows[:60]}
json.dump(out, open(os.environ.get("OUT", "/tmp/events.json"), "w"), ensure_ascii=False)
print(len(rows), "events")
