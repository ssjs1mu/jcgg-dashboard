"""The market hub: one file with everything a report needs to look ahead (29 Dec 2026, Joshi: "github should have separate provision to collect
news, global updates, commodities updates, currency market movements live where money is flowing and while creating a report should read those
inbuilt data which has at least next 3 months or more upcoming events"). Runs every 15 minutes (hub.yml), publishes branch hub/hub.json:
  mkt   : global, commodity, currency, bond and Nifty sector prices with 1-day, 5-, 20- and 63-session change
  flow  : FII / DII net (1, 5, 20 sessions), sectors gaining and losing money, asset classes ranked, and a one-line reading
  hist  : daily closes of Brent and Nifty (the Instant Advisor's votes)
  news  : India, global, commodity, currency headlines of the last 2 days (no repeats)
  events: every dated event of the next 120 days: policy, Budget, data, results, holidays, expiries ("exp" = expected, date not announced)
  macro : pipeline/macro.py's drivers with their votes (branch events)
  chk   : last good read of each part. A part that cannot be read keeps its last published copy."""
import json, os, re, sys, datetime as dt, urllib.parse
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from macro import get, news, IST
SYM = {"global": [("^NSEI", "Nifty 50"), ("^GSPC", "S&P 500"), ("^IXIC", "Nasdaq"), ("^DJI", "Dow Jones"), ("^N225", "Nikkei 225"), ("^HSI", "Hang Seng"), ("^GDAXI", "DAX"), ("^FTSE", "FTSE 100"), ("^INDIAVIX", "India VIX"), ("^VIX", "US VIX")],
 "commodity": [("BZ=F", "Brent Crude"), ("NG=F", "Natural Gas"), ("GC=F", "Gold"), ("SI=F", "Silver"), ("HG=F", "Copper"), ("ALI=F", "Aluminium"), ("ZW=F", "Wheat"), ("SB=F", "Sugar")],
 "currency": [("INR=X", "USD / INR"), ("DX-Y.NYB", "Dollar Index"), ("EURINR=X", "EUR / INR"), ("JPY=X", "USD / JPY"), ("CNY=X", "USD / CNY")],
 "bond": [("^TNX", "US 10-Year Yield"), ("^IRX", "US 3-Month Yield")],
 "asset": [("BTC-USD", "Bitcoin"), ("EEM", "Emerging Markets Fund"), ("INDA", "India Fund (US)")],
 "sector": [("^NSEBANK", "Bank"), ("^CNXPSUBANK", "PSU Bank"), ("NIFTY_FIN_SERVICE.NS", "Financial Services"), ("^CNXIT", "IT"), ("^CNXAUTO", "Auto"), ("^CNXPHARMA", "Pharma"), ("^CNXFMCG", "FMCG"), ("^CNXMETAL", "Metal"), ("^CNXENERGY", "Energy"), ("^CNXREALTY", "Realty"), ("^CNXINFRA", "Infra"), ("^CNXMEDIA", "Media")]}
NEWSQ = {"India": '(Nifty OR Sensex OR RBI OR "Indian economy") when:1d', "Global": '(Wall Street OR "Federal Reserve" OR "global markets" OR "Asian markets") when:1d', "Commodity": '("crude oil" OR Brent OR gold price OR copper OR OPEC) when:1d', "Currency": '(rupee dollar OR "dollar index" OR forex reserves OR yen) when:1d', "Money Flow": '(FII OR FPI OR DII) (buying OR selling OR inflow OR outflow) when:2d'}
now = dt.datetime.fromisoformat(os.environ["NOW"]).replace(tzinfo=IST) if os.environ.get("NOW") else dt.datetime.now(IST); today = now.date(); iso = now.strftime("%Y-%m-%dT%H:%M:%S+05:30")
def load(p):
    try: return json.load(open(p))
    except Exception: return {}
prev = load(os.environ.get("PREV", "/tmp/hub_prev.json")); chk = dict(prev.get("chk") or {})
def daily(s):
    """[(date, close)] of 6 months; the last one is the running price"""
    try:
        x = json.loads(get("https://query1.finance.yahoo.com/v8/finance/chart/%s?range=6mo&interval=1d" % urllib.parse.quote(s)))["chart"]["result"][0]; off = x["meta"].get("gmtoffset", 0) or 0
        L = {}
        for t, c in zip(x["timestamp"], x["indicators"]["quote"][0]["close"]):
            if c: L[dt.datetime.utcfromtimestamp(t + off).date().isoformat()] = c
        p, t = x["meta"].get("regularMarketPrice"), x["meta"].get("regularMarketTime")
        if p and t: L[dt.datetime.utcfromtimestamp(t + off).date().isoformat()] = p
        return sorted(L.items()), t
    except Exception as ex: print("  ", s, str(ex)[:60]); return [], None
def chg(L, n): return round((L[-1][1] / L[-1 - n][1] - 1) * 100, 2) if len(L) > n and L[-1 - n][1] else None
flat = [(k, s, n) for k, v in SYM.items() for s, n in v]
with ThreadPoolExecutor(8) as ex: got = dict(zip([s for _, s, _ in flat], ex.map(daily, [s for _, s, _ in flat])))
old = {r["s"]: r for v in (prev.get("mkt") or {}).values() for r in v}; mkt = {}
for k, s, n in flat:
    L, t = got[s]
    r = {"s": s, "n": n, "p": round(L[-1][1], 4), "d1": chg(L, 1), "d5": chg(L, 5), "d20": chg(L, 20), "d63": chg(L, 63), "t": t} if len(L) > 6 else dict(old[s], old=1) if s in old else None
    if r:
        if k == "bond" and len(L) > 20: r["bp1"], r["bp20"] = round((L[-1][1] - L[-2][1]) * 100, 1), round((L[-1][1] - L[-21][1]) * 100, 1)
        mkt.setdefault(k, []).append(r)
if sum(1 for s in got if got[s][0]) > len(flat) / 2: chk["prices"] = iso
hist = {k: [[d, round(c, 2)] for d, c in got[s][0][-125:]] or (prev.get("hist") or {}).get(k, []) for k, s in (("brent", "BZ=F"), ("nifty", "^NSEI"))}
# ---------- where money is moving
flow = dict(prev.get("flow") or {})
fi = json.loads(get("https://raw.githubusercontent.com/ssjs1mu/jc-stock-analyst/main/data/fiidii.json") or "{}").get("daily") or {}
if fi:
    D = sorted(fi); S = lambda k, n: round(sum(fi[d].get(k) or 0 for d in D[-n:]))
    flow["fii"] = {"to": D[-1], **{"d%d" % n: S("fii_net", n) for n in (1, 5, 10, 20)}}; flow["dii"] = {"to": D[-1], **{"d%d" % n: S("dii_net", n) for n in (1, 5, 10, 20)}}; chk["fiidii"] = iso
nf = next((r for r in mkt.get("global", []) if r["s"] == "^NSEI"), None)
if nf and mkt.get("sector"):   # against the Nifty: money moves into what beats it
    R = [{"n": r["n"], "s": r["s"], "d1": r["d1"], "d5": r["d5"], "d20": r["d20"], "rel5": round(r["d5"] - nf["d5"], 2), "rel20": round(r["d20"] - nf["d20"], 2)} for r in mkt["sector"] if None not in (r["d5"], r["d20"])]
    for r in R: r["st"] = "Leading" if r["rel5"] > 0 and r["rel20"] > 0 else "Improving" if r["rel5"] > 0 else "Weakening" if r["rel20"] > 0 else "Lagging"
    flow["sector"] = sorted(R, key=lambda r: r["rel5"] + r["rel20"], reverse=True)
A = {r["s"]: r for v in mkt.values() for r in v}
flow["asset"] = sorted([{"n": n, "d5": A[s]["d5"], "d20": A[s]["d20"]} for s, n in (("^NSEI", "Indian Shares"), ("^GSPC", "US Shares"), ("EEM", "Emerging Markets"), ("GC=F", "Gold"), ("BZ=F", "Crude Oil"), ("DX-Y.NYB", "US Dollar"), ("BTC-USD", "Bitcoin")) if s in A and A[s]["d20"] is not None], key=lambda r: r["d20"], reverse=True)
if flow.get("sector") and flow.get("asset"):
    up = [r["n"] for r in flow["sector"] if r["st"] in ("Leading", "Improving")][:3]; dn = [r["n"] for r in flow["sector"][::-1] if r["st"] in ("Lagging", "Weakening")][:3]
    flow["line"] = "Stronger than the Nifty: %s; weaker: %s." % (", ".join(up) or "none", ", ".join(dn) or "none") + (" FII %+d Cr, DII %+d Cr in 5 sessions." % (flow["fii"]["d5"], flow["dii"]["d5"]) if flow.get("fii") else "") + " Strongest asset in 20 sessions: %s (%+.1f%%)." % (flow["asset"][0]["n"], flow["asset"][0]["d20"])
# ---------- headlines
NW, seen = {}, set()
JUNK = re.compile(r"live updates|horoscope|lottery|gold rate today|check (?:latest )?rates|city-wise|price today in|stocks to (?:buy|watch)|top picks|\?$", re.I)
for k, q in NEWSQ.items():
    L = []
    for d, t, s, u in news(q):
        key = " ".join(sorted(set(re.findall(r"[a-z]{4,}", t.lower())))[:7])
        if JUNK.search(t) or key in seen or len(t) < 30: continue
        seen.add(key); L.append({"t": int(d.timestamp()), "h": t[:180], "s": s, "u": u})
        if len(L) == 10: break
    NW[k] = L or (prev.get("news") or {}).get(k, [])
    if L: chk["news"] = iso
# ---------- the calendar: 120 days
end = (today + dt.timedelta(days=120)).isoformat(); t0 = today.isoformat(); EV = []
def ev(d, n, kind, hi=False, t="", exp=False, sym=None):
    if t0 <= d <= end and not any(e["d"] == d and (e["n"] == n or (kind == "Policy" and e["k"] == "Policy" and e["n"].split()[0] == n.split()[0])) for e in EV): EV.append({k: v for k, v in {"d": d, "t": t, "n": n, "k": kind, "hi": hi, "exp": exp, "sym": sym}.items() if v})
macro = load(os.environ.get("MACRO", "/tmp/macro.json")) or prev.get("macro") or {}
if macro.get("at"): chk["macro"] = macro["at"]
for e in macro.get("cal", []): ev(e["date"], {"INR": "RBI Policy", "USD": "US Fed Policy", "EUR": "ECB Policy", "GBP": "Bank of England Policy", "JPY": "Bank of Japan Policy"}[e["ccy"]], "Policy", e["hi"], e["t"])
for d in macro.get("drivers", []):
    if d["id"] in ("budget", "trade", "poll") and d.get("date"): ev(d["date"], {"budget": "Union Budget", "trade": "India-US Trade Hearing", "poll": "State Election Counting"}[d["id"]], "Event", True, "11:00" if d["id"] == "budget" else "", exp="not announced" in d["now"])
for r in load(os.environ.get("EVENTS", "/tmp/events.json")).get("rows", []):
    if re.search(r"policy decision|MPC policy|Union Budget", r["title"], re.I):
        c = {"INR": "RBI Policy", "USD": "US Fed Policy", "EUR": "ECB Policy", "GBP": "Bank of England Policy", "JPY": "Bank of Japan Policy"}.get(r["ccy"])
        if c and "Budget" not in r["title"]: ev(r["date"], c, "Policy", bool(r.get("hi")), r.get("t") or "")
    else: ev(r["date"], r["ccy"] + " " + r["title"], "Data", bool(r.get("hi")), r.get("t") or "")
F = json.loads(get("https://raw.githubusercontent.com/ssjs1mu/jc-stock-analyst/main/data/festivals.json") or "{}").get("days", []); H = {f["date"] for f in F if f.get("trading_holiday")}
for f in F:
    if f.get("trading_holiday"): ev(f["date"], "Market Holiday: " + f["name"], "Holiday")
for d in re.findall(r"'(20\d\d-\d\d-\d\d)'", (re.search(r"HOL\s*[=:]\s*(?:new Set\()?\[(.*?)\]", open("pf-core.js").read(), re.S) or [0, ""])[1]):   # the NSE list the Portfolio uses
    if d not in H: H.add(d); ev(d, "Market Holiday", "Holiday")
def prevday(d):
    while d.weekday() > 4 or d.isoformat() in H: d -= dt.timedelta(days=1)
    return d
for i in range(5):   # NSE: monthly expiry = last Tuesday; India CPI = 12th, by its fixed calendar
    y, m = today.year + (today.month - 1 + i) // 12, (today.month - 1 + i) % 12 + 1; L = (dt.date(y + m // 12, m % 12 + 1, 1) - dt.timedelta(days=1))
    while L.weekday() != 1: L -= dt.timedelta(days=1)
    ev(prevday(L).isoformat(), "NSE Monthly F&O Expiry", "Expiry"); ev(dt.date(y, m, 12).isoformat(), "India Retail Inflation (CPI)", "Data", True, "16:00", exp=True)
RS = json.loads(get("https://raw.githubusercontent.com/ssjs1mu/jc-stock-analyst/main/data/results.json") or "{}")
for s, L in (RS.get("upcoming") or {}).items():
    for x in L: ev(x["date"], s + " Results", "Results", sym=s)
if F and RS: chk["calendar"] = iso
EV.sort(key=lambda e: (e["d"], e.get("t", "")))
if not EV: EV = [e for e in prev.get("events", []) if e["d"] >= t0]
out = {"v": 1, "at": iso, "mkt": mkt, "flow": flow, "hist": hist, "news": NW, "events": EV, "macro": macro, "chk": chk}
json.dump(out, open(os.environ.get("OUT", "/tmp/hub.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print("prices %d of %d" % (sum(len(v) for v in mkt.values()), len(flat)), "| missing:", [s for _, s, _ in flat if s not in A]); print(flow.get("line")); print({k: len(v) for k, v in NW.items()}, "events", len(EV), "last", EV[-1]["d"] if EV else None, chk)
