"""python3 tools/tests/test_macro.py - readers on real page text (29 Dec 2026) and whole runs on invented future days (no network)."""
import sys, os, json, tempfile, datetime as dt
from email.utils import format_datetime
R = os.path.join(os.path.dirname(__file__), "..", ".."); os.chdir(R); sys.path.insert(0, "pipeline")
import macro as m
eq = lambda a, b: (_ for _ in ()).throw(AssertionError((a, b))) if a != b else None
FED = "2027 FOMC Meetings January 26-27 March 16-17* April 27-28 June 8-9* July 27-28 September 14-15* October 26-27 Monetary Policy Strategy Meeting November 16-17* * The March Note: A two-day meeting is scheduled for January 25-26, 2028. Each"
eq(m.dates_fed(FED), ["2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28", "2027-09-15", "2027-11-17"])
eq(m.dates_rbi("The next meeting of the MPC is scheduled for February 3 to 5, 2027."), ["2027-02-05"])
eq(m.dates_rbi("The next meeting of the MPC is scheduled during April 6, 7 and 8, 2027."), ["2027-04-08"])
eq(m.dates_rbi("next meeting of the MPC is scheduled from March 31 to April 2, 2027"), ["2027-04-02"])
eq(m.dates_boj("Table : 2027 Date Jan. 21 (Thurs.), 22 (Fri.) - Apr. 30 (Fri.), May 1 (Sat.)"), ["2027-01-22", "2027-05-01"])
eq(m.rd_fed("decided to raise the target range for the federal funds rate by 1/4 percentage point to 4 to 4-1/4 percent."), 4.25)
eq(m.rd_fed("decided to maintain the target range for the federal funds rate at 4\u20111/4 to 4\u20111/2 percent."), 4.5)
eq(m.at_ist("fed", "2027-01-27").strftime("%m-%d %H:%M"), "01-28 00:30"); eq(m.at_ist("fed", "2027-03-17").strftime("%m-%d %H:%M"), "03-17 23:30"); eq(m.at_ist("ecb", "2027-02-04").strftime("%H:%M"), "18:45")
eq(m.rd_rbi("Policy Repo Rate : 6.25% Standing"), 6.25)

def run(now, prev, rbi="6.00", fed="to 4 to 4-1/4", boe="4", ecb="2.75", heads=None, nf=None, down=False, rss=""):
    N = dt.datetime.fromisoformat(now).replace(tzinfo=m.IST); heads = heads or {}; nf = nf or {}
    def get(u, n=2):
        if down: return ""
        if "news.google" in u:
            k = next((k for k in heads if k.replace(" ", "%20") in u), None)
            return "<rss><channel>" + "".join("<item><title>%s - S%d</title><link>https://x</link><pubDate>%s</pubDate><source>S%d</source></item>" % (t, i, format_datetime(N - dt.timedelta(minutes=10 + i)), i) for i, t in enumerate(heads.get(k, []))) + "</channel></rss>"
        if "pressreleases_rss" in u: return "<rss>" + rss + "</rss>"
        if "rbi.org.in" in u: return "Policy Repo Rate : %s%% " % rbi
        if "press_monetary" in u: return "<title>Federal Reserve issues FOMC statement</title> <link><![CDATA[https://fed/s]]></link>"
        if u == "https://fed/s": return "the target range for the federal funds rate %s percent" % fed
        if "fomccal" in u: return FED
        if "Bank-Rate" in u: return "Current official Bank Rate %s%%" % boe
        if "ecb.europa.eu/service" in u: return "A,OBS_VALUE\nx,%s" % ecb
        if "mgcgc" in u: return "04/02/2027 Governing Council of the ECB: monetary policy meeting in Frankfurt (Day 2) 18/03/2027 Governing Council of the ECB: monetary policy meeting in Frankfurt (Day 2)"
        if "upcoming-mpc" in u: return "2027 confirmed dates Thursday 4 February x Thursday 18 March y"
        if "mpmsche" in u: return "Table : 2027 Jan. 21 (Thurs.), 22 (Fri.) Mar. 17 (Wed.), 18 (Thurs.)"
        if "yahoo" in u: return json.dumps({"chart": {"result": [{"timestamp": [int(dt.datetime.fromisoformat(d + "T09:15:00").replace(tzinfo=m.IST).timestamp()) for d in nf], "indicators": {"quote": [{"close": list(nf.values())}]}}]}})
        return ""
    m.get = get; d = tempfile.mkdtemp(); p, o = d + "/p", d + "/o"; json.dump(prev or {}, open(p, "w")); os.environ.update(NOW=now, PREV=p, OUT=o)
    so = sys.stdout; sys.stdout = open(os.devnull, "w")
    try: m.main()
    finally: sys.stdout = so
    r = json.load(open(o)); r["D"] = {x["id"]: x for x in r["drivers"]}; return r
a = run("2026-12-29T14:00:00", None); eq(a["D"]["rbi"]["v"], -0.25); eq(len(a["results"]), 5); a["results"] = []; eq(a["state"]["fed"]["next"], "2027-01-27")
# Fed day, before the statement: nothing recorded. After it: held, headlines agree. India's date is the next day.
b = run("2027-01-28T00:23:00", a); eq(b["results"], [])
b = run("2027-01-28T01:23:00", b); eq(b["results"], []); assert "awaited" in b["D"]["fed"]["now"]; eq(b["D"]["fed"]["v"], 0)
c = run("2027-01-28T02:23:00", b, heads={"Federal Reserve FOMC": ["Fed holds rates steady at 4.25%", "Fed keeps interest rates unchanged", "Federal Reserve leaves rates on hold", "Will the Fed hike in March?"], "Bank of Japan interest": ["BOJ keeps rates unchanged at 1.5%"]}); r = [x for x in c["results"] if x["k"] == "fed"][0]
eq((r["d"], r["o"], r["nifty"]), ("2027-01-27", "Held at 4.00-4.25%", None)); eq(c["state"]["fed"]["next"], "2027-03-17")
# BoJ (22 Jan): open while no headline says anything, held once one does; Nifty's move for the Fed = next session
eq([x["o"] for x in c["results"] if x["k"] == "boj"], ["Held at 1.50%"])
d = run("2027-01-28T16:23:00", c, nf={"2027-01-27": 25000, "2027-01-28": 25250}); eq([x["nifty"] for x in d["results"] if x["k"] == "fed"], [1.0])
# Budget day: counted only after the close, the vote = the Nifty's own verdict
e = run("2027-02-01T13:00:00", d, nf={"2027-01-29": 25000, "2027-02-01": 24600}); eq(e["D"]["budget"]["v"], 0); eq(e["D"]["budget"]["vx"], 1.25)
e = run("2027-02-01T16:23:00", e, nf={"2027-01-29": 25000, "2027-02-01": 24600}, heads={"Union Budget": ["Union Budget raises capex"]}); eq((e["D"]["budget"]["v"], e["D"]["budget"]["vx"]), (-0.25, 0)); eq(e["results"][0]["o"], "Union Budget raises capex")
# every source down: nothing changes, nothing invented
z = run("2027-02-02T10:23:00", e, down=True); eq(z["state"]["rbi"], e["state"]["rbi"]); eq(z["results"], e["results"])
# RBI hikes: read from its own page, next date from its press release
g = run("2027-02-05T10:23:00", z, rbi="6.25", rss="The next meeting of the MPC is scheduled for April 6 to 8, 2027."); x = [q for q in g["results"] if q["k"] == "rbi"][0]
eq(x["o"], "Raised 0.25% to 6.25%"); eq(g["state"]["rbi"]["next"], "2027-04-08"); eq(g["D"]["rbi"]["now"], "Repo 6.25%, raised 0.25% on 5 Feb"); eq(g["D"]["rbi"]["v"], -0.25)
# RBI cuts by surprise: vote turns up
g2 = run("2027-02-05T10:23:00", z, rbi="5.75"); eq(g2["D"]["rbi"]["v"], 0.25); assert g2["D"]["rbi"]["eff"].startswith("Cheaper"); eq(g2["state"]["rbi"]["next"], None)
h = run("2027-02-05T11:23:00", g2, rbi="5.75", rss="The next meeting of the MPC is scheduled for April 6 to 8, 2027."); eq(h["state"]["rbi"]["next"], "2027-04-08"); eq(len([q for q in h["results"] if q["k"] == "rbi"]), 1)
# geopolitics turns to peace
p = run("2027-02-05T11:23:00", g, heads={"Iran OR Hormuz": ["Iran agrees ceasefire %d" % i for i in range(9)]}); eq(p["D"]["geo"]["v"], 0.25)
print("test_macro ok")
